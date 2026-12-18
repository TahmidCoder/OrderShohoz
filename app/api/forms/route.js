import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import dbConnect from '@/lib/mongodb';
import Form from '@/models/Form';
import '@/models/Product';
import User from '@/models/User';
import { canCreateForm, getMaxForms } from '@/lib/planRestrictions';


// GET - Fetch all forms for authenticated user
export async function GET(req) {
  try {
    const session = await auth();
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();
    
    const Order = (await import('@/models/Order')).default;
    const forms = await Form.find({ userId: session.user.id })
      .populate('productId', 'name')
      .sort({ createdAt: -1 })
      .lean();

    const formIds = forms.map((form) => form._id);
    const orderCounts = formIds.length
      ? await Order.aggregate([
          { $match: { formId: { $in: formIds } } },
          { $group: { _id: "$formId", count: { $sum: 1 } } },
        ])
      : [];
    const orderCountByForm = new Map(
      orderCounts.map((item) => [String(item._id), item.count])
    );
    const formsWithOrderCount = forms.map((form) => ({
      ...form,
      productName: form.productId?.name || form.productName || 'Product unavailable',
      orderCount: orderCountByForm.get(String(form._id)) || 0,
      views: form.views || 0
    }));

    return NextResponse.json({ forms: formsWithOrderCount }, { status: 200 });
  } catch (error) {
    console.error('Get forms error:', error);
    return NextResponse.json({ error: 'Failed to fetch forms' }, { status: 500 });
  }
}

// POST - Create new form
export async function POST(req) {
  try {
    const session = await auth();
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { title, productId, fields, deliveryCharges, settings } = body;

    if (!title || !productId || !fields || fields.length === 0) {
      return NextResponse.json(
        { error: 'Title, product and at least one field are required' },
        { status: 400 }
      );
    }

    await dbConnect();
    const user = await User.findById(session.user.id);

    // Check plan limits
    const userForms = await Form.countDocuments({ userId: session.user.id });
    
    if (!canCreateForm(user?.plan, userForms)) {
      return NextResponse.json(
        { error: `Free plan limited to ${getMaxForms(user?.plan)} forms. Upgrade to Pro for unlimited forms.` },
        { status: 403 }
      );
    }

    const Product = (await import('@/models/Product')).default;
    const product = await Product.findOne({ _id: productId, userId: session.user.id });
    if (!product) {
      return NextResponse.json({ error: 'Selected product not found' }, { status: 404 });
    }

    const form = await Form.create({
      userId: session.user.id,
      title,
      productId: product._id,
      fields,
      deliveryCharges: deliveryCharges || { insideCity: 0, outsideCity: 0 },
      settings: settings || {}
    });

    return NextResponse.json({ 
      message: 'Form created successfully',
      form 
    }, { status: 201 });
  } catch (error) {
    console.error('Create form error:', error);
    return NextResponse.json({ error: 'Failed to create form' }, { status: 500 });
  }
}
