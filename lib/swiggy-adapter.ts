import {
  CAMPUS_ADDRESSES,
  SEED_COUPONS,
  SEED_RESTAURANTS,
  buildSeedDineoutVenues,
} from "@/lib/seed-data";
import {
  type AppMode,
  type CartItemEntry,
  type DineoutBooking,
  type DineoutVenue,
  type FoodCartState,
  type FoodCoupon,
  type LocalRestaurant,
  type McpTraceEntry,
  type MenuItem,
  type PlacedOrderRecord,
  type SwiggyAddress,
  type SwiggyMcpEnvelope,
  CAMPUS_LAT,
  CAMPUS_LNG,
} from "@/lib/types";

export interface AdapterCallbacks {
  mode: AppMode;
  onTrace: (entry: McpTraceEntry) => void;
  getCart: () => FoodCartState;
  setCart: (cart: FoodCartState) => void;
  addOrder: (order: PlacedOrderRecord) => void;
  addBooking: (booking: DineoutBooking) => void;
}

const SANDBOX_DINEOUT_CACHE: DineoutVenue[] = buildSeedDineoutVenues();

function makeTraceId(): string {
  return `tr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function recomputeCart(
  base: FoodCartState,
  items: CartItemEntry[],
  coupon: FoodCoupon | null
): FoodCartState {
  const itemTotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const deliveryFee = items.length === 0 ? 0 : itemTotal >= 199 ? 0 : 25;
  const taxes = Math.round(itemTotal * 0.05);
  const validCoupon =
    coupon && itemTotal >= coupon.minCartValue ? coupon : null;
  const discount = validCoupon ? validCoupon.discountAmount : 0;
  const toPay = Math.max(0, itemTotal + deliveryFee + taxes - discount);

  return {
    cart_id: base.cart_id || "cart_sandbox_01",
    restaurant_id: items.length > 0 ? items[0].restaurant_id : null,
    restaurant_name: items.length > 0 ? items[0].restaurant_name : null,
    items,
    applied_coupon: validCoupon,
    item_total: itemTotal,
    delivery_fee: deliveryFee,
    taxes,
    coupon_discount: discount,
    to_pay: toPay,
  };
}

async function callLiveProxy<T>(
  domain: "food" | "dineout",
  toolName: string,
  args: Record<string, unknown>,
  onTrace: (entry: McpTraceEntry) => void,
  userConfirmedOrder = false
): Promise<SwiggyMcpEnvelope<T>> {
  const endpoint =
    domain === "food"
      ? "https://mcp.swiggy.com/food"
      : "https://mcp.swiggy.com/dineout";
  const start = performance.now();

  const res = await fetch("/api/mcp/call", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ domain, toolName, args, userConfirmedOrder }),
  });

  const data = (await res.json()) as {
    endpoint?: string;
    latencyMs?: number;
    httpStatus?: number;
    isError?: boolean;
    envelope?: SwiggyMcpEnvelope<T>;
    error?: string;
  };

  const latencyMs = Math.round(data.latencyMs ?? performance.now() - start);
  const isError = Boolean(data.isError) || !res.ok;
  const envelope: SwiggyMcpEnvelope<T> = data.envelope ?? {
    success: false,
    error: { message: data.error ?? `HTTP ${res.status}` },
  };

  onTrace({
    id: makeTraceId(),
    timestamp: new Date().toISOString(),
    mode: "live",
    endpoint: data.endpoint ?? endpoint,
    toolName,
    args,
    latencyMs,
    status: data.httpStatus ?? res.status,
    rpcStatus: res.status === 400 && data.error?.includes("confirmation") ? "BLOCKED" : isError ? "ERROR" : "OK",
    isError,
    structuredContent: envelope,
  });

  return envelope;
}

function recordSandboxTrace<T>(
  domain: "food" | "dineout",
  toolName: string,
  args: Record<string, unknown>,
  envelope: SwiggyMcpEnvelope<T>,
  onTrace: (entry: McpTraceEntry) => void,
  latencyMs = 28 + Math.floor(Math.random() * 45)
): SwiggyMcpEnvelope<T> {
  onTrace({
    id: makeTraceId(),
    timestamp: new Date().toISOString(),
    mode: "sandbox",
    endpoint:
      domain === "food"
        ? "https://mcp.swiggy.com/food (simulated)"
        : "https://mcp.swiggy.com/dineout (simulated)",
    toolName,
    args,
    latencyMs,
    status: 200,
    rpcStatus: envelope.success ? "OK" : "ERROR",
    isError: !envelope.success,
    structuredContent: envelope,
  });
  return envelope;
}

export function createSwiggyAdapter(ctx: AdapterCallbacks) {
  return {
    async getAddresses(): Promise<SwiggyMcpEnvelope<{ addresses: SwiggyAddress[] }>> {
      if (ctx.mode === "live") {
        return callLiveProxy("food", "get_addresses", {}, ctx.onTrace);
      }
      return recordSandboxTrace(
        "food",
        "get_addresses",
        {},
        {
          success: true,
          data: { addresses: CAMPUS_ADDRESSES },
          message: "Returned 3 saved campus hostel addresses.",
        },
        ctx.onTrace
      );
    },

    async searchRestaurants(params: {
      query: string;
      addressId?: string;
      vegOnly?: boolean;
      maxUnder100?: boolean;
      maxPrice150?: boolean;
    }): Promise<SwiggyMcpEnvelope<{ restaurants: LocalRestaurant[] }>> {
      const args: Record<string, unknown> = {
        query: params.query || "tibetan",
        ...(params.addressId
          ? { addressId: params.addressId }
          : { latitude: CAMPUS_LAT, longitude: CAMPUS_LNG }),
      };

      if (ctx.mode === "live") {
        return callLiveProxy("food", "search_restaurants", args, ctx.onTrace);
      }

      const q = (params.query || "").trim().toLowerCase();
      let list = SEED_RESTAURANTS.filter((r) => {
        if (!q || q === "all") return true;
        return (
          r.name.toLowerCase().includes(q) ||
          r.cuisines.some((c) => c.toLowerCase().includes(q)) ||
          r.menu.some(
            (m) =>
              m.name.toLowerCase().includes(q) ||
              m.category.toLowerCase().includes(q)
          )
        );
      });

      if (params.vegOnly) {
        list = list.filter((r) => r.veg || r.menu.some((m) => m.isVeg));
      }
      if (params.maxUnder100) {
        list = list.filter((r) => r.menu.some((m) => m.price <= 100));
      } else if (params.maxPrice150) {
        list = list.filter((r) => r.menu.some((m) => m.price <= 150));
      }

      return recordSandboxTrace(
        "food",
        "search_restaurants",
        args,
        {
          success: true,
          data: { restaurants: list },
          message: `Found ${list.length} open eateries near Graphic Era University, Clement Town.`,
        },
        ctx.onTrace
      );
    },

    async searchMenu(params: {
      query: string;
      restaurantIdOfAddedItem?: string;
      vegFilter?: 0 | 1; // Official Swiggy schema: vegFilter 1 = veg-only, 0/omitted = mixed
    }): Promise<SwiggyMcpEnvelope<{ items: MenuItem[] }>> {
      const args: Record<string, unknown> = {
        query: params.query,
        latitude: CAMPUS_LAT,
        longitude: CAMPUS_LNG,
        ...(params.restaurantIdOfAddedItem
          ? { restaurantIdOfAddedItem: params.restaurantIdOfAddedItem }
          : {}),
        ...(params.vegFilter !== undefined ? { vegFilter: params.vegFilter } : {}),
      };

      if (ctx.mode === "live") {
        return callLiveProxy("food", "search_menu", args, ctx.onTrace);
      }

      const q = params.query.toLowerCase();
      const items = SEED_RESTAURANTS.flatMap((r) => r.menu).filter((m) => {
        if (
          params.restaurantIdOfAddedItem &&
          m.restaurant_id !== params.restaurantIdOfAddedItem
        ) {
          return false;
        }
        if (params.vegFilter === 1 && !m.isVeg) return false;
        return (
          !q ||
          m.name.toLowerCase().includes(q) ||
          m.category.toLowerCase().includes(q)
        );
      });

      return recordSandboxTrace(
        "food",
        "search_menu",
        args,
        {
          success: true,
          data: { items },
        },
        ctx.onTrace
      );
    },

    async getRestaurantMenu(
      restaurantId: string
    ): Promise<SwiggyMcpEnvelope<{ restaurant: LocalRestaurant | null; items: MenuItem[] }>> {
      const args = {
        restaurantId,
        latitude: CAMPUS_LAT,
        longitude: CAMPUS_LNG,
      };
      if (ctx.mode === "live") {
        return callLiveProxy("food", "get_restaurant_menu", args, ctx.onTrace);
      }
      const rest = SEED_RESTAURANTS.find((r) => r.id === restaurantId) ?? null;
      return recordSandboxTrace(
        "food",
        "get_restaurant_menu",
        args,
        {
          success: Boolean(rest),
          data: { restaurant: rest, items: rest?.menu ?? [] },
          error: rest ? null : { message: "Restaurant not found in sandbox catalog." },
        },
        ctx.onTrace
      );
    },

    async getFoodCart(
      addressId = CAMPUS_ADDRESSES[0].id
    ): Promise<SwiggyMcpEnvelope<FoodCartState>> {
      const args = { addressId };
      if (ctx.mode === "live") {
        return callLiveProxy("food", "get_food_cart", args, ctx.onTrace);
      }
      const cart = ctx.getCart();
      return recordSandboxTrace(
        "food",
        "get_food_cart",
        args,
        {
          success: true,
          data: cart,
        },
        ctx.onTrace
      );
    },

    async updateFoodCart(params: {
      restaurantId: string;
      restaurantName: string;
      cartItems: CartItemEntry[];
      addressId?: string;
    }): Promise<SwiggyMcpEnvelope<FoodCartState>> {
      const args = {
        restaurantId: params.restaurantId,
        restaurantName: params.restaurantName,
        addressId: params.addressId ?? CAMPUS_ADDRESSES[0].id,
        cartItems: params.cartItems.map((i) => ({
          menu_item_id: i.menu_item_id,
          quantity: i.quantity,
        })),
      };

      if (ctx.mode === "live") {
        return callLiveProxy("food", "update_food_cart", args, ctx.onTrace);
      }

      const current = ctx.getCart();
      const filtered = params.cartItems.filter((i) => i.quantity > 0);
      const next = recomputeCart(
        current,
        filtered,
        filtered.length > 0 && current.restaurant_id === params.restaurantId
          ? current.applied_coupon
          : null
      );
      ctx.setCart(next);

      return recordSandboxTrace(
        "food",
        "update_food_cart",
        args,
        {
          success: true,
          data: next,
          message:
            filtered.length > 0
              ? `Updated cart for ${params.restaurantName} (${filtered.reduce((s, x) => s + x.quantity, 0)} items).`
              : "Cart cleared.",
        },
        ctx.onTrace
      );
    },

    async flushFoodCart(): Promise<SwiggyMcpEnvelope<FoodCartState>> {
      if (ctx.mode === "live") {
        return callLiveProxy("food", "flush_food_cart", {}, ctx.onTrace);
      }
      const empty = recomputeCart(ctx.getCart(), [], null);
      ctx.setCart(empty);
      return recordSandboxTrace(
        "food",
        "flush_food_cart",
        {},
        {
          success: true,
          data: empty,
          message: "Food delivery cart flushed.",
        },
        ctx.onTrace
      );
    },

    async fetchFoodCoupons(params: {
      restaurantId: string;
      addressId?: string;
    }): Promise<SwiggyMcpEnvelope<{ coupons: FoodCoupon[] }>> {
      const args = {
        restaurantId: params.restaurantId,
        addressId: params.addressId ?? CAMPUS_ADDRESSES[0].id,
      };
      if (ctx.mode === "live") {
        return callLiveProxy("food", "fetch_food_coupons", args, ctx.onTrace);
      }
      return recordSandboxTrace(
        "food",
        "fetch_food_coupons",
        args,
        {
          success: true,
          data: { coupons: SEED_COUPONS },
          message: "COD-valid campus coupons returned.",
        },
        ctx.onTrace
      );
    },

    async applyFoodCoupon(params: {
      couponCode: string;
      addressId?: string;
    }): Promise<SwiggyMcpEnvelope<FoodCartState>> {
      const args = {
        couponCode: params.couponCode,
        addressId: params.addressId ?? CAMPUS_ADDRESSES[0].id,
        cartId: ctx.getCart().cart_id,
      };
      if (ctx.mode === "live") {
        return callLiveProxy("food", "apply_food_coupon", args, ctx.onTrace);
      }
      const current = ctx.getCart();
      const coupon = SEED_COUPONS.find(
        (c) => c.couponCode.toUpperCase() === params.couponCode.toUpperCase()
      );
      if (!coupon) {
        return recordSandboxTrace(
          "food",
          "apply_food_coupon",
          args,
          {
            success: false,
            error: { message: `Coupon ${params.couponCode} not found.` },
          },
          ctx.onTrace
        );
      }
      if (current.item_total < coupon.minCartValue) {
        return recordSandboxTrace(
          "food",
          "apply_food_coupon",
          args,
          {
            success: false,
            error: {
              message: `Minimum cart value ₹${coupon.minCartValue} required for ${coupon.couponCode}.`,
            },
          },
          ctx.onTrace
        );
      }
      const next = recomputeCart(current, current.items, coupon);
      ctx.setCart(next);
      return recordSandboxTrace(
        "food",
        "apply_food_coupon",
        args,
        {
          success: true,
          data: next,
          message: `Applied ${coupon.couponCode} — saved ₹${coupon.discountAmount}!`,
        },
        ctx.onTrace
      );
    },

    async placeFoodOrder(params: {
      addressId: string;
      paymentMethod?: string;
      noteToRestaurant?: string;
      userConfirmedOrder: boolean;
    }): Promise<SwiggyMcpEnvelope<PlacedOrderRecord>> {
      const args = {
        addressId: params.addressId,
        paymentMethod: params.paymentMethod ?? "Cash",
        ...(params.noteToRestaurant
          ? { noteToRestaurant: params.noteToRestaurant }
          : {}),
      };

      if (ctx.mode === "live") {
        return callLiveProxy(
          "food",
          "place_food_order",
          args,
          ctx.onTrace,
          params.userConfirmedOrder
        );
      }

      const cart = ctx.getCart();
      const addr =
        CAMPUS_ADDRESSES.find((a) => a.id === params.addressId) ??
        CAMPUS_ADDRESSES[0];

      const order: PlacedOrderRecord = {
        orderId: `SWG-GEU-${Date.now().toString().slice(-6)}`,
        restaurantName: cart.restaurant_name ?? "Campus Partner",
        items: cart.items,
        totalAmount: cart.to_pay,
        status: "CONFIRMED",
        mode: "sandbox",
        addressLabel: addr.annotation,
        createdAt: new Date().toISOString(),
        paymentMethod: params.paymentMethod ?? "Cash",
      };

      ctx.addOrder(order);
      ctx.setCart(recomputeCart(cart, [], null));

      return recordSandboxTrace(
        "food",
        "place_food_order",
        args,
        {
          success: true,
          data: order,
          message: "Simulated Swiggy order placed successfully (Sandbox Mode).",
        },
        ctx.onTrace,
        140
      );
    },

    async searchDineoutVenues(
      query = "cafe"
    ): Promise<SwiggyMcpEnvelope<{ restaurants: DineoutVenue[] }>> {
      const args = {
        query,
        latitude: CAMPUS_LAT,
        longitude: CAMPUS_LNG,
        limit: 10,
      };
      if (ctx.mode === "live") {
        return callLiveProxy(
          "dineout",
          "search_restaurants_dineout",
          args,
          ctx.onTrace
        );
      }
      return recordSandboxTrace(
        "dineout",
        "search_restaurants_dineout",
        args,
        {
          success: true,
          data: { restaurants: SANDBOX_DINEOUT_CACHE },
          message: `Found ${SANDBOX_DINEOUT_CACHE.length} group-friendly venues near Clement Town.`,
        },
        ctx.onTrace
      );
    },

    async getAvailableSlots(params: {
      restaurantId: string;
      date?: string;
    }): Promise<SwiggyMcpEnvelope<{ slots: DineoutVenue["slots"] }>> {
      const date = params.date ?? new Date().toISOString().slice(0, 10);
      const args = {
        restaurantId: params.restaurantId,
        date,
        latitude: CAMPUS_LAT,
        longitude: CAMPUS_LNG,
      };
      if (ctx.mode === "live") {
        return callLiveProxy("dineout", "get_available_slots", args, ctx.onTrace);
      }
      const venue = SANDBOX_DINEOUT_CACHE.find(
        (v) => v.id === params.restaurantId
      );
      return recordSandboxTrace(
        "dineout",
        "get_available_slots",
        args,
        {
          success: true,
          data: { slots: venue?.slots ?? [] },
          message: `Loaded available FREE table slots for ${venue?.name ?? params.restaurantId}.`,
        },
        ctx.onTrace
      );
    },

    async bookTable(params: {
      restaurantId: string;
      restaurantName: string;
      slotId: number;
      itemId: string;
      reservationTime: number;
      guestCount: number;
      displayTime: string;
      dateStr: string;
      dealTitle: string;
      latitude: number;
      longitude: number;
      userConfirmedOrder: boolean;
    }): Promise<SwiggyMcpEnvelope<DineoutBooking>> {
      const args = {
        restaurantId: params.restaurantId,
        slotId: params.slotId,
        itemId: params.itemId,
        reservationTime: params.reservationTime,
        guestCount: params.guestCount,
        latitude: params.latitude,
        longitude: params.longitude,
      };

      if (ctx.mode === "live") {
        return callLiveProxy(
          "dineout",
          "book_table",
          args,
          ctx.onTrace,
          params.userConfirmedOrder
        );
      }

      const booking: DineoutBooking = {
        orderId: `DO-GEU-${Date.now().toString().slice(-5)}`,
        restaurantId: params.restaurantId,
        restaurantName: params.restaurantName,
        slotId: params.slotId,
        displayTime: params.displayTime,
        dateStr: params.dateStr,
        guestCount: params.guestCount,
        dealTitle: params.dealTitle,
        status: "CONFIRMED",
        createdAt: new Date().toISOString(),
      };
      ctx.addBooking(booking);

      return recordSandboxTrace(
        "dineout",
        "book_table",
        args,
        {
          success: true,
          data: booking,
          message: `Confirmed FREE table for ${params.guestCount} at ${params.restaurantName} (${params.displayTime}).`,
        },
        ctx.onTrace,
        125
      );
    },
  };
}
