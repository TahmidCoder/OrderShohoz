import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import UpgradeRequest from '@/models/UpgradeRequest';
import User from '@/models/User';
import { SUBSCRIPTION_CONFIG } from '@/lib/subscriptionConfig';

// GET all upgrade requests
export async function GET(req) {
  try {
    // Security check
    const adminPass = req.headers.get('x-admin-password');
    if (adminPass !== 'tahmid') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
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

    // Add isFirstUpgrade flag to each request
    const enhancedRequests = await Promise.all(requests.map(async (request) => {
      const prevApprovedCount = await UpgradeRequest.countDocuments({
        userId: request.userId?._id,
        status: 'approved',
        _id: { $ne: request._id }
      });
      return {
        ...request,
        isFirstUpgrade: prevApprovedCount === 0
      };
    }));

    return NextResponse.json({ requests: enhancedRequests });

  } catch (error) {
    console.error('Get upgrade requests error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST to approve/reject upgrade request
export async function POST(req) {
  try {
    // Security check
    const adminPass = req.headers.get('x-admin-password');
    if (adminPass !== 'tahmid') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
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
      
      // Calculate duration in MS: PRO_DURATION_DAYS * 60 * 1000 (Testing: 30 minutes)
      const durationMs = (SUBSCRIPTION_CONFIG.PRO_DURATION_DAYS || 30) * 60 * 1000;

      user.plan = 'pro';
      user.planStartedAt = new Date();
      // Stack duration
      user.planExpiresAt = new Date(currentExpiry + durationMs);

      // Auto-set brand name to shop name if not already set
      if (!user.branding?.businessName) {
        user.branding = user.branding || {};
        user.branding.businessName = user.shopName || user.name;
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

    // AUTO-CLEANUP: Remove all OTHER requests for this user (pending, approved, or rejected)
    // This keeps the database clean and avoids duplicate entries in the admin panel.
    await UpgradeRequest.deleteMany({
      userId: user._id,
      _id: { $ne: upgradeRequest._id }
    });

    return NextResponse.json({ 
      success: true, 
      message: `Request ${action}d successfully` 
    });

  } catch (error) {
    console.error('Process upgrade request error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
