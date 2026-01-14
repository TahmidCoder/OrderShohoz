import { NextResponse } from 'next/server';
import { auth } from '@/app/api/auth/[...nextauth]/route';
import { checkAndHandleSubscription } from '@/lib/subscription';

export async function GET() {
  try {
    const session = await auth();
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const status = await checkAndHandleSubscription(session.user.id);
    return NextResponse.json(status);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to check subscription' }, { status: 500 });
  }
}
