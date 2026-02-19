"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { ChevronDown, Calendar } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { useSelectedDataView } from "../../lib/dataViewContext";

interface DeviceSlice { name: string; value: number; color: string }
interface DeviceData { clicks: DeviceSlice[]; cost: DeviceSlice[]; conversions: DeviceSlice[] }

export default function DevicesPage() {
  const { setSelectedDataView } = useSelectedDataView();
  const router = useRouter();

  const [deviceData, setDeviceData] = useState<DeviceData>({ clicks: [], cost: [], conversions: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [dataMenuOpen, setDataMenuOpen] = useState(false);
  const [dateMenuOpen, setDateMenuOpen] = useState(false);
  const dataMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSelectedDataView("devices");
  }, [setSelectedDataView]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const res = await fetch('/api/device-breakdown');
        if (!res.ok) throw new Error('Failed to fetch device data');
        const data = await res.json();
        setDeviceData(data);
        setError(null);
      } catch (e) {
        setError('Failed to load device data');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    if (!dataMenuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (!dataMenuRef.current) return;
      const target = e.target as Node;
      if (!dataMenuRef.current.contains(target)) setDataMenuOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [dataMenuOpen]);

  const totals = useMemo(() => {
    const sum = (arr: DeviceSlice[]) => arr.reduce((s, x) => s + (Number.isFinite(x.value) ? x.value : 0), 0);
    return {
      clicks: sum(deviceData.clicks),
      cost: sum(deviceData.cost),
      conversions: sum(deviceData.conversions),
    };
  }, [deviceData]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#2A2A2A] to-[#0E0D0D] text-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p>Loading devices...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#2A2A2A] to-[#0E0D0D] text-white flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 mb-4">{error}</p>
          <button onClick={() => router.refresh()} className="px-4 py-2 bg-blue-600 rounded hover:bg-blue-700">Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#2A2A2A] to-[#0E0D0D] text-white">
      <header className="px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Image src="/ads.png" alt="ads" width={40} height={40} />
            <h1 className="text-xl font-semibold">Google Ads</h1>
          </div>

          <div className="flex-1 flex justify-center">
            <div className="flex items-center space-x-4 relative">
              <div className="relative" ref={dataMenuRef}>
                <button onClick={() => setDataMenuOpen(o => !o)} className="flex items-center space-x-2 border border-gray-700 px-3 py-2 rounded hover:bg-gray-800/40">
                  <span className="text-sm">Default Data</span>
                  <ChevronDown className="w-4 h-4" />
                </button>
                <div className={`absolute z-10 mt-2 w-44 bg-[#1F2937] border border-gray-700 rounded shadow-lg origin-top transition-all duration-150 ${dataMenuOpen ? "opacity-100 scale-100" : "opacity-0 scale-95 pointer-events-none"}`}>
                  {[
                    { label: "All Data", value: "all", href: "/" },
                    { label: "Campaign Data", value: "campaigns", href: "/campaigns" },
                  ].map(({ label, value, href }) => (
                    <Link
                      key={value}
                      href={href}
                      className="block w-full text-left px-3 py-2 text-sm hover:bg-gray-700/40"
                      onClick={() => {
                        setSelectedDataView(value as any);
                        setDataMenuOpen(false);
                      }}
                    >
                      {label}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="relative">

                {dateMenuOpen && (
                  <div className="absolute right-0 z-50 mt-2 w-[360px] md:w-[420px] bg-[#1F2937] border border-gray-700 rounded shadow-xl p-3 overflow-visible">
                    <div className="text-xs text-gray-400">Date picker not implemented on this page</div>
                    <div className="flex items-center justify-end gap-2 mt-3">
                      <button className="px-3 py-1 text-sm rounded border border-gray-700 hover:bg-gray-700/40" onClick={() => setDateMenuOpen(false)}>Close</button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 -mx-6">
          <div className="bg-[#4f72e3] text-white text-sm font-medium px-6 py-2">Device Breakdown</div>
        </div>
      </header>

      <main className="p-6 space-y-8">
        {/* Metric cards */}
        <section>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-gray-700/60 rounded p-4">
              <div className="text-xs text-gray-300">Total Clicks</div>
              <div className="text-2xl font-bold">{totals.clicks}</div>
            </div>
            <div className="bg-gray-700/60 rounded p-4">
              <div className="text-xs text-gray-300">Total Cost</div>
              <div className="text-2xl font-bold">{totals.cost}</div>
            </div>
            <div className="bg-gray-700/60 rounded p-4">
              <div className="text-xs text-gray-300">Total Conversions</div>
              <div className="text-2xl font-bold">{totals.conversions}</div>
            </div>
          </div>
        </section>

        {/* Charts */}
        <section>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <h4 className="text-xs font-medium mb-2">Clicks</h4>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={deviceData.clicks} cx="50%" cy="50%" innerRadius={30} outerRadius={55} dataKey="value" labelLine={false} label={(entry) => `${entry.value}%`}>
                    {deviceData.clicks.map((entry, index) => (
                      <Cell key={`c-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="text-center">
              <h4 className="text-xs font-medium mb-2">Cost</h4>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={deviceData.cost} cx="50%" cy="50%" innerRadius={30} outerRadius={55} dataKey="value" labelLine={false} label={(entry) => `${entry.value}%`}>
                    {deviceData.cost.map((entry, index) => (
                      <Cell key={`co-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="text-center">
              <h4 className="text-xs font-medium mb-2">Conversions</h4>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={deviceData.conversions} cx="50%" cy="50%" innerRadius={30} outerRadius={55} dataKey="value" labelLine={false} label={(entry) => `${entry.value}%`}>
                    {deviceData.conversions.map((entry, index) => (
                      <Cell key={`cv-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        {/* Notes */}
        <section>
          <div className="bg-gray-700/40 rounded p-4">
            <h4 className="text-sm font-semibold mb-2">Notes</h4>
            <p className="text-xs text-gray-300">Switch views using the dropdown above. This page focuses on device-level insights and mirrors the dashboard style.</p>
          </div>
        </section>
      </main>
    </div>
  );
}


