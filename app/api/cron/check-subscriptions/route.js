import User from '@/models/User';
import Form from '@/models/Form';
import connectDB from '@/lib/mongodb';

export async function GET(req) {
  try {
    // Verify cron secret for security
    const authHeader = req.headers.get('authorization');
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    // Find all Pro users with expired subscriptions
    const expiredUsers = await User.find({
      plan: 'pro',
      planExpiresAt: { $lte: new Date() }
    });

    let processedCount = 0;

    for (const user of expiredUsers) {
      // Downgrade user to free
      user.plan = 'free';
      user.planExpiresAt = null;
      user.planStartedAt = null;
      await user.save();

      // Disable all their forms
      await Form.updateMany(
        { userId: user._id },
        { isEnabled: false }
      );

      processedCount++;
    }

    return Response.json({ 
      success: true,
      message: `Processed ${processedCount} expired subscriptions`,
      processedCount
    });

  } catch (error) {
    console.error('Cron job error:', error);
    return Response.json({ error: 'Server error' }, { status: 500 });
  }
}
