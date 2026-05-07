"use client";

import React, { useState, useEffect } from "react";
import { PiDatabaseFill, PiFlagBannerFill, PiPaperPlaneRightFill, PiFileFill, PiMoneyFill } from "react-icons/pi";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "/api";
const ADMIN_HEADER = { "x-admin-id": "admin", "Content-Type": "application/json" };

export default function VisaAdminPage() {
  const [tab, setTab] = useState<"requirements" | "documents" | "fees" | "corrections">("requirements");
  const [passport, setPassport] = useState("IN");
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const PASSPORTS = ["IN", "US", "GB", "AE", "AU", "CA", "JP", "CN", "RU"];

  const fetchData = async () => {
    setLoading(true);
    try {
      let url = "";
      if (tab === "requirements") url = `${API_BASE}/admin/visa/admin/requirements?passport=${passport}`;
      else if (tab === "documents") url = `${API_BASE}/admin/visa/admin/documents`;
      else if (tab === "fees") url = `${API_BASE}/admin/visa/admin/fees`;
      else if (tab === "corrections") url = `${API_BASE}/travel-visa/corrections`;

      const res = await fetch(url, { headers: { "x-admin-id": "admin" } });
      const json = await res.json();
      setData(json[tab] || json.corrections || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [tab, passport]);

  const tabs = [
    { key: "requirements" as const, icon: <PiFlagBannerFill />, label: "Requirements" },
    { key: "documents" as const, icon: <PiFileFill />, label: "Documents" },
    { key: "fees" as const, icon: <PiMoneyFill />, label: "Fees" },
    { key: "corrections" as const, icon: <PiDatabaseFill />, label: "Corrections" },
  ];

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <a href="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-violet-600 text-white">
              <PiPaperPlaneRightFill className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xl font-bold tracking-tight">Tripora</div>
              <div className="text-xs font-medium text-slate-500">Visa Admin</div>
            </div>
          </a>
          <nav className="flex items-center gap-4 text-sm">
            <a href="/travel-visa" className="text-slate-500 hover:text-violet-600">Visa Checker</a>
            <a href="/travel-visa/compare" className="text-slate-500 hover:text-violet-600">Compare</a>
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-700">Admin</span>
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-8 lg:px-10">
        <h1 className="text-2xl font-extrabold mb-6">Visa Data Admin Panel</h1>

        <div className="mb-6 flex gap-2">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all ${
                tab === t.key ? "bg-violet-600 text-white shadow-lg shadow-violet-200" : "bg-white text-slate-600 border border-slate-200 hover:border-violet-200"
              }`}
            >
              {t.icon} {t.label} <span className="text-xs opacity-60">({data.length})</span>
            </button>
          ))}
        </div>

        {tab === "requirements" && (
          <div className="mb-4 flex items-center gap-3">
            <span className="text-sm font-bold text-slate-600">Passport:</span>
            {PASSPORTS.map((p) => (
              <button
                key={p}
                onClick={() => setPassport(p)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold ${passport === p ? "bg-violet-100 text-violet-700" : "bg-white text-slate-500 border border-slate-200"}`}
              >
                {p}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className="flex h-40 items-center justify-center text-sm text-slate-400">Loading...</div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  {tab === "requirements" && (
                    <>
                      <th className="px-4 py-3 text-left font-bold">Passport</th>
                      <th className="px-4 py-3 text-left font-bold">Destination</th>
                      <th className="px-4 py-3 text-left font-bold">Status</th>
                      <th className="px-4 py-3 text-left font-bold">Type</th>
                      <th className="px-4 py-3 text-left font-bold">Max Stay</th>
                      <th className="px-4 py-3 text-left font-bold">Verified</th>
                    </>
                  )}
                  {tab === "documents" && (
                    <>
                      <th className="px-4 py-3 text-left font-bold">Country</th>
                      <th className="px-4 py-3 text-left font-bold">Visa Type</th>
                      <th className="px-4 py-3 text-left font-bold">Document</th>
                      <th className="px-4 py-3 text-left font-bold">Required</th>
                      <th className="px-4 py-3 text-left font-bold">Description</th>
                    </>
                  )}
                  {tab === "fees" && (
                    <>
                      <th className="px-4 py-3 text-left font-bold">Country</th>
                      <th className="px-4 py-3 text-left font-bold">Visa Type</th>
                      <th className="px-4 py-3 text-left font-bold">Fee</th>
                      <th className="px-4 py-3 text-left font-bold">Processing</th>
                      <th className="px-4 py-3 text-left font-bold">Notes</th>
                    </>
                  )}
                  {tab === "corrections" && (
                    <>
                      <th className="px-4 py-3 text-left font-bold">Field</th>
                      <th className="px-4 py-3 text-left font-bold">Current</th>
                      <th className="px-4 py-3 text-left font-bold">Suggested</th>
                      <th className="px-4 py-3 text-left font-bold">Status</th>
                      <th className="px-4 py-3 text-left font-bold">Date</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {data.map((row: any, i: number) => (
                  <tr key={row.id || i} className="border-b border-slate-100 hover:bg-slate-50">
                    {tab === "requirements" && (
                      <>
                        <td className="px-4 py-3 font-mono text-xs">{row.passport_country}</td>
                        <td className="px-4 py-3 font-semibold">{row.destination_country}</td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                            row.visa_status === "visa_free" ? "bg-emerald-50 text-emerald-700" :
                            row.visa_status === "visa_required" ? "bg-amber-50 text-amber-700" :
                            "bg-slate-100 text-slate-600"
                          }`}>{row.visa_status}</span>
                        </td>
                        <td className="px-4 py-3 text-xs">{row.visa_type || "—"}</td>
                        <td className="px-4 py-3">{row.max_stay_days ? `${row.max_stay_days}d` : "—"}</td>
                        <td className="px-4 py-3 text-xs text-slate-400">{row.last_verified || "—"}</td>
                      </>
                    )}
                    {tab === "documents" && (
                      <>
                        <td className="px-4 py-3 font-semibold">{row.destination_country}</td>
                        <td className="px-4 py-3 text-xs">{row.visa_type}</td>
                        <td className="px-4 py-3">{row.document_type}</td>
                        <td className="px-4 py-3">{row.is_required ? "✅" : "—"}</td>
                        <td className="px-4 py-3 text-xs text-slate-500 max-w-xs truncate">{row.description || "—"}</td>
                      </>
                    )}
                    {tab === "fees" && (
                      <>
                        <td className="px-4 py-3 font-semibold">{row.destination_country}</td>
                        <td className="px-4 py-3 text-xs">{row.visa_type}</td>
                        <td className="px-4 py-3 font-bold">{row.fee_amount ? `${row.fee_currency} ${row.fee_amount}` : "—"}</td>
                        <td className="px-4 py-3 text-xs">{row.processing_time_days_min}-{row.processing_time_days_max}d</td>
                        <td className="px-4 py-3 text-xs text-slate-500 max-w-xs truncate">{row.notes || "—"}</td>
                      </>
                    )}
                    {tab === "corrections" && (
                      <>
                        <td className="px-4 py-3 font-semibold">{row.field}</td>
                        <td className="px-4 py-3 text-xs text-slate-500">{row.current_value || "—"}</td>
                        <td className="px-4 py-3 text-xs font-semibold text-violet-600">{row.suggested_value}</td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                            row.status === "pending" ? "bg-amber-50 text-amber-700" :
                            row.status === "approved" ? "bg-emerald-50 text-emerald-700" :
                            "bg-rose-50 text-rose-700"
                          }`}>{row.status}</span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-400">{new Date(row.created_at).toLocaleDateString()}</td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
            {data.length === 0 && (
              <div className="p-12 text-center text-sm text-slate-400">No data found</div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
