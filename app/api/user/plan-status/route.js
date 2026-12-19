import { auth } from '@/lib/auth';
import User from '@/models/User';
import connectDB from '@/lib/mongodb';
import { NextResponse } from 'next/server';

export async function GET(req) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    const user = await User.findById(session.user.id).select('plan planStartedAt planExpiresAt trialStartedAt trialExpiresAt bkashNumber');
    
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const isFirstUpgrade = await (async () => {
      const UpgradeRequest = (await import('@/models/UpgradeRequest')).default;
      const approvedCount = await UpgradeRequest.countDocuments({
        userId: user._id,
        status: 'approved'
      });
      return approvedCount === 0;
    })();

    const now = Date.now();
    const trialActive = Boolean(user.trialExpiresAt && new Date(user.trialExpiresAt).getTime() > now);
    const paidActive = user.plan === 'pro' && user.planExpiresAt && new Date(user.planExpiresAt).getTime() > now;

    return NextResponse.json({
      plan: user.plan,
      planStartedAt: user.planStartedAt,
      planExpiresAt: user.planExpiresAt,
      trialStartedAt: user.trialStartedAt,
      trialExpiresAt: user.trialExpiresAt,
      trialActive,
      paidActive: Boolean(paidActive),
      accessActive: Boolean(trialActive || paidActive),
      bkashNumber: user.bkashNumber,
      isFirstUpgrade
    });

  } catch (error) {
    console.error('Get plan status error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
