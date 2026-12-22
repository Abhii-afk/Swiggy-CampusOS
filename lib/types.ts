export type AppRole = "student" | "vendor" | "triage";
export type AppMode = "sandbox" | "live";
export type StudentTab = "mess" | "discover" | "rescue";
export type HostelName = "Netaji Subhash Chandra Hostel" | "Sai Hostel";
export type MealSlot = "Breakfast" | "Lunch" | "Dinner";
export type MealDay = "Today" | "Tomorrow";

export interface FssaiValidationResult {
  license: string;
  isValid: boolean;
  isUttarakhandFormat: boolean;
  categoryCode: string | null;
  categoryLabel: string;
  stateCode: string | null;
  stateLabel: string;
  statusNote: string;
}

export interface FoodTrustProfile {
  fssaiLicense: string;
  fssaiVerifiedLabel: string;
  hraaRating: number; // 1–5 stars
  lastInspectionDate: string; // ISO date
  auditScope: string;
  tasteRating: number; // e.g. 4.4
  tasteVotes: string;
  sampleDisclaimer: string;
}

export interface MenuItem {
  menu_item_id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  isVeg: boolean;
  inStock: number;
  restaurant_id: string;
  restaurant_name: string;
}

export interface LocalRestaurant {
  id: string;
  name: string;
  cuisines: string[];
  avgRating: number;
  totalRatings: string;
  costForTwo: string;
  areaName: string;
  distanceKm: number;
  deliveryTimeMinutes: number;
  deliveryTimeRange: string;
  veg: boolean;
  availabilityStatus: "OPEN" | "CLOSED" | "UNAVAILABLE";
  offer?: string;
  isDemoSample: boolean;
  imageAccent: string;
  foodTrust: FoodTrustProfile;
  menu: MenuItem[];
}

export interface DineoutDeal {
  itemId: string;
  ticketId: string;
  slotId: number;
  title: string;
  discountPercentage?: number;
  displayFee?: string;
  bookingPrice: number;
  isFree: boolean;
  availableInventory: number;
  dealCategory?: string;
}

export interface DineoutSlot {
  isFree: boolean;
  slotId: number;
  displayTime: string;
  reservationTime: number;
  slotGroupName: "Breakfast" | "Lunch" | "Dinner";
  availableInventory: number;
  dateStr: string;
  deals: DineoutDeal[];
}

export interface DineoutVenue {
  id: string;
  name: string;
  cuisines: string[];
  rating: number;
  costForTwo: string;
  distanceKm: number;
  areaName: string;
  highlights: string[];
  offer: string;
  latitude: number;
  longitude: number;
  isDemoSample: boolean;
  slots: DineoutSlot[];
}

export interface DineoutBooking {
  orderId: string;
  restaurantId: string;
  restaurantName: string;
  slotId: number;
  displayTime: string;
  dateStr: string;
  guestCount: number;
  dealTitle: string;
  status: "CONFIRMED" | "PENDING_PAYMENT";
  createdAt: string;
}

export interface MessMeal {
  id: string;
  day: MealDay;
  hostel: HostelName;
  slot: MealSlot;
  timeWindow: string;
  cutoffLabel: string;
  cutoffPassed: boolean;
  menu: string[];
  calories: number;
  expectedStudents: number;
  baseWasteKg: number;
  status: "eating" | "skipped";
  skipCreditAmount: number;
}

export interface RescueDrop {
  id: string;
  outletName: string;
  boxTitle: string;
  itemsSummary: string;
  category: "Momos & Tibetan" | "North Indian" | "Bakery & Cafe" | "Hostel Special";
  originalPrice: number;
  rescuePrice: number;
  qtyTotal: number;
  qtyLeft: number;
  preparedAt: string;
  expiresAt: string;
  pickupWindow: string;
  pickupPoint: string;
  sealedPackaging: boolean;
  isVeg: boolean;
}

export interface RescueReservation {
  id: string;
  dropId: string;
  outletName: string;
  boxTitle: string;
  pickupCode: string;
  pickupPoint: string;
  pickupWindow: string;
  paidAmount: number;
  savedAmount: number;
  reservedAt: string;
}

export interface FoodWatchReport {
  id: string;
  outletName: string;
  mealDate: string;
  symptoms: string[];
  notes: string;
  submittedAt: string;
  anonymous: true;
  source: "pre-seeded-demo" | "student-submission";
}

export interface CartItemEntry {
  menu_item_id: string;
  name: string;
  price: number;
  isVeg: boolean;
  quantity: number;
  restaurant_id: string;
  restaurant_name: string;
}

export interface FoodCoupon {
  couponCode: string;
  title: string;
  description: string;
  discountAmount: number;
  minCartValue: number;
  codValid: boolean;
}

export interface FoodCartState {
  cart_id: string;
  restaurant_id: string | null;
  restaurant_name: string | null;
  items: CartItemEntry[];
  applied_coupon: FoodCoupon | null;
  item_total: number;
  delivery_fee: number;
  taxes: number;
  coupon_discount: number;
  to_pay: number;
}

export interface PlacedOrderRecord {
  orderId: string;
  restaurantName: string;
  items: CartItemEntry[];
  totalAmount: number;
  status: string;
  mode: AppMode;
  addressLabel: string;
  createdAt: string;
  paymentMethod: string;
}

export interface WalletState {
  monthlyBudget: number;
  spent: number;
  messSavings: number;
  rescueSavings: number;
}

export interface SwiggyAddress {
  id: string;
  annotation: string;
  address: string;
  latitude: number;
  longitude: number;
}

export interface McpTraceEntry {
  id: string;
  timestamp: string;
  mode: AppMode;
  endpoint: string;
  toolName: string;
  args: Record<string, unknown>;
  latencyMs: number;
  status: number;
  rpcStatus: "OK" | "ERROR" | "BLOCKED";
  isError: boolean;
  structuredContent: unknown;
}

/**
 * Standard Swiggy MCP envelope returned by structuredContent or content[0].text
 */
export interface SwiggyMcpEnvelope<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: {
    message: string;
    reportId?: string;
    reportHint?: string;
  } | null;
  booking?: unknown;
}

export interface AppDemoState {
  wallet: WalletState;
  messMeals: MessMeal[];
  rescueDrops: RescueDrop[];
  reservations: RescueReservation[];
  foodWatchReports: FoodWatchReport[];
  cart: FoodCartState;
  orders: PlacedOrderRecord[];
  dineoutBookings: DineoutBooking[];
}

export const CART_CAP_INR = 1000;
export const MESS_SKIP_CREDIT_INR = 45;
export const CAMPUS_LAT = 30.2686;
export const CAMPUS_LNG = 77.9931;
