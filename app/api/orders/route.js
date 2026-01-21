import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import dbConnect from '@/lib/mongodb';
import Order from '@/models/Order';
import { getMaxOrders } from '@/lib/planRestrictions';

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

    let orders = await Order.find(query)
      .populate('formId', 'title slug productName')
      .sort({ createdAt: -1 });

    const User = (await import('@/models/User')).default;
    const user = await User.findById(session.user.id);
    const plan = user?.plan || 'free';

    // Filter orders if user is Free plan: Show all past month orders, but only limited number from current month
    let hiddenOrdersCount = 0;
    
    if (plan === 'free') {
       const currentMonth = new Date();
       currentMonth.setDate(1);
       currentMonth.setHours(0, 0, 0, 0);

       const pastOrders = orders.filter(o => new Date(o.createdAt) < currentMonth);
       const currentMonthOrders = orders
          .filter(o => new Date(o.createdAt) >= currentMonth)
          .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)); // Sort oldest first
       
       const maxOrders = getMaxOrders(plan);
       const allowedCurrentOrders = currentMonthOrders.slice(0, maxOrders);
       
       // Calculate hidden count
       hiddenOrdersCount = Math.max(0, currentMonthOrders.length - maxOrders);
       
       // Re-combine and re-sort by Newest First
       orders = [...allowedCurrentOrders, ...pastOrders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    return NextResponse.json({ orders, hiddenOrdersCount }, { status: 200 });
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

    if (form.isEnabled === false) {
      return NextResponse.json({ error: 'This form is currently disabled. Please contact the merchant.' }, { status: 403 });
    }

    // Order limit check removed as per new requirement: Free users can receive unlimited orders but can't see them all.

    // Get Form Owner
    const User = (await import('@/models/User')).default;
    const user = await User.findById(form.userId);
    const ownerPlan = user?.plan || 'free';
    const { hasFeatureAccess } = await import('@/lib/planRestrictions');

    // Single Order Mode Check
    if (form.settings?.singleOrderMode?.enabled && hasFeatureAccess(ownerPlan, 'singleOrderMode')) {
      // Find phone number in current submission
      const phoneKeywords = ['phone', 'mobile', 'contact', 'number', 'whatsapp'];
      const phoneEntry = Object.entries(customerData).find(([key]) => 
        phoneKeywords.some(k => key.toLowerCase().includes(k))
      );
      
      if (phoneEntry) {
        const [phoneKey, phoneValue] = phoneEntry;
        
        // Look for existing pending order with this phone
        const existingOrder = await Order.findOne({
          formId: formId,
          status: 'pending',
          $or: phoneKeywords.map(k => ({
             [`customerData.${k}`]: phoneValue
          })).concat([
             { [`customerData.${phoneKey}`]: phoneValue }
          ])
        });

        if (existingOrder) {
          return NextResponse.json({ 
            error: 'You already have a pending order. Please wait for it to be processed.' 
          }, { status: 400 });
        }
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
