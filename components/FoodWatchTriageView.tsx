"use client";

import React, { useMemo } from "react";
import { ShieldAlert, Lock, AlertTriangle, CheckCircle2 } from "lucide-react";
import type { FoodWatchReport } from "@/lib/types";

interface FoodWatchTriageViewProps {
  reports: FoodWatchReport[];
  onOpenReportModal: () => void;
}

export function FoodWatchTriageView({
  reports,
  onOpenReportModal,
}: FoodWatchTriageViewProps) {
  const clusters = useMemo(() => {
    const map = new Map<
      string,
      {
        outletName: string;
        count: number;
        latestDate: string;
        symptoms: Set<string>;
        isPreSeededDemo: boolean;
      }
    >();

    for (const r of reports) {
      const existing = map.get(r.outletName);
      if (existing) {
        existing.count += 1;
        if (r.mealDate > existing.latestDate) existing.latestDate = r.mealDate;
        r.symptoms.forEach((s) => existing.symptoms.add(s));
      } else {
        map.set(r.outletName, {
          outletName: r.outletName,
          count: 1,
          latestDate: r.mealDate,
          symptoms: new Set(r.symptoms),
          isPreSeededDemo: r.source === "pre-seeded-demo",
        });
      }
    }

    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [reports]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-slate-900">
            <ShieldAlert className="h-6 w-6 text-amber-600" />
            FoodWatch Private Admin Triage
          </h1>
          <p className="text-sm text-slate-500">
            Internal-only clustering queue for anonymous illness signals.
            Pre-seeded incidents use fictional outlet names only.
          </p>
        </div>

        <button
          onClick={onOpenReportModal}
          className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700"
        >
          + Simulate Anonymous Report
        </button>
      </div>

      {/* Legal Guardrail Banner */}
      <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
        <div className="flex items-start gap-2.5">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <p>
            <strong>Confidential signal for review — never a public accusation.</strong>{" "}
            Cluster thresholds (≥3 signals within 72 hours) trigger a{" "}
            <strong>Pending FSSAI/Internal Review</strong> flag strictly inside
            this private triage console. No unverified allegations are surfaced
            to public restaurant cards.
          </p>
        </div>
      </div>

      {/* Cluster Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {clusters.map((c) => {
          const flagged = c.count >= 3;
          return (
            <div
              key={c.outletName}
              className={`rounded-2xl border bg-white p-5 ${
                flagged ? "border-rose-300 ring-1 ring-rose-100" : "border-slate-200"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {c.outletName}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Latest signal date: {c.latestDate}
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                    flagged
                      ? "bg-rose-100 text-rose-800"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {flagged ? (
                    <AlertTriangle className="h-3.5 w-3.5" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  )}
                  {flagged ? "Pending FSSAI/Internal Review" : "Monitoring"}
                </span>
              </div>

              <div className="mt-3 flex items-center gap-3 text-xs">
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-bold text-slate-900">
                  Cluster Count: {c.count} signal{c.count === 1 ? "" : "s"}
                </span>
                {c.isPreSeededDemo && (
                  <span className="text-[11px] font-medium text-amber-700">
                    Fictional demo cluster
                  </span>
                )}
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {Array.from(c.symptoms).map((s) => (
                  <span
                    key={s}
                    className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-amber-200"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Signal Audit Log */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-3">
          <h2 className="text-sm font-bold text-slate-900">
            Confidential Signal Log ({reports.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Outlet</th>
                <th className="px-4 py-2.5">Meal Date</th>
                <th className="px-4 py-2.5">Symptoms</th>
                <th className="px-4 py-2.5">Source</th>
                <th className="px-4 py-2.5">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reports.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-2.5 font-semibold text-slate-900">
                    {r.outletName}
                  </td>
                  <td className="px-4 py-2.5 text-slate-600">{r.mealDate}</td>
                  <td className="px-4 py-2.5 text-slate-700">
                    {r.symptoms.join(", ")}
                  </td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        r.source === "student-submission"
                          ? "bg-orange-100 text-[#FC8019]"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {r.source === "student-submission" ? "New" : "Seeded Demo"}
                    </span>
                  </td>
                  <td className="max-w-xs truncate px-4 py-2.5 text-slate-500">
                    {r.notes || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
