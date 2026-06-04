"use client";

import { useState } from "react";
import {
  PiWarningFill,
  PiClockFill,
  PiMoneyFill,
  PiFileXFill,
  PiTruckFill,
  PiArrowCounterClockwiseFill,
  PiCheckFill,
  PiXFill,
} from "react-icons/pi";
import AdminShell from "../../components/admin/AdminShell";
import { useAdminList } from "../../hooks/useAdminList";
import { useApi } from "../../auth/context";
import {
  type OpsTab,
  type OpsRow,
  type OpsBookingRow,
  tabAllowsBookingActions,
  isOpsPaymentRow,
  isOpsQuoteRow,
  isOpsDocumentJobRow,
} from "./types";

const TABS: { key: OpsTab; label: string; icon: React.ReactNode }[] = [
  { key: "pending-bookings", label: "Pending bookings", icon: <PiClockFill /> },
  { key: "failed-payments", label: "Failed payments", icon: <PiMoneyFill /> },
  { key: "expired-quotes", label: "Expired quotes", icon: <PiWarningFill /> },
  { key: "supplier-pending", label: "Supplier pending", icon: <PiTruckFill /> },
  { key: "document-failures", label: "Document failures", icon: <PiFileXFill /> },
  { key: "refund-requests", label: "Refund requests", icon: <PiArrowCounterClockwiseFill /> },
];

function relatedId(tab: OpsTab, row: OpsRow): string {
  if (isOpsPaymentRow(row)) return row.quote_id;
  if (isOpsQuoteRow(row)) return row.package_id;
  if (isOpsDocumentJobRow(row)) return row.booking_id;
  return (row as OpsBookingRow).quote_id;
}

export default function AdminOpsPage() {
  const [tab, setTab] = useState<OpsTab>("pending-bookings");
  const { data: rows, loading, error, reload, setError } = useAdminList<OpsRow>(`/admin/${tab}`);
  const { adminFetch } = useApi();
  const [rejectReason, setRejectReason] = useState("");
  const [rejectingId, setRejectingId] = useState<string | null>(null);

  const showBookingActions = tabAllowsBookingActions(tab);

  const confirmBooking = async (bookingId: string) => {
    setError(null);
    const res = await adminFetch("/booking/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ booking_id: bookingId }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body?.error?.message || "Confirm failed");
      return;
    }
    reload();
  };

  const rejectBooking = async (bookingId: string) => {
    if (!rejectReason.trim()) {
      setError("Rejection reason is required");
      return;
    }
    setError(null);
    const res = await adminFetch("/booking/reject", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ booking_id: bookingId, reason: rejectReason.trim() }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body?.error?.message || "Reject failed");
      return;
    }
    setRejectingId(null);
    setRejectReason("");
    reload();
  };

  return (
    <AdminShell
      section="ops"
      title="Admin operations"
      subtitle="Operational queues. Confirm or reject only applies to pending manual confirmations."
    >
      <div className="mt-6 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition ${
              tab === t.key
                ? "bg-violet-600 text-white shadow-md"
                : "border border-slate-200 bg-white text-slate-600 hover:border-violet-200"
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>
      )}

      {loading ? (
        <p className="mt-8 text-sm text-slate-400">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="mt-8 text-sm text-slate-400">No items in this queue.</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left">
                <th className="px-4 py-3 font-bold">ID</th>
                {tab === "failed-payments" && <th className="px-4 py-3 font-bold">Amount</th>}
                <th className="px-4 py-3 font-bold">Status</th>
                <th className="px-4 py-3 font-bold">Related</th>
                {showBookingActions && <th className="px-4 py-3 font-bold">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs">{row.id}</td>
                  {tab === "failed-payments" && isOpsPaymentRow(row) && (
                    <td className="px-4 py-3">{row.amount}</td>
                  )}
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold">
                      {row.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">
                    {relatedId(tab, row)}
                  </td>
                  {showBookingActions && (
                    <td className="px-4 py-3">
                      {rejectingId === row.id ? (
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                          <input
                            type="text"
                            value={rejectReason}
                            onChange={(e) => setRejectReason(e.target.value)}
                            placeholder="Rejection reason"
                            className="rounded border border-slate-200 px-2 py-1 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => rejectBooking(row.id)}
                            className="rounded bg-red-600 px-2 py-1 text-xs font-bold text-white"
                          >
                            Submit
                          </button>
                          <button
                            type="button"
                            onClick={() => setRejectingId(null)}
                            className="text-xs text-slate-500"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => confirmBooking(row.id)}
                            className="flex items-center gap-1 rounded bg-emerald-600 px-2 py-1 text-xs font-bold text-white hover:bg-emerald-700"
                          >
                            <PiCheckFill /> Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setRejectingId(row.id)}
                            className="flex items-center gap-1 rounded border border-red-200 px-2 py-1 text-xs font-bold text-red-600 hover:bg-red-50"
                          >
                            <PiXFill /> Reject
                          </button>
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminShell>
  );
}
