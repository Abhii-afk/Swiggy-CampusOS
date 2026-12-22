"use client";

import React, { useState, useEffect } from "react";
import { X, ShieldAlert, Lock, CheckCircle2 } from "lucide-react";

interface FoodWatchModalProps {
  open: boolean;
  defaultOutlet?: string;
  onClose: () => void;
  onSubmit: (report: {
    outletName: string;
    mealDate: string;
    symptoms: string[];
    notes: string;
  }) => void;
}

const SYMPTOM_OPTIONS = [
  "Stomach cramps",
  "Nausea",
  "Upset stomach",
  "Mild fever",
  "Allergic reaction",
  "Undercooked / spoilage concern",
];

export function FoodWatchModal({
  open,
  defaultOutlet = "",
  onClose,
  onSubmit,
}: FoodWatchModalProps) {
  const [outletName, setOutletName] = useState(defaultOutlet);
  const [mealDate, setMealDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (open) {
      setOutletName(defaultOutlet);
      setSubmitted(false);
    }
  }, [open, defaultOutlet]);

  if (!open) return null;

  const toggleSymptom = (sym: string) => {
    setSymptoms((prev) =>
      prev.includes(sym) ? prev.filter((s) => s !== sym) : [...prev, sym]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!outletName.trim() || symptoms.length === 0) return;
    onSubmit({
      outletName: outletName.trim(),
      mealDate,
      symptoms,
      notes: notes.trim(),
    });
    setSubmitted(true);
    setSymptoms([]);
    setNotes("");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                FoodWatch Confidential Signal
              </h2>
              <p className="text-xs text-slate-500">
                Anonymous student safety triage — routed only to private admin review
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5">
          {/* Prominent Legal Guardrail Notice */}
          <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
            <div className="flex items-start gap-2">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <p>
                <strong>Confidential signal for review — never a public accusation.</strong>{" "}
                Submissions are anonymous, encrypted in transit, and visible only
                to authorized campus safety & FSSAI triage reviewers to detect
                clustered patterns.
              </p>
            </div>
          </div>

          {submitted ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
              <h3 className="mt-2 text-base font-bold text-emerald-900">
                Signal Logged Confidentially
              </h3>
              <p className="mt-1 text-xs text-emerald-800">
                Your anonymous report has been added to the private FoodWatch
                Triage queue. Switch to the <strong>FoodWatch Triage</strong>{" "}
                role in the top bar to see clustered review status.
              </p>
              <button
                onClick={onClose}
                className="mt-4 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Outlet / Mess / Stall Name
                </label>
                <input
                  type="text"
                  required
                  value={outletName}
                  onChange={(e) => setOutletName(e.target.value)}
                  placeholder="e.g., Demo Stall A — Clement Town"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#FC8019] focus:outline-none focus:ring-2 focus:ring-orange-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Meal Date
                </label>
                <input
                  type="date"
                  required
                  value={mealDate}
                  onChange={(e) => setMealDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#FC8019] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Symptoms / Observation (select at least one)
                </label>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {SYMPTOM_OPTIONS.map((sym) => {
                    const active = symptoms.includes(sym);
                    return (
                      <button
                        type="button"
                        key={sym}
                        onClick={() => toggleSymptom(sym)}
                        className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                          active
                            ? "bg-amber-600 text-white"
                            : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                        }`}
                      >
                        {sym}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Additional Context (optional — no personal info)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Dish name, approximate time, packaging observations..."
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#FC8019] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!outletName.trim() || symptoms.length === 0}
                  className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Submit Anonymous Signal
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
