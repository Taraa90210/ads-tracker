import { NextResponse } from 'next/server';
import { getUserByCredentials } from '@/lib/db';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    let { email, password } = body || {};
    // Coerce and validate as varchar-like (string, max 255)
    email = typeof email === 'string' ? email.trim() : '';
    password = typeof password === 'string' ? password.trim() : '';
    // email tetap dibatasi 255; password bertipe text (tanpa batasan panjang)
    if (!email || !password || email.length > 255) {
      return NextResponse.json({ error: 'Missing credentials' }, { status: 400 });
    }
    const user = await getUserByCredentials(email, password);
    if (!user) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }
    return NextResponse.json({
      nickname: user.nickname,
      email: user.email,
    });
  } catch (err) {
    return NextResponse.json({ error: 'Login failed' }, { status: 500 });
  }
}


