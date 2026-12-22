"use client";

import React, { useState } from "react";
import {
  X,
  ShoppingBag,
  Trash2,
  Tag,
  AlertTriangle,
  ShieldCheck,
  CheckCircle2,
  Minus,
  Plus,
} from "lucide-react";
import { CAMPUS_ADDRESSES } from "@/lib/seed-data";
import {
  CART_CAP_INR,
  type AppMode,
  type CartItemEntry,
  type FoodCartState,
  type FoodCoupon,
  type PlacedOrderRecord,
} from "@/lib/types";
import { formatINR } from "@/lib/utils";

interface CartDrawerProps {
  open: boolean;
  mode: AppMode;
  cart: FoodCartState;
  coupons: FoodCoupon[];
  onClose: () => void;
  onUpdateQuantity: (item: CartItemEntry, delta: number) => Promise<void>;
  onClearCart: () => Promise<void>;
  onFetchCoupons: () => Promise<void>;
  onApplyCoupon: (code: string) => Promise<string | null>;
  onPlaceOrder: (params: {
    addressId: string;
    paymentMethod: string;
    noteToRestaurant: string;
    userConfirmedOrder: boolean;
  }) => Promise<PlacedOrderRecord | null>;
}

export function CartDrawer({
  open,
  mode,
  cart,
  coupons,
  onClose,
  onUpdateQuantity,
  onClearCart,
  onFetchCoupons,
  onApplyCoupon,
  onPlaceOrder,
}: CartDrawerProps) {
  const [addressId, setAddressId] = useState(CAMPUS_ADDRESSES[0].id);
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [note, setNote] = useState("");
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [liveConfirmChecked, setLiveConfirmChecked] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [placing, setPlacing] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<PlacedOrderRecord | null>(null);

  if (!open) return null;

  const exceedsCap = cart.to_pay > CART_CAP_INR;
  const nearCap = !exceedsCap && cart.to_pay >= 800;
  const selectedAddress =
    CAMPUS_ADDRESSES.find((a) => a.id === addressId) ?? CAMPUS_ADDRESSES[0];

  const handleConfirmPlace = async () => {
    if (mode === "live" && !liveConfirmChecked) return;
    setPlacing(true);
    try {
      const order = await onPlaceOrder({
        addressId,
        paymentMethod,
        noteToRestaurant: note,
        userConfirmedOrder: true,
      });
      if (order) {
        setPlacedOrder(order);
        setConfirmModalOpen(false);
        setLiveConfirmChecked(false);
      }
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-[#FC8019]" />
            <h2 className="text-base font-bold text-slate-900">Swiggy Cart</h2>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                mode === "live"
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {mode}
            </span>
          </div>
          <div className="flex items-center gap-1">
            {cart.items.length > 0 && (
              <button
                onClick={() => void onClearCart()}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                title="Flush cart (flush_food_cart)"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              onClick={() => {
                setPlacedOrder(null);
                onClose();
              }}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {placedOrder ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
              <h3 className="mt-2 text-base font-extrabold text-emerald-900">
                Swiggy order placed successfully
              </h3>
              <p className="mt-1 text-xs text-emerald-800">
                Order ID: <strong>{placedOrder.orderId}</strong> (
                {placedOrder.mode.toUpperCase()})
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Delivering to {placedOrder.addressLabel} • Total{" "}
                <strong>{formatINR(placedOrder.totalAmount)}</strong>
              </p>
              <p className="mt-2 text-[11px] text-slate-500">
                {placedOrder.paymentMethod === "Cash"
                  ? "You can pay on the Swiggy app any time till the order reaches you, or pay on delivery."
                  : `Payment method: ${placedOrder.paymentMethod}`}
              </p>
              <button
                onClick={() => {
                  setPlacedOrder(null);
                  onClose();
                }}
                className="mt-4 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white"
              >
                Back to CampusOS
              </button>
            </div>
          ) : cart.items.length === 0 ? (
            <div className="py-16 text-center">
              <ShoppingBag className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 text-sm font-semibold text-slate-700">
                Your cart is empty
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Add items from Local Discover to test cart guardrails and MCP
                trace calls.
              </p>
            </div>
          ) : (
            <>
              <div className="rounded-xl bg-slate-50 px-3 py-2 text-xs">
                <span className="text-slate-500">Restaurant:</span>{" "}
                <strong className="text-slate-900">
                  {cart.restaurant_name}
                </strong>
              </div>

              {/* Items */}
              <div className="space-y-2.5">
                {cart.items.map((item) => (
                  <div
                    key={item.menu_item_id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-slate-900">
                        <span
                          className={`mr-1.5 inline-block h-2 w-2 rounded-full ${
                            item.isVeg ? "bg-emerald-600" : "bg-rose-600"
                          }`}
                        />
                        {item.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {formatINR(item.price)} each
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50">
                        <button
                          onClick={() => void onUpdateQuantity(item, -1)}
                          className="p-1.5 text-slate-600 hover:text-[#FC8019]"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-6 text-center text-xs font-bold">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => void onUpdateQuantity(item, 1)}
                          className="p-1.5 text-slate-600 hover:text-[#FC8019]"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="w-12 text-right text-xs font-bold text-slate-900">
                        {formatINR(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* ₹1,000 Cart Cap Guardrail */}
              <div
                className={`rounded-xl border p-3 text-xs ${
                  exceedsCap
                    ? "border-rose-300 bg-rose-50 text-rose-900"
                    : nearCap
                    ? "border-amber-300 bg-amber-50 text-amber-900"
                    : "border-emerald-200 bg-emerald-50/50 text-emerald-900"
                }`}
              >
                <div className="flex items-center justify-between font-bold">
                  <span className="flex items-center gap-1.5">
                    {exceedsCap || nearCap ? (
                      <AlertTriangle className="h-4 w-4" />
                    ) : (
                      <ShieldCheck className="h-4 w-4" />
                    )}
                    Safety Cap Check: {formatINR(cart.to_pay)} /{" "}
                    {formatINR(CART_CAP_INR)}
                  </span>
                  <span>
                    {exceedsCap ? "EXCEEDED" : nearCap ? "NEAR CAP" : "OK"}
                  </span>
                </div>
                {exceedsCap && (
                  <p className="mt-1 text-[11px]">
                    Cart exceeds the ₹1,000 student safety cap. Remove items
                    before placing the order.
                  </p>
                )}
              </div>

              {/* Coupons */}
              <div className="rounded-xl border border-slate-200 p-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <Tag className="h-3.5 w-3.5 text-[#FC8019]" />
                    Coupons (COD-valid)
                  </span>
                  <button
                    onClick={() => void onFetchCoupons()}
                    className="text-[11px] font-bold text-[#FC8019] hover:underline"
                  >
                    Refresh Offers
                  </button>
                </div>

                {couponError && (
                  <p className="mt-1.5 text-[11px] text-rose-600">
                    {couponError}
                  </p>
                )}

                <div className="mt-2 space-y-1.5">
                  {coupons.map((c) => {
                    const applied =
                      cart.applied_coupon?.couponCode === c.couponCode;
                    return (
                      <div
                        key={c.couponCode}
                        className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 p-2 text-[11px]"
                      >
                        <div>
                          <span className="font-bold text-slate-900">
                            {c.couponCode}
                          </span>
                          <p className="text-slate-500">{c.title}</p>
                        </div>
                        <button
                          onClick={async () => {
                            const err = await onApplyCoupon(c.couponCode);
                            setCouponError(err);
                          }}
                          className={`rounded-lg px-2.5 py-1 font-bold ${
                            applied
                              ? "bg-emerald-600 text-white"
                              : "border border-orange-200 bg-white text-[#FC8019] hover:bg-orange-50"
                          }`}
                        >
                          {applied ? "Applied" : "Apply"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Delivery address & note */}
              <div className="space-y-2 text-xs">
                <label className="block font-bold text-slate-700">
                  Delivery Address
                </label>
                <select
                  value={addressId}
                  onChange={(e) => setAddressId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#FC8019] focus:outline-none"
                >
                  {CAMPUS_ADDRESSES.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.annotation}
                    </option>
                  ))}
                </select>

                <label className="block pt-1 font-bold text-slate-700">
                  Note to Restaurant (optional)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g., less spicy, extra chutney"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#FC8019] focus:outline-none"
                />

                <label className="block pt-1 font-bold text-slate-700">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#FC8019] focus:outline-none"
                >
                  <option value="Cash">Cash / Pay on Delivery (COD)</option>
                  <option value="UPI">UPI (checked via payment options)</option>
                </select>
              </div>

              {/* Bill Summary */}
              <div className="space-y-1.5 rounded-xl bg-slate-50 p-3 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Item Total</span>
                  <span>{formatINR(cart.item_total)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Delivery Fee</span>
                  <span>
                    {cart.delivery_fee === 0
                      ? "FREE"
                      : formatINR(cart.delivery_fee)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>GST & Charges (5%)</span>
                  <span>{formatINR(cart.taxes)}</span>
                </div>
                {cart.coupon_discount > 0 && (
                  <div className="flex justify-between font-semibold text-emerald-700">
                    <span>Coupon Discount ({cart.applied_coupon?.couponCode})</span>
                    <span>-{formatINR(cart.coupon_discount)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-extrabold text-slate-900">
                  <span>To Pay</span>
                  <span>{formatINR(cart.to_pay)}</span>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer CTA */}
        {!placedOrder && cart.items.length > 0 && (
          <div className="border-t border-slate-200 bg-white p-4">
            <button
              disabled={exceedsCap}
              onClick={() => setConfirmModalOpen(true)}
              className="w-full rounded-xl bg-[#FC8019] py-3 text-sm font-bold text-white shadow-sm hover:bg-[#e26d0c] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
            >
              {exceedsCap
                ? `Over ₹${CART_CAP_INR} Safety Cap`
                : `Review & Place Order • ${formatINR(cart.to_pay)}`}
            </button>
          </div>
        )}
      </div>

      {/* Explicit Human Confirmation Modal */}
      {confirmModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900">
              Confirm Order Placement
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              <code>place_food_order</code> is <strong>not idempotent</strong>{" "}
              and is never auto-retried. Please review carefully.
            </p>

            <div className="mt-4 space-y-1.5 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
              <p>
                <strong>Restaurant:</strong> {cart.restaurant_name}
              </p>
              <p>
                <strong>Deliver to:</strong> {selectedAddress.annotation} (
                {selectedAddress.address})
              </p>
              <p>
                <strong>Payment:</strong> {paymentMethod}
              </p>
              <p>
                <strong>Total Bill:</strong>{" "}
                <span className="font-extrabold text-slate-900">
                  {formatINR(cart.to_pay)}
                </span>{" "}
                (Cap check: {formatINR(cart.to_pay)} / ₹1,000)
              </p>
            </div>

            {mode === "live" && (
              <label className="mt-4 flex cursor-pointer items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
                <input
                  type="checkbox"
                  checked={liveConfirmChecked}
                  onChange={(e) => setLiveConfirmChecked(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#FC8019]"
                />
                <span>
                  <strong>Confirm real Swiggy order</strong> — I understand Live
                  MCP Mode will send a real order mutation to{" "}
                  <code>mcp.swiggy.com/food</code>.
                </span>
              </label>
            )}

            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setConfirmModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                disabled={placing || (mode === "live" && !liveConfirmChecked)}
                onClick={() => void handleConfirmPlace()}
                className="rounded-xl bg-[#FC8019] px-5 py-2 text-xs font-bold text-white hover:bg-[#e26d0c] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {placing
                  ? "Placing..."
                  : mode === "live"
                  ? "Place Real Order"
                  : "Simulate Order"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
