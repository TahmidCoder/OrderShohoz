import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import Form from '@/models/Form';
import Order from '@/models/Order';
import FormStat from '@/models/FormStat';
import Notification from '@/models/Notification';

export async function DELETE(req) {
  try {
    const session = await auth();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;

    await dbConnect();

    // 1. Delete all FormStats related to the user's forms
    const userForms = await Form.find({ userId });
    const formIds = userForms.map(f => f._id);
    
    await FormStat.deleteMany({ formId: { $in: formIds } });

    // 2. Delete all Orders related to the user
    await Order.deleteMany({ userId });

    // 3. Delete all Notifications related to the user
    await Notification.deleteMany({ userId });

    // 4. Delete all Forms related to the user
    await Form.deleteMany({ userId });

    // 5. Finally, delete the User account
    await User.findByIdAndDelete(userId);

    return NextResponse.json({ message: 'Account and all associated data deleted successfully' }, { status: 200 });
  } catch (error) {
    console.error('Account deletion error:', error);
    return NextResponse.json({ error: 'Failed to delete account' }, { status: 500 });
  }
}
