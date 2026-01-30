import { auth } from '@/lib/auth';
import User from '@/models/User';
import UpgradeRequest from '@/models/UpgradeRequest';

import connectDB from '@/lib/mongodb';

export async function POST(req) {
  try {
    const session = await auth();
    if (!session) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();
    const { phone, trxId, refCode } = await req.json();

    const user = await User.findById(session.user.id);
    if (!user) {
      return Response.json({ error: 'User not found' }, { status: 404 });
    }

    // Check if user has any previously approved upgrade requests
    const approvedRequestCount = await UpgradeRequest.countDocuments({
      userId: user._id,
      status: 'approved'
    });

    const isFirstTime = approvedRequestCount === 0;
    const requiredAmount = isFirstTime ? 100 : 499;

    // Save/Update user's phone number
    user.bkashNumber = phone;
    await user.save();

    // Check if user already has a pending request
    const existingRequest = await UpgradeRequest.findOne({
      userId: user._id,
      status: 'pending'
    });

    if (existingRequest) {
      return Response.json({ 
        error: 'You already have a pending upgrade request. Please wait for admin approval.',
        pending: true
      }, { status: 400 });
    }

    // Create upgrade request
    const upgradeRequest = await UpgradeRequest.create({
      userId: user._id,
      phone,
      trxId,
      refCode,
      amount: requiredAmount,
      status: 'pending'
    });

    return Response.json({ 
      success: true,
      message: 'Upgrade request submitted successfully! Please wait for admin approval (usually within 24 hours).',
      requestId: upgradeRequest._id,
      pending: true,
      isFirstTime
    });

  } catch (error) {
    console.error('Upgrade request error:', error);
    return Response.json({ error: 'Server error' }, { status: 500 });
  }
}

// GET endpoint to check upgrade request status
export async function GET(req) {
  try {
    const session = await auth();
    if (!session) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    const request = await UpgradeRequest.findOne({
      userId: session.user.id
    }).sort({ createdAt: -1 });

    if (!request) {
      return Response.json({ hasRequest: false });
    }

    return Response.json({
      hasRequest: true,
      status: request.status,
      createdAt: request.createdAt,
      processedAt: request.processedAt,
      adminNote: request.adminNote
    });

  } catch (error) {
    console.error('Get upgrade status error:', error);
    return Response.json({ error: 'Server error' }, { status: 500 });
  }
}
