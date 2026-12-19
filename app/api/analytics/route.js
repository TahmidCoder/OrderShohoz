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
    const now = Date.now();
    const trialActive = Boolean(user?.trialExpiresAt && new Date(user.trialExpiresAt).getTime() > now);
    const paidActive = user?.plan === 'pro' && user?.planExpiresAt && new Date(user.planExpiresAt).getTime() > now;
    if (!trialActive && !paidActive) {
      return NextResponse.json({ error: 'Subscription required' }, { status: 403 });
    }
    const userPlan = trialActive || paidActive ? 'pro' : 'free';

    // Filter by userId - cast to ObjectId for aggregation
    const userId = new mongoose.Types.ObjectId(userIdStr);
    let query = { userId };
    
    if (formId && formId !== 'all' && mongoose.Types.ObjectId.isValid(formId)) {
      query.formId = new mongoose.Types.ObjectId(formId);
    }

    const BANGLADESH_OFFSET_MS = 6 * 60 * 60 * 1000;
    const nowUtc = new Date();
    const bangladeshNow = new Date(nowUtc.getTime() + BANGLADESH_OFFSET_MS);
    const localDatePrefix = (date) =>
      `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
    const todayStr = localDatePrefix(bangladeshNow);
    const todayStart = new Date(
      Date.UTC(bangladeshNow.getUTCFullYear(), bangladeshNow.getUTCMonth(), bangladeshNow.getUTCDate()) -
        BANGLADESH_OFFSET_MS
    );
    const monthStart = new Date(
      Date.UTC(bangladeshNow.getUTCFullYear(), bangladeshNow.getUTCMonth(), 1) -
        BANGLADESH_OFFSET_MS
    );
    const chartStart = new Date(todayStart.getTime() - 29 * 24 * 60 * 60 * 1000);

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
      monthlyOrders,
      monthRevenueResult,
      cancelledOrders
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
            createdAt: { $gte: chartStart }
          } 
        },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "+06:00" } },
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
      Order.countDocuments({ ...query, createdAt: { $gte: monthStart } }),
      Order.aggregate([
        { $match: { ...query, createdAt: { $gte: monthStart }, status: 'delivered' } },
        { $group: { _id: null, total: { $sum: "$totalAmount" }, delivery: { $sum: "$deliveryCharge" } } }
      ]),
      Order.countDocuments({ ...query, status: 'cancelled', createdAt: { $gte: monthStart } })
    ]);

    // Analytics data - ALWAYS TRACK, but only display if user has access
    let views = 0;
    let todayViews = 0;
    let stockInfo = null;

    if (formId && formId !== 'all') {
      const selectedFormDoc = await Form.findById(formId);
      views = selectedFormDoc?.views || 0;
      
      const dailyStat = await FormStat.findOne({ formId, date: todayStr });
      todayViews = dailyStat?.views || 0;

      stockInfo = {
          initial: selectedFormDoc?.settings?.initialStock || selectedFormDoc?.settings?.stockLimit || 0,
          current: selectedFormDoc?.settings?.stockLimit || 0
      };
    } else {
      const allForms = await Form.find({ userId });
      views = allForms.reduce((sum, f) => sum + (f.views || 0), 0);

      const allDailyStats = await FormStat.find({ 
          formId: { $in: allForms.map(f => f._id) }, 
          date: todayStr 
      });
      todayViews = allDailyStats.reduce((sum, s) => sum + (s.views || 0), 0);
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
        views: todayViews,
        conversionRate: parseFloat(todayConversionRate),
      },
      busiestDay,
      views,
      conversionRate: parseFloat(conversionRate),
      uniqueCustomers: showCustomerInsights ? uniqueCustomers : null, // Pro only
      stockInfo,
      recentOrders,
      monthlyOrders,
      monthRevenue: (monthRevenueResult[0]?.total || 0) + (monthRevenueResult[0]?.delivery || 0),
      cancelledOrders,
      returnRate: monthlyOrders > 0 ? Number(((cancelledOrders / monthlyOrders) * 100).toFixed(1)) : 0,
      // Internal tracking (always available for backend)
      _internal: {
        actualViews: views,
        actualConversionRate: parseFloat(conversionRate),
        actualUniqueCustomers: uniqueCustomers
      }
    };

    return NextResponse.json(stats);
  } catch (error) {
    console.error('Analytics error:', error);
    return NextResponse.json({ error: 'Failed to fetch analytics' }, { status: 500 });
  }
}
