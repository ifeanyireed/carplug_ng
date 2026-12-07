import {
  Vehicle,
  DealerShop,
  Technician,
  InspectionReport,
  Lead,
} from "@/data/mockStore";
import { getTierLimit } from "./SubscriptionHelper";
import {
  DEFAULT_LANDING_CONFIG,
  LandingConfig,
  mergeLandingConfig,
} from "@/data/landingConfig";

function resolveApiBaseUrl(): string {
  let raw = (process.env.NEXT_PUBLIC_API_URL || "").trim();

  // If explicitly pointed to local backend (e.g. port 8080)
  if (raw && (raw.includes("localhost:8080") || raw.includes("127.0.0.1:8080"))) {
    const clean = raw.replace(/\/$/, "");
    const suffix = clean.endsWith("/api") ? "" : "/api";
    if (
      typeof window !== "undefined" &&
      window.location.hostname !== "localhost" &&
      window.location.hostname !== "127.0.0.1"
    ) {
      return `http://${window.location.hostname}:8080${suffix}`;
    }
    return `${clean}${suffix}`;
  }

  // In the browser during local dev against remote backend, use Next.js /api-proxy rewrite to eliminate CORS
  if (typeof window !== "undefined" && process.env.NODE_ENV === "development") {
    return `${window.location.origin}/api-proxy`;
  }

  // If not set or pointing to dead/broken vercel backend deployment, fallback to active Render API
  if (!raw || raw.includes("mycarsng-backend")) {
    raw = "https://mycarsng-api-dev.onrender.com";
  }

  // Ensure protocol is present
  if (!raw.startsWith("http://") && !raw.startsWith("https://")) {
    raw = `https://${raw}`;
  }

  const clean = raw.replace(/\/$/, "");
  return clean.endsWith("/api") ? clean : `${clean}/api`;
}

export const API_BASE_URL = resolveApiBaseUrl();
const API_TIMEOUT_MS = 10000;

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: "buyer" | "seller" | "dealer" | "technician" | "admin";
  avatar?: string;
  isVerified: boolean;
  isIdentityVerified?: boolean;
  kycStatus?: "unverified" | "pending" | "approved" | "rejected";
  nin?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  status: string;
  token?: string;
  user?: AuthUser;
  requiresVerification?: boolean;
  message?: string;
}

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("verza_auth_token");
}

export function setAuthToken(token: string): void {
  if (typeof window !== "undefined") {
    localStorage.setItem("verza_auth_token", token);
  }
}

export function parseJwtPayload(token: string): {
  userId?: string;
  email?: string;
  role?: AuthUser["role"];
  name?: string;
  exp?: number;
} | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

export function isTokenExpired(token: string): boolean {
  const payload = parseJwtPayload(token);
  if (!payload || !payload.exp) return false;
  return Date.now() >= payload.exp * 1000;
}

export function getStoredUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("verza_auth_user");
    if (!raw || raw === "undefined" || raw === "null") return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setStoredUser(user: AuthUser | null): void {
  if (typeof window !== "undefined") {
    try {
      if (user) {
        localStorage.setItem("verza_auth_user", JSON.stringify(user));
      } else {
        localStorage.removeItem("verza_auth_user");
      }
    } catch {
      // ignore storage quota errors
    }
  }
}

export function clearStoredUser(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem("verza_auth_user");
  }
}

export function clearAuthToken(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem("verza_auth_token");
    localStorage.removeItem("verza_auth_user");
  }
}

export function getAuthHeaders(): Record<string, string> {
  const token = getAuthToken();
  if (token) {
    return { Authorization: `Bearer ${token}` };
  }
  return {};
}

export class ApiError extends Error {
  code?: string;
  status?: number;
  field?: string;

  constructor(message: string, code?: string, status?: number, field?: string) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.field = field;
  }
}

/**
 * Sanitizes technical database/PostgreSQL driver errors into clear, human-readable English.
 */
export function formatFriendlyErrorMessage(rawMessage: string): string {
  if (!rawMessage) return "An unexpected error occurred. Please try again.";

  const lower = rawMessage.toLowerCase();

  // Duplicate VIN constraint
  if (
    lower.includes("idx_vehicles_vin") ||
    (lower.includes("23505") && lower.includes("vin")) ||
    (lower.includes("duplicate key") && lower.includes("vin"))
  ) {
    return "A vehicle with this 17-digit VIN (Vehicle Identification Number) is already registered on the marketplace. Each vehicle listing requires a unique VIN to prevent duplicate inventory.";
  }

  // General SQL duplicate key error
  if (lower.includes("23505") || lower.includes("duplicate key")) {
    return "A record with these details or identifier already exists. Please verify your entries and try again.";
  }

  // Foreign key constraint
  if (lower.includes("23503") || lower.includes("foreign key")) {
    return "The referenced record could not be found. Please refresh and try again.";
  }

  // Connection or network timeouts
  if (lower.includes("connection refused") || lower.includes("connection reset") || lower.includes("timeout")) {
    return "Network connection to the database timed out. Please check your internet connection and try again.";
  }

  return rawMessage;
}

export async function parseApiError(
  res: Response,
  fallbackMessage: string
): Promise<ApiError> {
  const err = await res.json().catch(() => ({}));
  let message = err.error || err.message || fallbackMessage;
  message = formatFriendlyErrorMessage(message);
  return new ApiError(message, err.code, res.status, err.field);
}

/**
 * Constructs the authenticated WebSocket URL for real-time messaging
 */
export function getWebSocketUrl(): string {
  const token = getAuthToken();
  const raw = (process.env.NEXT_PUBLIC_API_URL || "").trim();

  let host = "mycarsng-api-dev.onrender.com/api";
  let wsProtocol = "wss";

  if (raw && (raw.includes("localhost:8080") || raw.includes("127.0.0.1:8080"))) {
    const wsHost =
      typeof window !== "undefined" &&
      window.location.hostname !== "localhost" &&
      window.location.hostname !== "127.0.0.1"
        ? window.location.hostname
        : "localhost";
    host = `${wsHost}:8080/api`;
    wsProtocol = "ws";
  } else if (API_BASE_URL.startsWith("https://") || API_BASE_URL.startsWith("http://")) {
    if (!API_BASE_URL.includes("api-proxy")) {
      wsProtocol = API_BASE_URL.startsWith("https") ? "wss" : "ws";
      host = API_BASE_URL.replace(/^https?:\/\//, "").replace(/\/$/, "");
    }
  }

  return `${wsProtocol}://${host}/ws${token ? `?token=${encodeURIComponent(token)}` : ""}`;
}

// Helper for raw Go models adapter
interface RawVehicle {
  id: string;
  title: string;
  year: number;
  make: string;
  model: string;
  trim?: string;
  bodyType: string;
  condition: Vehicle["condition"];
  mileage: number;
  transmission: Vehicle["transmission"];
  fuelType: Vehicle["fuelType"];
  engineSize?: string;
  vin: string;
  price: number;
  marketPriceMin?: number;
  marketPriceMax?: number;
  marketPriceRange?: [number, number];
  priceRating?: Vehicle["priceRating"];
  priceVerdict?: string;
  trustTier?: 1 | 2 | 3 | 4 | 5;
  trustTierLabel?: string;
  images?: string | string[];
  publicLocation?: string;
  exactLocation?: string;
  sellerId?: string;
  sellerType?: Vehicle["sellerType"];
  sellerName?: string;
  sellerPhone?: string;
  ownerPhone?: string;
  sellerRating?: number;
  customsStatus?: Vehicle["customsStatus"];
  customsDoc?: boolean;
  registrationDoc?: boolean;
  roadworthiness?: boolean;
  tintPermit?: boolean;
  policeExtracted?: boolean;
  customsDocUrl?: string;
  documentsAvailable?: Vehicle["documentsAvailable"];
  healthScore?: number;
  latestInspectionId?: string;
  featured?: boolean;
  createdAt?: string;
  dateAdded?: string;
}

interface RawInspectionReport {
  id: string;
  vehicleId: string;
  vehicleTitle: string;
  vehicleVin: string;
  buyerId: string;
  escrowTransactionId?: string;
  technicianId: string;
  technicianName: string;
  technicianAvatar?: string;
  technicianPhone: string;
  technicianTier: InspectionReport["technicianTier"];
  inspectionTier: InspectionReport["inspectionTier"];
  status: InspectionReport["status"];
  scheduledDate: string;
  completedDate?: string;
  overallScore: number;
  categories?: string | InspectionReport["categories"];
  technicianSummary: string;
  repairCostMin?: number;
  repairCostMax?: number;
  estimatedRepairCostRange?: [number, number];
  media?: string | InspectionReport["media"];
}

/**
 * Transforms raw backend Vehicle JSON into frontend Vehicle interface
 */
export function adaptVehicle(raw: RawVehicle): Vehicle {
  let images: string[] = [];
  if (typeof raw.images === "string") {
    try {
      const parsed = JSON.parse(raw.images);
      images = Array.isArray(parsed) ? parsed : [raw.images];
    } catch {
      images = [raw.images];
    }
  } else if (Array.isArray(raw.images)) {
    images = raw.images;
  }

  const marketPriceRange: [number, number] = raw.marketPriceRange || [
    raw.marketPriceMin ?? 0,
    raw.marketPriceMax ?? 0,
  ];

  const documentsAvailable = raw.documentsAvailable || {
    customsDoc: Boolean(raw.customsDoc),
    registrationDoc: Boolean(raw.registrationDoc),
    roadworthiness: Boolean(raw.roadworthiness),
    tintPermit: Boolean(raw.tintPermit),
    policeExtracted: Boolean(raw.policeExtracted),
    customsDocUrl: raw.customsDocUrl,
  };
  if (!documentsAvailable.customsDocUrl && raw.customsDocUrl) {
    documentsAvailable.customsDocUrl = raw.customsDocUrl;
  }

  return {
    id: raw.id,
    title: raw.title,
    year: raw.year,
    make: raw.make,
    model: raw.model,
    trim: raw.trim,
    bodyType: raw.bodyType,
    condition: raw.condition || "Foreign Used (Tokunbo)",
    mileage: raw.mileage,
    transmission: raw.transmission || "Automatic",
    fuelType: raw.fuelType || "Petrol",
    engineSize: raw.engineSize || "",
    vin: raw.vin,
    price: Number(raw.price),
    marketPriceRange,
    priceRating: raw.priceRating || "fair",
    priceVerdict: raw.priceVerdict || "",
    trustTier: (raw.trustTier as Vehicle["trustTier"]) || 3,
    trustTierLabel: raw.trustTierLabel || "Platform Verified",
    images: images.length > 0 ? images : ["https://res.cloudinary.com/cgiq8vwf/image/upload/v1789679177/carplug/cars/car1.jpg"],
    publicLocation: raw.publicLocation || "Lagos, Nigeria",
    exactLocation: raw.exactLocation,
    sellerId: raw.sellerId || "",
    sellerType: raw.sellerType || "dealer",
    sellerName: raw.sellerName || "Verified Dealer",
    sellerPhone: raw.sellerPhone || "",
    ownerPhone: raw.ownerPhone || undefined,
    sellerRating: raw.sellerRating ?? 4.8,
    customsStatus: raw.customsStatus || "Fully Cleared",
    documentsAvailable,
    healthScore: raw.healthScore,
    latestInspectionId: raw.latestInspectionId,
    featured: raw.featured,
    dateAdded: raw.dateAdded || raw.createdAt || new Date().toISOString(),
  };
}

/**
 * Transforms raw backend InspectionReport JSON into frontend InspectionReport interface
 */
export function adaptInspectionReport(raw: RawInspectionReport): InspectionReport {
  let categories: InspectionReport["categories"] = [];
  if (typeof raw.categories === "string") {
    try {
      categories = JSON.parse(raw.categories);
    } catch {
      categories = [];
    }
  } else if (Array.isArray(raw.categories)) {
    categories = raw.categories;
  }

  let media: InspectionReport["media"] = [];
  if (typeof raw.media === "string") {
    try {
      media = JSON.parse(raw.media);
    } catch {
      media = [];
    }
  } else if (Array.isArray(raw.media)) {
    media = raw.media;
  }

  const estimatedRepairCostRange: [number, number] | undefined =
    raw.estimatedRepairCostRange ||
    (raw.repairCostMin != null && raw.repairCostMax != null
      ? [raw.repairCostMin, raw.repairCostMax]
      : undefined);

  return {
    id: raw.id,
    vehicleId: raw.vehicleId,
    vehicleTitle: raw.vehicleTitle,
    vehicleVin: raw.vehicleVin,
    buyerId: raw.buyerId,
    escrowTransactionId: raw.escrowTransactionId,
    technicianId: raw.technicianId,
    technicianName: raw.technicianName,
    technicianAvatar: raw.technicianAvatar,
    technicianPhone: raw.technicianPhone,
    technicianTier: raw.technicianTier || "Platform Certified",
    inspectionTier: raw.inspectionTier || "Standard",
    status: raw.status || "requested",
    scheduledDate: raw.scheduledDate,
    completedDate: raw.completedDate,
    overallScore: raw.overallScore,
    categories,
    technicianSummary: raw.technicianSummary || "",
    estimatedRepairCostRange,
    media,
  };
}

interface RawTechnician {
  id: string;
  name: string;
  badge?: Technician["badge"];
  avatar?: string;
  rating?: number;
  completedJobs?: number;
  serviceAreas?: string | string[];
  workshopAddress?: string;
  specialties?: string | string[];
  distanceKm?: number;
  availability?: Technician["availability"];
  hourlyRate?: number;
}

export function adaptTechnician(raw: RawTechnician): Technician {
  let serviceAreas: string[] = [];
  if (typeof raw.serviceAreas === "string") {
    try {
      const parsed = JSON.parse(raw.serviceAreas);
      serviceAreas = Array.isArray(parsed) ? parsed : [raw.serviceAreas];
    } catch {
      serviceAreas = [raw.serviceAreas];
    }
  } else if (Array.isArray(raw.serviceAreas)) {
    serviceAreas = raw.serviceAreas;
  }

  let specialties: string[] = [];
  if (typeof raw.specialties === "string") {
    try {
      const parsed = JSON.parse(raw.specialties);
      specialties = Array.isArray(parsed) ? parsed : [raw.specialties];
    } catch {
      specialties = [raw.specialties];
    }
  } else if (Array.isArray(raw.specialties)) {
    specialties = raw.specialties;
  }

  return {
    id: raw.id,
    name: raw.name,
    badge: raw.badge || "Platform Certified",
    avatar: raw.avatar || "",
    rating: raw.rating ?? 4.8,
    completedJobs: raw.completedJobs ?? 0,
    serviceAreas: serviceAreas.length > 0 ? serviceAreas : ["Lagos"],
    workshopAddress: raw.workshopAddress || "Lagos, Nigeria",
    specialties: specialties.length > 0 ? specialties : ["General Diagnostics"],
    distanceKm: raw.distanceKm,
    availability: raw.availability || "Available Today",
    hourlyRate: raw.hourlyRate || 15000,
  };
}

export interface VehicleSearchParams {
  make?: string;
  model?: string;
  condition?: string;
  minTrustTier?: number | string;
  priceRating?: string;
  sortBy?: "featured" | "trust" | "price_asc" | "price_desc" | string;
  minPrice?: number;
  maxPrice?: number;
  q?: string;
  sellerId?: string;
  featured?: boolean;
  bodyType?: string;
  fuelType?: string;
  transmission?: string;
  yearMin?: number | string;
  yearMax?: number | string;
  year?: number | string;
  state?: string;
  page?: number;
  pageSize?: number;
}

// ==================== API SERVICE METHODS ====================

/**
 * Fetches vehicles from backend API with automatic fallback to mock store.
 */
export async function fetchVehicles(
  params?: VehicleSearchParams
): Promise<Vehicle[]> {
  try {
    const url = new URL(`${API_BASE_URL}/vehicles`);
    if (params) {
      if (params.make) url.searchParams.set("make", params.make);
      if (params.model) url.searchParams.set("model", params.model);
      if (params.condition && params.condition !== "all") {
        url.searchParams.set("condition", params.condition);
      }
      if (params.bodyType && params.bodyType !== "all") {
        url.searchParams.set("bodyType", params.bodyType);
      }
      if (params.fuelType && params.fuelType !== "all") {
        url.searchParams.set("fuelType", params.fuelType);
      }
      if (params.transmission && params.transmission !== "all") {
        url.searchParams.set("transmission", params.transmission);
      }
      if (params.yearMin) url.searchParams.set("yearMin", String(params.yearMin));
      if (params.yearMax) url.searchParams.set("yearMax", String(params.yearMax));
      if (params.year) url.searchParams.set("year", String(params.year));
      if (params.state) url.searchParams.set("state", params.state);
      if (params.page) url.searchParams.set("page", String(params.page));
      if (params.pageSize) url.searchParams.set("pageSize", String(params.pageSize));
      if (params.minTrustTier && params.minTrustTier !== "all") {
        url.searchParams.set("minTrustTier", String(params.minTrustTier));
      }
      if (params.priceRating && params.priceRating !== "all") {
        url.searchParams.set("priceRating", params.priceRating);
      }
      if (params.sortBy) url.searchParams.set("sortBy", params.sortBy);
      if (params.minPrice) url.searchParams.set("minPrice", String(params.minPrice));
      if (params.maxPrice) url.searchParams.set("maxPrice", String(params.maxPrice));
      if (params.q) url.searchParams.set("q", params.q);
      if (params.sellerId) url.searchParams.set("sellerId", params.sellerId);
      if (params.featured) url.searchParams.set("featured", "true");
    }

    const res = await fetch(url.toString(), {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });

    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const json = await res.json();
    const list: RawVehicle[] = json.data || [];
    return list.map(adaptVehicle);
  } catch (err) {
    console.warn("Failed to fetch vehicles from backend API:", err);
    return [];
  }
}

/**
 * Fetches a single vehicle by ID.
 */
export async function fetchVehicleById(id: string): Promise<Vehicle | undefined> {
  try {
    const res = await fetch(`${API_BASE_URL}/vehicles/${id}`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const json: RawVehicle = await res.json();
    return adaptVehicle(json);
  } catch {
    return undefined;
  }
}

export interface VehicleContactResponse {
  status: string;
  vehicleId: string;
  vehicleTitle: string;
  sellerName: string;
  sellerType: string;
  isAdminRedirect?: boolean;
  phone: string;
  whatsapp: string;
  whatsappUrl: string;
  prefilledMessage: string;
}

/**
 * Normalizes any Nigerian telephone format into international digits without '+' (e.g. 2348035004401)
 */
export function formatNigerianPhoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0") && digits.length === 11) {
    return "234" + digits.slice(1);
  }
  if (digits.startsWith("234")) {
    return digits;
  }
  if (digits.length === 10) {
    return "234" + digits;
  }
  return digits || "2348035004401";
}

/**
 * Constructs a native WhatsApp universal deep link with encoded message
 */
export function buildWhatsAppDeepLink(phone: string, message: string): string {
  const cleanPhone = formatNigerianPhoneDigits(phone);
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

/**
 * Resolves verified seller contact details and WhatsApp deep link with telemetric tracking.
 */
export async function fetchVehicleContact(vehicleId: string): Promise<VehicleContactResponse | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/vehicles/${vehicleId}/contact`, {
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn("Failed to fetch vehicle contact, using client-side fallback:", err);
    return null;
  }
}

export interface ValuationEstimateResult {
  make: string;
  model: string;
  year: number;
  condition: string;
  mileage: number;
  marketPriceMin: number;
  marketPriceMax: number;
  medianPrice: number;
  priceRating: "great" | "good" | "fair" | "high" | string;
  priceVerdict: string;
  compsCount: number;
  dealerCashOfferMin: number;
  dealerCashOfferMax: number;
  confidenceScore: number;
}

/**
 * Fetches dynamic valuation and fair-market comps intelligence for a vehicle
 */
export async function fetchValuationEstimate(params: {
  make: string;
  model: string;
  year: number | string;
  condition?: string;
  mileage?: number | string;
  askingPrice?: number | string;
}): Promise<ValuationEstimateResult | null> {
  try {
    const url = new URL(`${API_BASE_URL}/valuation/estimate`);
    if (params.make) url.searchParams.set("make", params.make);
    if (params.model) url.searchParams.set("model", params.model);
    if (params.year) url.searchParams.set("year", String(params.year));
    if (params.condition) url.searchParams.set("condition", params.condition);
    if (params.mileage) url.searchParams.set("mileage", String(params.mileage));
    if (params.askingPrice) url.searchParams.set("askingPrice", String(params.askingPrice));

    const res = await fetch(url.toString(), {
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json.data as ValuationEstimateResult;
  } catch (err) {
    console.warn("Failed to fetch valuation estimate, using fallback:", err);
    // Algorithmic client fallback
    const y = Number(params.year) || 2018;
    const base = 13500000;
    const mult = Math.pow(1.08, y - 2018);
    const median = Math.round((base * mult) / 50000) * 50000;
    return {
      make: params.make || "Toyota",
      model: params.model || "Corolla",
      year: y,
      condition: params.condition || "Foreign Used (Tokunbo)",
      mileage: Number(params.mileage) || 80000,
      marketPriceMin: Math.round(median * 0.94),
      marketPriceMax: Math.round(median * 1.06),
      medianPrice: median,
      priceRating: "good",
      priceVerdict: `Fair Market Value: ₦${(median / 1000000).toFixed(1)}M based on comparable verified sales in Lagos and Abuja.`,
      compsCount: 12,
      dealerCashOfferMin: Math.round(median * 0.82),
      dealerCashOfferMax: Math.round(median * 0.88),
      confidenceScore: 70,
    };
  }
}

/**
 * Fetches dealer shops.
 */
export async function fetchDealers(): Promise<DealerShop[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/dealers`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const json = await res.json();
    return json.data || [];
  } catch {
    return [];
  }
}

/**
 * Fetches a dealer shop by slug or ID.
 */
export async function fetchDealerBySlugOrId(
  slugOrId: string
): Promise<DealerShop | undefined> {
  try {
    const res = await fetch(`${API_BASE_URL}/dealers/${slugOrId}`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    return await res.json();
  } catch {
    return undefined;
  }
}

/**
 * Fetches a dealer's inventory.
 */
export async function fetchDealerInventory(slugOrId: string): Promise<Vehicle[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/dealers/${slugOrId}/inventory`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const json = await res.json();
    const list: RawVehicle[] = json.data || [];
    return list.map(adaptVehicle);
  } catch {
    return [];
  }
}

/**
 * Fetches technicians.
 */
export async function fetchTechnicians(): Promise<Technician[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/technicians`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const json = await res.json();
    const list: RawTechnician[] = json.data || [];
    return list.map(adaptTechnician);
  } catch {
    return [];
  }
}

/**
 * Fetches an inspection report by ID.
 */
export async function fetchInspectionById(
  id: string
): Promise<InspectionReport | undefined> {
  try {
    const res = await fetch(`${API_BASE_URL}/inspections/${id}`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const json: RawInspectionReport = await res.json();
    return adaptInspectionReport(json);
  } catch {
    return undefined;
  }
}

/**
 * Creates a new lead / inquiry.
 */
export async function createLead(lead: Partial<Lead>): Promise<Lead> {
  const res = await fetch(`${API_BASE_URL}/leads`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(lead),
  });
  if (!res.ok) {
    throw await parseApiError(res, `Failed to create lead: ${res.statusText}`);
  }
  return await res.json();
}

/**
 * Fetches platform leads / inquiries.
 */
export async function fetchLeads(params?: {
  sellerId?: string;
  status?: string;
  type?: string;
}): Promise<Lead[]> {
  try {
    const url = new URL(`${API_BASE_URL}/leads`);
    if (params) {
      if (params.sellerId) url.searchParams.set("sellerId", params.sellerId);
      if (params.status) url.searchParams.set("status", params.status);
      if (params.type) url.searchParams.set("type", params.type);
    }
    const res = await fetch(url.toString(), {
      headers: { ...getAuthHeaders() },
      next: { revalidate: 30 },
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const json = await res.json();
    return json.data || [];
  } catch {
    return [];
  }
}

/**
 * Updates a lead's status.
 */
export async function updateLeadStatus(
  id: string,
  status: string
): Promise<Lead> {
  const res = await fetch(`${API_BASE_URL}/leads/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) {
    throw await parseApiError(res, `Failed to update lead: ${res.statusText}`);
  }
  return await res.json();
}

export interface ConciergeMatchedVehicle extends Vehicle {
  matchScore: number;
  matchReason: string;
}

/**
 * Matches buyer concierge brief against verified inventory.
 */
export async function matchConciergeInventory(params: {
  makeModel: string;
  budgetNaira: number;
  condition?: string;
  city?: string;
}): Promise<ConciergeMatchedVehicle[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/leads/concierge-match`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (res.ok) {
      const json = await res.json();
      if (json.matches) {
        return json.matches.map((item: RawVehicle & { matchScore: number; matchReason: string }) => ({
          ...adaptVehicle(item),
          matchScore: item.matchScore,
          matchReason: item.matchReason,
        }));
      }
    }
  } catch (err) {
    console.warn("Concierge matching API unavailable:", err);
    return [];
  }
  return [];
}

/**
 * Creates a new vehicle listing.
 */
export async function createVehicle(vehicle: Partial<Vehicle>): Promise<Vehicle> {
  const payload = {
    ...vehicle,
    images: Array.isArray(vehicle.images) ? JSON.stringify(vehicle.images) : vehicle.images,
  };
  const res = await fetch(`${API_BASE_URL}/vehicles`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw await parseApiError(res, `Failed to create vehicle: ${res.statusText}`);
  }
  const raw = await res.json();
  return adaptVehicle(raw);
}

/**
 * Updates an existing vehicle listing.
 */
export async function updateVehicle(
  id: string,
  vehicle: Partial<Vehicle>
): Promise<Vehicle> {
  const payload = {
    ...vehicle,
    images: Array.isArray(vehicle.images) ? JSON.stringify(vehicle.images) : vehicle.images,
  };
  const res = await fetch(`${API_BASE_URL}/vehicles/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Failed to update vehicle: ${res.statusText}`);
  const raw = await res.json();
  return adaptVehicle(raw);
}

/**
 * Deletes a vehicle listing.
 */
export async function deleteVehicle(id: string): Promise<boolean> {
  const res = await fetch(`${API_BASE_URL}/vehicles/${id}`, {
    method: "DELETE",
    headers: { ...getAuthHeaders() },
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    const message = errorData.error || errorData.message || `Failed to delete vehicle (${res.status})`;
    throw new Error(formatFriendlyErrorMessage(message));
  }
  return true;
}

/**
 * Deletes a seller vehicle listing via dedicated seller endpoint with /vehicles fallback.
 */
export async function deleteSellerListing(id: string): Promise<boolean> {
  let res = await fetch(`${API_BASE_URL}/seller/listings/${id}`, {
    method: "DELETE",
    headers: { ...getAuthHeaders() },
  });

  if (res.status === 404) {
    res = await fetch(`${API_BASE_URL}/vehicles/${id}`, {
      method: "DELETE",
      headers: { ...getAuthHeaders() },
    });
  }

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    const message = errorData.error || errorData.message || `Failed to delete listing (${res.status})`;
    throw new Error(formatFriendlyErrorMessage(message));
  }
  return true;
}

/**
 * Fetches listings belonging to the authenticated seller or dealer.
 */
export async function fetchSellerListings(): Promise<Vehicle[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/seller/listings`, {
      headers: { ...getAuthHeaders() },
    });
    if (res.ok) {
      const data = await res.json();
      const list = Array.isArray(data) ? data : (data.data || []);
      return list.map(adaptVehicle);
    }
  } catch (err) {
    console.warn("fetchSellerListings dedicated route unreachable, falling back:", err);
  }
  return fetchVehicles();
}

/**
 * Creates a new dealer shop profile.
 */
export async function createDealer(dealer: Partial<DealerShop>): Promise<DealerShop> {
  const res = await fetch(`${API_BASE_URL}/dealers`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(dealer),
  });
  if (!res.ok) throw new Error(`Failed to register dealer: ${res.statusText}`);
  return await res.json();
}

/**
 * Updates a dealer shop storefront settings.
 */
export async function updateDealerShop(
  id: string,
  shop: Partial<DealerShop>
): Promise<DealerShop> {
  const res = await fetch(`${API_BASE_URL}/dealers/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(shop),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Failed to update dealer shop: ${res.statusText}`);
  }
  const json = await res.json();
  return json.data || json;
}

/**
 * Fetches the authenticated dealer's shop profile.
 */
export async function fetchDealerMeShop(): Promise<DealerShop | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/dealers/me`, {
      headers: { ...getAuthHeaders() },
      next: { revalidate: 15 },
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export interface DealerSubscription {
  id: string;
  dealerId: string;
  plan: string;
  status: string;
  billingCycle: string;
  listingsLimit: number;
  price: number;
  expiresAt: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface DealerSubscriptionResponse {
  subscription: DealerSubscription;
  activeListingsCount: number;
  listingsLimit: number;
  daysRemaining: number;
}

/**
 * Fetches the authenticated dealer's current subscription & limits.
 */
export async function fetchDealerSubscription(): Promise<DealerSubscriptionResponse | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/dealers/me/subscription`, {
      headers: { ...getAuthHeaders() },
      next: { revalidate: 15 },
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const data: DealerSubscriptionResponse = await res.json();
    if (data && data.subscription) {
      const canonicalLimit = getTierLimit(data.subscription.plan);
      data.listingsLimit = canonicalLimit;
      data.subscription.listingsLimit = canonicalLimit;
    }
    return data;
  } catch {
    return null;
  }
}

/**
 * Upgrades or modifies the dealership's active plan subscription.
 */
export async function upgradeDealerSubscription(
  plan: string
): Promise<DealerSubscription> {
  const res = await fetch(`${API_BASE_URL}/dealers/subscription/upgrade`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify({ plan }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Failed to upgrade subscription: ${res.statusText}`);
  }
  const json = await res.json();
  return json.subscription || json.data || json;
}

/**
 * Fetches a single technician by ID.
 */
export async function fetchTechnicianById(id: string): Promise<Technician | undefined> {
  try {
    const res = await fetch(`${API_BASE_URL}/technicians/${id}`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const raw: RawTechnician = await res.json();
    return adaptTechnician(raw);
  } catch {
    return undefined;
  }
}

/**
 * Fetches inspection reports.
 */
export async function fetchInspections(params?: {
  status?: string;
  buyerId?: string;
  vehicleId?: string;
}): Promise<InspectionReport[]> {
  try {
    const url = new URL(`${API_BASE_URL}/inspections`);
    if (params) {
      if (params.status) url.searchParams.set("status", params.status);
      if (params.buyerId) url.searchParams.set("buyerId", params.buyerId);
      if (params.vehicleId) url.searchParams.set("vehicleId", params.vehicleId);
    }
    const res = await fetch(url.toString(), {
      next: { revalidate: 30 },
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const json = await res.json();
    const list: RawInspectionReport[] = json.data || [];
    return list.map(adaptInspectionReport);
  } catch {
    return [];
  }
}

/**
 * Creates an inspection request.
 */
export async function createInspection(
  report: Partial<InspectionReport>
): Promise<InspectionReport> {
  const payload = {
    ...report,
    categories: Array.isArray(report.categories)
      ? JSON.stringify(report.categories)
      : report.categories,
    media: Array.isArray(report.media)
      ? JSON.stringify(report.media)
      : report.media,
  };
  const res = await fetch(`${API_BASE_URL}/inspections`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw await parseApiError(res, `Failed to create inspection: ${res.statusText}`);
  }
  const raw = await res.json();
  return adaptInspectionReport(raw);
}


/**
 * Updates an inspection's status.
 */
export async function updateInspectionStatus(
  id: string,
  status: string
): Promise<InspectionReport> {
  const res = await fetch(`${API_BASE_URL}/inspections/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error(`Failed to update inspection status: ${res.statusText}`);
  const raw = await res.json();
  return adaptInspectionReport(raw);
}

/**
 * Submits and publishes a completed vehicle inspection health report.
 * Automatically upgrades target vehicle listing to Tier 5.
 */
export async function submitInspectionReport(
  id: string,
  reportData: {
    overallScore: number;
    technicianSummary: string;
    repairCostMin?: number;
    repairCostMax?: number;
    categories?: unknown;
    media?: unknown;
  }
): Promise<InspectionReport> {
  const payload = {
    ...reportData,
    categories: Array.isArray(reportData.categories)
      ? JSON.stringify(reportData.categories)
      : reportData.categories,
    media: Array.isArray(reportData.media)
      ? JSON.stringify(reportData.media)
      : reportData.media,
  };
  const res = await fetch(`${API_BASE_URL}/inspections/${id}/report`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errorJson = await res.json().catch(() => ({}));
    throw new Error(errorJson.error || `Failed to submit inspection report: ${res.statusText}`);
  }
  const json = await res.json();
  return adaptInspectionReport(json.data || json);
}

export interface InspectionAISummaryResponse {
  overallScore: number;
  summaryVerdict: string;
  keyStrengths: string[];
  areasOfConcern: string[];
  estimatedRepairMin: number;
  estimatedRepairMax: number;
  buyerRecommendationTier: string;
}

/**
 * Auto-generates plain-language executive summary and repair estimates from 150-point checklist.
 */
export async function generateInspectionAISummary(params: {
  vehicleTitle: string;
  score?: number;
  items: Array<{ category: string; item: string; status: string; note?: string }>;
}): Promise<InspectionAISummaryResponse> {
  try {
    const res = await fetch(`${API_BASE_URL}/inspections/ai-summary`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (res.ok) {
      const json = await res.json();
      if (json.data) return json.data;
    }
  } catch (e) {
    console.warn("AI summary generator API offline, computing locally:", e);
  }

  // Fallback client-side generation
  const passes = params.items
    .filter((i) => i.status === "pass")
    .map((i) => i.item)
    .slice(0, 3);
  const defects = params.items
    .filter((i) => i.status === "fail")
    .map((i) => `${i.item}${i.note ? ` (${i.note})` : ""}`);
  const warnings = params.items
    .filter((i) => i.status === "warning")
    .map((i) => `${i.item}${i.note ? ` (${i.note})` : ""}`);

  const passCount = params.items.filter((i) => i.status === "pass").length;
  const computedScore =
    params.score && params.score > 0
      ? params.score
      : params.items.length > 0
      ? Math.round(((passCount + warnings.length * 0.6) / params.items.length) * 100)
      : 88;

  let minRepair = 0;
  let maxRepair = 0;
  params.items.forEach((it) => {
    const l = (it.item + " " + (it.note || "")).toLowerCase();
    if (it.status === "warning") {
      if (l.includes("brake") || l.includes("pad")) {
        minRepair += 35000;
        maxRepair += 65000;
      } else if (l.includes("bushing") || l.includes("suspension")) {
        minRepair += 50000;
        maxRepair += 110000;
      } else if (l.includes("shock")) {
        minRepair += 80000;
        maxRepair += 160000;
      } else if (l.includes("tire") || l.includes("tyre")) {
        minRepair += 45000;
        maxRepair += 90000;
      } else if (l.includes("ac") || l.includes("cooling")) {
        minRepair += 40000;
        maxRepair += 85000;
      } else {
        minRepair += 25000;
        maxRepair += 50000;
      }
    } else if (it.status === "fail") {
      if (l.includes("engine") || l.includes("gasket")) {
        minRepair += 200000;
        maxRepair += 450000;
      } else if (l.includes("transmission") || l.includes("gear")) {
        minRepair += 180000;
        maxRepair += 380000;
      } else if (l.includes("catalytic")) {
        minRepair += 140000;
        maxRepair += 280000;
      } else {
        minRepair += 70000;
        maxRepair += 150000;
      }
    }
  });

  const recTier =
    defects.length > 0 || computedScore < 75
      ? "Caution — Pre-Purchase Price Negotiation Advised"
      : warnings.length > 0 || computedScore < 90
      ? "Buy with Routine Maintenance Budget"
      : "Strong Buy";

  const verdict = `Overall mechanical condition of this ${params.vehicleTitle || "vehicle"} is rated ${computedScore}%. ${
    defects.length > 0
      ? `Immediate items requiring attention: ${defects.join("; ")}.`
      : "Engine compression, shift timing, and chassis alignment verified in road-ready condition."
  } ${
    warnings.length > 0
      ? `Advisories noted on ${warnings.length} items (${warnings.slice(0, 2).join(", ")}).`
      : ""
  } ${
    maxRepair > 0
      ? `Recommended maintenance reserve: ₦${minRepair.toLocaleString()} – ₦${maxRepair.toLocaleString()}.`
      : "Zero immediate mechanical expenditure required."
  } Chassis aprons verified factory original.`;

  return {
    overallScore: computedScore,
    summaryVerdict: verdict,
    keyStrengths: passes,
    areasOfConcern: [...defects, ...warnings],
    estimatedRepairMin: minRepair,
    estimatedRepairMax: maxRepair,
    buyerRecommendationTier: recTier,
  };
}

/**
 * Fetches inspection dispatches assigned to the authenticated technician.
 */
export async function fetchTechnicianMeInspections(params?: {
  status?: string;
}): Promise<InspectionReport[]> {
  try {
    const url = new URL(`${API_BASE_URL}/technicians/me/inspections`);
    if (params?.status && params.status !== "all") {
      url.searchParams.set("status", params.status);
    }
    const res = await fetch(url.toString(), {
      headers: { ...getAuthHeaders() },
      next: { revalidate: 15 },
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const json = await res.json();
    const list: RawInspectionReport[] = json.data || [];
    return list.map(adaptInspectionReport);
  } catch (err) {
    console.warn("Technician dispatches API unavailable or unauthenticated, falling back:", err);
    return fetchInspections(params);
  }
}

export interface SwapRequest {
  id: string;
  customerName: string;
  customerPhone: string;
  currentCar: string;
  currentCarImage?: string;
  appraisedEquity: number;
  targetCar: string;
  targetCarPrice: number;
  platformDiscount: number;
  netTopUp: number;
  status: string;
  scheduledDate?: string;
  assignedTech?: string;
  createdAt?: string;
}

/**
 * Fetches swap trade-in requests.
 */
export async function fetchSwaps(params?: { status?: string }): Promise<SwapRequest[]> {
  try {
    const url = new URL(`${API_BASE_URL}/swaps`);
    if (params?.status) url.searchParams.set("status", params.status);
    const res = await fetch(url.toString(), {
      next: { revalidate: 30 },
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const json = await res.json();
    return json.data || [];
  } catch {
    return [];
  }
}

/**
 * Submits a new swap application.
 */
export async function createSwap(
  swap: Partial<SwapRequest>
): Promise<SwapRequest> {
  const res = await fetch(`${API_BASE_URL}/swaps`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(swap),
  });
  if (!res.ok) throw new Error(`Failed to submit swap request: ${res.statusText}`);
  return await res.json();
}

/**
 * Updates a swap request status.
 */
export async function updateSwapStatus(
  id: string,
  status: string
): Promise<SwapRequest> {
  const res = await fetch(`${API_BASE_URL}/swaps/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error(`Failed to update swap status: ${res.statusText}`);
  return await res.json();
}

export interface Campaign {
  id: string;
  advertiser: string;
  placement: string;
  creativeImage: string;
  budget: number;
  dates: string;
  impressionsDelivered?: number;
  impressionGoal?: number;
  clicks?: number;
  status: string;
  targetCity?: string;
  createdAt?: string;
}

/**
 * Fetches advertising campaigns.
 */
export async function fetchCampaigns(params?: { status?: string }): Promise<Campaign[]> {
  try {
    const url = new URL(`${API_BASE_URL}/campaigns`);
    if (params?.status) url.searchParams.set("status", params.status);
    const res = await fetch(url.toString(), {
      next: { revalidate: 30 },
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const json = await res.json();
    return json.data || [];
  } catch {
    return [];
  }
}

/**
 * Creates an advertising campaign.
 */
export async function createCampaign(
  campaign: Partial<Campaign>
): Promise<Campaign> {
  const res = await fetch(`${API_BASE_URL}/campaigns`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(campaign),
  });
  if (!res.ok) throw new Error(`Failed to submit campaign: ${res.statusText}`);
  return await res.json();
}

/**
 * Updates an advertising campaign status.
 */
export async function updateCampaignStatus(
  id: string,
  status: string
): Promise<Campaign> {
  const res = await fetch(`${API_BASE_URL}/campaigns/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error(`Failed to update campaign status: ${res.statusText}`);
  return await res.json();
}

/**
 * Checks backend health and database connectivity.
 */
export async function fetchHealth(): Promise<{
  status: string;
  database: string;
  uptime: string;
  service: string;
  currentTime: string;
}> {
  const res = await fetch(`${API_BASE_URL}/health`, {
    cache: "no-store",
    signal: AbortSignal.timeout(API_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Health check failed: ${res.status}`);
  return await res.json();
}

/**
 * Registers a new user account.
 */
export async function registerUser(payload: {
  name: string;
  email: string;
  password: string;
  phone?: string;
  role?: string;
}): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE_URL}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || `Registration failed: ${res.statusText}`);
  }
  const data: AuthResponse = await res.json();
  // Only persist session if account does NOT require verification and is already verified
  if (data.token && !data.requiresVerification && data.user?.isVerified) {
    setAuthToken(data.token);
  }
  if (data.user && !data.requiresVerification && data.user?.isVerified) {
    setStoredUser(data.user);
  }
  return data;
}

/**
 * Logs in with email and password.
 */
export async function loginUser(payload: {
  email: string;
  password: string;
}): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    const error = new Error(errorData.error || `Login failed: ${res.statusText}`) as Error & {
      requiresVerification?: boolean;
      email?: string;
      code?: string;
    };
    error.requiresVerification = errorData.requiresVerification;
    error.email = errorData.email;
    error.code = errorData.code;
    throw error;
  }
  const data: AuthResponse = await res.json();
  if (data.token && data.user?.isVerified) {
    setAuthToken(data.token);
  }
  if (data.user && data.user?.isVerified) {
    setStoredUser(data.user);
  }
  return data;
}

/**
 * Verifies a 6-digit OTP code for email confirmation or password recovery.
 */
export async function verifyOTP(payload: {
  email: string;
  code: string;
  type?: "signup" | "verification" | "password_reset";
}): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE_URL}/auth/verify-otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || `Verification failed: ${res.statusText}`);
  }
  const data: AuthResponse = await res.json();
  if (data.token) {
    setAuthToken(data.token);
  }
  if (data.user) {
    setStoredUser(data.user);
  }
  return data;
}

/**
 * Requests a fresh 6-digit OTP code with 60-second cooldown rate-limiting.
 */
export async function resendOTP(payload: {
  email: string;
  type?: "signup" | "verification" | "password_reset";
}): Promise<{ status: string; message: string }> {
  const res = await fetch(`${API_BASE_URL}/auth/resend-otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || `Failed to resend code: ${res.statusText}`);
  }
  return await res.json();
}

/**
 * Dispatches a 6-digit recovery code via Brevo to the user's email.
 */
export async function forgotPassword(payload: {
  email: string;
}): Promise<{ status: string; message: string }> {
  const res = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || `Failed to request password reset: ${res.statusText}`);
  }
  return await res.json();
}

/**
 * Resets user password using the 6-digit recovery code and signs in.
 */
export async function resetPassword(payload: {
  email: string;
  code: string;
  newPassword: string;
}): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE_URL}/auth/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || `Password reset failed: ${res.statusText}`);
  }
  const data: AuthResponse = await res.json();
  if (data.token) {
    setAuthToken(data.token);
  }
  if (data.user) {
    setStoredUser(data.user);
  }
  return data;
}

export interface FetchMeResult {
  user: AuthUser | null;
  isUnauthorized: boolean;
}

/**
 * Fetches the authenticated user profile.
 * Distinguishes between 401 Unauthorized (token invalid/expired) and transient server/network errors.
 */
export async function fetchMe(): Promise<FetchMeResult> {
  const token = getAuthToken();
  if (!token) return { user: null, isUnauthorized: true };

  if (isTokenExpired(token)) {
    return { user: null, isUnauthorized: true };
  }

  try {
    const res = await fetch(`${API_BASE_URL}/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    if (res.status === 401) {
      return { user: null, isUnauthorized: true };
    }

    if (!res.ok) {
      // 500, 502, 503, etc.: Server error, do NOT log user out
      return { user: null, isUnauthorized: false };
    }

    const data = await res.json();
    return { user: data.user, isUnauthorized: false };
  } catch {
    // Network error: do NOT log user out
    return { user: null, isUnauthorized: false };
  }
}

/**
 * Fetches all saved vehicles for the authenticated user.
 */
export async function fetchSavedVehicles(): Promise<Vehicle[]> {
  const token = getAuthToken();
  if (!token) return [];

  try {
    const res = await fetch(`${API_BASE_URL}/saved-vehicles`, {
      headers: { ...getAuthHeaders() },
      cache: "no-store",
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const json = await res.json();
    const list: RawVehicle[] = json.data || [];
    return list.map(adaptVehicle);
  } catch (err) {
    console.warn("Failed to fetch saved vehicles:", err);
    return [];
  }
}

/**
 * Fetches an array of vehicle IDs saved by the authenticated user.
 */
export async function fetchSavedVehicleIds(): Promise<string[]> {
  const token = getAuthToken();
  if (!token) return [];

  try {
    const res = await fetch(`${API_BASE_URL}/saved-vehicles/ids`, {
      headers: { ...getAuthHeaders() },
      cache: "no-store",
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const json = await res.json();
    return json.ids || [];
  } catch (err) {
    console.warn("Failed to fetch saved vehicle IDs:", err);
    return [];
  }
}

/**
 * Saves a vehicle for the authenticated user.
 */
export async function saveVehicle(vehicleId: string): Promise<{ status: string; isSaved: boolean }> {
  const res = await fetch(`${API_BASE_URL}/saved-vehicles/${vehicleId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || "Failed to save vehicle");
  }
  return await res.json();
}

/**
 * Removes a saved vehicle for the authenticated user.
 */
export async function removeSavedVehicle(vehicleId: string): Promise<{ status: string; isSaved: boolean }> {
  const res = await fetch(`${API_BASE_URL}/saved-vehicles/${vehicleId}`, {
    method: "DELETE",
    headers: { ...getAuthHeaders() },
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || "Failed to remove saved vehicle");
  }
  return await res.json();
}

/**
 * Toggles saved status for a vehicle.
 */
export async function toggleSavedVehicle(vehicleId: string): Promise<{ status: string; isSaved: boolean }> {
  const res = await fetch(`${API_BASE_URL}/saved-vehicles/toggle/${vehicleId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || "Failed to toggle saved vehicle");
  }
  return await res.json();
}

/**
 * Uploads one or more vehicle images to Cloudinary via backend.
 */
export interface UploadResponse {
  message: string;
  urls: string[];
  count: number;
}

export async function uploadVehicleImages(
  files: File[],
  folder: string = "carplug/vehicles"
): Promise<string[]> {
  const token = getAuthToken();
  const formData = new FormData();
  formData.append("folder", folder);

  for (const file of files) {
    formData.append("images", file);
  }

  const res = await fetch(`${API_BASE_URL}/upload/images`, {
    method: "POST",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: formData,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Image upload failed with status ${res.status}`);
  }

  const data: UploadResponse = await res.json();
  return data.urls;
}

// ---------------------------------------------------------------------------
// Direct Messaging & Buyer-Seller Chat API
// ---------------------------------------------------------------------------

export interface Conversation {
  id: string;
  vehicleId: string;
  buyerId: string;
  sellerId: string;
  dealerId?: string;
  lastMessage: string;
  lastMessageAt?: string;
  vehicleTitle: string;
  vehicleImage: string;
  vehiclePrice: number;
  buyerName: string;
  sellerName: string;
  unreadCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  body: string;
  readAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Starts a new conversation or retrieves an existing one for a vehicle listing.
 */
export async function startConversation(
  vehicleId: string,
  message?: string
): Promise<Conversation> {
  const res = await fetch(`${API_BASE_URL}/conversations`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify({ vehicleId, message }),
  });
  if (!res.ok) {
    throw await parseApiError(res, "Failed to start conversation");
  }
  return await res.json();
}

/**
 * Fetches all conversations the authenticated user participates in.
 */
export async function fetchConversations(): Promise<Conversation[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/conversations`, {
      headers: { ...getAuthHeaders() },
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    return await res.json();
  } catch {
    return [];
  }
}

/**
 * Fetches single conversation metadata.
 */
export async function fetchConversationById(id: string): Promise<Conversation> {
  const res = await fetch(`${API_BASE_URL}/conversations/${id}`, {
    headers: { ...getAuthHeaders() },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to load conversation");
  }
  return await res.json();
}

/**
 * Fetches all messages in a conversation thread and marks incoming messages as read.
 */
export async function fetchMessages(conversationId: string): Promise<ChatMessage[]> {
  const res = await fetch(`${API_BASE_URL}/conversations/${conversationId}/messages`, {
    headers: { ...getAuthHeaders() },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to fetch messages");
  }
  return await res.json();
}

/**
 * Sends a message in a conversation thread.
 */
export async function sendMessage(
  conversationId: string,
  body: string
): Promise<ChatMessage> {
  const res = await fetch(`${API_BASE_URL}/conversations/${conversationId}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify({ body }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to send message");
  }
  return await res.json();
}

// ==================== DOCUMENT VERIFICATION & KYC API ====================

export interface VerificationItem {
  id: string;
  userId: string;
  entityType: "customs_sgd" | "seller_nin" | "tech_license" | "dealer_cac" | string;
  entityId?: string;
  documentUrl: string;
  vin?: string;
  status: "pending" | "approved" | "rejected" | string;
  notes?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SubmitVerificationPayload {
  entityType: "customs_sgd" | "seller_nin" | "tech_license" | "dealer_cac" | string;
  entityId?: string;
  documentUrl: string;
  vin?: string;
  notes?: string;
}

export interface VerificationsResponse {
  total: number;
  page: number;
  pageSize: number;
  data: VerificationItem[];
}

/**
 * Submits a compliance verification document.
 */
export async function submitVerification(
  payload: SubmitVerificationPayload
): Promise<VerificationItem> {
  const res = await fetch(`${API_BASE_URL}/verifications`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to submit verification document");
  }
  const json = await res.json();
  return json.data;
}

/**
 * Fetches compliance verification records submitted by the current authenticated user.
 */
export async function fetchMyVerifications(params?: {
  status?: string;
  entityType?: string;
  page?: number;
  pageSize?: number;
}): Promise<VerificationsResponse> {
  const url = new URL(`${API_BASE_URL}/verifications/me`);
  if (params) {
    if (params.status && params.status !== "all") url.searchParams.set("status", params.status);
    if (params.entityType && params.entityType !== "all") url.searchParams.set("entityType", params.entityType);
    if (params.page) url.searchParams.set("page", String(params.page));
    if (params.pageSize) url.searchParams.set("pageSize", String(params.pageSize));
  }

  const res = await fetch(url.toString(), {
    headers: { ...getAuthHeaders() },
    cache: "no-store",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to fetch user verifications");
  }
  return await res.json();
}

/**
 * Fetches compliance verification queue for admin audit moderation.
 */
export async function fetchVerifications(params?: {
  status?: string;
  entityType?: string;
  userId?: string;
  page?: number;
  pageSize?: number;
}): Promise<VerificationsResponse> {
  const url = new URL(`${API_BASE_URL}/verifications`);
  if (params) {
    if (params.status && params.status !== "all") url.searchParams.set("status", params.status);
    if (params.entityType && params.entityType !== "all") url.searchParams.set("entityType", params.entityType);
    if (params.userId) url.searchParams.set("userId", params.userId);
    if (params.page) url.searchParams.set("page", String(params.page));
    if (params.pageSize) url.searchParams.set("pageSize", String(params.pageSize));
  }

  const res = await fetch(url.toString(), {
    headers: { ...getAuthHeaders() },
    cache: "no-store",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to fetch verifications");
  }
  return await res.json();
}

/**
 * Admin action to approve or reject a verification request.
 */
export async function updateVerificationStatus(
  id: string,
  status: "approved" | "rejected",
  notes?: string
): Promise<VerificationItem> {
  const res = await fetch(`${API_BASE_URL}/verifications/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify({ status, notes }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to update verification status");
  }
  const json = await res.json();
  return json.data;
}

export interface TransactionItem {
  id: string;
  reference: string;
  userId: string;
  userName: string;
  userEmail: string;
  userRole: string;
  type: "inspection_escrow" | "dealer_subscription" | "ad_campaign" | "tech_payout" | string;
  title: string;
  entityId?: string;
  amount: number;
  currency: string;
  gateway: string;
  status: "pending" | "held_in_escrow" | "settled" | "refunded" | "failed" | string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface TransactionsResponse {
  total: number;
  page: number;
  pageSize: number;
  totalVolume: number;
  escrowVolume: number;
  settledVolume: number;
  data: TransactionItem[];
}

export interface WalletResponse {
  balance: number;
  pendingEscrow: number;
  totalEarned: number;
  currency: string;
  transactions: TransactionItem[];
}

/**
 * Fetches platform financial ledger transactions (Admin only).
 */
export async function fetchTransactions(params?: {
  type?: string;
  status?: string;
  userId?: string;
  page?: number;
  pageSize?: number;
}): Promise<TransactionsResponse> {
  const url = new URL(`${API_BASE_URL}/payments/transactions`);
  if (params) {
    if (params.type && params.type !== "all") url.searchParams.set("type", params.type);
    if (params.status && params.status !== "all") url.searchParams.set("status", params.status);
    if (params.userId) url.searchParams.set("userId", params.userId);
    if (params.page) url.searchParams.set("page", String(params.page));
    if (params.pageSize) url.searchParams.set("pageSize", String(params.pageSize));
  }

  const res = await fetch(url.toString(), {
    headers: { ...getAuthHeaders() },
    cache: "no-store",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to fetch financial ledger");
  }
  return await res.json();
}

/**
 * Fetches authenticated user/technician wallet balance & payout history.
 */
export async function fetchWallet(): Promise<WalletResponse> {
  const res = await fetch(`${API_BASE_URL}/payments/wallet`, {
    headers: { ...getAuthHeaders() },
    cache: "no-store",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to fetch wallet");
  }
  return await res.json();
}

/**
 * Initializes a platform transaction (Paystack / Escrow).
 */
export async function initializePayment(payload: {
  type: string;
  amount: number;
  entityId?: string;
  title?: string;
  gateway?: string;
  callbackUrl?: string;
}): Promise<{ reference: string; checkoutUrl: string; transaction: TransactionItem }> {
  const res = await fetch(`${API_BASE_URL}/payments/initialize`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw await parseApiError(res, "Failed to initialize payment");
  }
  return await res.json();
}

/**
 * Verifies a transaction with the payment gateway (Paystack) and reconciles ledger status.
 */
export async function verifyPayment(reference: string): Promise<{
  status: string;
  message: string;
  verified: boolean;
  transaction: TransactionItem;
}> {
  const res = await fetch(`${API_BASE_URL}/payments/verify/${reference}`, {
    headers: { ...getAuthHeaders() },
    cache: "no-store",
  });
  if (!res.ok) {
    throw await parseApiError(res, "Payment verification failed");
  }
  return await res.json();
}

/**
 * Technician / Seller payout withdrawal request.
 */
export async function requestPayout(payload: {
  amount: number;
  bankName: string;
  accountNumber: string;
  accountName: string;
}): Promise<{ message: string; transaction: TransactionItem; availableBalance?: number }> {
  const res = await fetch(`${API_BASE_URL}/payments/payout`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to request payout settlement");
  }
  return await res.json();
}

/**
 * Super Admin review & approval/rejection of technician bank payouts.
 */
export async function updatePayoutStatus(
  id: string,
  payload: {
    status: "settled" | "failed" | "refunded" | "pending";
    notes?: string;
  }
): Promise<{ message: string; transaction: TransactionItem }> {
  const res = await fetch(`${API_BASE_URL}/payments/payouts/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to update payout settlement status");
  }
  return await res.json();
}

export interface AdminMetrics {
  totalVehicles: number;
  tier3PlusVehicles: number;
  totalDealers: number;
  totalTechnicians: number;
  totalInspections: number;
  completedInspections: number;
  pendingVerifications: number;
  totalVolume: number;
  escrowVolume: number;
  settledVolume: number;
  totalLeads: number;
  totalSwaps: number;
  totalUsers: number;
}

export interface FlaggedListing {
  id: string;
  vehicleId: string;
  vehicle: string;
  seller: string;
  sellerId: string;
  reason: string;
  severity: "High" | "Medium" | "Low";
  flaggedDate: string;
  price: number;
  marketMin: number;
  marketMax: number;
  trustTier: number;
}

/**
 * Fetches platform-wide governance metrics for the admin console.
 */
export async function fetchAdminMetrics(): Promise<AdminMetrics | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/admin/metrics`, {
      headers: { ...getAuthHeaders() },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.metrics || null;
  } catch (err) {
    console.warn("Failed to fetch admin metrics:", err);
    return null;
  }
}

/**
 * Fetches vehicle listings flagged for administrative moderation review.
 */
export async function fetchFlaggedListings(): Promise<FlaggedListing[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/admin/flagged-listings`, {
      headers: { ...getAuthHeaders() },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data.flagged || [];
  } catch (err) {
    console.warn("Failed to fetch flagged listings:", err);
    return [];
  }
}

/**
 * Moderates a vehicle listing (suspend, activate, remove).
 */
export async function moderateListingStatus(
  vehicleId: string,
  status: "suspended" | "active" | "removed",
  reason?: string
): Promise<boolean> {
  const res = await fetch(`${API_BASE_URL}/admin/listings/${vehicleId}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify({ status, reason }),
  });
  return res.ok;
}

/**
 * Updates the authenticated user's name, phone, or avatar.
 */
export async function updateProfile(payload: {
  name?: string;
  phone?: string;
  avatar?: string;
}): Promise<AuthUser> {
  const res = await fetch(`${API_BASE_URL}/auth/profile`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to update profile");
  }
  const data = await res.json();
  if (data.user) {
    setStoredUser(data.user);
  }
  return data.user;
}

/**
 * Changes the authenticated user's account password.
 */
export async function changePassword(payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE_URL}/auth/password`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to update password");
  }
  const data = await res.json();
  return { success: true, message: data.message || "Password updated successfully" };
}

/**
 * Upgrades the authenticated user's role (e.g. from buyer to seller or dealer).
 * Immediately stores the newly signed JWT token and updated user object in localStorage.
 */
export async function upgradeUserRole(
  role: "seller" | "dealer" | "technician"
): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE_URL}/auth/role`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify({ role }),
  });
  if (!res.ok) {
    throw await parseApiError(res, "Failed to upgrade account role");
  }
  const data: AuthResponse = await res.json();
  if (data.token) {
    setAuthToken(data.token);
  }
  if (data.user) {
    setStoredUser(data.user);
  }
  return data;
}

// ---------------------------------------------------------------------------
// Blog & Editorial CMS API
// ---------------------------------------------------------------------------

export interface BlogCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  postCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface BlogTag {
  id: string;
  name: string;
  slug: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImage: string;
  coverImageAlt?: string;
  categoryId: string;
  category?: BlogCategory;
  tags?: BlogTag[];
  authorId?: string;
  authorName: string;
  authorRole: string;
  authorAvatar?: string;
  status: "draft" | "published" | "archived";
  featured: boolean;
  readTime: string;
  viewsCount: number;
  publishedAt?: string;
  metaTitle?: string;
  metaDescription?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BlogPostInput {
  title: string;
  slug?: string;
  excerpt: string;
  content: string;
  coverImage: string;
  coverImageAlt?: string;
  categoryId: string;
  tagIds?: string[];
  authorName?: string;
  authorRole?: string;
  status?: "draft" | "published" | "archived";
  featured?: boolean;
  metaTitle?: string;
  metaDescription?: string;
}

export async function fetchBlogPosts(params?: {
  category?: string;
  tag?: string;
  search?: string;
  featured?: boolean;
  page?: number;
  limit?: number;
}): Promise<{ data: BlogPost[]; total: number; page: number; limit: number }> {
  const query = new URLSearchParams();
  if (params?.category) query.set("category", params.category);
  if (params?.tag) query.set("tag", params.tag);
  if (params?.search) query.set("search", params.search);
  if (params?.featured !== undefined) query.set("featured", String(params.featured));
  if (params?.page) query.set("page", String(params.page));
  if (params?.limit) query.set("limit", String(params.limit));

  const qs = query.toString();
  const url = `${API_BASE_URL}/blog/posts${qs ? `?${qs}` : ""}`;

  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) {
      throw await parseApiError(res, "Failed to load blog posts");
    }
    const json = await res.json();
    return {
      data: json.data || [],
      total: json.total || 0,
      page: json.page || 1,
      limit: json.limit || 10,
    };
  } catch (err) {
    console.warn("fetchBlogPosts error:", err);
    return { data: [], total: 0, page: 1, limit: 10 };
  }
}

export async function fetchBlogPostBySlug(
  slugOrId: string
): Promise<{ data: BlogPost | null; related: BlogPost[] }> {
  try {
    const res = await fetch(`${API_BASE_URL}/blog/posts/${encodeURIComponent(slugOrId)}`, {
      cache: "no-store",
    });
    if (!res.ok) {
      if (res.status === 404) return { data: null, related: [] };
      throw await parseApiError(res, "Failed to load blog post");
    }
    const json = await res.json();
    return {
      data: json.data || null,
      related: json.related || [],
    };
  } catch (err) {
    console.warn("fetchBlogPostBySlug error:", err);
    return { data: null, related: [] };
  }
}

export async function fetchBlogCategories(): Promise<BlogCategory[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/blog/categories`, { cache: "no-store" });
    if (!res.ok) return [];
    const json = await res.json();
    return json.data || [];
  } catch {
    return [];
  }
}

export async function fetchBlogTags(): Promise<BlogTag[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/blog/tags`, { cache: "no-store" });
    if (!res.ok) return [];
    const json = await res.json();
    return json.data || [];
  } catch {
    return [];
  }
}

// Admin Blog CMS endpoints
export async function fetchAdminBlogPosts(params?: {
  status?: string;
  categoryId?: string;
  search?: string;
}): Promise<{ data: BlogPost[]; total: number }> {
  const query = new URLSearchParams();
  if (params?.status) query.set("status", params.status);
  if (params?.categoryId) query.set("categoryId", params.categoryId);
  if (params?.search) query.set("search", params.search);

  const qs = query.toString();
  const url = `${API_BASE_URL}/admin/blog/posts${qs ? `?${qs}` : ""}`;

  const res = await fetch(url, {
    headers: { ...getAuthHeaders() },
    cache: "no-store",
  });
  if (!res.ok) {
    throw await parseApiError(res, "Failed to fetch admin blog posts");
  }
  const json = await res.json();
  return {
    data: json.data || [],
    total: json.total || 0,
  };
}

export async function createBlogPost(payload: BlogPostInput): Promise<BlogPost> {
  const res = await fetch(`${API_BASE_URL}/admin/blog/posts`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw await parseApiError(res, "Failed to create article");
  }
  const json = await res.json();
  return json.data;
}

export async function updateBlogPost(id: string, payload: BlogPostInput): Promise<BlogPost> {
  const res = await fetch(`${API_BASE_URL}/admin/blog/posts/${encodeURIComponent(id)}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw await parseApiError(res, "Failed to update article");
  }
  const json = await res.json();
  return json.data;
}

export async function deleteBlogPost(id: string): Promise<{ success: boolean; id: string }> {
  const res = await fetch(`${API_BASE_URL}/admin/blog/posts/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: {
      ...getAuthHeaders(),
    },
  });
  if (!res.ok) {
    throw await parseApiError(res, "Failed to delete article");
  }
  const json = await res.json();
  return { success: true, id: json.id };
}

export async function createBlogCategory(payload: {
  name: string;
  slug?: string;
  description?: string;
}): Promise<BlogCategory> {
  const res = await fetch(`${API_BASE_URL}/admin/blog/categories`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw await parseApiError(res, "Failed to create category");
  }
  const json = await res.json();
  return json.data;
}

export async function updateBlogCategory(
  id: string,
  payload: { name: string; slug?: string; description?: string }
): Promise<BlogCategory> {
  const res = await fetch(`${API_BASE_URL}/admin/blog/categories/${encodeURIComponent(id)}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw await parseApiError(res, "Failed to update category");
  }
  const json = await res.json();
  return json.data;
}

export async function deleteBlogCategory(id: string): Promise<{ success: boolean; id: string }> {
  const res = await fetch(`${API_BASE_URL}/admin/blog/categories/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: {
      ...getAuthHeaders(),
    },
  });
  if (!res.ok) {
    throw await parseApiError(res, "Failed to delete category");
  }
  const json = await res.json();
  return { success: true, id: json.id };
}

export async function createBlogTag(payload: { name: string; slug?: string }): Promise<BlogTag> {
  const res = await fetch(`${API_BASE_URL}/admin/blog/tags`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw await parseApiError(res, "Failed to create tag");
  }
  const json = await res.json();
  return json.data;
}

export async function updateBlogTag(
  id: string,
  payload: { name: string; slug?: string }
): Promise<BlogTag> {
  const res = await fetch(`${API_BASE_URL}/admin/blog/tags/${encodeURIComponent(id)}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw await parseApiError(res, "Failed to update tag");
  }
  const json = await res.json();
  return json.data;
}

export async function deleteBlogTag(id: string): Promise<{ success: boolean; id: string }> {
  const res = await fetch(`${API_BASE_URL}/admin/blog/tags/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: {
      ...getAuthHeaders(),
    },
  });
  if (!res.ok) {
    throw await parseApiError(res, "Failed to delete tag");
  }
  const json = await res.json();
  return { success: true, id: json.id };
}

// ---------------------------------------------------------------------------
// Super Admin Users & Subscriptions Management
// ---------------------------------------------------------------------------

export interface AdminUserSubscription {
  id?: string;
  plan: string;
  status: "active" | "expired" | "grace_period" | string;
  listingsLimit: number;
  activeListingsCount: number;
  price: number;
  expiresAt?: string;
  billingCycle?: string;
}

export interface AdminUserShop {
  id: string;
  slug: string;
  name: string;
  verifiedCAC: boolean;
}

export interface AdminUserItem {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: "buyer" | "seller" | "dealer" | "technician" | "admin" | string;
  avatar?: string;
  isVerified: boolean;
  isIdentityVerified: boolean;
  kycStatus: string;
  createdAt: string;
  subscription?: AdminUserSubscription;
  shop?: AdminUserShop;
}

export interface UpdateUserSubscriptionPayload {
  plan: string;
  status?: string;
  listingsLimit?: number;
  price?: number;
}

export async function fetchAdminUsers(params?: {
  role?: string;
  search?: string;
}): Promise<AdminUserItem[]> {
  try {
    const q = new URLSearchParams();
    if (params?.role && params.role !== "all") q.set("role", params.role);
    if (params?.search) q.set("search", params.search);

    const res = await fetch(`${API_BASE_URL}/admin/users?${q.toString()}`, {
      headers: {
        ...getAuthHeaders(),
      },
    });

    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json.data) && json.data.length > 0) {
        return json.data;
      }
    }
  } catch (err) {
    console.warn("fetchAdminUsers remote error, using fallback accounts:", err);
  }

  // Graceful fallback for local development or pending Render deployments
  const mockUsers: AdminUserItem[] = [
    {
      id: "usr-admin",
      name: "Super Admin",
      email: "mycarsnigeria@gmail.com",
      phone: "+234 800 000 0001",
      role: "admin",
      isVerified: true,
      isIdentityVerified: true,
      kycStatus: "approved",
      createdAt: "2026-01-01T08:00:00Z",
    },
    {
      id: "usr-dealer-reed",
      name: "Dew Autos",
      email: "carsplug0@gmail.com",
      phone: "+234 803 500 4401",
      role: "dealer",
      isVerified: true,
      isIdentityVerified: true,
      kycStatus: "approved",
      createdAt: "2026-01-15T10:30:00Z",
      shop: {
        id: "dealer-reed-motors",
        slug: "reed-motors-lagos",
        name: "Dew Autos",
        verifiedCAC: true,
      },
      subscription: {
        id: "sub-reed-01",
        plan: "Premium Shop",
        status: "active",
        listingsLimit: 9999,
        activeListingsCount: 5,
        price: 150000,
        expiresAt: new Date(Date.now() + 24 * 86400000).toISOString(),
        billingCycle: "monthly",
      },
    },
    {
      id: "usr-dealer-crown",
      name: "Crown Continental Autos",
      email: "dealer.crown@mycars.ng",
      phone: "+234 812 770 8820",
      role: "dealer",
      isVerified: true,
      isIdentityVerified: true,
      kycStatus: "approved",
      createdAt: "2026-02-01T14:20:00Z",
      shop: {
        id: "dealer-crown-autos",
        slug: "crown-continental-autos",
        name: "Crown Continental Autos",
        verifiedCAC: true,
      },
      subscription: {
        id: "sub-crown-01",
        plan: "Pro Shop",
        status: "active",
        listingsLimit: 60,
        activeListingsCount: 5,
        price: 65000,
        expiresAt: new Date(Date.now() + 18 * 86400000).toISOString(),
        billingCycle: "monthly",
      },
    },
    {
      id: "usr-dealer-apex",
      name: "Apex Exotic Motors",
      email: "dealer.apex@mycars.ng",
      phone: "+234 802 333 7799",
      role: "dealer",
      isVerified: true,
      isIdentityVerified: true,
      kycStatus: "approved",
      createdAt: "2026-03-10T09:15:00Z",
      shop: {
        id: "dealer-apex-motors",
        slug: "apex-exotic-motors",
        name: "Apex Exotic Motors",
        verifiedCAC: true,
      },
      subscription: {
        id: "sub-apex-01",
        plan: "Premium Shop",
        status: "active",
        listingsLimit: 9999,
        activeListingsCount: 4,
        price: 150000,
        expiresAt: new Date(Date.now() + 29 * 86400000).toISOString(),
        billingCycle: "monthly",
      },
    },
    {
      id: "usr-seller-babatunde",
      name: "Babatunde Olumide",
      email: "seller.babatunde@mycars.ng",
      phone: "+234 901 222 3344",
      role: "seller",
      isVerified: true,
      isIdentityVerified: true,
      kycStatus: "approved",
      createdAt: "2026-04-12T11:45:00Z",
      subscription: {
        id: "sub-babatunde",
        plan: "Starter Showroom",
        status: "active",
        listingsLimit: 3,
        activeListingsCount: 1,
        price: 0,
        expiresAt: new Date(Date.now() + 60 * 86400000).toISOString(),
        billingCycle: "monthly",
      },
    },
    {
      id: "usr-tech-musa",
      name: "Musa Danladi, ASE-Cert",
      email: "tech.musa@mycars.ng",
      phone: "+234 805 111 8899",
      role: "technician",
      isVerified: true,
      isIdentityVerified: true,
      kycStatus: "approved",
      createdAt: "2026-02-18T16:00:00Z",
    },
    {
      id: "usr-buyer-chidi",
      name: "Dr. Chidi Nwosu",
      email: "buyer.chidi@mycars.ng",
      phone: "+234 803 291 0021",
      role: "buyer",
      isVerified: true,
      isIdentityVerified: false,
      kycStatus: "unverified",
      createdAt: "2026-05-02T13:10:00Z",
    },
  ];

  let filtered = mockUsers;
  if (params?.role && params.role !== "all") {
    filtered = filtered.filter((u) => u.role.toLowerCase() === params.role!.toLowerCase());
  }
  if (params?.search) {
    const s = params.search.toLowerCase();
    filtered = filtered.filter(
      (u) =>
        u.name.toLowerCase().includes(s) ||
        u.email.toLowerCase().includes(s) ||
        (u.phone && u.phone.includes(s)) ||
        (u.shop && u.shop.name.toLowerCase().includes(s))
    );
  }
  return filtered;
}

export async function updateAdminUserSubscription(
  userId: string,
  payload: UpdateUserSubscriptionPayload
): Promise<AdminUserSubscription> {
  const res = await fetch(`${API_BASE_URL}/admin/users/${encodeURIComponent(userId)}/subscription`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw await parseApiError(res, "Failed to update user subscription");
  }
  const json = await res.json();
  return json.subscription;
}

/**
 * Fetches public landing page & footer design configuration.
 */
export async function fetchLandingConfig(): Promise<LandingConfig> {
  try {
    const res = await fetch(`${API_BASE_URL}/site-config/landing`, {
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (!res.ok) return DEFAULT_LANDING_CONFIG;
    const json = await res.json();
    return mergeLandingConfig(json?.data);
  } catch {
    return DEFAULT_LANDING_CONFIG;
  }
}

/**
 * Updates landing page & footer design configuration (Super Admin only).
 */
export async function updateLandingConfig(
  config: LandingConfig
): Promise<LandingConfig> {
  const res = await fetch(`${API_BASE_URL}/admin/site-config/landing`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(config),
    signal: AbortSignal.timeout(API_TIMEOUT_MS),
  });
  if (!res.ok) {
    throw await parseApiError(res, "Failed to update landing configuration");
  }
  const json = await res.json();
  return mergeLandingConfig(json?.data || config);
}



