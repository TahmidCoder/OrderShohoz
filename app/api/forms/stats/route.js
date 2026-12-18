import dbConnect from '@/lib/mongodb';
import Form from '@/models/Form';
import FormStat from '@/models/FormStat';
import { NextResponse } from 'next/server';

export async function POST(req) {
  try {
    await dbConnect();
    const { formId, visitorId } = await req.json();
    if (!formId) return NextResponse.json({ error: 'Form ID required' }, { status: 400 });
    if (!visitorId) return NextResponse.json({ error: 'Visitor ID required' }, { status: 400 });

    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const form = await Form.findById(formId).select('viewVisitors');
    if (!form) return NextResponse.json({ error: 'Form not found' }, { status: 404 });

    const visitor = (form.viewVisitors || []).find((item) => item.visitorId === visitorId);
    if (visitor && new Date(visitor.lastViewedAt) > cutoff) {
      return NextResponse.json({ success: true, counted: false });
    }

    if (visitor) {
      await Form.updateOne(
        { _id: formId, 'viewVisitors.visitorId': visitorId },
        {
          $set: { 'viewVisitors.$.lastViewedAt': new Date() },
          $inc: { views: 1 }
        }
      );
    } else {
      await Form.updateOne(
        { _id: formId },
        {
          $push: { viewVisitors: { visitorId, lastViewedAt: new Date() } },
          $inc: { views: 1 }
        }
      );
    }

    const today = new Date().toISOString().split('T')[0];
    await FormStat.findOneAndUpdate(
      { formId, date: today },
      { $inc: { views: 1 } },
      { upsert: true, new: true }
    );
    return NextResponse.json({ success: true, counted: true });
  } catch (error) {
    console.error('Stats error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
