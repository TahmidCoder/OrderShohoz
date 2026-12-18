import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import dbConnect from '@/lib/mongodb';
import Form from '@/models/Form';

// GET - Fetch single form
export async function GET(req, { params }) {
  try {
    const { id } = await params;
    const session = await auth();
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();
    
    const form = await Form.findOne({ 
      _id: id,
      userId: session.user.id 
    });

    if (!form) {
      return NextResponse.json({ error: 'Form not found' }, { status: 404 });
    }

    return NextResponse.json({ form }, { status: 200 });
  } catch (error) {
    console.error('Get form error:', error);
    return NextResponse.json({ error: 'Failed to fetch form' }, { status: 500 });
  }
}

// PUT - Update form
export async function PUT(req, { params }) {
  try {
    const { id } = await params;
    const session = await auth();
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();

    await dbConnect();
    
    // Find form first to check initialStock
    const existingForm = await Form.findOne({ _id: id, userId: session.user.id });
    if (!existingForm) {
      return NextResponse.json({ error: 'Form not found' }, { status: 404 });
    }

    if (body.productId) {
      const Product = (await import('@/models/Product')).default;
      const product = await Product.findOne({ _id: body.productId, userId: session.user.id });
      if (!product) {
        return NextResponse.json({ error: 'Selected product not found' }, { status: 404 });
      }
      body.productName = product.name;
      body.productDescription = product.description;
      body.price = product.price;
      body.images = product.images || [];
    }

    // Set initialStock if not already set and stockLimit is provided
    if (body.settings && body.settings.stockLimit !== null && (existingForm.settings?.initialStock === null || existingForm.settings?.initialStock === undefined)) {
        body.settings.initialStock = body.settings.stockLimit;
    } else if (body.settings && existingForm.settings?.initialStock !== null) {
        // Preserve existing initialStock if it's already there
        body.settings.initialStock = existingForm.settings.initialStock;
    }

    const form = await Form.findByIdAndUpdate(
      id,
      body,
      { new: true, runValidators: true }
    );

    if (!form) {
      return NextResponse.json({ error: 'Form not found' }, { status: 404 });
    }

    return NextResponse.json({ 
      message: 'Form updated successfully',
      form 
    }, { status: 200 });
  } catch (error) {
    console.error('Update form error:', error);
    return NextResponse.json({ error: 'Failed to update form' }, { status: 500 });
  }
}

// DELETE - Delete form
export async function DELETE(req, { params }) {
  try {
    const { id } = await params;
    const session = await auth();
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();
    
    // Cascade delete related data
    const Order = (await import('@/models/Order')).default;
    const FormStat = (await import('@/models/FormStat')).default;
    
    await Order.deleteMany({ formId: id });
    await FormStat.deleteMany({ formId: id });

    const form = await Form.findOneAndDelete({ 
      _id: id,
      userId: session.user.id 
    });

    if (!form) {
      return NextResponse.json({ error: 'Form not found' }, { status: 404 });
    }

    return NextResponse.json({ 
      message: 'Form deleted successfully' 
    }, { status: 200 });
  } catch (error) {
    console.error('Delete form error:', error);
    return NextResponse.json({ error: 'Failed to delete form' }, { status: 500 });
  }
}
