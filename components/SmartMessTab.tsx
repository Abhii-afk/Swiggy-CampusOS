"use client";

import React, { useMemo, useState } from "react";
import {
  Utensils,
  Clock,
  CheckCircle2,
  XCircle,
  TrendingDown,
  ArrowRight,
  Flame,
  Building2,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import type { HostelName, MealDay, MessMeal } from "@/lib/types";
import { formatINR } from "@/lib/utils";

interface SmartMessTabProps {
  meals: MessMeal[];
  onToggleMeal: (mealId: string) => void;
  onOrderAlternative: () => void;
}

export function SmartMessTab({
  meals,
  onToggleMeal,
  onOrderAlternative,
}: SmartMessTabProps) {
  const [selectedDay, setSelectedDay] = useState<MealDay | "All">("Today");
  const [selectedHostel, setSelectedHostel] = useState<HostelName | "All">("All");

  const visibleMeals = useMemo(
    () =>
      meals.filter((m) => {
        if (selectedDay !== "All" && m.day !== selectedDay) return false;
        if (selectedHostel !== "All" && m.hostel !== selectedHostel) return false;
        return true;
      }),
    [meals, selectedDay, selectedHostel]
  );

  const skippedCount = meals.filter((m) => m.status === "skipped").length;
  const totalSkipCredits = meals
    .filter((m) => m.status === "skipped")
    .reduce((sum, m) => sum + m.skipCreditAmount, 0);

  const chartData = useMemo(
    () =>
      meals.map((m) => {
        const hostelShort = m.hostel.includes("Netaji") ? "NSC" : "Sai";
        const adjusted = m.status === "skipped" ? Math.max(0, m.expectedStudents - 32) : m.expectedStudents;
        return {
          name: `${hostelShort} ${m.day === "Today" ? "T" : "Tm"} ${m.slot.slice(0, 2)}`,
          Baseline: m.expectedStudents,
          Forecast: adjusted,
        };
      }),
    [meals]
  );

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-[#FC8019] to-amber-500 p-6 text-white shadow-sm md:flex-row md:items-center">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-0.5 text-xs font-semibold backdrop-blur">
            <TrendingDown className="h-3.5 w-3.5" />
            Smart Mess Demand Forecasting
          </div>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight">
            Skip before cutoff. Earn ₹45 credit. Cut hostel waste.
          </h1>
          <p className="mt-1 text-sm text-orange-50">
            Let your hostel kitchen know ahead of time when you&apos;re eating out
            in Clement Town. Every early skip adds instant credit to your
            Student Wallet and reduces overproduction.
          </p>
        </div>

        <button
          onClick={onOrderAlternative}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#FC8019] shadow-md transition hover:bg-orange-50"
        >
          Order Swiggy Alternative Under ₹150
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* Filters + Quick Stats */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-semibold">
            {(["Today", "Tomorrow", "All"] as const).map((day) => (
              <button
                key={day}
                onClick={() => setSelectedDay(day)}
                className={`rounded-lg px-3 py-1.5 transition ${
                  selectedDay === day
                    ? "bg-[#FC8019] text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {day}
              </button>
            ))}
          </div>

          <select
            value={selectedHostel}
            onChange={(e) => setSelectedHostel(e.target.value as HostelName | "All")}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-[#FC8019] focus:outline-none"
          >
            <option value="All">All Hostels</option>
            <option value="Netaji Subhash Chandra Hostel">
              Netaji Subhash Chandra Hostel
            </option>
            <option value="Sai Hostel">Sai Hostel</option>
          </select>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="rounded-full bg-emerald-50 px-3 py-1 font-semibold text-emerald-700 ring-1 ring-emerald-200">
            Meals Skipped: {skippedCount}
          </span>
          <span className="rounded-full bg-orange-50 px-3 py-1 font-semibold text-[#FC8019] ring-1 ring-orange-200">
            Skip Credits Earned: {formatINR(totalSkipCredits)}
          </span>
        </div>
      </div>

      {/* Meal Cards Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {visibleMeals.map((meal) => {
          const isSkipped = meal.status === "skipped";
          return (
            <div
              key={meal.id}
              className={`flex flex-col justify-between rounded-2xl border bg-white p-5 transition hover:shadow-md ${
                isSkipped
                  ? "border-emerald-300 bg-emerald-50/20"
                  : "border-slate-200"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      <Building2 className="h-3.5 w-3.5" />
                      {meal.hostel.includes("Netaji")
                        ? "NSC Hostel"
                        : "Sai Hostel"}{" "}
                      • {meal.day}
                    </div>
                    <h3 className="mt-1 flex items-center gap-2 text-lg font-bold text-slate-900">
                      <Utensils className="h-4 w-4 text-[#FC8019]" />
                      {meal.slot}
                    </h3>
                  </div>

                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      isSkipped
                        ? "bg-emerald-100 text-emerald-800"
                        : meal.cutoffPassed
                        ? "bg-slate-100 text-slate-500"
                        : "bg-orange-50 text-[#FC8019]"
                    }`}
                  >
                    {isSkipped
                      ? `Skipped (+${formatINR(meal.skipCreditAmount)})`
                      : meal.cutoffPassed
                      ? "Locked"
                      : "Eating"}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {meal.timeWindow}
                  </span>
                  <span className="flex items-center gap-1">
                    <Flame className="h-3.5 w-3.5 text-amber-500" />
                    {meal.calories} kcal
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {meal.menu.map((item) => (
                    <span
                      key={item}
                      className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4 border-t border-slate-100 pt-3">
                <div className="mb-2 flex items-center justify-between text-[11px] text-slate-500">
                  <span>{meal.cutoffLabel}</span>
                  <span>
                    Est. {meal.expectedStudents - (isSkipped ? 1 : 0)} diners
                  </span>
                </div>

                <button
                  disabled={meal.cutoffPassed}
                  onClick={() => onToggleMeal(meal.id)}
                  className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                    meal.cutoffPassed
                      ? "cursor-not-allowed bg-slate-100 text-slate-400"
                      : isSkipped
                      ? "border border-emerald-300 bg-white text-emerald-700 hover:bg-emerald-50"
                      : "bg-slate-900 text-white hover:bg-[#FC8019]"
                  }`}
                >
                  {meal.cutoffPassed ? (
                    <>Cutoff Passed — Auto-counted</>
                  ) : isSkipped ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      Skipped (+₹45) • Switch back to Eating
                    </>
                  ) : (
                    <>
                      <XCircle className="h-4 w-4" />
                      Skip Meal (Earn ₹45 Credit)
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Mess Demand Forecast Chart */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Live Mess Demand Forecast (Recharts)
            </h2>
            <p className="text-xs text-slate-500">
              Baseline expected diners vs. adjusted forecast after student early skips
              (illustrative campus cohort scaling: 1 toggle ≈ 32 cohort skips).
            </p>
          </div>
          <button
            onClick={onOrderAlternative}
            className="text-xs font-bold text-[#FC8019] hover:underline"
          >
            Browse alternatives under ₹150 →
          </button>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#475569" }} />
              <YAxis tick={{ fontSize: 11, fill: "#475569" }} />
              <Tooltip
                contentStyle={{
                  borderRadius: 12,
                  border: "1px solid #e2e8f0",
                  fontSize: 12,
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="Baseline" fill="#cbd5e1" radius={[6, 6, 0, 0]} />
              <Bar dataKey="Forecast" fill="#FC8019" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
