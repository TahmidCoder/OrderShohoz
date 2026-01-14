import { NextResponse } from 'next/server';
import { auth } from '@/app/api/auth/[...nextauth]/route';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';

export async function PUT(req) {
  try {
    const session = await auth();
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.user.plan !== 'pro') {
      return NextResponse.json({ error: 'Branding is a Pro feature' }, { status: 403 });
    }

    const { businessName, logo, primaryColor } = await req.json();

    await dbConnect();
    
    const user = await User.findByIdAndUpdate(
      session.user.id,
      { 
        branding: { businessName, logo, primaryColor } 
      },
      { new: true }
    );

    return NextResponse.json({ 
      message: 'Branding updated',
      branding: user.branding 
    });
  } catch (error) {
    console.error('Branding update error:', error);
    return NextResponse.json({ error: 'Failed to update branding' }, { status: 500 });
  }
}
