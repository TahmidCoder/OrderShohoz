import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import dbConnect from '@/lib/mongodb';
import Customer from '@/models/Customer';
import { normalizeEmail, normalizePhone } from '@/lib/customer';

export async function PUT(req, { params }) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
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
    const customer = await Customer.findOne({ _id: id, userId: session.user.id });
    if (!customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    const normalizedPhone = normalizePhone(phone);
    const normalizedEmail = normalizeEmail(email);
    const duplicateMatch = [];
    if (normalizedPhone) duplicateMatch.push({ normalizedPhone });
    if (normalizedEmail) duplicateMatch.push({ normalizedEmail });

    const duplicate = await Customer.findOne({
      _id: { $ne: customer._id },
      userId: session.user.id,
      $or: duplicateMatch
    });
    if (duplicate) {
      return NextResponse.json(
        { error: 'A customer with this phone or email already exists' },
        { status: 409 }
      );
    }

    customer.name = name;
    customer.phone = phone;
    customer.email = email;
    customer.address = address;
    customer.normalizedPhone = normalizedPhone;
    customer.normalizedEmail = normalizedEmail;
    customer.details = { Name: name, Phone: phone, Email: email, Address: address };
    await customer.save();

    return NextResponse.json({ customer });
  } catch (error) {
    console.error('Update customer error:', error);
    return NextResponse.json({ error: 'Failed to update customer' }, { status: 500 });
  }
}

export async function DELETE(req, { params }) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    await dbConnect();
    const customer = await Customer.findOneAndDelete({
      _id: id,
      userId: session.user.id
    });
    if (!customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Customer deleted successfully' });
  } catch (error) {
    console.error('Delete customer error:', error);
    return NextResponse.json({ error: 'Failed to delete customer' }, { status: 500 });
  }
}
