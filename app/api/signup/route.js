import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';

export async function POST(req) {
  try {
    const { name, email, password, shopName } = await req.json();

    if (!name || !email || !password || !shopName) {
      return NextResponse.json(
        { error: 'All fields are required, including shop name' },
        { status: 400 }
      );
    }
    
    // Validate shopName format (no spaces, alphanumeric)
    const shopNameRegex = /^[a-zA-Z0-9-]+$/;
    if (!shopNameRegex.test(shopName)) {
      return NextResponse.json(
        { error: 'Shop name can only contain letters, numbers, and hyphens' },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: 'Please enter a valid email address' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters' },
        { status: 400 }
      );
    }

    await dbConnect();

    // Check for existing shopName or email
    const existingShop = await User.findOne({ shopName: shopName.toLowerCase() });
    if (existingShop) {
      return NextResponse.json(
        { error: 'Shop name already taken' },
        { status: 400 }
      );
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return NextResponse.json(
        { error: 'User already exists' },
        { status: 400 }
      );
    }

    const user = await User.create({
      name,
      email,
      password,
      shopName: shopName.toLowerCase()
    });

    return NextResponse.json(
      {
        message: 'User created successfully',
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          plan: user.plan
        }
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Signup error:', error);
    return NextResponse.json(
      { error: 'Something went wrong' },
      { status: 500 }
    );
  }
}
