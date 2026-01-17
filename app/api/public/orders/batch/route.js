import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Order from '@/models/Order';
import Form from '@/models/Form'; 

export async function POST(req) {
  try {
    const { orderIds } = await req.json();

    if (!orderIds || !Array.isArray(orderIds) || orderIds.length === 0) {
      return NextResponse.json({ orders: [] });
    }

    await dbConnect();

    // Fetch orders matching the IDs
    const orders = await Order.find({ _id: { $in: orderIds } })
      .select('customerData status totalAmount deliveryCharge paymentMethod createdAt formId')
      .populate('formId', 'title productName')
      .sort({ createdAt: -1 });

    return NextResponse.json({ orders });
  } catch (error) {
    console.error('Batch order fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 });
  }
}
