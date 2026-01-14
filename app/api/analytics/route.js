import { NextResponse } from 'next/server';
import { auth } from '@/app/api/auth/[...nextauth]/route';
import dbConnect from '@/lib/mongodb';
import Order from '@/models/Order';
import Form from '@/models/Form';

export async function GET(req) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();

    const { searchParams } = new URL(req.url);
    const formId = searchParams.get('formId');
    const userId = session.user.id;

    // Filter by userId
    let query = { userId };
    if (formId && formId !== 'all') {
      query.formId = formId;
    }

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    // Fetch basic stats
    const [
      totalOrders,
      pendingOrders,
      confirmedOrders,
      deliveredOrders,
      uniqueCustomers,
      revenueResult,
      dailyOrders,
      todayOrders,
      todayRevenueResult,
      todayCustomers
    ] = await Promise.all([
      Order.countDocuments(query),
      Order.countDocuments({ ...query, status: 'pending' }),
      Order.countDocuments({ ...query, status: 'confirmed' }),
      Order.countDocuments({ ...query, status: 'delivered' }),
      Order.distinct('customerData.phone', query).then(phones => phones.length),
      Order.aggregate([
        { $match: query },
        { $group: { _id: null, total: { $sum: "$totalAmount" }, delivery: { $sum: "$deliveryCharge" } } }
      ]),
      Order.aggregate([
        { 
          $match: { 
            ...query, 
            createdAt: { $gte: new Date(new Date().setDate(new Date().getDate() - 30)) } 
          } 
        },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            count: { $sum: 1 },
            revenue: { $sum: { $add: ["$totalAmount", "$deliveryCharge"] } }
          }
        },
        { $sort: { _id: 1 } }
      ]),
      Order.countDocuments({ ...query, createdAt: { $gte: todayStart } }),
      Order.aggregate([
        { $match: { ...query, createdAt: { $gte: todayStart } } },
        { $group: { _id: null, total: { $sum: "$totalAmount" }, delivery: { $sum: "$deliveryCharge" } } }
      ]),
      Order.distinct('customerData.phone', { ...query, createdAt: { $gte: todayStart } }).then(phones => phones.length)
    ]);

    // Calculate busiest day
    let busiestDay = { date: 'N/A', count: 0 };
    if (dailyOrders.length > 0) {
      const busiest = dailyOrders.reduce((prev, current) => (prev.count > current.count) ? prev : current);
      busiestDay = { date: busiest._id, count: busiest.count };
    }

    const stats = {
      total: totalOrders,
      pending: pendingOrders,
      confirmed: confirmedOrders,
      delivered: deliveredOrders,
      customers: uniqueCustomers,
      revenue: (revenueResult[0]?.total || 0) + (revenueResult[0]?.delivery || 0),
      chartData: dailyOrders.map(d => ({ date: d._id, orders: d.count, revenue: d.revenue })),
      todaysStats: {
        orders: todayOrders,
        revenue: (todayRevenueResult[0]?.total || 0) + (todayRevenueResult[0]?.delivery || 0),
        customers: todayCustomers
      },
      busiestDay
    };

    return NextResponse.json(stats);
  } catch (error) {
    console.error('Analytics error:', error);
    return NextResponse.json({ error: 'Failed to fetch analytics' }, { status: 500 });
  }
}
