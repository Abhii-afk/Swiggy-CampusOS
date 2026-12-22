"use client";

import React, { useEffect, useState } from "react";
import {
  Search,
  Star,
  Clock,
  MapPin,
  ShieldCheck,
  Plus,
  UtensilsCrossed,
  CalendarDays,
  Users,
  CheckCircle2,
  Leaf,
  AlertCircle,
} from "lucide-react";
import type {
  DineoutBooking,
  DineoutSlot,
  DineoutVenue,
  LocalRestaurant,
  MenuItem,
} from "@/lib/types";
import { formatINR } from "@/lib/utils";

interface LocalDiscoverTabProps {
  restaurants: LocalRestaurant[];
  dineoutVenues: DineoutVenue[];
  dineoutBookings: DineoutBooking[];
  under150Active: boolean;
  onClearUnder150: () => void;
  onRunSearch: (params: {
    query: string;
    vegOnly: boolean;
    maxUnder100: boolean;
    maxPrice150: boolean;
  }) => Promise<LocalRestaurant[]>;
  onSearchDineout: () => Promise<DineoutVenue[]>;
  onLoadSlots: (restaurantId: string) => Promise<DineoutSlot[]>;
  onBookTable: (params: {
    venue: DineoutVenue;
    slot: DineoutSlot;
    guestCount: number;
  }) => Promise<void>;
  onOpenFoodTrust: (restaurant: LocalRestaurant) => void;
  onAddToCart: (item: MenuItem) => Promise<void>;
}

const CUISINE_FILTERS = [
  "All",
  "Tibetan",
  "Laphing",
  "Momos",
  "Thukpa",
  "North Indian",
];

export function LocalDiscoverTab({
  restaurants: initialRestaurants,
  dineoutVenues: initialDineout,
  dineoutBookings,
  under150Active,
  onClearUnder150,
  onRunSearch,
  onSearchDineout,
  onLoadSlots,
  onBookTable,
  onOpenFoodTrust,
  onAddToCart,
}: LocalDiscoverTabProps) {
  const [subTab, setSubTab] = useState<"delivery" | "dineout">("delivery");
  const [query, setQuery] = useState("");
  const [selectedCuisine, setSelectedCuisine] = useState("All");
  const [vegOnly, setVegOnly] = useState(false);
  const [under100, setUnder100] = useState(false);
  const [results, setResults] = useState<LocalRestaurant[]>(initialRestaurants);
  const [selectedRestaurant, setSelectedRestaurant] =
    useState<LocalRestaurant | null>(null);
  const [loading, setLoading] = useState(false);

  // Dineout state
  const [venues, setVenues] = useState<DineoutVenue[]>(initialDineout);
  const [activeVenue, setActiveVenue] = useState<DineoutVenue | null>(null);
  const [venueSlots, setVenueSlots] = useState<DineoutSlot[]>([]);
  const [guestCount, setGuestCount] = useState(4);
  const [bookingBusy, setBookingBusy] = useState<number | null>(null);

  useEffect(() => {
    setResults(initialRestaurants);
  }, [initialRestaurants]);

  useEffect(() => {
    setVenues(initialDineout);
  }, [initialDineout]);

  const executeFilter = async (overrides?: {
    q?: string;
    cuisine?: string;
    veg?: boolean;
    u100?: boolean;
    u150?: boolean;
  }) => {
    setLoading(true);
    const nextQ = overrides?.q ?? query;
    const nextCuisine = overrides?.cuisine ?? selectedCuisine;
    const nextVeg = overrides?.veg ?? vegOnly;
    const nextU100 = overrides?.u100 ?? under100;
    const nextU150 = overrides?.u150 ?? under150Active;

    const effectiveQuery =
      nextQ.trim() || (nextCuisine === "All" ? "" : nextCuisine);

    try {
      const list = await onRunSearch({
        query: effectiveQuery,
        vegOnly: nextVeg,
        maxUnder100: nextU100,
        maxPrice150: nextU150,
      });
      setResults(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (under150Active) {
      void executeFilter({ u150: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [under150Active]);

  const handleOpenDineout = async () => {
    setSubTab("dineout");
    const list = await onSearchDineout();
    setVenues(list);
  };

  const handleSelectVenue = async (venue: DineoutVenue) => {
    setActiveVenue(venue);
    const slots = await onLoadSlots(venue.id);
    setVenueSlots(slots);
  };

  return (
    <div className="space-y-5">
      {/* Sub-tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-1 text-xs font-bold">
          <button
            onClick={() => setSubTab("delivery")}
            className={`flex items-center gap-1.5 rounded-lg px-4 py-2 transition ${
              subTab === "delivery"
                ? "bg-[#FC8019] text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <UtensilsCrossed className="h-3.5 w-3.5" />
            Local Discover (Delivery)
          </button>
          <button
            onClick={() => void handleOpenDineout()}
            className={`flex items-center gap-1.5 rounded-lg px-4 py-2 transition ${
              subTab === "dineout"
                ? "bg-[#FC8019] text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            Group Dineout (Free Slots)
          </button>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200">
          <AlertCircle className="h-3.5 w-3.5" />
          Demo Sample Data — Verify on FoSCoS
        </span>
      </div>

      {subTab === "delivery" ? (
        <>
          {/* Search + Filters */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") void executeFilter();
                  }}
                  placeholder="Search Clement Town eateries, momos, laphing, thukpa..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm focus:border-[#FC8019] focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-100"
                />
              </div>
              <button
                onClick={() => void executeFilter()}
                className="rounded-xl bg-[#FC8019] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#e26d0c]"
              >
                {loading ? "Searching..." : "Search MCP"}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {CUISINE_FILTERS.map((cuisine) => (
                <button
                  key={cuisine}
                  onClick={() => {
                    setSelectedCuisine(cuisine);
                    void executeFilter({ cuisine });
                  }}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    selectedCuisine === cuisine
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {cuisine}
                </button>
              ))}

              <span className="mx-1 h-4 w-px bg-slate-200" />

              <button
                onClick={() => {
                  const next = !under100;
                  setUnder100(next);
                  void executeFilter({ u100: next });
                }}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  under100
                    ? "bg-emerald-600 text-white"
                    : "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-100"
                }`}
              >
                Under ₹100
              </button>

              <button
                onClick={() => {
                  const next = !vegOnly;
                  setVegOnly(next);
                  void executeFilter({ veg: next });
                }}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition ${
                  vegOnly
                    ? "bg-emerald-700 text-white"
                    : "bg-white text-emerald-700 ring-1 ring-emerald-300 hover:bg-emerald-50"
                }`}
              >
                <Leaf className="h-3 w-3" />
                Veg-only
              </button>

              {under150Active && (
                <button
                  onClick={() => {
                    onClearUnder150();
                    void executeFilter({ u150: false });
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-[#FC8019]"
                >
                  Mess-Skip Alt: Under ₹150 ✕
                </button>
              )}
            </div>
            <p className="text-[11px] text-slate-500">
              MCP note: <code>search_menu</code> supports{" "}
              <code>vegFilter: 1</code> (veg-only) or <code>0</code>/omitted
              (mixed) — Swiggy MCP has no non-veg-only filter.
            </p>
          </div>

          {/* Restaurant Grid */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {results.map((r) => (
              <div
                key={r.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div
                  className={`relative bg-gradient-to-br ${r.imageAccent} px-4 py-4 border-b border-slate-100`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-block rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-slate-700 ring-1 ring-slate-200">
                        {r.availabilityStatus}
                      </span>
                      <h3 className="mt-1.5 text-base font-extrabold text-slate-900">
                        {r.name}
                      </h3>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-1 text-xs font-bold text-white">
                      <Star className="h-3 w-3 fill-white" />
                      {r.avgRating.toFixed(1)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-slate-600">
                    {r.cuisines.join(", ")}
                  </p>
                  {r.offer && (
                    <p className="mt-2 inline-block rounded-lg bg-orange-50 px-2 py-0.5 text-[11px] font-bold text-[#FC8019] ring-1 ring-orange-200">
                      {r.offer}
                    </p>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div className="space-y-2 text-xs text-slate-600">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {r.distanceKm} km • {r.areaName}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        {r.deliveryTimeRange}
                      </span>
                      <span className="font-semibold text-slate-800">
                        {r.costForTwo}
                      </span>
                    </div>

                    {/* Preview of menu items under filters */}
                    <div className="mt-2 space-y-1.5 border-t border-slate-100 pt-2">
                      {r.menu
                        .filter((m) => (!vegOnly || m.isVeg) && (!under100 || m.price <= 100))
                        .slice(0, 2)
                        .map((item) => (
                          <div
                            key={item.menu_item_id}
                            className="flex items-center justify-between gap-2 text-xs"
                          >
                            <span className="truncate text-slate-700">
                              <span
                                className={`mr-1.5 inline-block h-2 w-2 rounded-full ${
                                  item.isVeg ? "bg-emerald-600" : "bg-rose-600"
                                }`}
                              />
                              {item.name}
                            </span>
                            <span className="shrink-0 font-semibold text-slate-900">
                              {formatINR(item.price)}
                            </span>
                          </div>
                        ))}
                    </div>
                  </div>

                  <div className="mt-4 flex gap-2">
                    <button
                      onClick={() => onOpenFoodTrust(r)}
                      className="flex flex-1 items-center justify-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      FoodTrust
                    </button>
                    <button
                      onClick={() => setSelectedRestaurant(r)}
                      className="flex-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-[#FC8019]"
                    >
                      View Menu
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {results.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              No matching Clement Town eateries found. Try clearing filters.
            </div>
          )}

          {/* Selected Restaurant Menu Modal */}
          {selectedRestaurant && (
            <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]">
              <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
                <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900">
                      {selectedRestaurant.name}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {selectedRestaurant.cuisines.join(", ")} •{" "}
                      {selectedRestaurant.areaName} •{" "}
                      {selectedRestaurant.deliveryTimeRange}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onOpenFoodTrust(selectedRestaurant)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      FoodTrust Sheet
                    </button>
                    <button
                      onClick={() => setSelectedRestaurant(null)}
                      className="rounded-lg px-2 py-1 text-sm font-bold text-slate-500 hover:bg-slate-100"
                    >
                      ✕
                    </button>
                  </div>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto p-5">
                  {selectedRestaurant.menu.map((item) => (
                    <div
                      key={item.menu_item_id}
                      className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 p-4 hover:border-orange-200"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-block h-2.5 w-2.5 rounded-full ${
                              item.isVeg ? "bg-emerald-600" : "bg-rose-600"
                            }`}
                          />
                          <h4 className="text-sm font-bold text-slate-900">
                            {item.name}
                          </h4>
                          {item.price <= 100 && (
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                              Under ₹100
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {item.description}
                        </p>
                        <p className="mt-1.5 text-sm font-extrabold text-slate-900">
                          {formatINR(item.price)}
                        </p>
                      </div>
                      <button
                        onClick={() => void onAddToCart(item)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-bold text-[#FC8019] hover:bg-[#FC8019] hover:text-white"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
      ) : (
        /* Group Dineout Sub-tab */
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {venues.map((v) => (
              <div
                key={v.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-extrabold text-slate-900">
                      {v.name}
                    </h3>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-0.5 text-xs font-bold text-white">
                      <Star className="h-3 w-3 fill-white" />
                      {v.rating.toFixed(1)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {v.cuisines.join(", ")} • {v.costForTwo}
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-600">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    {v.distanceKm} km • {v.areaName}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {v.highlights.map((h) => (
                      <span
                        key={h}
                        className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        {h}
                      </span>
                    ))}
                  </div>
                  <p className="mt-3 rounded-lg bg-orange-50 px-2.5 py-1 text-[11px] font-bold text-[#FC8019]">
                    {v.offer}
                  </p>
                </div>

                <button
                  onClick={() => void handleSelectVenue(v)}
                  className="mt-4 w-full rounded-xl bg-slate-900 py-2 text-xs font-bold text-white hover:bg-[#FC8019]"
                >
                  Check Free Slots (get_available_slots)
                </button>
              </div>
            ))}
          </div>

          {activeVenue && (
            <div className="rounded-2xl border border-orange-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Available FREE Slots — {activeVenue.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Select guest count and click a free slot to confirm booking
                    via <code>book_table</code>.
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <Users className="h-4 w-4 text-[#FC8019]" />
                  <span>Guests:</span>
                  <select
                    value={guestCount}
                    onChange={(e) => setGuestCount(Number(e.target.value))}
                    className="rounded-lg border border-slate-200 px-2 py-1 font-bold"
                  >
                    {[2, 3, 4, 6, 8, 10].map((n) => (
                      <option key={n} value={n}>
                        {n} guests
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {venueSlots.map((slot) => (
                  <div
                    key={slot.slotId}
                    className="rounded-xl border border-slate-200 p-3.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-extrabold text-slate-900">
                        {slot.displayTime}
                      </span>
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                        FREE ({slot.slotGroupName})
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Date: {slot.dateStr} • {slot.availableInventory} tables left
                    </p>
                    <p className="mt-1 text-xs font-medium text-slate-700">
                      {slot.deals[0]?.title}
                    </p>
                    <button
                      disabled={bookingBusy === slot.slotId}
                      onClick={async () => {
                        setBookingBusy(slot.slotId);
                        try {
                          await onBookTable({
                            venue: activeVenue,
                            slot,
                            guestCount,
                          });
                        } finally {
                          setBookingBusy(null);
                        }
                      }}
                      className="mt-3 w-full rounded-lg bg-[#FC8019] py-1.5 text-xs font-bold text-white hover:bg-[#e26d0c] disabled:opacity-50"
                    >
                      {bookingBusy === slot.slotId
                        ? "Booking..."
                        : `Book Free Table (${guestCount})`}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {dineoutBookings.length > 0 && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
              <h4 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-emerald-900">
                <CheckCircle2 className="h-4 w-4" />
                Your Confirmed Group Reservations
              </h4>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {dineoutBookings.map((b) => (
                  <div
                    key={b.orderId}
                    className="rounded-xl bg-white p-3 text-xs ring-1 ring-emerald-200"
                  >
                    <p className="font-bold text-slate-900">{b.restaurantName}</p>
                    <p className="text-slate-600">
                      {b.dateStr} at {b.displayTime} • {b.guestCount} guests
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-emerald-700">
                      Booking ID: {b.orderId} ({b.status})
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
