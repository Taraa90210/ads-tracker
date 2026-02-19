"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { ChevronDown, Calendar } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useSelectedDataView } from "../../lib/dataViewContext";

interface Campaign {
  id: number;
  campaign: string;
  ctr: number;
  cpc: number;
  costConv: number;
}

export default function CampaignsPage() {
  const { setSelectedDataView } = useSelectedDataView();
  const router = useRouter();

  const [campaignData, setCampaignData] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [dataMenuOpen, setDataMenuOpen] = useState(false);
  const [dateMenuOpen, setDateMenuOpen] = useState(false);
  const dataMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSelectedDataView("campaigns");
  }, [setSelectedDataView]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const res = await fetch('/api/campaigns');
        if (!res.ok) throw new Error('Failed to fetch campaigns');
        const data = await res.json();
        setCampaignData(data);
        setError(null);
      } catch (e) {
        setError('Failed to load campaigns');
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

  const topStats = useMemo(() => {
    const totalCampaigns = campaignData.length;
    const avgCtr = totalCampaigns ? (campaignData.reduce((s, c) => s + c.ctr, 0) / totalCampaigns) : 0;
    const avgCpc = totalCampaigns ? (campaignData.reduce((s, c) => s + c.cpc, 0) / totalCampaigns) : 0;
    return { totalCampaigns, avgCtr, avgCpc };
  }, [campaignData]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#2A2A2A] to-[#0E0D0D] text-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p>Loading campaigns...</p>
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
                  <span className="text-sm">Campaign Data</span>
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
          <div className="bg-[#4f72e3] text-white text-sm font-medium px-6 py-2">Campaigns</div>
        </div>
      </header>

      <main className="p-6 space-y-8">
        {/* Highlight cards */}
        <section>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-gray-700/60 rounded p-4">
              <div className="text-xs text-gray-300">Total Campaigns</div>
              <div className="text-2xl font-bold">{campaignData.length}</div>
            </div>
            <div className="bg-gray-700/60 rounded p-4">
              <div className="text-xs text-gray-300">Average CTR</div>
              <div className="text-2xl font-bold">{topStats.avgCtr.toFixed(2)}%</div>
            </div>
            <div className="bg-gray-700/60 rounded p-4">
              <div className="text-xs text-gray-300">Average CPC</div>
              <div className="text-2xl font-bold">${topStats.avgCpc.toFixed(2)}</div>
            </div>
          </div>
        </section>

        {/* Campaigns table */}
        <section>
          <div className="rounded-lg p-4">
            <h3 className="text-white text-sm font-semibold mb-1">Top Campaigns</h3>
            <p className="text-gray-400 text-xs mb-4">by CTR, Avg. CPC, and Cost / Conv.</p>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-gray-800/30">
                  <tr className="border-b border-gray-600">
                    <th className="text-left py-3 pl-2 font-medium text-gray-300 text-xs w-8">#</th>
                    <th className="text-left py-3 font-medium text-gray-300 text-xs">Campaign</th>
                    <th className="text-right py-3 font-medium text-gray-300 text-xs">CTR</th>
                    <th className="text-right py-3 font-medium text-gray-300 text-xs">Avg. CPC</th>
                    <th className="text-right py-3 font-medium text-gray-300 text-xs pr-4">Cost/conv.</th>
                  </tr>
                </thead>
                <tbody>
                  {campaignData.map((c, idx) => (
                    <tr key={c.id} className="border-b border-gray-700 hover:bg-gray-700/20">
                      <td className="py-3 pl-2 text-gray-400 text-xs w-8">{idx + 1}.</td>
                      <td className="py-3 text-gray-200 text-xs">{c.campaign}</td>
                      <td className="py-3 text-right px-2 text-white font-medium">{c.ctr.toFixed(2)}%</td>
                      <td className="py-3 text-right px-2 text-white font-medium">${c.cpc.toFixed(2)}</td>
                      <td className="py-3 text-right pr-4 pl-2 text-white font-medium">{c.costConv === 0 ? "$0" : `$${c.costConv.toFixed(2)}`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Extra content: tips or placeholders to keep page engaging */}
        <section>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-gray-700/40 rounded p-4">
              <h4 className="text-sm font-semibold mb-2">Optimization Tips</h4>
              <ul className="list-disc list-inside text-xs text-gray-300 space-y-1">
                <li>Prioritize campaigns with high CTR and low CPC.</li>
                <li>Review keywords for underperforming campaigns.</li>
                <li>Test new ad creatives and landing pages.</li>
              </ul>
            </div>
            <div className="bg-gray-700/40 rounded p-4">
              <h4 className="text-sm font-semibold mb-2">Notes</h4>
              <p className="text-xs text-gray-300">Use the dropdown above to switch between data views without changing the overall layout.</p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}


