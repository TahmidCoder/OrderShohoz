import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import dbConnect from '@/lib/mongodb';
import Order from '@/models/Order';
import Form from '@/models/Form';
import FormStat from '@/models/FormStat';
import User from '@/models/User';
import mongoose from 'mongoose';
import { canViewAnalytics, canViewCustomerInsights } from '@/lib/planRestrictions';

export async function GET(req) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();

    const { searchParams } = new URL(req.url);
    const formId = searchParams.get('formId');
    const { id: userIdStr } = session.user;

    // Get user to check plan
    const user = await User.findById(userIdStr);
    const userPlan = user?.plan || 'free';

    // Filter by userId - cast to ObjectId for aggregation
    const userId = new mongoose.Types.ObjectId(userIdStr);
    let query = { userId };
    
    if (formId && formId !== 'all' && mongoose.Types.ObjectId.isValid(formId)) {
      query.formId = new mongoose.Types.ObjectId(formId);
    }

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayStr = new Date().toISOString().split('T')[0];

    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    // Fetch basic stats
    const [
      totalOrders,
      pendingOrders,
      confirmedOrders,
      deliveredOrders,
      revenueResult,
      dailyOrders,
      todayOrders,
      todayRevenueResult,
      todayStatusCounts,
      recentOrders,
      monthlyOrders
    ] = await Promise.all([
      Order.countDocuments(query),
      Order.countDocuments({ ...query, status: 'pending' }),
      Order.countDocuments({ ...query, status: 'confirmed' }),
      Order.countDocuments({ ...query, status: 'delivered' }),
      Order.aggregate([
        { $match: { ...query, status: 'delivered' } },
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
            revenue: { 
              $sum: { 
                $cond: [
                  { $eq: ["$status", "delivered"] },
                  { $add: ["$totalAmount", "$deliveryCharge"] },
                  0
                ]
              }
            }
          }
        },
        { $sort: { _id: 1 } }
      ]),
      Order.countDocuments({ ...query, createdAt: { $gte: todayStart } }),
      Order.aggregate([
        { $match: { ...query, createdAt: { $gte: todayStart }, status: 'delivered' } },
        { $group: { _id: null, total: { $sum: "$totalAmount" }, delivery: { $sum: "$deliveryCharge" } } }
      ]),
      Order.aggregate([
          { $match: { ...query, createdAt: { $gte: todayStart } } },
          { $group: { _id: "$status", count: { $sum: 1 } } }
      ]),
      Order.find(query).sort({ createdAt: -1 }).limit(5).populate('formId', 'title'),
      Order.countDocuments({ ...query, createdAt: { $gte: monthStart } })
    ]);

    // Analytics data - ALWAYS TRACK, but only display if user has access
    let views = 0;
    let clicks = 0;
    let todayViews = 0;
    let todayClicks = 0;
    let stockInfo = null;

    if (formId && formId !== 'all') {
      const selectedFormDoc = await Form.findById(formId);
      views = selectedFormDoc?.views || 0;
      clicks = selectedFormDoc?.clicks || 0;
      
      const dailyStat = await FormStat.findOne({ formId, date: todayStr });
      todayViews = dailyStat?.views || 0;
      todayClicks = dailyStat?.clicks || 0;

      stockInfo = {
          initial: selectedFormDoc?.settings?.initialStock || selectedFormDoc?.settings?.stockLimit || 0,
          current: selectedFormDoc?.settings?.stockLimit || 0
      };
    } else {
      const allForms = await Form.find({ userId });
      views = allForms.reduce((sum, f) => sum + (f.views || 0), 0);
      clicks = allForms.reduce((sum, f) => sum + (f.clicks || 0), 0);

      const allDailyStats = await FormStat.find({ 
          formId: { $in: allForms.map(f => f._id) }, 
          date: todayStr 
      });
      todayViews = allDailyStats.reduce((sum, s) => sum + (s.views || 0), 0);
      todayClicks = allDailyStats.reduce((sum, s) => sum + (s.clicks || 0), 0);
    }

    // Calculate Conversion Rate
    const conversionRate = views > 0 ? ((totalOrders / views) * 100).toFixed(1) : 0;
    const todayConversionRate = todayViews > 0 ? ((todayOrders / todayViews) * 100).toFixed(1) : 0;

    // Calculate busiest day
    let busiestDay = { date: 'N/A', count: 0 };
    if (dailyOrders.length > 0) {
      const busiest = dailyOrders.reduce((prev, current) => (prev.count > current.count) ? prev : current);
      busiestDay = { date: busiest._id, count: busiest.count };
    }

    // Calculate unique customers (Pro feature)
    let uniqueCustomers = 0;
    const showCustomerInsights = canViewCustomerInsights(userPlan);
    
    if (showCustomerInsights) {
      const customerAggregation = await Order.aggregate([
        { $match: query },
        { 
          $group: { 
            _id: { 
              $toLower: { $ifNull: ["$customerData.email", "$customerData.phone"] }
            } 
          } 
        },
        { $count: "total" }
      ]);
      uniqueCustomers = customerAggregation[0]?.total || 0;
    }

    // Determine what to show based on plan
    const showAnalytics = canViewAnalytics(userPlan);

    const stats = {
      total: totalOrders,
      pending: pendingOrders,
      confirmed: confirmedOrders,
      delivered: deliveredOrders,
      revenue: (revenueResult[0]?.total || 0) + (revenueResult[0]?.delivery || 0),
      chartData: dailyOrders.map(d => ({ date: d._id, orders: d.count, revenue: d.revenue })),
      todaysStats: {
        orders: todayOrders,
        revenue: (todayRevenueResult[0]?.total || 0) + (todayRevenueResult[0]?.delivery || 0),
        views: showAnalytics ? todayViews : 0,
        conversionRate: showAnalytics ? parseFloat(todayConversionRate) : 0,
        clicks: showAnalytics ? todayClicks : 0
      },
      busiestDay,
      views: showAnalytics ? views : 0, // Hide if Free plan
      conversionRate: showAnalytics ? parseFloat(conversionRate) : 0,
      clicks: showAnalytics ? clicks : 0,
      uniqueCustomers: showCustomerInsights ? uniqueCustomers : null, // Pro only
      stockInfo,
      recentOrders,
      monthlyOrders,
      // Internal tracking (always available for backend)
      _internal: {
        actualViews: views,
        actualConversionRate: parseFloat(conversionRate),
        actualClicks: clicks,
        actualUniqueCustomers: uniqueCustomers
      }
    };

    return NextResponse.json(stats);
  } catch (error) {
    console.error('Analytics error:', error);
    return NextResponse.json({ error: 'Failed to fetch analytics' }, { status: 500 });
  }
}
