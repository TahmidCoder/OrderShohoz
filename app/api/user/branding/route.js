import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';

export async function PUT(req) {
  try {
    const session = await auth();
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { businessName, logo, primaryColor } = await req.json();

    await dbConnect();
    const user = await User.findById(session.user.id);
    
    const trialActive = Boolean(
      user?.trialExpiresAt && new Date(user.trialExpiresAt).getTime() > Date.now()
    );
    const paidActive = Boolean(
      user?.plan === 'pro' &&
      user?.planExpiresAt &&
      new Date(user.planExpiresAt).getTime() > Date.now()
    );

    if (!trialActive && !paidActive) {
      return NextResponse.json({ error: 'Branding is a Pro feature' }, { status: 403 });
    }

    const updatedUser = await User.findByIdAndUpdate(
      session.user.id,
      { 
        branding: { businessName, logo, primaryColor } 
      },
      { new: true }
    );

    return NextResponse.json({ 
      message: 'Branding updated',
      branding: updatedUser.branding 
    });
  } catch (error) {
    console.error('Branding update error:', error);
    return NextResponse.json({ error: 'Failed to update branding' }, { status: 500 });
  }
}
