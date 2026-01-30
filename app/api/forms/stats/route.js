import dbConnect from '@/lib/mongodb';
import Form from '@/models/Form';
import FormStat from '@/models/FormStat';
import { NextResponse } from 'next/server';

export async function POST(req) {
  try {
    await dbConnect();
    const { formId, type, visitorId } = await req.json();
    if (!formId) return NextResponse.json({ error: 'Form ID required' }, { status: 400 });

    const today = new Date().toISOString().split('T')[0];
    
    // Default increments
    const formUpdate = { $inc: {} };
    const dailyUpdate = { $inc: {} };

    if (type === 'view') {
      formUpdate.$inc.views = 1;
      dailyUpdate.$inc.views = 1;
    } else if (type === 'click') {
      formUpdate.$inc.clicks = 1;
      dailyUpdate.$inc.clicks = 1;
    }

    // Apply updates if any increments were set
    if (formUpdate.$inc && Object.keys(formUpdate.$inc).length > 0) {
      await Form.findByIdAndUpdate(formId, formUpdate);
    }

    if (Object.keys(dailyUpdate.$inc).length > 0) {
      await FormStat.findOneAndUpdate(
        { formId, date: today },
        dailyUpdate,
        { upsert: true, new: true }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Stats error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
