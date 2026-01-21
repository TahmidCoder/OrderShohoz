/**
 * Monthly Order Limit Enforcement
 * Add this to your order creation API endpoint
 */

import { canAcceptOrder, getMaxOrders } from '@/lib/planRestrictions';
import User from '@/models/User';
import Order from '@/models/Order';
import { getServerSession } from 'next-auth';
import { authConfig } from '@/lib/auth.config';

export async function POST(req) {
  try {
    const session = await getServerSession(authConfig);
    
    if (!session?.user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user data
    const user = await User.findById(session.user.id);
    
    if (!user) {
      return Response.json({ error: 'User not found' }, { status: 404 });
    }

    // Check monthly order limit for free users
    if (user.plan !== 'pro') {
      const currentMonth = new Date().getMonth();
      const currentYear = new Date().getFullYear();

      // Count orders this month
      const monthlyOrders = await Order.countDocuments({
        userId: user._id,
        createdAt: {
          $gte: new Date(currentYear, currentMonth, 1),
          $lt: new Date(currentYear, currentMonth + 1, 1)
        }
      });

      // Check if user can accept more orders using planRestrictions
      if (!canAcceptOrder(user.plan, monthlyOrders)) {
        const maxOrders = getMaxOrders(user.plan);
        return Response.json(
          { 
            error: `Monthly order limit reached. You have used all ${monthlyOrders} orders for this month. Please upgrade to Pro for unlimited orders.`,
            upgradeRequired: true,
            currentCount: monthlyOrders,
            limit: maxOrders
          },
          { status: 403 }
        );
      }
    }

    // Continue with order creation...
    const body = await req.json();
    
    // Your existing order creation logic here
    // ...

    return Response.json({ success: true, order: newOrder });

  } catch (error) {
    console.error('Order creation error:', error);
    return Response.json({ error: 'Failed to create order' }, { status: 500 });
  }
}
