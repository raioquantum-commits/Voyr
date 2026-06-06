"use client";

import { useCallback, useEffect, useState } from "react";
import { PiMoneyFill, PiCalculatorFill } from "react-icons/pi";
import AdminGate from "../../components/admin/AdminGate";
import AdminShell from "../../components/admin/AdminShell";
import { useAuth } from "../../auth/context";
import type { MarginPreviewResult, MarginRuleRow } from "./types";
import { EMPTY_RULE } from "./types";

export default function PricingAdminPage() {
  const { adminFetch } = useAuth();
  const [rules, setRules] = useState<MarginRuleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [preview, setPreview] = useState<MarginPreviewResult | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminFetch("/admin/pricing/margins");
      if (!res.ok) throw new Error("Failed to load margin rules");
      const json = await res.json();
      setRules((json.rules as MarginRuleRow[]) || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Load failed");
      setRules([]);
    } finally {
      setLoading(false);
    }
  }, [adminFetch]);

  useEffect(() => {
    reload();
  }, [reload]);

  const saveRule = async (form: FormData) => {
    const body = {
      provider: form.get("provider") || "all",
      listing_type: form.get("listing_type") || undefined,
      destination_slug: form.get("destination_slug") || undefined,
      customer_segment: form.get("customer_segment") || "b2c",
      margin_type: form.get("margin_type") || "percent",
      margin_value: Number(form.get("margin_value")),
      min_margin_amount: form.get("min_margin_amount")
        ? Number(form.get("min_margin_amount"))
        : undefined,
      is_active: form.get("is_active") === "on",
    };

    const id = form.get("id") as string;
    const res = id
      ? await adminFetch(`/admin/pricing/margins/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        })
      : await adminFetch("/admin/pricing/margins", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });

    if (!res.ok) throw new Error("Save failed");
    setEditingId(null);
    reload();
  };

  const deleteRule = async (id: string) => {
    if (!confirm("Delete this margin rule?")) return;
    const res = await adminFetch(`/admin/pricing/margins/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Delete failed");
    reload();
  };

  const runPreview = async (form: FormData) => {
    setPreviewLoading(true);
    setPreview(null);
    try {
      const res = await adminFetch("/admin/pricing/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          base_price: Number(form.get("base_price")),
          provider: form.get("preview_provider") || "all",
          listing_type: form.get("preview_listing_type") || undefined,
          destination_slug: form.get("preview_destination") || undefined,
          customer_segment: form.get("preview_segment") || "b2c",
        }),
      });
      if (!res.ok) throw new Error("Preview failed");
      const json = await res.json();
      setPreview(json.result as MarginPreviewResult);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Preview failed");
    } finally {
      setPreviewLoading(false);
    }
  };

  const editingRule = editingId
    ? rules.find((r) => r.id === editingId)
    : editingId === ""
      ? null
      : undefined;

  return (
    <AdminGate>
      <AdminShell
        section="pricing"
        title="Pricing & margins"
        subtitle="Configure margin rules and preview sell prices before publishing listings."
      >
        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-bold text-slate-900">
                <PiMoneyFill className="text-violet-500" /> Margin rules
              </h2>
              <button
                type="button"
                onClick={() => setEditingId("")}
                className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-violet-700"
              >
                Add rule
              </button>
            </div>

            {(editingId === "" || editingRule) && (
              <form
                className="mb-4 rounded-lg border border-violet-100 bg-violet-50/40 p-4"
                onSubmit={async (e) => {
                  e.preventDefault();
                  setError(null);
                  try {
                    await saveRule(new FormData(e.currentTarget));
                  } catch (err) {
                    setError(err instanceof Error ? err.message : "Save failed");
                  }
                }}
              >
                <input type="hidden" name="id" value={editingRule?.id || ""} />
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-xs font-bold text-slate-600">
                    Provider
                    <input
                      name="provider"
                      defaultValue={editingRule?.provider ?? EMPTY_RULE.provider}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm"
                    />
                  </label>
                  <label className="text-xs font-bold text-slate-600">
                    Listing type
                    <input
                      name="listing_type"
                      defaultValue={editingRule?.listing_type ?? EMPTY_RULE.listing_type}
                      placeholder="hotel"
                      className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm"
                    />
                  </label>
                  <label className="text-xs font-bold text-slate-600">
                    Destination slug
                    <input
                      name="destination_slug"
                      defaultValue={editingRule?.destination_slug ?? EMPTY_RULE.destination_slug}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm"
                    />
                  </label>
                  <label className="text-xs font-bold text-slate-600">
                    Segment
                    <select
                      name="customer_segment"
                      defaultValue={editingRule?.customer_segment ?? EMPTY_RULE.customer_segment}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm"
                    >
                      <option value="b2c">B2C</option>
                      <option value="b2b">B2B</option>
                      <option value="all">All</option>
                    </select>
                  </label>
                  <label className="text-xs font-bold text-slate-600">
                    Margin type
                    <select
                      name="margin_type"
                      defaultValue={editingRule?.margin_type ?? EMPTY_RULE.margin_type}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm"
                    >
                      <option value="percent">Percent</option>
                      <option value="flat">Flat</option>
                    </select>
                  </label>
                  <label className="text-xs font-bold text-slate-600">
                    Margin value
                    <input
                      name="margin_value"
                      type="number"
                      step="0.01"
                      required
                      defaultValue={editingRule?.margin_value ?? EMPTY_RULE.margin_value}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm"
                    />
                  </label>
                  <label className="text-xs font-bold text-slate-600">
                    Min margin
                    <input
                      name="min_margin_amount"
                      type="number"
                      step="0.01"
                      defaultValue={editingRule?.min_margin_amount ?? ""}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm"
                    />
                  </label>
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-600">
                    <input
                      name="is_active"
                      type="checkbox"
                      defaultChecked={editingRule?.is_active ?? EMPTY_RULE.is_active}
                    />
                    Active
                  </label>
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    type="submit"
                    className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-bold text-white"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {loading ? (
              <p className="text-sm text-slate-400">Loading…</p>
            ) : rules.length === 0 ? (
              <p className="text-sm text-slate-400">No margin rules yet.</p>
            ) : (
              <div className="space-y-2">
                {rules.map((rule) => (
                  <div
                    key={rule.id}
                    className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-sm"
                  >
                    <div>
                      <span className="font-semibold">{rule.provider}</span>
                      {rule.listing_type && (
                        <span className="ml-2 text-slate-500">· {rule.listing_type}</span>
                      )}
                      <span className="ml-2 text-violet-600">
                        {rule.margin_type === "percent"
                          ? `${rule.margin_value}%`
                          : `+${rule.margin_value}`}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(rule.id)}
                        className="text-xs font-bold text-violet-600"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await deleteRule(rule.id);
                          } catch (e) {
                            setError(e instanceof Error ? e.message : "Delete failed");
                          }
                        }}
                        className="text-xs font-bold text-red-600"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="mb-4 flex items-center gap-2 font-bold text-slate-900">
              <PiCalculatorFill className="text-violet-500" /> Price preview
            </h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setError(null);
                await runPreview(new FormData(e.currentTarget));
              }}
              className="grid gap-3"
            >
              <label className="text-xs font-bold text-slate-600">
                Base price
                <input
                  name="base_price"
                  type="number"
                  step="0.01"
                  required
                  defaultValue={1000}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm"
                />
              </label>
              <label className="text-xs font-bold text-slate-600">
                Provider
                <input
                  name="preview_provider"
                  defaultValue="makcorps"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm"
                />
              </label>
              <label className="text-xs font-bold text-slate-600">
                Listing type
                <input
                  name="preview_listing_type"
                  defaultValue="hotel"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm"
                />
              </label>
              <label className="text-xs font-bold text-slate-600">
                Destination slug
                <input
                  name="preview_destination"
                  placeholder="bali"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm"
                />
              </label>
              <label className="text-xs font-bold text-slate-600">
                Customer segment
                <select
                  name="preview_segment"
                  defaultValue="b2c"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm"
                >
                  <option value="b2c">B2C</option>
                  <option value="b2b">B2B</option>
                </select>
              </label>
              <button
                type="submit"
                disabled={previewLoading}
                className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-bold text-white hover:bg-violet-700 disabled:opacity-50"
              >
                {previewLoading ? "Calculating…" : "Preview price"}
              </button>
            </form>

            {preview && (
              <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4 animate-scale-in">
                <div className="text-xs font-bold uppercase text-emerald-600">Result</div>
                <div className="mt-2 text-2xl font-extrabold text-slate-900">
                  ₹{preview.displayPrice.toLocaleString("en-IN")}
                </div>
                <div className="mt-2 space-y-1 text-sm text-slate-600">
                  <div>Cost: ₹{preview.costPrice.toLocaleString("en-IN")}</div>
                  <div>Margin: ₹{preview.marginAmount.toLocaleString("en-IN")}</div>
                  {preview.ruleId && (
                    <div className="font-mono text-xs text-slate-400">Rule: {preview.ruleId}</div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </AdminShell>
    </AdminGate>
  );
}
