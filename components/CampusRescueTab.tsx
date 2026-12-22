"use client";

import React, { useEffect, useState } from "react";
import {
  Clock,
  MapPin,
  PackageCheck,
  Leaf,
  QrCode,
  Sparkles,
  X,
} from "lucide-react";
import type { RescueDrop, RescueReservation } from "@/lib/types";
import { formatINR, formatTimeRemaining } from "@/lib/utils";

interface CampusRescueTabProps {
  drops: RescueDrop[];
  reservations: RescueReservation[];
  onReserveDrop: (dropId: string) => RescueReservation | null;
}

/** Deterministic SVG QR-like visual pass based on pickupCode */
function DeterministicQrSvg({ code }: { code: string }) {
  const size = 21;
  let hash = 0;
  for (let i = 0; i < code.length; i++) {
    hash = (hash * 31 + code.charCodeAt(i)) >>> 0;
  }

  const cells: React.ReactElement[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inFinder =
        (r < 7 && c < 7) ||
        (r < 7 && c >= size - 7) ||
        (r >= size - 7 && c < 7);

      let filled = false;
      if (inFinder) {
        const lr = r >= size - 7 ? r - (size - 7) : r;
        const lc = c >= size - 7 ? c - (size - 7) : c;
        filled =
          lr === 0 ||
          lr === 6 ||
          lc === 0 ||
          lc === 6 ||
          (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4);
      } else {
        const bit = (hash ^ (r * 73 + c * 137)) & 1;
        filled = bit === 1;
      }

      if (filled) {
        cells.push(
          <rect
            key={`${r}-${c}`}
            x={c * 8}
            y={r * 8}
            width={8}
            height={8}
            fill="#0f172a"
          />
        );
      }
    }
  }

  return (
    <svg
      viewBox={`0 0 ${size * 8} ${size * 8}`}
      className="mx-auto h-44 w-44 rounded-xl border border-slate-200 bg-white p-2"
      aria-label={`QR pass for ${code}`}
    >
      {cells}
    </svg>
  );
}

export function CampusRescueTab({
  drops,
  reservations,
  onReserveDrop,
}: CampusRescueTabProps) {
  const [nowMs, setNowMs] = useState(Date.now());
  const [activePass, setActivePass] = useState<RescueReservation | null>(null);

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const handleReserve = (dropId: string) => {
    const res = onReserveDrop(dropId);
    if (res) setActivePass(res);
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-[#FC8019] p-6 text-white shadow-sm">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-0.5 text-xs font-semibold">
          <Sparkles className="h-3.5 w-3.5" />
          Closing-Time Surplus Marketplace • 8:30–9:00 PM
        </div>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight">
          Rescue fresh sealed boxes at 30–50% off before closing
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-amber-50">
          Every box is tamper-sealed with clear prepared/expiry timestamps.
          Instant savings go straight to your Student Wallet and prevent quality
          food from going to waste around Graphic Era University.
        </p>
      </div>

      {/* Drops Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {drops.map((drop) => {
          const discountPct = Math.round(
            ((drop.originalPrice - drop.rescuePrice) / drop.originalPrice) * 100
          );
          const timer = formatTimeRemaining(drop.expiresAt, nowMs);
          const soldOut = drop.qtyLeft <= 0 || timer.expired;

          return (
            <div
              key={drop.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-extrabold text-amber-800">
                    {discountPct}% OFF
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      timer.expired
                        ? "bg-slate-100 text-slate-500"
                        : timer.urgent
                        ? "animate-pulse bg-rose-100 text-rose-700"
                        : "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                    }`}
                  >
                    <Clock className="h-3 w-3" />
                    {timer.label}
                  </span>
                </div>

                <h3 className="mt-3 text-base font-extrabold text-slate-900">
                  {drop.boxTitle}
                </h3>
                <p className="text-xs font-semibold text-[#FC8019]">
                  {drop.outletName}
                </p>
                <p className="mt-2 text-xs text-slate-600">{drop.itemsSummary}</p>

                <div className="mt-3 flex flex-wrap gap-1.5 text-[10px] font-bold">
                  {drop.sealedPackaging && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700 ring-1 ring-emerald-200">
                      <PackageCheck className="h-3 w-3" />
                      Sealed Packaging
                    </span>
                  )}
                  {drop.isVeg && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700 ring-1 ring-emerald-200">
                      <Leaf className="h-3 w-3" />
                      Pure Veg
                    </span>
                  )}
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-700">
                    {drop.qtyLeft} / {drop.qtyTotal} left
                  </span>
                </div>

                <div className="mt-3 space-y-1 rounded-xl bg-slate-50 p-2.5 text-[11px] text-slate-600">
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    {drop.pickupPoint} ({drop.pickupWindow})
                  </p>
                  <p>
                    Prepared:{" "}
                    <strong>
                      {new Date(drop.preparedAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </strong>{" "}
                    • Best before:{" "}
                    <strong>
                      {new Date(drop.expiresAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </strong>
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <div>
                  <span className="text-xs text-slate-400 line-through">
                    {formatINR(drop.originalPrice)}
                  </span>
                  <div className="text-lg font-extrabold text-slate-900">
                    {formatINR(drop.rescuePrice)}
                  </div>
                </div>
                <button
                  disabled={soldOut}
                  onClick={() => handleReserve(drop.id)}
                  className="rounded-xl bg-[#FC8019] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#e26d0c] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                >
                  {soldOut ? "Sold Out" : "Reserve Box"}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Existing Reservations */}
      {reservations.length > 0 && (
        <div className="rounded-2xl border border-emerald-200 bg-white p-5">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
            <QrCode className="h-4 w-4 text-emerald-600" />
            Your Rescue Pickup Passes
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {reservations.map((r) => (
              <button
                key={r.id}
                onClick={() => setActivePass(r)}
                className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/40 p-3 text-left hover:bg-emerald-50"
              >
                <div>
                  <p className="text-xs font-bold text-slate-900">{r.boxTitle}</p>
                  <p className="text-[11px] text-slate-600">{r.outletName}</p>
                  <p className="mt-1 font-mono text-[11px] font-bold text-emerald-700">
                    Code: {r.pickupCode}
                  </p>
                </div>
                <span className="rounded-lg bg-white px-2 py-1 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                  Show QR
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Reservation QR Pass Modal */}
      {activePass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                Reservation Confirmed
              </span>
              <button
                onClick={() => setActivePass(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <h3 className="mt-3 text-lg font-extrabold text-slate-900">
              {activePass.boxTitle}
            </h3>
            <p className="text-xs font-semibold text-[#FC8019]">
              {activePass.outletName}
            </p>

            <div className="my-4">
              <DeterministicQrSvg code={activePass.pickupCode} />
              <p className="mt-2 font-mono text-base font-extrabold tracking-widest text-slate-900">
                {activePass.pickupCode}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-3 text-left text-xs text-slate-600">
              <p>
                <strong>Pickup:</strong> {activePass.pickupPoint}
              </p>
              <p className="mt-1">
                <strong>Window:</strong> {activePass.pickupWindow}
              </p>
              <p className="mt-1 text-emerald-700">
                <strong>Paid:</strong> {formatINR(activePass.paidAmount)} •{" "}
                <strong>Saved:</strong> {formatINR(activePass.savedAmount)} added
                to Wallet
              </p>
            </div>

            <button
              onClick={() => setActivePass(null)}
              className="mt-4 w-full rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-[#FC8019]"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
