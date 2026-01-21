import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import UpgradeRequest from '@/models/UpgradeRequest';
import User from '@/models/User';
import Coupon from '@/models/Coupon';
import { PRO_DURATION_MS } from '@/lib/planRestrictions';

// GET all upgrade requests
export async function GET(req) {
  try {
    // Security check
    if (process.env.NODE_ENV === 'production') {
      const authHeader = req.headers.get('authorization');
      if (authHeader !== `Bearer ${process.env.ADMIN_SECRET}`) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
    }

    await connectDB();

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status') || 'all';

    let query = {};
    if (status !== 'all') {
      query.status = status;
    }

    const requests = await UpgradeRequest.find(query)
      .populate('userId', 'name email shopName plan planExpiresAt')
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({ requests });

  } catch (error) {
    console.error('Get upgrade requests error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST to approve/reject upgrade request
export async function POST(req) {
  try {
    // Security check
    if (process.env.NODE_ENV === 'production') {
      const authHeader = req.headers.get('authorization');
      if (authHeader !== `Bearer ${process.env.ADMIN_SECRET}`) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
    }

    await connectDB();

    const { requestId, action, adminNote } = await req.json();

    if (!['approve', 'reject'].includes(action)) {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    const upgradeRequest = await UpgradeRequest.findById(requestId);
    if (!upgradeRequest) {
      return NextResponse.json({ error: 'Request not found' }, { status: 404 });
    }

    if (upgradeRequest.status !== 'pending') {
      return NextResponse.json({ error: 'Request already processed' }, { status: 400 });
    }

    const user = await User.findById(upgradeRequest.userId);
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    if (action === 'approve') {
      // Upgrade user to Pro
      const isAlreadyPro = user.plan === 'pro' && user.planExpiresAt && new Date(user.planExpiresAt) > new Date();
      
      const currentExpiry = isAlreadyPro ? new Date(user.planExpiresAt).getTime() : Date.now();
      
      user.plan = 'pro';
      user.planStartedAt = new Date();
      // Stack duration: currentExpiry + PRO_DURATION_MS
      user.planExpiresAt = new Date(currentExpiry + PRO_DURATION_MS);

      // Auto-set brand name to shop name if not already set
      if (!user.branding?.businessName) {
        user.branding = user.branding || {};
        user.branding.businessName = user.shopName || user.name;
      }

      // Handle coupon if provided
      if (upgradeRequest.couponCode) {
        const coupon = await Coupon.findOne({ code: upgradeRequest.couponCode });
        if (coupon && coupon.isActive && coupon.usedCount < coupon.maxUses) {
          coupon.usedCount += 1;
          await coupon.save();

          user.couponUsed = {
            code: coupon.code,
            usedAt: new Date()
          };
        }
      }

      await user.save();

      // Re-enable all forms for the user
      const Form = (await import('@/models/Form')).default;
      await Form.updateMany({ userId: user._id }, { isEnabled: true });

      upgradeRequest.status = 'approved';
    } else {
      upgradeRequest.status = 'rejected';
    }

    upgradeRequest.adminNote = adminNote || '';
    upgradeRequest.processedAt = new Date();
    await upgradeRequest.save();

    return NextResponse.json({ 
      success: true, 
      message: `Request ${action}d successfully` 
    });

  } catch (error) {
    console.error('Process upgrade request error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
