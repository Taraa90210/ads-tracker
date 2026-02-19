import { createClient } from '@supabase/supabase-js';

// Supabase configuration
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const supabase = createClient(supabaseUrl, supabaseKey);

// Types for database rows
interface CampaignRow {
  id: number;
  campaign: string;
  ctr: number;
  cpc: number;
  costConv: number;
}

interface ChartDataRow {
  date: string;
  clicks: number;
  ctr: number;
  conversions: number;
  convRate: number;
  cost: number;
  cpc: number;
}

interface DeviceRow {
  device_type: string;
  clicks_percentage: number;
  cost_percentage: number;
  conversions_percentage: number;
}

interface KeyMetricRow {
  metric_name: string;
  metric_value: string;
  metric_category: string;
  trend_direction: string;
}

// Test database connection
export const testConnection = async () => {
  try {
    const { error } = await supabase.from('campaign').select('id').limit(1);
    if (error) throw error;
    console.log('Supabase connected successfully');
    return true;
  } catch (err) {
    console.error('Database connection error:', err);
    return false;
  }
};

// Campaign data queries
export const getCampaigns = async (): Promise<CampaignRow[]> => {
  try {
    const { data, error } = await supabase
      .from('campaign')
      .select('id, campaign_name, ctr, avg_cpc, cost_per_conversion')
      .order('ctr', { ascending: false });

    if (error) throw error;

    // Transform data to match expected format
    return data.map(row => ({
      id: row.id,
      campaign: row.campaign_name,
      ctr: row.ctr,
      cpc: row.avg_cpc,
      costConv: row.cost_per_conversion
    }));
  } catch (err) {
    console.error('Error fetching campaigns:', err);
    throw err;
  }
};

// Chart data queries
export const getChartData = async (): Promise<ChartDataRow[]> => {
  try {
    const { data, error } = await supabase
      .from('chart_data')
      .select('date, clicks, ctr, conversions, conv_rate, cost, cpc')
      .order('date', { ascending: true });

    if (error) throw error;

    // Transform data to match expected format
    return data.map(row => ({
      date: row.date,
      clicks: row.clicks,
      ctr: row.ctr,
      conversions: row.conversions,
      convRate: row.conv_rate,
      cost: row.cost,
      cpc: row.cpc
    }));
  } catch (err) {
    console.error('Error fetching chart data:', err);
    throw err;
  }
};

// Device breakdown queries
export const getDeviceBreakdown = async () => {
  try {
    const { data, error } = await supabase
      .from('device_breakdown')
      .select('device_type, clicks_percentage, cost_percentage, conversions_percentage');

    if (error) throw error;
    
    // Transform data to match the expected format
    const deviceData = {
      clicks: data.map((row: DeviceRow) => ({
        name: row.device_type,
        value: row.clicks_percentage,
        color: row.device_type === 'Desktop' ? '#3B82F6' : row.device_type === 'Mobile' ? '#F59E0B' : '#EF4444'
      })),
      cost: data.map((row: DeviceRow) => ({
        name: row.device_type,
        value: row.cost_percentage,
        color: row.device_type === 'Desktop' ? '#3B82F6' : row.device_type === 'Mobile' ? '#F59E0B' : '#EF4444'
      })),
      conversions: data.map((row: DeviceRow) => ({
        name: row.device_type,
        value: row.conversions_percentage,
        color: row.device_type === 'Desktop' ? '#3B82F6' : row.device_type === 'Mobile' ? '#F59E0B' : '#EF4444'
      }))
    };
    
    return deviceData;
  } catch (err) {
    console.error('Error fetching device breakdown:', err);
    throw err;
  }
};

// Key metrics queries
export const getKeyMetrics = async (): Promise<KeyMetricRow[]> => {
  try {
    const { data, error } = await supabase
      .from('key_metrics')
      .select('metric_name, metric_value, metric_category, trend_direction')
      .order('metric_category')
      .order('metric_name');

    if (error) throw error;
    return data;
  } catch (err) {
    console.error('Error fetching key metrics:', err);
    throw err;
  }
};

// Simple user auth fetch (validate against 'user' table)
type DbUserRow = { user: string; email: string; password: string };

export const getUserByCredentials = async (
  email: string,
  password: string
): Promise<{ nickname: string; email: string } | null> => {
  // Treat inputs as varchar semantics (trim + limit applied in API layer)
  const { data, error } = await supabase
    .from('user')
    .select('user, email, password')
    .eq('email', email)
    .eq('password', password)
    .limit(1)
    .maybeSingle<DbUserRow>();

  if (error) throw error;
  if (!data) return null;
  return {
    nickname: data.user,
    email: data.email,
  };
};
