import Coupon from '@/models/Coupon';
import connectDB from '@/lib/mongodb';

export async function GET() {
  try {
    await connectDB();
    
    const coupon = await Coupon.findOne({ code: 'DDS935' });
    
    if (!coupon) {
      return Response.json({ available: false });
    }

    const available = coupon.usedCount < coupon.maxUses && coupon.isActive;
    
    return Response.json({ 
      available,
      remaining: Math.max(0, coupon.maxUses - coupon.usedCount)
    });

  } catch (error) {
    return Response.json({ available: false });
  }
}
