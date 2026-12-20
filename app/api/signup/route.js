import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import { z } from 'zod';
import { rateLimit } from '@/lib/rateLimit';
import { sanitizeMongoInput } from '@/lib/mongoSanitize';

const signupSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(254),
  password: z.string().min(6).max(128),
  shopName: z.string().regex(/^[a-zA-Z0-9-]+$/).max(60),
});

export async function POST(req) {
  const limit = rateLimit(req, { keyPrefix: 'signup', limit: 5, windowMs: 15 * 60 * 1000 });
  if (!limit.allowed) return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  try {
    const parsed = signupSchema.safeParse(sanitizeMongoInput(await req.json()));
    if (!parsed.success) return NextResponse.json({ error: 'Invalid signup data' }, { status: 400 });
    const { name, email, password, shopName } = parsed.data;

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
