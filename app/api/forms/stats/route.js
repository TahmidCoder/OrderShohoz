import dbConnect from '@/lib/mongodb';
import Form from '@/models/Form';
import FormStat from '@/models/FormStat';
import { NextResponse } from 'next/server';

export async function POST(req) {
  try {
    await dbConnect();
    const { formId, type } = await req.json();

    if (!formId) return NextResponse.json({ error: 'Form ID required' }, { status: 400 });

    const today = new Date().toISOString().split('T')[0];

    // Global counters on Form document
    const update = {};
    if (type === 'view') update.$inc = { views: 1 };
    if (type === 'uniqueView') update.$inc = { uniqueViews: 1, views: 1 };
    if (type === 'click') update.$inc = { clicks: 1 };

    await Form.findByIdAndUpdate(formId, update);

    // Daily counters on FormStat model
    const dailyUpdate = {};
    if (type === 'view') dailyUpdate.$inc = { views: 1 };
    if (type === 'uniqueView') dailyUpdate.$inc = { uniqueViews: 1, views: 1 };
    if (type === 'click') dailyUpdate.$inc = { clicks: 1 };

    if (Object.keys(dailyUpdate).length > 0) {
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
