import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import dbConnect from '@/lib/mongodb';
import Order from '@/models/Order';
import Form from '@/models/Form';
import User from '@/models/User';
import mongoose from 'mongoose';

export async function GET(req) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();

    const { searchParams } = new URL(req.url);
    const formIdParam = searchParams.get('formId');
    const { id: userIdStr } = session.user;
    const userId = new mongoose.Types.ObjectId(userIdStr);

    // Subscription check
    const user = await User.findById(userId).select('trialExpiresAt plan planExpiresAt').lean();
    const now = Date.now();
    const trialActive = Boolean(user?.trialExpiresAt && new Date(user.trialExpiresAt).getTime() > now);
    const paidActive = user?.plan === 'pro' && user?.planExpiresAt && new Date(user.planExpiresAt).getTime() > now;
    if (!trialActive && !paidActive) {
      return NextResponse.json({ error: 'Subscription required' }, { status: 403 });
    }
    const userPlan = trialActive || paidActive ? 'pro' : 'free';

    let selectedFormId = null;
    if (formIdParam && formIdParam !== 'all') {
      if (!mongoose.Types.ObjectId.isValid(formIdParam)) {
        return NextResponse.json({ error: 'Form not found' }, { status: 404 });
      }
      selectedFormId = new mongoose.Types.ObjectId(formIdParam);
    }

    const query = { userId };
    if (selectedFormId) query.formId = selectedFormId;

    const BANGLADESH_OFFSET_MS = 6 * 60 * 60 * 1000;
    const bangladeshNow = new Date(Date.now() + BANGLADESH_OFFSET_MS);
    const todayStart = new Date(
      Date.UTC(bangladeshNow.getUTCFullYear(), bangladeshNow.getUTCMonth(), bangladeshNow.getUTCDate()) -
        BANGLADESH_OFFSET_MS
    );
    const monthStart = new Date(
      Date.UTC(bangladeshNow.getUTCFullYear(), bangladeshNow.getUTCMonth(), 1) -
        BANGLADESH_OFFSET_MS
    );
    const chartStart = new Date(todayStart.getTime() - 29 * 24 * 60 * 60 * 1000);
    const todayStr = [
      bangladeshNow.getUTCFullYear(),
      String(bangladeshNow.getUTCMonth() + 1).padStart(2, '0'),
      String(bangladeshNow.getUTCDate()).padStart(2, '0'),
    ].join('-');

    // One order aggregation replaces the individual counts/revenue queries.
    const [orderStats] = await Order.aggregate([
      { $match: query },
      {
        $facet: {
          summary: [{
            $group: {
              _id: null,
              total: { $sum: 1 },
              pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
              confirmed: { $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] } },
              delivered: { $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] } },
              revenue: {
                $sum: {
                  $cond: [
                    { $eq: ['$status', 'delivered'] },
                    { $add: [{ $ifNull: ['$totalAmount', 0] }, { $ifNull: ['$deliveryCharge', 0] }] },
                    0,
                  ],
                },
              },
              monthlyOrders: { $sum: { $cond: [{ $gte: ['$createdAt', monthStart] }, 1, 0] } },
              monthRevenue: {
                $sum: {
                  $cond: [
                    { $and: [{ $eq: ['$status', 'delivered'] }, { $gte: ['$createdAt', monthStart] }] },
                    { $add: [{ $ifNull: ['$totalAmount', 0] }, { $ifNull: ['$deliveryCharge', 0] }] },
                    0,
                  ],
                },
              },
              cancelledOrders: {
                $sum: { $cond: [{ $and: [{ $eq: ['$status', 'cancelled'] }, { $gte: ['$createdAt', monthStart] }] }, 1, 0] },
              },
            },
          }],
          today: [
            { $match: { createdAt: { $gte: todayStart } } },
            {
              $group: {
                _id: null,
                orders: { $sum: 1 },
                revenue: {
                  $sum: {
                    $cond: [
                      { $eq: ['$status', 'delivered'] },
                      { $add: [{ $ifNull: ['$totalAmount', 0] }, { $ifNull: ['$deliveryCharge', 0] }] },
                      0,
                    ],
                  },
                },
              },
            },
          ],
          daily: [
            { $match: { createdAt: { $gte: chartStart } } },
            {
              $group: {
                _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: '+06:00' } },
                count: { $sum: 1 },
                revenue: {
                  $sum: {
                    $cond: [
                      { $eq: ['$status', 'delivered'] },
                      { $add: [{ $ifNull: ['$totalAmount', 0] }, { $ifNull: ['$deliveryCharge', 0] }] },
                      0,
                    ],
                  },
                },
              },
            },
            { $sort: { _id: 1 } },
          ],
          customers: [
            { $group: { _id: { $toLower: { $ifNull: ['$customerData.email', '$customerData.phone'] } } } },
            { $match: { _id: { $ne: null } } },
            { $count: 'total' },
          ],
        },
      },
    ]);

    const formMatch = { userId };
    if (selectedFormId) formMatch._id = selectedFormId;
    const [formStats] = await Form.aggregate([
      { $match: formMatch },
      {
        $lookup: {
          from: 'formstats',
          let: { formId: '$_id' },
          pipeline: [
            { $match: { $expr: { $and: [{ $eq: ['$formId', '$$formId'] }, { $eq: ['$date', todayStr] }] } } },
            { $project: { views: 1, _id: 0 } },
          ],
          as: 'todayStats',
        },
      },
      {
        $project: {
          views: 1,
          todayViews: { $sum: '$todayStats.views' },
          settings: 1,
        },
      },
      {
        $group: {
          _id: null,
          views: { $sum: { $ifNull: ['$views', 0] } },
          todayViews: { $sum: { $ifNull: ['$todayViews', 0] } },
          firstSettings: { $first: '$settings' },
        },
      },
    ]);
    if (selectedFormId && !formStats) {
      return NextResponse.json({ error: 'Form not found' }, { status: 404 });
    }

    const recentOrders = await Order.find(query)
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('formId', 'title')
      .lean();

    const summary = orderStats?.summary?.[0] || {};
    const today = orderStats?.today?.[0] || {};
    const dailyOrders = orderStats?.daily || [];
    const totalOrders = summary.total || 0;
    const todayOrders = today.orders || 0;
    const views = formStats?.views || 0;
    const todayViews = formStats?.todayViews || 0;
    const monthlyOrders = summary.monthlyOrders || 0;
    const cancelledOrders = summary.cancelledOrders || 0;
    const busiestDay = dailyOrders.length
      ? dailyOrders.reduce((prev, current) => (prev.count > current.count ? prev : current))
      : { _id: 'N/A', count: 0 };

    const stockInfo = selectedFormId
      ? {
          initial: formStats?.firstSettings?.initialStock ?? formStats?.firstSettings?.stockLimit ?? 0,
          current: formStats?.firstSettings?.stockLimit ?? 0,
        }
      : null;

    const stats = {
      total: totalOrders,
      pending: summary.pending || 0,
      confirmed: summary.confirmed || 0,
      delivered: summary.delivered || 0,
      revenue: summary.revenue || 0,
      chartData: dailyOrders.map(d => ({ date: d._id, orders: d.count, revenue: d.revenue })),
      todaysStats: {
        orders: todayOrders,
        revenue: today.revenue || 0,
        views: todayViews,
        conversionRate: todayViews > 0 ? parseFloat(((todayOrders / todayViews) * 100).toFixed(1)) : 0,
      },
      busiestDay: { date: busiestDay._id, count: busiestDay.count },
      views,
      conversionRate: views > 0 ? parseFloat(((totalOrders / views) * 100).toFixed(1)) : 0,
      uniqueCustomers: userPlan === 'pro' ? (orderStats?.customers?.[0]?.total || 0) : null,
      stockInfo,
      recentOrders,
      monthlyOrders,
      monthRevenue: summary.monthRevenue || 0,
      cancelledOrders,
      returnRate: monthlyOrders > 0 ? Number(((cancelledOrders / monthlyOrders) * 100).toFixed(1)) : 0,
      _internal: {
        actualViews: views,
        actualConversionRate: views > 0 ? parseFloat(((totalOrders / views) * 100).toFixed(1)) : 0,
        actualUniqueCustomers: orderStats?.customers?.[0]?.total || 0,
      },
    };

    return NextResponse.json(stats);
  } catch (error) {
    console.error('Analytics error:', error);
    return NextResponse.json({ error: 'Failed to fetch analytics' }, { status: 500 });
  }
}
