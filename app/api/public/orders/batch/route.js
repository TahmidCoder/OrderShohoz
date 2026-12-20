import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Order from '@/models/Order';
import Form from '@/models/Form'; 
import { verifyOrderCapability } from '@/lib/orderCapability';

export async function POST(req) {
  try {
    const { capabilities } = await req.json();

    if (!Array.isArray(capabilities) || capabilities.length === 0) {
      return NextResponse.json({ orders: [] });
    }
    const authorized = capabilities
      .filter((item) => item && verifyOrderCapability(item.orderId, item.capability))
      .map((item) => item.orderId);
    if (authorized.length === 0) return NextResponse.json({ orders: [] });

    await dbConnect();

    // Fetch orders matching the IDs
    const orders = await Order.find({ _id: { $in: authorized } })
      .select('customerData status totalAmount deliveryCharge paymentMethod createdAt formId')
      .populate('formId', 'title productName')
      .sort({ createdAt: -1 });

    return NextResponse.json({ orders });
  } catch (error) {
    console.error('Batch order fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 });
  }
}
