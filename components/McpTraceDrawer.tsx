"use client";

import React, { useState } from "react";
import { Terminal, X, Trash2, ChevronDown, ChevronRight } from "lucide-react";
import type { McpTraceEntry } from "@/lib/types";

interface McpTraceDrawerProps {
  open: boolean;
  traces: McpTraceEntry[];
  onClose: () => void;
  onClear: () => void;
}

export function McpTraceDrawer({
  open,
  traces,
  onClose,
  onClear,
}: McpTraceDrawerProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (!open) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 flex h-[340px] flex-col border-t-2 border-[#FC8019] bg-slate-950 text-slate-100 shadow-2xl">
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs font-bold">
          <Terminal className="h-4 w-4 text-[#FC8019]" />
          <span>MCP Tool Trace Drawer</span>
          <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300">
            {traces.length} calls
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onClear}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:bg-slate-700"
          >
            <Trash2 className="h-3 w-3" />
            Clear
          </button>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 font-mono text-xs">
        {traces.length === 0 ? (
          <div className="py-12 text-center text-slate-500">
            No MCP tool calls yet. Search restaurants, open menus, update cart,
            or check Dineout slots to inspect live JSON-RPC payloads.
          </div>
        ) : (
          <div className="space-y-2">
            {traces.map((t) => {
              const expanded = expandedId === t.id;
              return (
                <div
                  key={t.id}
                  className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900"
                >
                  <button
                    onClick={() => setExpandedId(expanded ? null : t.id)}
                    className="flex w-full flex-wrap items-center justify-between gap-2 px-3 py-2 text-left hover:bg-slate-800/80"
                  >
                    <div className="flex items-center gap-2">
                      {expanded ? (
                        <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                      )}
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                          t.mode === "live"
                            ? "bg-emerald-900 text-emerald-300"
                            : "bg-slate-800 text-slate-300"
                        }`}
                      >
                        {t.mode}
                      </span>
                      <span className="font-bold text-[#FC8019]">
                        {t.toolName}
                      </span>
                      <span className="hidden text-[11px] text-slate-400 md:inline">
                        {t.endpoint}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-[11px]">
                      <span
                        className={`rounded px-1.5 py-0.5 font-bold ${
                          t.rpcStatus === "OK"
                            ? "bg-emerald-900/70 text-emerald-300"
                            : t.rpcStatus === "BLOCKED"
                            ? "bg-amber-900/70 text-amber-300"
                            : "bg-rose-900/70 text-rose-300"
                        }`}
                      >
                        HTTP {t.status} • {t.rpcStatus}
                      </span>
                      <span className="text-slate-400">{t.latencyMs} ms</span>
                      <span className="text-slate-500">
                        {new Date(t.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                  </button>

                  {expanded && (
                    <div className="grid grid-cols-1 gap-3 border-t border-slate-800 bg-slate-950 p-3 md:grid-cols-2">
                      <div>
                        <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Arguments
                        </p>
                        <pre className="max-h-40 overflow-auto rounded-lg bg-slate-900 p-2 text-[11px] text-sky-300">
                          {JSON.stringify(t.args, null, 2)}
                        </pre>
                      </div>
                      <div>
                        <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          structuredContent
                        </p>
                        <pre className="max-h-40 overflow-auto rounded-lg bg-slate-900 p-2 text-[11px] text-emerald-300">
                          {JSON.stringify(t.structuredContent, null, 2)}
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
