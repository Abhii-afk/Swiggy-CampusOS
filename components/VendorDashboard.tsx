"use client";

import React, { useMemo, useState } from "react";
import {
  TrendingDown,
  PackageCheck,
  IndianRupee,
  Percent,
  PlusCircle,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
  Legend,
} from "recharts";
import type { MessMeal, RescueDrop, RescueReservation } from "@/lib/types";
import { formatINR } from "@/lib/utils";

interface VendorDashboardProps {
  meals: MessMeal[];
  rescueDrops: RescueDrop[];
  reservations: RescueReservation[];
  onCreateRescueDrop: (drop: Omit<RescueDrop, "id">) => void;
}

export function VendorDashboard({
  meals,
  rescueDrops,
  reservations,
  onCreateRescueDrop,
}: VendorDashboardProps) {
  const [outletName, setOutletName] = useState("Demo Campus Kitchen");
  const [boxTitle, setBoxTitle] = useState("");
  const [itemsSummary, setItemsSummary] = useState("");
  const [originalPrice, setOriginalPrice] = useState(180);
  const [rescuePrice, setRescuePrice] = useState(95);
  const [qtyTotal, setQtyTotal] = useState(6);
  const [pickupPoint, setPickupPoint] = useState("GEU Gate 1 Express Counter");
  const [createdNotice, setCreatedNotice] = useState<string | null>(null);

  const messWasteChart = useMemo(
    () =>
      meals.map((m) => {
        const hostelShort = m.hostel.includes("Netaji") ? "NSC" : "Sai";
        const avoidedKg =
          m.status === "skipped"
            ? Number((m.baseWasteKg * 0.24).toFixed(1))
            : 1.8;
        return {
          name: `${hostelShort} ${m.slot.slice(0, 2)}`,
          BaselineWasteKg: m.baseWasteKg,
          AvoidedKg: avoidedKg,
        };
      }),
    [meals]
  );

  const totalRescued = rescueDrops.reduce(
    (s, d) => s + (d.qtyTotal - d.qtyLeft),
    0
  );
  const totalListed = rescueDrops.reduce((s, d) => s + d.qtyTotal, 0);
  const sellThroughPct =
    totalListed > 0 ? Math.round((totalRescued / totalListed) * 100) : 0;
  const revenueRecovered = rescueDrops.reduce(
    (s, d) => s + (d.qtyTotal - d.qtyLeft) * d.rescuePrice,
    0
  );
  const overproductionAvoidedKg = messWasteChart.reduce(
    (s, d) => s + d.AvoidedKg,
    0
  );

  const rescueChartData = useMemo(
    () =>
      rescueDrops.map((d) => ({
        name: d.outletName.split(" ")[0],
        Listed: d.qtyTotal,
        Rescued: d.qtyTotal - d.qtyLeft,
      })),
    [rescueDrops]
  );

  const handleAddDrop = (e: React.FormEvent) => {
    e.preventDefault();
    if (!boxTitle.trim() || !itemsSummary.trim()) return;
    const now = Date.now();
    onCreateRescueDrop({
      outletName: outletName.trim(),
      boxTitle: boxTitle.trim(),
      itemsSummary: itemsSummary.trim(),
      category: "Hostel Special",
      originalPrice: Math.max(50, Number(originalPrice)),
      rescuePrice: Math.max(25, Math.min(Number(rescuePrice), Number(originalPrice) - 10)),
      qtyTotal: Math.max(1, Number(qtyTotal)),
      qtyLeft: Math.max(1, Number(qtyTotal)),
      preparedAt: new Date(now - 20 * 60 * 1000).toISOString(),
      expiresAt: new Date(now + 55 * 60 * 1000).toISOString(),
      pickupWindow: "8:30 – 9:00 PM",
      pickupPoint: pickupPoint.trim(),
      sealedPackaging: true,
      isVeg: true,
    });
    setCreatedNotice(
      `Listed "${boxTitle.trim()}" — switch to Student → Campus Rescue to see it live!`
    );
    setBoxTitle("");
    setItemsSummary("");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          Mess & Vendor Operations Dashboard
        </h1>
        <p className="text-sm text-slate-500">
          Live Smart Mess skip forecasting, Campus Rescue recovery metrics, and
          instant surplus drop listing.
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <TrendingDown className="h-4 w-4 text-emerald-600" />
            Overproduction Avoided
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {overproductionAvoidedKg.toFixed(1)} kg
          </p>
          <p className="text-[11px] text-emerald-700">Updated from skip toggles</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <PackageCheck className="h-4 w-4 text-[#FC8019]" />
            Meals Rescued
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {totalRescued}
          </p>
          <p className="text-[11px] text-slate-500">
            {reservations.length} new this demo session
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <IndianRupee className="h-4 w-4 text-emerald-600" />
            Revenue Recovered
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {formatINR(revenueRecovered)}
          </p>
          <p className="text-[11px] text-slate-500">Closing-time surplus boxes</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Percent className="h-4 w-4 text-amber-600" />
            Sell-Through Rate
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {sellThroughPct}%
          </p>
          <p className="text-[11px] text-slate-500">
            {totalRescued} / {totalListed} listed boxes
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-bold text-slate-900">
            Smart Mess Overproduction Avoided (kg)
          </h2>
          <p className="mb-3 text-xs text-slate-500">
            Baseline kitchen waste vs. avoided waste from pre-cutoff skips
          </p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={messWasteChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="BaselineWasteKg" fill="#cbd5e1" radius={[6, 6, 0, 0]} />
                <Bar dataKey="AvoidedKg" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-bold text-slate-900">
            Campus Rescue Sell-Through by Outlet
          </h2>
          <p className="mb-3 text-xs text-slate-500">
            Listed surplus boxes vs. rescued boxes reserved by students
          </p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={rescueChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area
                  type="monotone"
                  dataKey="Listed"
                  stroke="#94a3b8"
                  fill="#e2e8f0"
                />
                <Area
                  type="monotone"
                  dataKey="Rescued"
                  stroke="#FC8019"
                  fill="#fed7aa"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Quick List New Rescue Drop */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <PlusCircle className="h-5 w-5 text-[#FC8019]" />
          List New Surplus Rescue Drop
        </h2>
        <p className="text-xs text-slate-500">
          New drops immediately appear in the Student → Campus Rescue tab with a
          live countdown timer.
        </p>

        {createdNotice && (
          <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
            {createdNotice}
          </div>
        )}

        <form
          onSubmit={handleAddDrop}
          className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3"
        >
          <input
            required
            value={outletName}
            onChange={(e) => setOutletName(e.target.value)}
            placeholder="Outlet name"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#FC8019] focus:outline-none"
          />
          <input
            required
            value={boxTitle}
            onChange={(e) => setBoxTitle(e.target.value)}
            placeholder="Box title (e.g., Paneer Roll Rescue Box)"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#FC8019] focus:outline-none"
          />
          <input
            required
            value={itemsSummary}
            onChange={(e) => setItemsSummary(e.target.value)}
            placeholder="Items included (sealed pack)"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#FC8019] focus:outline-none"
          />
          <input
            type="number"
            required
            min={50}
            value={originalPrice}
            onChange={(e) => setOriginalPrice(Number(e.target.value))}
            placeholder="Original ₹"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#FC8019] focus:outline-none"
          />
          <input
            type="number"
            required
            min={20}
            value={rescuePrice}
            onChange={(e) => setRescuePrice(Number(e.target.value))}
            placeholder="Rescue ₹"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#FC8019] focus:outline-none"
          />
          <input
            type="number"
            required
            min={1}
            max={50}
            value={qtyTotal}
            onChange={(e) => setQtyTotal(Number(e.target.value))}
            placeholder="Quantity"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#FC8019] focus:outline-none"
          />
          <input
            required
            value={pickupPoint}
            onChange={(e) => setPickupPoint(e.target.value)}
            placeholder="Pickup point"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#FC8019] focus:outline-none md:col-span-2"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#FC8019] px-4 py-2 text-sm font-bold text-white hover:bg-[#e26d0c]"
          >
            Publish Rescue Drop
          </button>
        </form>
      </div>
    </div>
  );
}
