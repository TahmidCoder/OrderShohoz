import dbConnect from './mongodb';
import User from '@/models/User';
import { SUBSCRIPTION_CONFIG } from './subscriptionConfig';

export async function checkAndHandleSubscription(userId) {
  await dbConnect();
  const user = await User.findById(userId);
  
  if (!user || user.plan !== 'pro' || !user.planExpiresAt) {
    return { plan: user?.plan || 'free', daysRemaining: null };
  }

  const now = new Date();
  const expiresAt = new Date(user.planExpiresAt);
  const diffTime = expiresAt - now;
  const diffMinutes = Math.ceil(diffTime / (1000 * 60));

  if (diffMinutes <= 0) {
    // Downgrade automatically
    user.plan = 'free';
    user.planExpiresAt = null;
    await user.save();
    return { plan: 'free', daysRemaining: 0 };
  }

  return { plan: 'pro', daysRemaining: diffDays };
}
