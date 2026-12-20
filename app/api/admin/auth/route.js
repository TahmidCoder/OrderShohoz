import { NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  isAdminRequest,
  verifyAdminPassword,
} from '@/lib/adminAuth';
import { rateLimit } from '@/lib/rateLimit';

export async function GET(req) {
  return isAdminRequest(req)
    ? NextResponse.json({ authenticated: true })
    : NextResponse.json({ authenticated: false }, { status: 401 });
}

export async function POST(req) {
  const limit = rateLimit(req, { keyPrefix: 'admin-auth', limit: 5, windowMs: 15 * 60 * 1000 });
  if (!limit.allowed) return NextResponse.json({ error: 'Too many attempts' }, { status: 429 });

  try {
    const { password } = await req.json();
    if (!verifyAdminPassword(password)) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }
    const response = NextResponse.json({ success: true });
    response.cookies.set(ADMIN_COOKIE_NAME, createAdminSessionToken(), {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      maxAge: 60 * 60 * 24,
    });
    return response;
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.set(ADMIN_COOKIE_NAME, '', { httpOnly: true, sameSite: 'strict', path: '/', maxAge: 0 });
  return response;
}
