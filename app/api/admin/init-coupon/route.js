import Coupon from '@/models/Coupon';
import connectDB from '@/lib/mongodb';

export async function GET(req) {
  try {
    // Security check - only allow in development or with secret
    const authHeader = req.headers.get('authorization');
    if (process.env.NODE_ENV === 'production' && authHeader !== `Bearer ${process.env.ADMIN_SECRET}`) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    // Check if coupon already exists
    const existing = await Coupon.findOne({ code: 'DDS935' });
    if (existing) {
      return Response.json({ 
        message: 'Coupon already exists',
        coupon: existing
      });
    }

    // Create the special promotional coupon
    const coupon = await Coupon.create({
      code: 'DDS935',
      discount: 299, // 499 - 200 = 299 discount (final price ৳200)
      maxUses: 20,
      usedCount: 0,
      isActive: true,
      expiresAt: null // Never expires
    });

    return Response.json({ 
      success: true,
      message: 'Special coupon DDS935 created successfully!',
      coupon: {
        code: coupon.code,
        discount: coupon.discount,
        maxUses: coupon.maxUses,
        finalPrice: 499 - coupon.discount
      }
    });

  } catch (error) {
    console.error('Initialize coupon error:', error);
    return Response.json({ error: 'Server error' }, { status: 500 });
  }
}
