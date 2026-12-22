"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Utensils, Compass, Sparkles } from "lucide-react";
import {
  SEED_COUPONS,
  SEED_RESTAURANTS,
  buildInitialDemoState,
  buildSeedDineoutVenues,
} from "@/lib/seed-data";
import { createSwiggyAdapter } from "@/lib/swiggy-adapter";
import type {
  AppDemoState,
  AppMode,
  AppRole,
  CartItemEntry,
  DineoutSlot,
  DineoutVenue,
  FoodCoupon,
  LocalRestaurant,
  McpTraceEntry,
  MenuItem,
  RescueDrop,
  RescueReservation,
  StudentTab,
} from "@/lib/types";
import { TopNav } from "@/components/TopNav";
import { SmartMessTab } from "@/components/SmartMessTab";
import { LocalDiscoverTab } from "@/components/LocalDiscoverTab";
import { CampusRescueTab } from "@/components/CampusRescueTab";
import { FoodTrustDrawer } from "@/components/FoodTrustDrawer";
import { FoodWatchModal } from "@/components/FoodWatchModal";
import { FoodWatchTriageView } from "@/components/FoodWatchTriageView";
import { VendorDashboard } from "@/components/VendorDashboard";
import { CartDrawer } from "@/components/CartDrawer";
import { McpTraceDrawer } from "@/components/McpTraceDrawer";

const STORAGE_KEY = "swiggy_campusos_demo_v1";

export function CampusOsApp() {
  const [state, setState] = useState<AppDemoState>(() => buildInitialDemoState());
  const [hydrated, setHydrated] = useState(false);

  const [role, setRole] = useState<AppRole>("student");
  const [mode, setMode] = useState<AppMode>("sandbox");
  const [activeTab, setActiveTab] = useState<StudentTab>("mess");
  const [under150Active, setUnder150Active] = useState(false);

  const [cartOpen, setCartOpen] = useState(false);
  const [traceOpen, setTraceOpen] = useState(false);
  const [foodTrustRest, setFoodTrustRest] = useState<LocalRestaurant | null>(null);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportDefaultOutlet, setReportDefaultOutlet] = useState("");
  const [liveAuthenticated, setLiveAuthenticated] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [traces, setTraces] = useState<McpTraceEntry[]>([]);
  const [coupons, setCoupons] = useState<FoodCoupon[]>(SEED_COUPONS);
  const [dineoutVenues] = useState<DineoutVenue[]>(() => buildSeedDineoutVenues());

  const stateRef = useRef(state);
  stateRef.current = state;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 3200);
  }, []);

  // Load persisted state from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as AppDemoState;
        if (parsed && parsed.wallet && parsed.messMeals && parsed.rescueDrops) {
          setState(parsed);
        }
      }
    } catch {
      // Ignore corrupt localStorage
    } finally {
      setHydrated(true);
    }
  }, []);

  // Persist to localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state, hydrated]);

  // Check Live OAuth status + URL query feedback
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("mode") === "live") {
      setMode("live");
    }
    if (params.get("connected") === "1") {
      showToast("Connected to Swiggy MCP via OAuth 2.1 + PKCE!");
    }
    if (params.get("authError")) {
      showToast(`OAuth error: ${params.get("authError")}`);
    }

    fetch("/api/auth/status")
      .then((r) => r.json())
      .then((d: { authenticated?: boolean }) => {
        setLiveAuthenticated(Boolean(d.authenticated));
      })
      .catch(() => undefined);
  }, [showToast]);

  const adapter = useMemo(
    () =>
      createSwiggyAdapter({
        mode,
        onTrace: (entry) => {
          setTraces((prev) => [entry, ...prev].slice(0, 60));
        },
        getCart: () => stateRef.current.cart,
        setCart: (cart) => setState((prev) => ({ ...prev, cart })),
        addOrder: (order) =>
          setState((prev) => ({
            ...prev,
            orders: [order, ...prev.orders],
            wallet: {
              ...prev.wallet,
              spent: prev.wallet.spent + order.totalAmount,
            },
          })),
        addBooking: (booking) =>
          setState((prev) => ({
            ...prev,
            dineoutBookings: [booking, ...prev.dineoutBookings],
          })),
      }),
    [mode]
  );

  // Handlers
  const handleToggleMessMeal = (mealId: string) => {
    setState((prev) => {
      const meal = prev.messMeals.find((m) => m.id === mealId);
      if (!meal || meal.cutoffPassed) return prev;
      const skipping = meal.status === "eating";
      const nextMeals = prev.messMeals.map((m) =>
        m.id === mealId
          ? { ...m, status: skipping ? ("skipped" as const) : ("eating" as const) }
          : m
      );
      const nextMessSavings = Math.max(
        0,
        prev.wallet.messSavings +
          (skipping ? meal.skipCreditAmount : -meal.skipCreditAmount)
      );
      showToast(
        skipping
          ? `Skipped ${meal.slot} — +₹${meal.skipCreditAmount} added to Wallet!`
          : `Switched back to Eating for ${meal.slot}.`
      );
      return {
        ...prev,
        messMeals: nextMeals,
        wallet: { ...prev.wallet, messSavings: nextMessSavings },
      };
    });
  };

  const handleAddToCart = async (item: MenuItem) => {
    const curr = stateRef.current.cart;
    let nextItems: CartItemEntry[];

    if (curr.restaurant_id && curr.restaurant_id !== item.restaurant_id) {
      nextItems = [
        {
          menu_item_id: item.menu_item_id,
          name: item.name,
          price: item.price,
          isVeg: item.isVeg,
          quantity: 1,
          restaurant_id: item.restaurant_id,
          restaurant_name: item.restaurant_name,
        },
      ];
      showToast(`Replaced cart with ${item.restaurant_name}`);
    } else {
      const existing = curr.items.find(
        (i) => i.menu_item_id === item.menu_item_id
      );
      if (existing) {
        nextItems = curr.items.map((i) =>
          i.menu_item_id === item.menu_item_id
            ? { ...i, quantity: i.quantity + 1 }
            : i
        );
      } else {
        nextItems = [
          ...curr.items,
          {
            menu_item_id: item.menu_item_id,
            name: item.name,
            price: item.price,
            isVeg: item.isVeg,
            quantity: 1,
            restaurant_id: item.restaurant_id,
            restaurant_name: item.restaurant_name,
          },
        ];
      }
      showToast(`Added ${item.name} to cart`);
    }

    await adapter.updateFoodCart({
      restaurantId: item.restaurant_id,
      restaurantName: item.restaurant_name,
      cartItems: nextItems,
    });
    await adapter.getFoodCart();
  };

  const handleUpdateCartQuantity = async (
    item: CartItemEntry,
    delta: number
  ) => {
    const curr = stateRef.current.cart;
    const nextItems = curr.items
      .map((i) =>
        i.menu_item_id === item.menu_item_id
          ? { ...i, quantity: i.quantity + delta }
          : i
      )
      .filter((i) => i.quantity > 0);

    await adapter.updateFoodCart({
      restaurantId: item.restaurant_id,
      restaurantName: item.restaurant_name,
      cartItems: nextItems,
    });
    await adapter.getFoodCart();
  };

  const handleReserveRescue = (dropId: string): RescueReservation | null => {
    const drop = stateRef.current.rescueDrops.find((d) => d.id === dropId);
    if (!drop || drop.qtyLeft <= 0) return null;

    const saved = Math.max(0, drop.originalPrice - drop.rescuePrice);
    const reservation: RescueReservation = {
      id: `res_${Date.now()}`,
      dropId: drop.id,
      outletName: drop.outletName,
      boxTitle: drop.boxTitle,
      pickupCode: `GEU-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      pickupPoint: drop.pickupPoint,
      pickupWindow: drop.pickupWindow,
      paidAmount: drop.rescuePrice,
      savedAmount: saved,
      reservedAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      rescueDrops: prev.rescueDrops.map((d) =>
        d.id === dropId ? { ...d, qtyLeft: Math.max(0, d.qtyLeft - 1) } : d
      ),
      reservations: [reservation, ...prev.reservations],
      wallet: {
        ...prev.wallet,
        spent: prev.wallet.spent + drop.rescuePrice,
        rescueSavings: prev.wallet.rescueSavings + saved,
      },
    }));

    showToast(`Reserved! Saved ₹${saved} into your Wallet.`);
    return reservation;
  };

  const handleCreateRescueDrop = (drop: Omit<RescueDrop, "id">) => {
    const next: RescueDrop = {
      ...drop,
      id: `resc_${Date.now().toString(36)}`,
    };
    setState((prev) => ({
      ...prev,
      rescueDrops: [next, ...prev.rescueDrops],
    }));
    showToast(`Published new rescue drop: ${next.boxTitle}`);
  };

  const handleResetDemo = () => {
    const fresh = buildInitialDemoState();
    setState(fresh);
    setTraces([]);
    setUnder150Active(false);
    localStorage.removeItem(STORAGE_KEY);
    showToast("Demo state reset to fresh Clement Town seed data.");
  };

  const cartCount = state.cart.items.reduce((s, i) => s + i.quantity, 0);

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <TopNav
        role={role}
        onRoleChange={setRole}
        mode={mode}
        onModeChange={(next) => {
          setMode(next);
          showToast(
            next === "live"
              ? "Switched to Live Swiggy MCP Mode."
              : "Switched to Simulated Sandbox Mode."
          );
        }}
        wallet={state.wallet}
        cartCount={cartCount}
        traceCount={traces.length}
        liveAuthenticated={liveAuthenticated}
        onOpenCart={() => {
          setCartOpen(true);
          void adapter.getFoodCart();
        }}
        onToggleTrace={() => setTraceOpen((v) => !v)}
        onOpenFoodWatch={() => {
          setReportDefaultOutlet("");
          setReportModalOpen(true);
        }}
        onResetDemo={handleResetDemo}
        onConnectLive={() => {
          window.location.href = "/api/auth/login";
        }}
        onLogoutLive={async () => {
          await fetch("/api/auth/logout", { method: "POST" });
          setLiveAuthenticated(false);
          setMode("sandbox");
          showToast("Disconnected from Swiggy MCP OAuth session.");
        }}
      />

      <main className="mx-auto max-w-7xl px-4 py-6">
        {role === "student" && (
          <>
            {/* Student Primary Module Tabs */}
            <div className="mb-6 flex flex-wrap gap-2">
              {(
                [
                  { id: "mess", label: "Smart Mess", icon: Utensils },
                  {
                    id: "discover",
                    label: "Local Discover & Dineout",
                    icon: Compass,
                  },
                  { id: "rescue", label: "Campus Rescue", icon: Sparkles },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold transition ${
                    activeTab === id
                      ? "bg-[#FC8019] text-white shadow-sm"
                      : "border border-slate-200 bg-white text-slate-700 hover:border-orange-200 hover:text-[#FC8019]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              ))}
            </div>

            {activeTab === "mess" && (
              <SmartMessTab
                meals={state.messMeals}
                onToggleMeal={handleToggleMessMeal}
                onOrderAlternative={() => {
                  setUnder150Active(true);
                  setActiveTab("discover");
                }}
              />
            )}

            {activeTab === "discover" && (
              <LocalDiscoverTab
                restaurants={SEED_RESTAURANTS}
                dineoutVenues={dineoutVenues}
                dineoutBookings={state.dineoutBookings}
                under150Active={under150Active}
                onClearUnder150={() => setUnder150Active(false)}
                onRunSearch={async (params) => {
                  const res = await adapter.searchRestaurants(params);
                  if (!res.success) {
                    showToast(res.error?.message ?? "Search failed");
                    return [];
                  }
                  return res.data?.restaurants ?? SEED_RESTAURANTS;
                }}
                onSearchDineout={async () => {
                  const res = await adapter.searchDineoutVenues("cafe");
                  if (!res.success) {
                    showToast(res.error?.message ?? "Dineout search failed");
                    return dineoutVenues;
                  }
                  return res.data?.restaurants ?? dineoutVenues;
                }}
                onLoadSlots={async (restaurantId) => {
                  const res = await adapter.getAvailableSlots({ restaurantId });
                  if (!res.success) {
                    showToast(res.error?.message ?? "Could not fetch slots");
                    return [];
                  }
                  return res.data?.slots ?? [];
                }}
                onBookTable={async ({
                  venue,
                  slot,
                  guestCount,
                }: {
                  venue: DineoutVenue;
                  slot: DineoutSlot;
                  guestCount: number;
                }) => {
                  const deal = slot.deals[0];
                  const res = await adapter.bookTable({
                    restaurantId: venue.id,
                    restaurantName: venue.name,
                    slotId: slot.slotId,
                    itemId: deal?.itemId ?? `${venue.id}-${slot.slotId}`,
                    reservationTime: slot.reservationTime,
                    guestCount,
                    displayTime: slot.displayTime,
                    dateStr: slot.dateStr,
                    dealTitle: deal?.title ?? "Free Table",
                    latitude: venue.latitude,
                    longitude: venue.longitude,
                    userConfirmedOrder: true,
                  });
                  showToast(
                    res.success
                      ? `Booked table at ${venue.name} for ${guestCount}!`
                      : res.error?.message ?? "Booking failed"
                  );
                }}
                onOpenFoodTrust={(r) => setFoodTrustRest(r)}
                onAddToCart={handleAddToCart}
              />
            )}

            {activeTab === "rescue" && (
              <CampusRescueTab
                drops={state.rescueDrops}
                reservations={state.reservations}
                onReserveDrop={handleReserveRescue}
              />
            )}
          </>
        )}

        {role === "vendor" && (
          <VendorDashboard
            meals={state.messMeals}
            rescueDrops={state.rescueDrops}
            reservations={state.reservations}
            onCreateRescueDrop={handleCreateRescueDrop}
          />
        )}

        {role === "triage" && (
          <FoodWatchTriageView
            reports={state.foodWatchReports}
            onOpenReportModal={() => {
              setReportDefaultOutlet("Demo Stall A — Clement Town");
              setReportModalOpen(true);
            }}
          />
        )}
      </main>

      {/* Drawers & Modals */}
      <FoodTrustDrawer
        restaurant={foodTrustRest}
        onClose={() => setFoodTrustRest(null)}
        onOpenReport={(outlet) => {
          setReportDefaultOutlet(outlet);
          setReportModalOpen(true);
        }}
      />

      <FoodWatchModal
        open={reportModalOpen}
        defaultOutlet={reportDefaultOutlet}
        onClose={() => setReportModalOpen(false)}
        onSubmit={(payload) => {
          setState((prev) => ({
            ...prev,
            foodWatchReports: [
              {
                id: `fw_${Date.now().toString(36)}`,
                outletName: payload.outletName,
                mealDate: payload.mealDate,
                symptoms: payload.symptoms,
                notes: payload.notes,
                submittedAt: new Date().toISOString(),
                anonymous: true,
                source: "student-submission",
              },
              ...prev.foodWatchReports,
            ],
          }));
          showToast("Anonymous FoodWatch signal logged for private review.");
        }}
      />

      <CartDrawer
        open={cartOpen}
        mode={mode}
        cart={state.cart}
        coupons={coupons}
        onClose={() => setCartOpen(false)}
        onUpdateQuantity={handleUpdateCartQuantity}
        onClearCart={async () => {
          await adapter.flushFoodCart();
          showToast("Cart flushed.");
        }}
        onFetchCoupons={async () => {
          const rid = state.cart.restaurant_id ?? SEED_RESTAURANTS[0].id;
          const res = await adapter.fetchFoodCoupons({ restaurantId: rid });
          if (res.success && res.data?.coupons) {
            setCoupons(res.data.coupons);
            showToast("Fetched COD-valid coupons.");
          }
        }}
        onApplyCoupon={async (code) => {
          const res = await adapter.applyFoodCoupon({ couponCode: code });
          if (!res.success) {
            return res.error?.message ?? "Could not apply coupon.";
          }
          showToast(res.message ?? `Applied ${code}`);
          return null;
        }}
        onPlaceOrder={async ({
          addressId,
          paymentMethod,
          noteToRestaurant,
          userConfirmedOrder,
        }) => {
          const res = await adapter.placeFoodOrder({
            addressId,
            paymentMethod,
            noteToRestaurant,
            userConfirmedOrder,
          });
          if (!res.success || !res.data) {
            showToast(res.error?.message ?? "Order placement failed.");
            return null;
          }
          showToast(`Order ${res.data.orderId} confirmed!`);
          return res.data;
        }}
      />

      <McpTraceDrawer
        open={traceOpen}
        traces={traces}
        onClose={() => setTraceOpen(false)}
        onClear={() => setTraces([])}
      />

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 z-[70] -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
