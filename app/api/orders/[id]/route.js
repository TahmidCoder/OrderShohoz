import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import dbConnect from '@/lib/mongodb';
import Order from '@/models/Order';

// PUT - Update order status
export async function PUT(req, { params }) {
  try {
    const { id } = await params;
    const session = await auth();
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { status } = body;

    if (!status || !['pending', 'confirmed', 'delivered', 'cancelled'].includes(status)) {
      return NextResponse.json(
        { error: 'Invalid status' },
        { status: 400 }
      );
    }

    await dbConnect();
    
    const order = await Order.findOne({ _id: id, userId: session.user.id });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    if (status === 'delivered' && !order.stockDeducted) {
      const Form = (await import('@/models/Form')).default;
      const Product = (await import('@/models/Product')).default;
      const form = await Form.findById(order.formId);
      if (form?.productId) {
        const quantity = Number(order.quantity) || 1;
        const product = await Product.findOne({ _id: form.productId, userId: session.user.id });
        if (product) {
          product.stock = Math.max(0, (Number(product.stock) || 0) - quantity);

          const customerData = order.customerData instanceof Map
            ? Object.fromEntries(order.customerData)
            : (order.customerData?.toObject?.() || order.customerData || {});
          const values = Object.values(customerData).map((value) => String(value).toLowerCase());

          for (const variant of product.variants || []) {
            if (values.includes(String(variant.value).toLowerCase())) {
              variant.stock = Math.max(
                0,
                (Number(variant.stock) || 0) - quantity,
              );
            }
          }
          await product.save();
        }
        order.stockDeducted = true;
      }
    }
    order.status = status;
    await order.save();

    return NextResponse.json({ 
      message: 'Order updated successfully',
      order 
    }, { status: 200 });
  } catch (error) {
    console.error('Update order error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update order' },
      { status: 500 },
    );
  }
}
