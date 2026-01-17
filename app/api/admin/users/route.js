import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import Form from '@/models/Form';
import Order from '@/models/Order';
import { SUBSCRIPTION_CONFIG } from '@/lib/subscriptionConfig';

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('admin_token');

    if (!token || token.value !== 'ordersohoj_admin_verified') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();
    
    // Fetch all users
    const users = await User.find({}).sort({ createdAt: -1 }).lean();

    // Fetch stats for each user
    const usersWithStats = await Promise.all(users.map(async (user) => {
      const formCount = await Form.countDocuments({ userId: user._id });
      const orderCount = await Order.countDocuments({ userId: user._id });
      
      // Basic customer count (unique phone numbers in orders)
      const uniqueCustomers = await Order.distinct('customerData.Phone', { userId: user._id });
      const customerCount = uniqueCustomers.length;

      return {
        ...user,
        stats: {
          forms: formCount,
          orders: orderCount,
          customers: customerCount
        }
      };
    }));

    return NextResponse.json({ users: usersWithStats });
  } catch (error) {
    console.error('Admin users error:', error);
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 });
  }
}

export async function PUT(req) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('admin_token');

    if (!token || token.value !== 'ordersohoj_admin_verified') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { userId, plan, paymentStatus } = await req.json();

    await dbConnect();
    
    const updateData = {};
    if (plan) {
      updateData.plan = plan;
      if (plan === 'pro') {
        // Get existing user to check current expiration
        const currentUser = await User.findById(userId);
        let baseDate = new Date();
        
        // If user is already pro and plan hasn't expired, extend from the expiration date
        if (currentUser.plan === 'pro' && currentUser.planExpiresAt && new Date(currentUser.planExpiresAt) > new Date()) {
          baseDate = new Date(currentUser.planExpiresAt);
        }

        const expiresAt = new Date(baseDate.getTime() + SUBSCRIPTION_CONFIG.PRO_DURATION_DAYS * 60 * 1000);
        updateData.planExpiresAt = expiresAt;
      } else {
        updateData.planExpiresAt = null;
      }
    }
    if (paymentStatus) updateData['paymentInfo.status'] = paymentStatus;

    const user = await User.findByIdAndUpdate(userId, updateData, { new: true });

    return NextResponse.json({ user });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 });
  }
}
