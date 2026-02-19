import { NextResponse } from 'next/server';
import { getKeyMetrics } from '@/lib/db';

export async function GET() {
  try {
    const keyMetrics = await getKeyMetrics();
    return NextResponse.json(keyMetrics);
  } catch (error) {
    console.error('Error fetching key metrics:', error);
    return NextResponse.json(
      { error: 'Failed to fetch key metrics' },
      { status: 500 }
    );
  }
}




