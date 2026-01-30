import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import UpgradeRequest from '@/models/UpgradeRequest';

export async function POST(req) {
  try {
    // Security check
    const adminPass = req.headers.get('x-admin-password');
    if (adminPass !== 'tahmid') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    // Aggregation to find all users with more than 1 request
    const duplicateUsers = await UpgradeRequest.aggregate([
      {
        $group: {
          _id: "$userId",
          count: { $sum: 1 },
          requestIds: { $push: "$_id" },
          latestDate: { $max: "$createdAt" }
        }
      },
      {
        $match: {
          count: { $gt: 1 }
        }
      }
    ]);

    let totalDeleted = 0;

    for (const item of duplicateUsers) {
      // Find the latest request ID for this user
      const latestRequest = await UpgradeRequest.findOne({ 
        userId: item._id 
      }).sort({ createdAt: -1 });

      if (latestRequest) {
        // Delete all OTHER requests for this user
        const result = await UpgradeRequest.deleteMany({
          userId: item._id,
          _id: { $ne: latestRequest._id }
        });
        totalDeleted += result.deletedCount;
      }
    }

    return NextResponse.json({ 
      success: true, 
      message: `Database optimized. Removed ${totalDeleted} redundant records.`,
      totalDeleted
    });

  } catch (error) {
    console.error('Maintenance error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
