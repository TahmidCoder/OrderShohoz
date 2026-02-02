import dbConnect from './mongodb';
import User from '@/models/User';
import Form from '@/models/Form';
import UpgradeRequest from '@/models/UpgradeRequest';
import { SUBSCRIPTION_CONFIG } from './subscriptionConfig';

export async function checkAndHandleSubscription(userId) {
  await dbConnect();
  const user = await User.findById(userId);
  
  if (!user || user.plan !== 'pro' || !user.planExpiresAt) {
    return { plan: user?.plan || 'free', secondsRemaining: null };
  }

  const now = new Date();
  const expiresAt = new Date(user.planExpiresAt);
  const diffTime = expiresAt - now;
  const secondsRemaining = Math.ceil(diffTime / 1000);

  // Check if alert threshold reached (e.g. 3 days remaining)
  if (secondsRemaining <= SUBSCRIPTION_CONFIG.ALERT_THRESHOLD_DAYS * 24 * 60 * 60 && secondsRemaining > 0) {
    // Delete any existing upgrade request so user can submit a new one for extension
    await UpgradeRequest.deleteMany({ userId: user._id });
  }

  if (secondsRemaining <= 0) {
    // Downgrade automatically
    user.plan = 'free';
    user.planExpiresAt = null;
    user.planStartedAt = null;
    await user.save();

    // Disable all forms on downgrade
    await Form.updateMany(
      { userId: user._id },
      { isEnabled: false }
    );

    return { plan: 'free', secondsRemaining: 0 };
  }

  return { plan: 'pro', secondsRemaining };
}
