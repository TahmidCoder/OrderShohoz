import { auth } from '@/lib/auth';
import Coupon from '@/models/Coupon';
import connectDB from '@/lib/mongodb';

export async function POST(req) {
  try {
    const session = await auth();
    if (!session) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();
    const { code } = await req.json();

    if (!code || !code.trim()) {
      return Response.json({ 
        valid: false, 
        message: 'Please enter a coupon code' 
      });
    }

    // Simply accept any coupon code - admin will validate during approval
    // No validation or price calculation needed at this stage
    return Response.json({
      valid: true,
      message: 'Coupon code will be reviewed by admin',
      code: code.toUpperCase().trim()
    });

  } catch (error) {
    console.error('Coupon validation error:', error);
    return Response.json({ error: 'Server error' }, { status: 500 });
  }
}
