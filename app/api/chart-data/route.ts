import { NextResponse } from 'next/server';
import { getChartData } from '@/lib/db';

export async function GET() {
  try {
    const chartData = await getChartData();
    return NextResponse.json(chartData);
  } catch (error) {
    console.error('Error fetching chart data:', error);
    return NextResponse.json(
      { error: 'Failed to fetch chart data' },
      { status: 500 }
    );
  }
}




