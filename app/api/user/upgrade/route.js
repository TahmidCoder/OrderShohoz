import { NextResponse } from 'next/server';
import { auth } from '@/app/api/auth/[...nextauth]/route';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';

export async function POST(req) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { phone, trxId, refCode } = await req.json();

    if (!phone || !trxId) {
      return NextResponse.json({ error: 'Missing phone or TRX ID' }, { status: 400 });
    }

    await dbConnect();
    
    // Update user with payment info
    const user = await User.findByIdAndUpdate(
      session.user.id,
      { 
        paymentInfo: {
          phone,
          trxId,
          refCode: refCode || '',
          status: 'pending'
        }
      },
      { new: true }
    );

    return NextResponse.json({ 
      message: 'Upgrade request submitted',
      paymentInfo: user.paymentInfo 
    });
  } catch (error) {
    console.error('Upgrade error:', error);
    return NextResponse.json({ error: 'Failed to submit' }, { status: 500 });
  }
}
