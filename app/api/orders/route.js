import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import dbConnect from '@/lib/mongodb';
import Order from '@/models/Order';

// GET - Fetch all orders for authenticated user
export async function GET(req) {
  try {
    const session = await auth();
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const formId = searchParams.get('formId');
    const status = searchParams.get('status');

    await dbConnect();
    
    const query = { userId: session.user.id };
    if (formId) query.formId = formId;
    if (status) query.status = status;

    const orders = await Order.find(query)
      .populate('formId', 'title slug productName')
      .sort({ createdAt: -1 });

    return NextResponse.json({ orders }, { status: 200 });
  } catch (error) {
    console.error('Get orders error:', error);
    return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 });
  }
}

// POST - Create new order (from public form)
export async function POST(req) {
  try {
    const body = await req.json();
    const { formId, customerData, paymentMethod, paymentDetails, deliveryCharge } = body;

    if (!formId || !customerData || !paymentMethod) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    await dbConnect();

    // Get form to verify it exists and get userId
    const Form = (await import('@/models/Form')).default;
    const form = await Form.findById(formId);

    if (!form) {
      return NextResponse.json({ error: 'Form not found' }, { status: 404 });
    }

    // Check free plan order limit
    const User = (await import('@/models/User')).default;
    const user = await User.findById(form.userId);

    if (user.plan === 'free') {
      const currentMonth = new Date();
      currentMonth.setDate(1);
      currentMonth.setHours(0, 0, 0, 0);

      const monthlyOrders = await Order.countDocuments({
        userId: user._id,
        createdAt: { $gte: currentMonth }
      });

      if (monthlyOrders >= 50) {
        return NextResponse.json(
          { error: 'Monthly order limit reached. Please upgrade to Pro.' },
          { status: 403 }
        );
      }
    }

    const order = await Order.create({
      formId,
      userId: form.userId,
      customerData,
      paymentMethod,
      paymentDetails,
      deliveryCharge: deliveryCharge || 0,
      totalAmount: form.price || 0,
      status: 'pending'
    });

    // Decrease stock if limited
    if (form.settings?.stockLimit !== null && form.settings?.stockLimit !== undefined) {
      await Form.findByIdAndUpdate(formId, {
        $inc: { 'settings.stockLimit': -1 }
      });
    }

    // Create notification for the user
    try {
      const Notification = (await import('@/models/Notification')).default;
      await Notification.create({
        userId: form.userId,
        type: 'new_order',
        orderId: order._id,
        message: `New order #${order._id.toString().slice(-6).toUpperCase()} received from ${Object.values(customerData)[0] || 'Customer'}`
      });
    } catch (notificationError) {
      console.error('Notification creation failed:', notificationError);
      // Non-blocking error
    }

    return NextResponse.json({ 
      message: 'Order placed successfully',
      order 
    }, { status: 201 });
  } catch (error) {
    console.error('Create order error:', error);
    return NextResponse.json({ error: 'Failed to create order' }, { status: 500 });
  }
}
