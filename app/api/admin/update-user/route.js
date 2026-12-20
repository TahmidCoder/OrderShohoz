import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import { SUBSCRIPTION_CONFIG } from '@/lib/subscriptionConfig';
import { isAdminRequest } from '@/lib/adminAuth';

export async function POST(req) {
  try {
     if (!isAdminRequest(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

     const { userId, plan } = await req.json();

     if (!['free', 'pro'].includes(plan)) {
         return NextResponse.json({ error: 'Invalid plan' }, { status: 400 });
     }

     await connectDB();

     const user = await User.findById(userId);
     if (!user) {
         return NextResponse.json({ error: 'User not found' }, { status: 404 });
     }

     const previousPlan = user.plan;
     user.plan = plan;
     
     if (plan === 'pro') {
         // Upgrading to Pro
         const isAlreadyPro = previousPlan === 'pro' && user.planExpiresAt && new Date(user.planExpiresAt) > new Date();
         const currentExpiry = isAlreadyPro ? new Date(user.planExpiresAt).getTime() : Date.now();
         
         const durationMs = (SUBSCRIPTION_CONFIG.PRO_DURATION_DAYS || 30) * 24 * 60 * 60 * 1000;

         user.planStartedAt = new Date();
         // Stack duration
         user.planExpiresAt = new Date(currentExpiry + durationMs);
         
         // Auto-set brand name to shop name if not already set
         if (!user.branding?.businessName) {
           user.branding = user.branding || {};
           user.branding.businessName = user.shopName || user.name;
         }
         
         // Re-enable forms
         const Form = (await import('@/models/Form')).default;
         await Form.updateMany({ userId: user._id }, { isEnabled: true });

     } else {
         // Downgrading to Free (canceling Pro)
         user.planExpiresAt = null;
         user.planStartedAt = null;
         
         // Disable all forms on manual downgrade
         const Form = (await import('@/models/Form')).default;
         await Form.updateMany({ userId: user._id }, { isEnabled: false });
     }

     await user.save();

     const action = plan === 'pro' ? 'upgraded' : 'downgraded';
     return NextResponse.json({ 
       success: true, 
       message: `User ${action} to ${plan} successfully`,
       previousPlan,
       newPlan: plan
     });

  } catch (error) {
     console.error('Update user error:', error);
     return NextResponse.json({ error: 'Unable to update user' }, { status: 500 });
  }
}
