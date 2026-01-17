import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import dbConnect from '@/lib/mongodb';
import Form from '@/models/Form';
import User from '@/models/User';


// GET - Fetch all forms for authenticated user
export async function GET(req) {
  try {
    const session = await auth();
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();
    
    const forms = await Form.find({ userId: session.user.id })
      .sort({ createdAt: -1 });

    return NextResponse.json({ forms }, { status: 200 });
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
    const { title, productName, productDescription, price, fields, deliveryCharges, images, settings } = body;

    if (!title || !fields || fields.length === 0) {
      return NextResponse.json(
        { error: 'Title and at least one field are required' },
        { status: 400 }
      );
    }

    await dbConnect();
    const user = await User.findById(session.user.id);

    // Check plan limits
    const userForms = await Form.countDocuments({ userId: session.user.id });
    
    if (user?.plan === 'free' && userForms >= 1) {
      return NextResponse.json(
        { error: 'Free plan limited to 1 form. Upgrade to Pro for unlimited forms.' },
        { status: 403 }
      );
    }

    // Check image limits
    if (images && images.length > 0) {
      if (user?.plan === 'free' && images.length > 1) {
        return NextResponse.json(
          { error: 'Free plan limited to 1 image. Upgrade to Pro for up to 10 images.' },
          { status: 403 }
        );
      }
      if (user?.plan === 'pro' && images.length > 10) {
        return NextResponse.json(
          { error: 'Maximum 10 images allowed' },
          { status: 400 }
        );
      }
    }

    const form = await Form.create({
      userId: session.user.id,
      title,
      productName,
      productDescription,
      price: Number(price) || 0,
      fields,
      deliveryCharges: deliveryCharges || { insideCity: 0, outsideCity: 0 },
      images: images || [],
      settings: {
        ...settings,
        initialStock: settings?.stockLimit || null
      }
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
