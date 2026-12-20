import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import Customer from '@/models/Customer';
import {
  getCustomerInfo,
  normalizeEmail,
  normalizePhone,
  recordOrderCustomer
} from '@/lib/customer';
import Order from '@/models/Order';
import dbConnect from '@/lib/mongodb';
import { requireActiveAccount } from '@/lib/accountAccess';

export async function GET() {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const account = await requireActiveAccount(session.user.id);
    if (!account.active) {
      return NextResponse.json({ error: account.reason }, { status: 403 });
    }
    const ordersWithoutCustomer = await Order.find({
      userId: session.user.id,
      $or: [{ customerId: null }, { customerId: { $exists: false } }]
    }).sort({ createdAt: 1 });

    for (const order of ordersWithoutCustomer) {
      const customer = await recordOrderCustomer({
        Customer,
        userId: session.user.id,
        customerData: order.customerData
      });
      await Order.updateOne(
        { _id: order._id, $or: [{ customerId: null }, { customerId: { $exists: false } }] },
        { $set: { customerId: customer._id } }
      );
    }

    const customers = await Customer.find({ userId: session.user.id })
      .sort({ lastOrderAt: -1, createdAt: -1 })
      .lean();

    const orders = await Order.find({ userId: session.user.id })
      .select('customerId customerData totalAmount deliveryCharge createdAt')
      .lean();

    const metrics = new Map();
    const customersByPhone = new Map();
    const customersByEmail = new Map();

    for (const customer of customers) {
      const id = String(customer._id);
      metrics.set(id, { totalOrders: 0, totalSpent: 0, lastOrderAt: null });
      if (customer.normalizedPhone) {
        const ids = customersByPhone.get(customer.normalizedPhone) || [];
        ids.push(id);
        customersByPhone.set(customer.normalizedPhone, ids);
      }
      if (customer.normalizedEmail) {
        const ids = customersByEmail.get(customer.normalizedEmail) || [];
        ids.push(id);
        customersByEmail.set(customer.normalizedEmail, ids);
      }
    }

    for (const order of orders) {
      const matchedIds = new Set();
      const linkedId = String(order.customerId || '');
      if (metrics.has(linkedId)) matchedIds.add(linkedId);

      const info = getCustomerInfo(order.customerData);
      const phone = normalizePhone(info.phone);
      const email = normalizeEmail(info.email);
      (customersByPhone.get(phone) || []).forEach((id) => matchedIds.add(id));
      (customersByEmail.get(email) || []).forEach((id) => matchedIds.add(id));

      const spent =
        Number(order.totalAmount || 0) + Number(order.deliveryCharge || 0);
      const createdAt = order.createdAt ? new Date(order.createdAt) : null;
      for (const id of matchedIds) {
        const customerMetrics = metrics.get(id);
        customerMetrics.totalOrders += 1;
        customerMetrics.totalSpent += spent;
        if (createdAt && (!customerMetrics.lastOrderAt || createdAt > customerMetrics.lastOrderAt)) {
          customerMetrics.lastOrderAt = createdAt;
        }
      }
    }

    const updates = customers.map((customer) => {
      const customerMetrics = metrics.get(String(customer._id));
      Object.assign(customer, customerMetrics);
      delete customer.totalProducts;

      return {
        updateOne: {
          filter: { _id: customer._id, userId: session.user.id },
          update: {
            $set: customerMetrics,
            $unset: { totalProducts: 1 }
          }
        }
      };
    });

    if (updates.length) await Customer.bulkWrite(updates);
    customers.sort(
      (a, b) => new Date(b.lastOrderAt || 0) - new Date(a.lastOrderAt || 0)
    );

    return NextResponse.json({ customers });
  } catch (error) {
    console.error('Get customers error:', error);
    return NextResponse.json({ error: 'Failed to fetch customers' }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const account = await requireActiveAccount(session.user.id);
    if (!account.active) {
      return NextResponse.json({ error: account.reason }, { status: 403 });
    }

    const body = await req.json();
    const name = String(body.name || '').trim();
    const phone = String(body.phone || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const address = String(body.address || '').trim();

    if (!name || (!phone && !email)) {
      return NextResponse.json(
        { error: 'Name and at least one of phone or email are required' },
        { status: 400 }
      );
    }

    await dbConnect();
    const normalizedPhone = normalizePhone(phone);
    const normalizedEmail = normalizeEmail(email);
    const duplicateMatch = [];
    if (normalizedPhone) duplicateMatch.push({ normalizedPhone });
    if (normalizedEmail) duplicateMatch.push({ normalizedEmail });

    const duplicate = await Customer.findOne({
      userId: session.user.id,
      $or: duplicateMatch
    });
    if (duplicate) {
      return NextResponse.json(
        { error: 'A customer with this phone or email already exists' },
        { status: 409 }
      );
    }

    const customer = await Customer.create({
      userId: session.user.id,
      name,
      phone,
      email,
      address,
      normalizedPhone,
      normalizedEmail,
      details: { Name: name, Phone: phone, Email: email, Address: address }
    });

    return NextResponse.json({ customer }, { status: 201 });
  } catch (error) {
    console.error('Create customer error:', error);
    return NextResponse.json({ error: 'Failed to create customer' }, { status: 500 });
  }
}
