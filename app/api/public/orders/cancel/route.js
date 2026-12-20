import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Order from '@/models/Order';
import { verifyOrderCapability } from '@/lib/orderCapability';

export async function POST(req) {
  try {
    const { orderId, capability } = await req.json();

    if (!orderId || !verifyOrderCapability(orderId, capability)) {
      return NextResponse.json({ error: 'Order ID is required' }, { status: 400 });
    }

    await dbConnect();

    // Find the order
    const order = await Order.findById(orderId);
    
    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Only allow cancellation if order is 'pending'
    if (order.status !== 'pending') {
      return NextResponse.json({ 
        error: `Cannot cancel an order that is already ${order.status}.` 
      }, { status: 403 });
    }

    // Update status to 'cancelled'
    order.status = 'cancelled';
    await order.save();

    return NextResponse.json({ 
      success: true, 
      message: 'Order cancelled successfully',
      order 
    });

  } catch (error) {
    console.error('Cancel order error:', error);
    return NextResponse.json({ error: 'Failed to cancel order' }, { status: 500 });
  }
}
