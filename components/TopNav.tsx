"use client";

import React from "react";
import {
  MapPin,
  Wallet,
  ShoppingBag,
  Terminal,
  RotateCcw,
  ShieldAlert,
  Radio,
  Sparkles,
  LogIn,
  LogOut,
} from "lucide-react";
import type { AppMode, AppRole, WalletState } from "@/lib/types";
import { formatINR } from "@/lib/utils";

interface TopNavProps {
  role: AppRole;
  onRoleChange: (role: AppRole) => void;
  mode: AppMode;
  onModeChange: (mode: AppMode) => void;
  wallet: WalletState;
  cartCount: number;
  traceCount: number;
  liveAuthenticated: boolean;
  onOpenCart: () => void;
  onToggleTrace: () => void;
  onOpenFoodWatch: () => void;
  onResetDemo: () => void;
  onConnectLive: () => void;
  onLogoutLive: () => void;
}

export function TopNav({
  role,
  onRoleChange,
  mode,
  onModeChange,
  wallet,
  cartCount,
  traceCount,
  liveAuthenticated,
  onOpenCart,
  onToggleTrace,
  onOpenFoodWatch,
  onResetDemo,
  onConnectLive,
  onLogoutLive,
}: TopNavProps) {
  const totalSavings = wallet.messSavings + wallet.rescueSavings;
  const remaining = Math.max(0, wallet.monthlyBudget - wallet.spent);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        {/* Brand + Campus badge */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FC8019] text-white font-black text-lg shadow-sm">
            S
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-extrabold tracking-tight text-slate-900">
                Swiggy <span className="text-[#FC8019]">CampusOS</span>
              </span>
              <span className="hidden rounded-full bg-orange-50 px-2 py-0.5 text-[11px] font-semibold text-[#FC8019] ring-1 ring-orange-200 sm:inline-block">
                Food for Thought 2.0
              </span>
            </div>
            <div className="flex items-center gap-1 text-xs text-slate-500">
              <MapPin className="h-3.5 w-3.5 text-[#FC8019]" />
              <span className="font-medium text-slate-700">
                Graphic Era Univ • Clement Town
              </span>
            </div>
          </div>
        </div>

        {/* Role Switcher */}
        <nav
          aria-label="Role switcher"
          className="flex items-center rounded-xl bg-slate-100 p-1 text-xs font-semibold"
        >
          {(
            [
              { id: "student", label: "Student" },
              { id: "vendor", label: "Mess & Vendor" },
              { id: "triage", label: "FoodWatch Triage" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              onClick={() => onRoleChange(item.id)}
              className={`rounded-lg px-3 py-1.5 transition ${
                role === item.id
                  ? "bg-white text-[#FC8019] shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Actions: Mode Toggle, Cart, Trace, Reset */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Sandbox vs Live MCP toggle */}
          <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
            <button
              onClick={() => onModeChange("sandbox")}
              className={`flex items-center gap-1 rounded-lg px-2.5 py-1 transition ${
                mode === "sandbox"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Sparkles className="h-3 w-3" />
              Sandbox
            </button>
            <button
              onClick={() => onModeChange("live")}
              className={`flex items-center gap-1 rounded-lg px-2.5 py-1 transition ${
                mode === "live"
                  ? "bg-emerald-600 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Radio className="h-3 w-3" />
              Live MCP
            </button>
          </div>

          {mode === "live" && (
            liveAuthenticated ? (
              <button
                onClick={onLogoutLive}
                className="flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                title="Disconnect Swiggy OAuth session"
              >
                <LogOut className="h-3.5 w-3.5" />
                Connected
              </button>
            ) : (
              <button
                onClick={onConnectLive}
                className="flex items-center gap-1 rounded-xl bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <LogIn className="h-3.5 w-3.5" />
                OAuth Login
              </button>
            )
          )}

          <button
            onClick={onOpenFoodWatch}
            className="flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
            title="Submit confidential FoodWatch signal"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Report</span>
          </button>

          <button
            onClick={onToggleTrace}
            className="relative flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            title="Toggle MCP Tool Trace Drawer"
          >
            <Terminal className="h-3.5 w-3.5 text-[#FC8019]" />
            <span className="hidden md:inline">MCP Trace</span>
            <span className="rounded-full bg-slate-100 px-1.5 py-0.2 text-[10px] font-bold text-slate-700">
              {traceCount}
            </span>
          </button>

          <button
            onClick={onOpenCart}
            className="relative flex items-center gap-1.5 rounded-xl bg-[#FC8019] px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-[#e26d0c]"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            Cart
            {cartCount > 0 && (
              <span className="ml-0.5 rounded-full bg-white px-1.5 text-[10px] font-extrabold text-[#FC8019]">
                {cartCount}
              </span>
            )}
          </button>

          <button
            onClick={onResetDemo}
            className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            title="Reset demo state"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Reset Demo</span>
          </button>
        </div>
      </div>

      {/* Student Wallet Summary Bar */}
      <div className="border-t border-slate-100 bg-slate-50/80">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-1.5 px-4 py-1.5 text-xs">
          <div className="flex items-center gap-2 text-slate-600">
            <Wallet className="h-3.5 w-3.5 text-[#FC8019]" />
            <span className="font-semibold text-slate-800">Student Wallet</span>
            <span className="hidden text-slate-400 sm:inline">•</span>
            <span>
              Budget:{" "}
              <strong className="text-slate-900">
                {formatINR(wallet.monthlyBudget)}
              </strong>
            </span>
            <span className="text-slate-300">|</span>
            <span>
              Spent:{" "}
              <strong className="text-slate-900">
                {formatINR(wallet.spent)}
              </strong>
            </span>
            <span className="text-slate-300">|</span>
            <span>
              Remaining:{" "}
              <strong className="text-slate-900">{formatINR(remaining)}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700 ring-1 ring-emerald-200">
              Mess + Rescue Savings: {formatINR(totalSavings)}
            </span>
            <span className="hidden text-[11px] text-slate-500 md:inline">
              (Mess {formatINR(wallet.messSavings)} • Rescue{" "}
              {formatINR(wallet.rescueSavings)})
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
