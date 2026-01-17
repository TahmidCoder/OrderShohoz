import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';

export async function GET() {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();
    const user = await User.findById(session.user.id).select('-password');
    
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json({ user });
  } catch (error) {
    console.error('Profile fetch error:', error);
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 });
  }
}

export async function PUT(req) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { name, shopName, lowStockThreshold } = await req.json();

    if (!name || !shopName) {
      return NextResponse.json({ error: 'Name and Shop Name are required' }, { status: 400 });
    }

    // Validate shopName format
    const shopNameRegex = /^[a-zA-Z0-9-]+$/;
    if (!shopNameRegex.test(shopName)) {
      return NextResponse.json(
        { error: 'Shop name can only contain letters, numbers, and hyphens' },
        { status: 400 }
      );
    }

    await dbConnect();

    // Check if shopName is taken by someone else
    const existingShop = await User.findOne({ 
      shopName: shopName.toLowerCase(), 
      _id: { $ne: session.user.id } 
    });
    
    if (existingShop) {
      return NextResponse.json({ error: 'Shop name already taken' }, { status: 400 });
    }

    const updateData = { name, shopName: shopName.toLowerCase() };
    if (lowStockThreshold !== undefined) updateData.lowStockThreshold = Number(lowStockThreshold);

    const user = await User.findByIdAndUpdate(
      session.user.id,
      updateData,
      { new: true }
    );

    return NextResponse.json({ 
      message: 'Profile updated successfully',
      user: {
        name: user.name,
        shopName: user.shopName,
        plan: user.plan,
        email: user.email,
        id: user._id,
        lowStockThreshold: user.lowStockThreshold
      }
    });
  } catch (error) {
    console.error('Profile update error:', error);
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 });
  }
}
