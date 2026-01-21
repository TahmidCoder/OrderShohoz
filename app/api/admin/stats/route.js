import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import Form from '@/models/Form';
import Order from '@/models/Order';
import { getMaxOrders, getMaxForms } from '@/lib/planRestrictions';

export async function GET(req) {
  try {
     // Security check
     if (process.env.NODE_ENV === 'production') {
        const authHeader = req.headers.get('authorization');
        if (authHeader !== `Bearer ${process.env.ADMIN_SECRET}`) {
             return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
     }

     await connectDB();

     // 1. Fetch Users
     const users = await User.find().select('-password').lean();

     // 2. Get order counts per user
     const ordersByUser = await Order.aggregate([
        { $group: { _id: "$userId", totalOrders: { $sum: 1 } } }
     ]);

     const ordersMap = {};
     ordersByUser.forEach(item => {
         ordersMap[item._id.toString()] = item.totalOrders;
     });

     // 3. Get forms with order counts
     const formsWithOrders = await Form.aggregate([
        {
          $lookup: {
            from: 'orders',
            localField: '_id',
            foreignField: 'formId',
            as: 'orders'
          }
        },
        {
          $project: {
            userId: 1,
            title: 1,
            views: 1,
            orderCount: { $size: '$orders' }
          }
        }
     ]);

     // Group forms by user
     const formsByUser = {};
     formsWithOrders.forEach(form => {
         const userId = form.userId.toString();
         if (!formsByUser[userId]) {
             formsByUser[userId] = [];
         }
         formsByUser[userId].push({
             id: form._id,
             title: form.title,
             views: form.views || 0,
             orders: form.orderCount
         });
     });

     // 4. Enrich Users with plan restrictions
     const enrichedUsers = users.map(user => {
         const userForms = formsByUser[user._id.toString()] || [];
         const totalOrders = ordersMap[user._id.toString()] || 0;
         
         return {
             _id: user._id,
             name: user.name,
             email: user.email,
             plan: user.plan,
             createdAt: user.createdAt,
             formCount: userForms.length,
             forms: userForms,
             totalOrders: totalOrders,
             maxForms: getMaxForms(user.plan),
             maxOrders: getMaxOrders(user.plan),
             couponUsed: user.couponUsed
         };
     });

     // 5. Popular Forms (Most Orders)
     const popularForms = await Order.aggregate([
        { $group: { _id: "$formId", orderCount: { $sum: 1 } } },
        { $sort: { orderCount: -1 } },
        { $limit: 10 },
        { $lookup: { from: "forms", localField: "_id", foreignField: "_id", as: "form" } },
        { $unwind: "$form" },
        { $lookup: { from: "users", localField: "form.userId", foreignField: "_id", as: "owner" } },
        { $unwind: { path: "$owner", preserveNullAndEmptyArrays: true } },
        { $project: { 
            title: "$form.title", 
            orderCount: 1, 
            views: "$form.views", 
            ownerName: "$owner.name" 
        }}
     ]);

     // 6. Get total counts
     const totalOrders = await Order.countDocuments();
     const totalForms = await Form.countDocuments();

     return NextResponse.json({
        totalUsers: users.length,
        totalOrders,
        totalForms,
        users: enrichedUsers,
        popularForms
     });

  } catch (error) {
     console.error("Admin Stats Error:", error);
     return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
