import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Order from '@/models/Order';
import Form from '@/models/Form';
import { calculateOrderItemsTotal, getOrderQuantity } from '@/lib/orderPricing';
import { verifyOrderCapability } from '@/lib/orderCapability';

export async function POST(req) {
  try {
    const { orderId, customerData, paymentMethod, deliveryType, capability } = await req.json();

    if (!orderId || !verifyOrderCapability(orderId, capability) || !customerData || !paymentMethod) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    await dbConnect();

    // Find the existing order and populate form to re-calculate costs
    const order = await Order.findById(orderId).populate('formId');
    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    const form = order.formId;
    if (!form) {
      return NextResponse.json({ error: 'Associated form not found' }, { status: 404 });
    }

    // Validation: Only allow edits if status is pending or confirmed
    if (['delivered', 'cancelled'].includes(order.status)) {
       return NextResponse.json({ error: 'Cannot edit an order that is delivered or cancelled.' }, { status: 403 });
    }

    const quantity = getOrderQuantity(form, customerData);
    if (quantity === null) {
      return NextResponse.json({ error: 'Please enter a valid product quantity' }, { status: 400 });
    }

    // Recalculate financial details to prevent tampering
    const deliveryCharge = form.deliveryCharges?.[deliveryType] || 0; // deliveryType passed from client (insideCity/outsideCity)
    // Note: deliveryType isn't stored directly on Order usually, just the charge. 
    // We assume the charge passed in 'deliveryCharge' logic or re-derive it. 
    // Let's rely on the passed deliveryType to pick from form settings.
    
    // Update fields
    order.customerData = customerData;
    order.paymentMethod = paymentMethod;
    order.deliveryCharge = deliveryCharge;
    order.totalAmount = calculateOrderItemsTotal(form.price, quantity);
    order.quantity = quantity;
    
    order.isEdited = true;

    await order.save();

    return NextResponse.json({ 
        success: true, 
        message: 'Order updated successfully',
        order 
    });

  } catch (error) {
    console.error('Update order error:', error);
    return NextResponse.json({ error: 'Failed to update order' }, { status: 500 });
  }
}
