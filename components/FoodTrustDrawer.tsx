"use client";

import React from "react";
import {
  X,
  ShieldCheck,
  Award,
  Star,
  AlertCircle,
  ExternalLink,
  Calendar,
  FileCheck2,
} from "lucide-react";
import { validateFssaiLicense } from "@/lib/fssai";
import type { LocalRestaurant } from "@/lib/types";

interface FoodTrustDrawerProps {
  restaurant: LocalRestaurant | null;
  onClose: () => void;
  onOpenReport: (outletName: string) => void;
}

export function FoodTrustDrawer({
  restaurant,
  onClose,
  onOpenReport,
}: FoodTrustDrawerProps) {
  if (!restaurant) return null;

  const { foodTrust } = restaurant;
  const fssai = validateFssaiLicense(foodTrust.fssaiLicense);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
              <h2 className="text-base font-bold text-slate-900">
                FoodTrust Transparency Sheet
              </h2>
            </div>
            <p className="mt-0.5 text-sm font-semibold text-slate-700">
              {restaurant.name}
            </p>
            <p className="text-xs text-slate-500">{restaurant.areaName}</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Close FoodTrust drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Disclaimer Banner */}
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="font-bold">
                  {foodTrust.sampleDisclaimer}
                </p>
                <p className="mt-0.5 text-amber-800">
                  Real Clement Town geography shown with positive/neutral demo
                  fields. Never treat sample records as official regulatory
                  findings.
                </p>
              </div>
            </div>
          </div>

          {/* Signal 1: Verified Regulatory (FoSCoS FSSAI) */}
          <section className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800">
                <FileCheck2 className="h-4 w-4" />
                1. Verified Regulatory (FoSCoS)
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  fssai.isUttarakhandFormat
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {fssai.isUttarakhandFormat ? "Format Valid (UK-05)" : "Check Format"}
              </span>
            </div>

            <div className="mt-3 rounded-xl bg-white p-3 ring-1 ring-emerald-100">
              <p className="text-[11px] font-medium text-slate-500">
                14-digit FSSAI License (Regex: ^[1-3]05\d&#123;11&#125;$)
              </p>
              <p className="mt-0.5 font-mono text-base font-bold tracking-wider text-slate-900">
                {fssai.license}
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-slate-50 p-2">
                  <span className="block text-[10px] text-slate-500">
                    Category Code ({fssai.categoryCode ?? "?"})
                  </span>
                  <span className="font-semibold text-slate-800">
                    {fssai.categoryLabel}
                  </span>
                </div>
                <div className="rounded-lg bg-slate-50 p-2">
                  <span className="block text-[10px] text-slate-500">
                    State Code ({fssai.stateCode ?? "?"})
                  </span>
                  <span className="font-semibold text-slate-800">
                    {fssai.stateLabel}
                  </span>
                </div>
              </div>
              <p className="mt-2 text-[11px] text-slate-600">
                {fssai.statusNote}
              </p>
            </div>

            <a
              href="https://foscos.fssai.gov.in/"
              target="_blank"
              rel="noreferrer"
              className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
            >
              Verify live on FoSCoS Portal
              <ExternalLink className="h-3 w-3" />
            </a>
          </section>

          {/* Signal 2: Independently Audited Hygiene (HRAA) */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700">
                <Award className="h-4 w-4 text-sky-600" />
                2. Independently Audited Hygiene
              </span>
              <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700 ring-1 ring-sky-200">
                HRAA Score
              </span>
            </div>

            <div className="mt-3 flex items-center justify-between">
              <div className="flex items-center gap-1">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`h-5 w-5 ${
                      i < foodTrust.hraaRating
                        ? "fill-sky-500 text-sky-500"
                        : "text-slate-200"
                    }`}
                  />
                ))}
                <span className="ml-2 text-sm font-bold text-slate-900">
                  {foodTrust.hraaRating}.0 / 5
                </span>
              </div>
              <div className="flex items-center gap-1 text-xs text-slate-500">
                <Calendar className="h-3.5 w-3.5" />
                {foodTrust.lastInspectionDate}
              </div>
            </div>
            <p className="mt-2 text-xs text-slate-600">{foodTrust.auditScope}</p>
          </section>

          {/* Signal 3: Student Taste Popularity */}
          <section className="rounded-2xl border border-orange-200 bg-orange-50/40 p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#FC8019]">
                <Star className="h-4 w-4 fill-[#FC8019]" />
                3. Student Taste Popularity
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#FC8019] ring-1 ring-orange-200">
                Taste ≠ Hygiene
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-slate-900">
                {foodTrust.tasteRating.toFixed(1)}
              </span>
              <span className="text-xs text-slate-600">
                ({foodTrust.tasteVotes})
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-600">
              Taste ratings reflect flavor, portion size, and speed from student
              orders. They are kept strictly separate from regulatory licensing
              and hygiene audit scores.
            </p>
          </section>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button
            onClick={() => {
              onClose();
              onOpenReport(restaurant.name);
            }}
            className="w-full rounded-xl border border-slate-300 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            Submit confidential FoodWatch note for this outlet
          </button>
        </div>
      </div>
    </div>
  );
}
