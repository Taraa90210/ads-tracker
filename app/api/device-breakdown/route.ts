import { NextResponse } from 'next/server';
import { getDeviceBreakdown } from '@/lib/db';

export async function GET() {
  try {
    const deviceData = await getDeviceBreakdown();
    return NextResponse.json(deviceData);
  } catch (error) {
    console.error('Error fetching device breakdown:', error);
    return NextResponse.json(
      { error: 'Failed to fetch device breakdown' },
      { status: 500 }
    );
  }
}




