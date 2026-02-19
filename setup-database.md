"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import Image from "next/image";
import { ChevronDown, Calendar } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSelectedDataView } from "../lib/dataViewContext";
import type { SelectedDataView } from "../lib/dataViewContext";
import { useRouter } from "next/navigation";

// Types for our data
interface Campaign {
  id: number;
  campaign: string;
  ctr: number;
  cpc: number;
  costConv: number;
}

interface ChartDataPoint {
  date: string;
  clicks: number;
  ctr: number;
  conversions: number;
  convRate: number;
  cost: number;
  cpc: number;
}

interface DeviceData {
  clicks: Array<{ name: string; value: number; color: string }>;
  cost: Array<{ name: string; value: number; color: string }>;
  conversions: Array<{ name: string; value: number; color: string }>;
}

interface KeyMetric {
  metric_name: string;
  metric_value: string;
  metric_category: string;
  trend_direction: string;
}

// Formatter untuk label tanggal di sumbu X: "DD Mon"
const formatXAxisTick = (value: string) => {
  const tryParse = (v: string) => {
    const d = new Date(v);
    return isNaN(d.getTime()) ? null : d;
  };
  const parsed = tryParse(value);
  if (!parsed) return value;
  const day = String(parsed.getDate()).padStart(2, "0");
  const mon = parsed.toLocaleString("en-US", { month: "short" });
  return `${day} ${mon}`;
};

export default function Dashboard() {
  const { selectedDataView, setSelectedDataView } = useSelectedDataView();
  const router = useRouter();
  // State for data
  const [campaignData, setCampaignData] = useState<Campaign[]>([]);
  const [allChartData, setAllChartData] = useState<ChartDataPoint[]>([]);
  const [deviceData, setDeviceData] = useState<DeviceData>({
    clicks: [],
    cost: [],
    conversions: []
  });
  const [keyMetrics, setKeyMetrics] = useState<KeyMetric[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Header controls state
  const [dataMenuOpen, setDataMenuOpen] = useState(false);
  const [dateMenuOpen, setDateMenuOpen] = useState(false);
  const [startDate, setStartDate] = useState<string | null>(null);
  const [endDate, setEndDate] = useState<string | null>(null);
  const dataMenuRef = useRef<HTMLDivElement | null>(null);

  // Close dropdown on outside click
  useEffect(() => {
    if (!dataMenuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (!dataMenuRef.current) return;
      const target = e.target as Node;
      if (!dataMenuRef.current.contains(target)) {
        setDataMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [dataMenuOpen]);

  // Derived: filtered chart data based on date preset
  const chartData = useMemo(() => {
    if (!startDate || !endDate) return allChartData;
    const start = new Date(startDate);
    const end = new Date(endDate);
    // normalize end to end-of-day
    end.setHours(23, 59, 59, 999);
    const parse = (d: string) => new Date(d);
    return allChartData.filter(d => {
      const dt = parse(d.date);
      return dt >= start && dt <= end;
    });
  }, [allChartData, startDate, endDate]);

  // Pagination Top Campaigns (5 baris per halaman)
  const [campaignPage, setCampaignPage] = useState(0);
  const campaignPageSize = 5;
  const visibleCampaigns = useMemo(() => {
    const start = campaignPage * campaignPageSize;
    const end = Math.min(start + campaignPageSize, campaignData.length);
    return campaignData.slice(start, end);
  }, [campaignData, campaignPage]);

  // Statistik untuk heatmap sel (min/max per metrik)
  const metricStats = useMemo(() => {
    if (campaignData.length === 0) {
      return {
        ctr: { min: 0, max: 1 },
        cpc: { min: 0, max: 1 },
        costConv: { min: 0, max: 1 },
      } as const;
    }
    const ctrValues = campaignData.map(c => c.ctr);
    const cpcValues = campaignData.map(c => c.cpc);
    const costValues = campaignData.map(c => c.costConv);
    const minmax = (arr: number[]) => ({ min: Math.min(...arr), max: Math.max(...arr) });
    return {
      ctr: minmax(ctrValues),
      cpc: minmax(cpcValues),
      costConv: minmax(costValues),
    } as const;
  }, [campaignData]);

  const heatBg = (value: number, min: number, max: number, rgb: [number, number, number]) => {
    const range = Math.max(0.0001, max - min);
    const t = Math.max(0, Math.min(1, (value - min) / range));
    const alpha = 0.2 + t * 0.6; // 0.2 .. 0.8
    const [r, g, b] = rgb;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  };

  // Fetch data from API
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Fetch all data in parallel
        const [campaignsRes, chartRes, deviceRes, metricsRes] = await Promise.all([
          fetch('/api/campaigns'),
          fetch('/api/chart-data'),
          fetch('/api/device-breakdown'),
          fetch('/api/key-metrics')
        ]);

        if (!campaignsRes.ok || !chartRes.ok || !deviceRes.ok || !metricsRes.ok) {
          throw new Error('Failed to fetch data');
        }

        const [campaigns, chart, device, metrics] = await Promise.all([
          campaignsRes.json(),
          chartRes.json(),
          deviceRes.json(),
          metricsRes.json()
        ]);

        setCampaignData(campaigns);
        setAllChartData(chart);
        setDeviceData(device);
        setKeyMetrics(metrics);
        setError(null);
      } catch (err) {
        console.error('Error fetching data:', err);
        setError('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Set default rentang tanggal: dari tanggal terlama hingga terbaru di dataset
  useEffect(() => {
    if (allChartData.length === 0) return;
    const parse = (d: string) => new Date(d);
    const sorted = [...allChartData].sort((a, b) => +parse(a.date) - +parse(b.date));
    const min = sorted[0].date;
    const max = sorted[sorted.length - 1].date;
    // Hanya set sekali (saat belum ada pilihan dari user)
    setStartDate(prev => prev ?? min);
    setEndDate(prev => prev ?? max);
  }, [allChartData]);

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#2A2A2A] to-[#0E0D0D] text-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p>Loading dashboard...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#2A2A2A] to-[#0E0D0D] text-white flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 mb-4">{error}</p>
          <button 
            onClick={() => window.location.reload()} 
            className="px-4 py-2 bg-blue-600 rounded hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#2A2A2A] to-[#0E0D0D] text-white">
      {/* Header */}
      <header className="px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center space-x-3">
            <Image src="/ads.png" alt="ads" width={40} height={40} />
            <h1 className="text-xl font-semibold">Google Ads</h1>
          </div>

          {/* Data Selector & Date Range di tengah */}
          <div className="flex-1 flex justify-center">
            <div className="flex items-center space-x-4 relative">
              {/* Data selector */}
              <div className="relative" ref={dataMenuRef}>
                <button
                  onClick={() => setDataMenuOpen(o => !o)}
                  className="flex items-center space-x-2 border border-gray-700 px-3 py-2 rounded hover:bg-gray-800/40"
                >
                  <span className="text-sm">Default Data</span>
                <ChevronDown className="w-4 h-4" />
                </button>
                {/* Animated dropdown */}
                <div className={`absolute z-10 mt-2 w-44 bg-[#1F2937] border border-gray-700 rounded shadow-lg origin-top transition-all duration-150 ${dataMenuOpen ? "opacity-100 scale-100" : "opacity-0 scale-95 pointer-events-none"}`}>
                  {[
                    { label: "All Data", value: "all", href: "/" },
                    { label: "Campaign Data", value: "campaigns", href: "/campaigns" },
                  ].map(({ label, value }) => (
                    <button
                      key={value}
                      onClick={() => {
                        const v = value as SelectedDataView;
                        setSelectedDataView(v);
                        // Navigate to page
                        if (v === "all") router.push("/");
                        if (v === "campaigns") router.push("/campaigns");
                        if (v === "devices") router.push("/devices");
                        setDataMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 text-sm hover:bg-gray-700/40"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Date range selector dengan kalender popover */}
              <div className="relative">
                <button
                  onClick={() => setDateMenuOpen(o => !o)}
                  className="flex items-center space-x-2 border border-gray-700 px-3 py-2 rounded hover:bg-gray-800/40"
                >
                <Calendar className="w-4 h-4" />
                  <span className="text-sm">
                    {startDate && endDate
                      ? `${new Date(startDate).toLocaleDateString()} - ${new Date(endDate).toLocaleDateString()}`
                      : "Select dates"}
                  </span>
                </button>
                {dateMenuOpen && (
                  <div className="absolute right-0 z-50 mt-2 w-[360px] md:w-[420px] bg-[#1F2937] border border-gray-700 rounded shadow-xl p-3 overflow-visible">
                    {/* Simple two-column calendar (left: start, right: end) */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <CalendarColumn
                        title="Start date"
                        value={startDate}
                        onChange={(v) => setStartDate(v)}
                      />
                      <CalendarColumn
                        title="End date"
                        value={endDate}
                        onChange={(v) => setEndDate(v)}
                      />
                    </div>
                    <div className="flex items-center justify-end gap-2 mt-3">
                      <button
                        className="px-3 py-1 text-sm rounded border border-gray-700 hover:bg-gray-700/40"
                        onClick={() => {
                          setDateMenuOpen(false);
                        }}
                      >
                        Cancel
                      </button>
                      <button
                        className="px-3 py-1 text-sm rounded bg-blue-600 hover:bg-blue-700"
                        onClick={() => setDateMenuOpen(false)}
                      >
                        Apply
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Section bar (full width) */}
        <div className="mt-4 -mx-6">
          <div className="bg-[#4f72e3] text-white text-sm font-medium px-6 py-2">
            Overview
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="p-6 space-y-8">
        {/* Key Metrics - card layout */}
        {(selectedDataView === "all" || selectedDataView === "campaigns") && (
        <section>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <h3 className="text-lg font-semibold mb-2">
                Click Through Rate & Impressions
              </h3>
              <p className="text-gray-400 text-sm mb-4">
                by Clicks, CTR, and Impressions
              </p>
              <div className="grid grid-cols-3 gap-3">
                {keyMetrics
                  .filter(metric => metric.metric_category === 'CTR_Impressions')
                  .map((metric, index) => (
                    <div key={index} className="bg-gray-700/60 rounded p-3">
                      <div className="text-xs text-gray-400">{metric.metric_name}</div>
                      <div className="text-2xl font-bold">{metric.metric_value}</div>
                  <div className="text-xs text-green-400 mt-1">↑ N/A</div>
                </div>
                  ))}
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-2">
                Conversion Rate & Cost
              </h3>
              <p className="text-gray-400 text-sm mb-4">
                by Conversions Rate and Cost / Conv.
              </p>
              <div className="grid grid-cols-3 gap-3">
                {keyMetrics
                  .filter(metric => metric.metric_category === 'Conversion_Cost')
                  .map((metric, index) => (
                    <div key={index} className="bg-gray-700/60 rounded p-3">
                      <div className="text-xs text-gray-400">{metric.metric_name}</div>
                      <div className="text-2xl font-bold">{metric.metric_value}</div>
                  <div className="text-xs text-green-400 mt-1">↑ N/A</div>
                </div>
                  ))}
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-2">Cost Per Click</h3>
              <p className="text-gray-400 text-sm mb-4">
                by Cost, CPC, and CPM
              </p>
              <div className="grid grid-cols-3 gap-3">
                {keyMetrics
                  .filter(metric => metric.metric_category === 'CPC')
                  .map((metric, index) => (
                    <div key={index} className="bg-gray-700/60 rounded p-3">
                      <div className="text-xs text-gray-400">{metric.metric_name}</div>
                      <div className="text-2xl font-bold">{metric.metric_value}</div>
                  <div className="text-xs text-green-400 mt-1">↑ N/A</div>
                </div>
                  ))}
              </div>
            </div>
          </div>
        </section>
        )}

        {/* Trend Charts */}
        {(selectedDataView === "all" || selectedDataView === "campaigns") && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Clicks - CTR Chart */}
          <div>
            <div className="flex item-center gap-2">
              <div className="h-3 w-3 bg-[#10B981] rounded-full"></div>
              <span className="text-sm font-semibold">Clicks</span>
              <div className="h-3 w-3 bg-[#3B82F6] rounded-full"></div>
              <span className="text-sm font-semibold">CTR</span>
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2D3748" />
                <XAxis dataKey="date" stroke="#9CA3AF" tickFormatter={formatXAxisTick} />
                <YAxis yAxisId="left" stroke="#9CA3AF" />
                <YAxis yAxisId="right" orientation="right" stroke="#9CA3AF" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1F2937",
                    border: "1px solid #374151",
                    borderRadius: "6px",
                    color: "#F9FAFB",
                  }}
                />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="clicks"
                  stroke="#10B981"
                  strokeWidth={2}
                  dot={{ fill: "#10B981", strokeWidth: 2, r: 4 }}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="ctr"
                  stroke="#3B82F6"
                  strokeWidth={2}
                  dot={{ fill: "#3B82F6", strokeWidth: 2, r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Conversions - Conv Rate Chart */}
          <div>
            <div className="flex item-center gap-2">
              <div className="h-3 w-3 bg-[#10B981] rounded-full"></div>
              <span className="text-sm font-semibold">Conv. Rate</span>
              <div className="h-3 w-3 bg-[#3B82F6] rounded-full"></div>
              <span className="text-sm font-semibold">Conversions</span>
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2D3748" />
                <XAxis dataKey="date" stroke="#9CA3AF" tickFormatter={formatXAxisTick} />
                <YAxis yAxisId="left" stroke="#9CA3AF" />
                <YAxis yAxisId="right" orientation="right" stroke="#9CA3AF" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1F2937",
                    border: "1px solid #374151",
                    borderRadius: "6px",
                    color: "#F9FAFB",
                  }}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="convRate"
                  stroke="#10B981"
                  strokeWidth={2}
                  dot={{ fill: "#10B981", strokeWidth: 2, r: 4 }}
                />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="conversions"
                  stroke="#3B82F6"
                  strokeWidth={2}
                  dot={{ fill: "#3B82F6", strokeWidth: 2, r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Cost - Avg CPC Chart */}
          <div>
            <div className="flex item-center gap-2">
              <div className="h-3 w-3 bg-[#10B981] rounded-full"></div>
              <span className="text-sm font-semibold">Costs</span>
              <div className="h-3 w-3 bg-[#3B82F6] rounded-full"></div>
              <span className="text-sm font-semibold">CPC</span>
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2D3748" />
                <XAxis dataKey="date" stroke="#9CA3AF" tickFormatter={formatXAxisTick} />
                <YAxis yAxisId="left" stroke="#9CA3AF" />
                <YAxis yAxisId="right" orientation="right" stroke="#9CA3AF" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1F2937",
                    border: "1px solid #374151",
                    borderRadius: "6px",
                    color: "#F9FAFB",
                  }}
                />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="cost"
                  stroke="#10B981"
                  strokeWidth={2}
                  dot={{ fill: "#10B981", strokeWidth: 2, r: 4 }}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="cpc"
                  stroke="#3B82F6"
                  strokeWidth={2}
                  dot={{ fill: "#3B82F6", strokeWidth: 2, r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        )}

        {/* Bottom Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Top Campaigns Table */}
          {(selectedDataView === "all" || selectedDataView === "campaigns") && (
          <div className="rounded-lg p-4">
            <h3 className="text-white text-sm font-semibold mb-1">
              Top Campaigns
            </h3>
            <p className="text-gray-400 text-xs mb-4">
              by CTR, Avg. CPC, and Cost / Conv.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-gray-800/30">
                  <tr className="border-b border-gray-600">
                    <th className="text-left py-3 pl-2 font-medium text-gray-300 text-xs w-8">
                      #
                    </th>
                    <th className="text-left py-3 font-medium text-gray-300 text-xs">
                      Campaign
                    </th>
                    <th className="text-right py-3 font-medium text-gray-300 text-xs">
                      CTR
                    </th>
                    <th className="text-right py-3 font-medium text-gray-300 text-xs">
                      Avg. CPC
                    </th>
                    <th className="text-right py-3 font-medium text-gray-300 text-xs pr-4">
                      Cost/conv.
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visibleCampaigns.map((campaign, index) => {
                    // Heat background handled by heatBg + metricStats

                    const rowNumber = campaignPage * campaignPageSize + index + 1;
                    return (
                      <tr
                        key={index}
                        className="border-b border-gray-700 hover:bg-gray-700/20"
                      >
                        <td className="py-3 pl-2 text-gray-400 text-xs w-8">
                          {rowNumber}.
                        </td>
                        <td className="py-3 text-gray-200 text-xs">
                        {campaign.campaign}
                      </td>
                        <td
                          className="py-3 text-right px-2 text-white font-medium"
                          style={{
                            backgroundColor: heatBg(
                              campaign.ctr,
                              metricStats.ctr.min,
                              metricStats.ctr.max,
                              [59, 130, 246]
                            ),
                          }}
                        >
                          {campaign.ctr.toFixed(2)}%
                        </td>
                        <td
                          className="py-3 text-right px-2 text-white font-medium"
                          style={{
                            backgroundColor: heatBg(
                              campaign.cpc,
                              metricStats.cpc.min,
                              metricStats.cpc.max,
                              [16, 185, 129]
                            ),
                          }}
                        >
                          ${campaign.cpc.toFixed(2)}
                        </td>
                        <td
                          className="py-3 text-right pr-4 pl-2 text-white font-medium"
                          style={{
                            backgroundColor: heatBg(
                              campaign.costConv,
                              metricStats.costConv.min,
                              metricStats.costConv.max,
                              [245, 158, 11]
                            ),
                          }}
                        >
                          {campaign.costConv === 0 ? "$0" : `$${campaign.costConv.toFixed(2)}`}
                        </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-center mt-4 text-xs text-gray-400">
              <div className="flex items-center space-x-3">
                <button
                  className="p-1 hover:bg-gray-600 rounded-sm transition-colors disabled:opacity-40"
                  disabled={campaignPage === 0}
                  onClick={() => setCampaignPage(p => Math.max(0, p - 1))}
                >
                  <svg
                    className="w-3 h-3"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15 19l-7-7 7-7"
                    />
                  </svg>
                </button>
                <span className="text-gray-300">
                  {(() => {
                    const total = campaignData.length;
                    const start = total === 0 ? 0 : campaignPage * campaignPageSize + 1;
                    const end = Math.min((campaignPage + 1) * campaignPageSize, total);
                    return `${start} - ${end} / ${total}`;
                  })()}
                </span>
                <button
                  className="p-1 hover:bg-gray-600 rounded-sm transition-colors disabled:opacity-40"
                  disabled={(campaignPage + 1) * campaignPageSize >= campaignData.length}
                  onClick={() => setCampaignPage(p => ((p + 1) * campaignPageSize < campaignData.length ? p + 1 : p))}
                >
                  <svg
                    className="w-3 h-3"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </button>
              </div>
            </div>
          </div>
          )}

          {/* Device Breakdown */}
          {(selectedDataView === "all" || selectedDataView === "devices") && (
          <div>
            <h3 className="text-sm font-semibold mb-2">Device Breakdown</h3>
            <p className="text-gray-400 text-xs mb-3">
              by Clicks, Cost, and Conversions
            </p>
            <div className="grid grid-cols-3 gap-6">
              {/* Clicks Chart */}
              <div className="text-center">
                <h4 className="text-xs font-medium mb-2">Clicks</h4>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart margin={{ top: 8, right: 16, bottom: 8, left: 16 }}>
                    <Pie
                      data={deviceData.clicks}
                      cx="50%"
                      cy="50%"
                      innerRadius={30}
                      outerRadius={55}
                      dataKey="value"
                      labelLine={false}
                      label={(entry) => `${entry.value}%`}
                    >
                      {deviceData.clicks.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Cost Chart */}
              <div className="text-center">
                <h4 className="text-xs font-medium mb-2">Cost</h4>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart margin={{ top: 8, right: 16, bottom: 8, left: 16 }}>
                    <Pie
                      data={deviceData.cost}
                      cx="50%"
                      cy="50%"
                      innerRadius={30}
                      outerRadius={55}
                      dataKey="value"
                      labelLine={false}
                      label={(entry) => `${entry.value}%`}
                    >
                      {deviceData.cost.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Conversions Chart */}
              <div className="text-center">
                <h4 className="text-xs font-medium mb-2">Conversions</h4>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart margin={{ top: 8, right: 16, bottom: 8, left: 16 }}>
                    <Pie
                      data={deviceData.conversions}
                      cx="50%"
                      cy="50%"
                      innerRadius={30}
                      outerRadius={55}
                      dataKey="value"
                      labelLine={false}
                      label={(entry) => `${entry.value}%`}
                    >
                      {deviceData.conversions.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
          )}
        </div>
      </main>
    </div>
  );
}

// Komponen kecil untuk input tanggal dengan label (tanpa dependensi eksternal)
function CalendarColumn({
  title,
  value,
  onChange,
}: {
  title: string;
  value: string | null;
  onChange: (v: string | null) => void;
}) {
  return (
    <div className="flex flex-col">
      <label className="text-xs text-gray-400 mb-1">{title}</label>
      <input
        type="date"
        className="bg-transparent border border-gray-700 rounded px-2 py-1 text-sm focus:outline-none focus:border-gray-500 w-full min-w-[140px]"
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value || null)}
      />
    </div>
  );
}
