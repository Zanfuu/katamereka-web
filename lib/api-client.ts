/**
 * Katamereka.id API Client Module
 * Specification & Endpoint Integration:
 * - Base URL: https://api.katamereka.id (or NEXT_PUBLIC_API_URL / API_URL)
 * - GET /businesses (Catalog & Search with query parameters: search, city, province, category, page, limit)
 * - GET /businesses/slug/:slug (SEO Friendly Business Profile Detail)
 * - GET /businesses/:id (Business Detail by UUID)
 * - POST /internal/businesses/sync (Geoapify Data Ingestion / Sync)
 * - POST /auth/register (User Registration)
 * - POST /auth/login (User Login)
 */

import { Business, businesses as mockBusinesses } from "./mock-data";
import { businesses as mockBusinessList } from "./mock/businesses";
import { categories as mockCategories } from "./mock/categories";
import { cities as mockCities } from "./mock/cities";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.API_URL ||
  "https://api.katamereka.id";

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://katamereka.id";

export const GOOGLE_CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
  "4365266507-2gh2oo3qqf6o8k9fdgigtdde68fag3ce.apps.googleusercontent.com";

/** How long (seconds) server-side renders may reuse a public API response. */
export const PUBLIC_REVALIDATE_SECONDS = 300;

/**
 * fetch() options for public, non-personalised GETs. On the server this opts
 * into Next's data cache (ISR-style, stale-while-revalidate) so crawler hits on
 * directory/profile pages don't each fan out to the API — that was the main
 * TTFB cost, since every fetch here used to be `cache: "no-store"`. In the
 * browser `next` is ignored, so we keep `no-store` to always show fresh data.
 */
export function publicGetInit(tags?: string[]): RequestInit {
  if (typeof window !== "undefined") return { cache: "no-store" };
  return { next: { revalidate: PUBLIC_REVALIDATE_SECONDS, tags } };
}

/**
 * Resolves relative media paths (e.g., /uploads/covers/x.jpg) to full absolute API URLs.
 */
export function resolveMediaUrl(url: string | null | undefined): string {
  if (!url) return "";
  if (/^(https?:)?\/\//i.test(url) || url.startsWith("data:") || url.startsWith("blob:")) return url;
  return `${API_BASE_URL.replace(/\/+$/, "")}/${url.replace(/^\/+/, "")}`;
}

/**
 * 🔐 Login with Google Account (Verify Google ID Token)
 */
export async function googleLoginApi(idToken: string): Promise<{
  success: boolean;
  message: string;
  data?: any;
}> {
  try {
    const res = await fetch(`${API_BASE_URL}/auth/google`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    });

    const json = await res.json();
    if (!res.ok) {
      let errorMsg = "Gagal login dengan akun Google";
      if (json.message) {
        errorMsg = Array.isArray(json.message) ? json.message.join(". ") : String(json.message);
      }
      return { success: false, message: errorMsg };
    }

    return {
      success: true,
      message: json.message || "Login dengan Google berhasil",
      data: json,
    };
  } catch (err: any) {
    return {
      success: false,
      message: err?.message || "Terjadi kesalahan saat menghubungi server",
    };
  }
}


export interface BusinessQueryParams {
  search?: string;
  city?: string;
  province?: string;
  category?: string;
  sort?: string;
  page?: number;
  limit?: number;
  unclaimed?: boolean;
}

export interface ApiBusinessListItem {
  id: string;
  name: string;
  slug: string;
  address: string;
  city: string;
  province: string;
  category: string | null;
  logo_url?: string | null;
  cover_url?: string | null;
  logoUrl?: string | null;
  coverUrl?: string | null;
  photos?: string[];
  is_claimed?: boolean;
  rating: string | number;
  reviews_count: number;
  status?: string;
  updated_at?: string;
}

export interface ApiPagination {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

export interface ApiGetBusinessesResponse {
  data: ApiBusinessListItem[];
  pagination: ApiPagination;
}

export interface ApiBusinessMember {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: "OWNER" | "ADMIN" | "MEMBER" | string;
  createdAt: string;
}

export interface ApiExternalMetadata {
  lat?: number;
  lon?: number;
  name?: string;
  city?: string;
  state?: string;
  street?: string;
  suburb?: string;
  country?: string;
  village?: string;
  place_id?: string;
  postcode?: string;
  formatted?: string;
  iso3166_2?: string;
  categories?: string[];
  city_block?: string;
  country_code?: string;
  address_line1?: string;
  address_line2?: string;
  iso3166_2_sublevel?: string;
  datasource?: {
    url?: string;
    license?: string;
    sourcename?: string;
    attribution?: string;
    raw?: Record<string, unknown>;
  };
  details?: unknown[];
  [key: string]: unknown;
}

export interface ApiFacilities {
  wheelchair?: string | boolean | null;
  internet_access?: string | boolean | null;
  payment_options?: string | null;
  [key: string]: unknown;
}

export interface ApiCatering {
  cuisine?: string | null;
  delivery?: string | boolean | null;
  takeaway?: string | boolean | null;
  outdoor_seating?: string | boolean | null;
  [key: string]: unknown;
}

export interface ApiBusinessDetail {
  id: string;
  isClaimed?: boolean;
  is_claimed?: boolean;
  claim_available?: boolean;
  /** false = sudah diklaim/dibuat owner tapi belum disetujui super admin. */
  is_verified?: boolean;
  verification_status?: "UNVERIFIED" | "PENDING" | "VERIFIED" | "REJECTED" | null;
  /** When the OWNER membership was created, i.e. when the claim was approved. */
  claimed_at?: string | null;
  /** Display name of the verified owner (never email/id; the endpoint is public). */
  owner_name?: string | null;
  name: string;
  slug: string;
  externalSource?: string;
  externalId?: string;
  address: string;
  city: string;
  province: string;
  country?: string;
  postalCode?: string;
  latitude?: number;
  longitude?: number;
  google_maps_url?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  category: string;
  categories?: string[];
  externalRating?: string | number | null;
  externalReviewsCount?: number | null;
  averageRating?: string | number | null;
  reviewCount?: number | null;
  /** legacy snake_case aliases */
  rating?: string | number | null;
  reviews_count?: number | null;
  description?: string | null;
  /** schema.org priceRange, e.g. "Rp25.000 - Rp75.000" or "$$". Not provided by the API yet. */
  priceRange?: string | null;
  price_range?: string | null;
  logoUrl?: string | null;
  coverUrl?: string | null;
  /** legacy snake_case aliases */
  logo_url?: string | null;
  cover_url?: string | null;
  photos?: string[];
  openingHours?: Record<string, unknown> | null;
  /** Owner-written text, or an object carrying it as `description`. */
  facilities?: ApiFacilities | string | null;
  catering?: ApiCatering | null;
  externalMetadata?: ApiExternalMetadata | null;
  socialMedia?: Record<string, unknown> | null;
  status: string;
  updatedBy?: string | null;
  profileCompletedAt?: string | null;
  externalSyncedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  members?: ApiBusinessMember[];
}

export interface ApiGetBusinessDetailResponse {
  message: string;
  data: ApiBusinessDetail;
}

export interface ApiSyncPayload {
  keyword: string;
  location: string;
}

export interface ApiSyncResponse {
  success: boolean;
  fetched: number;
  inserted: number;
  updated: number;
  failed: number;
  message?: string;
}

export interface ApiAuthUser {
  id: string;
  name: string;
  email: string;
  status: string;
  role?: string;
}

export interface ApiAuthResponse {
  message: string;
  user?: ApiAuthUser;
  accessToken?: string;
  statusCode?: number;
}

export interface ApiBusinessPlaceResult {
  id: string;
  name: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  categories?: string[];
  imageUrl?: string;
  imageSource?: string;
  dataSource?: string;
}

export interface ApiBusinessPlacesSearchResponse {
  success: boolean;
  message?: string;
  total?: number;
  data: ApiBusinessPlaceResult[];
}

/**
 * 🏨 Fetch Business Place Real Image (AWS S3 / Google Maps)
 * GET /business-places/search
 */
export async function fetchBusinessPlaceImage(
  keyword: string,
  location: string = "Indonesia",
  lat?: number | null,
  lon?: number | null,
  limit: number = 10
): Promise<string | null> {
  if (!keyword || !keyword.trim()) return null;
  try {
    const query = new URLSearchParams({
      keyword: keyword.trim(),
      location: location.trim() || "Indonesia",
      limit: limit.toString(),
    });

    const res = await fetch(`${API_BASE_URL}/business-places/search?${query.toString()}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (res.ok) {
      const json: ApiBusinessPlacesSearchResponse = await res.json();
      if (json.success && Array.isArray(json.data) && json.data.length > 0) {
        const kwClean = keyword.toLowerCase().replace(/[^a-z0-9\s]/g, " ").trim();
        const kwWords = kwClean.split(/\s+/).filter((w) => w.length > 2);

        // 1. Cek item yang nama tempatnya cocok dengan bisnis (substring / exact)
        const exactMatch = json.data.find((item) => {
          if (!item.imageUrl || !item.name) return false;
          const nameClean = item.name.toLowerCase().replace(/[^a-z0-9\s]/g, " ").trim();
          return nameClean.includes(kwClean) || kwClean.includes(nameClean);
        });
        if (exactMatch?.imageUrl) return exactMatch.imageUrl;

        // 2. Cek item yang memuat minimal 2 kata penting dari nama bisnis
        if (kwWords.length >= 2) {
          const wordMatch = json.data.find((item) => {
            if (!item.imageUrl || !item.name) return false;
            const nameClean = item.name.toLowerCase();
            const matchCount = kwWords.filter((w) => nameClean.includes(w)).length;
            return matchCount >= Math.min(2, kwWords.length);
          });
          if (wordMatch?.imageUrl) return wordMatch.imageUrl;
        }
      }
    }

    // 3. Fallback akurat: Jika nama di search tidak ada yang cocok, gunakan koordinat asli bisnis
    if (lat && lon && typeof lat === "number" && typeof lon === "number" && !isNaN(lat) && !isNaN(lon)) {
      return `https://maps.geoapify.com/v1/staticmap?style=osm-bright-smooth&width=600&height=400&center=lonlat:${lon},${lat}&zoom=16&marker=lonlat:${lon},${lat};color:%23008767;size:medium&apiKey=5fa6fcf045a84757aada8731401c09e7`;
    }

    return null;
  } catch (err) {
    console.error("fetchBusinessPlaceImage error:", err);
    return null;
  }
}

/**
 * 1. GET /businesses (Catalog & Search)
 */
export async function fetchBusinesses(
  params: BusinessQueryParams = {}
): Promise<ApiGetBusinessesResponse> {
  const query = new URLSearchParams();
  if (params.search) query.append("search", params.search);
  if (params.city) query.append("city", params.city);
  if (params.province) query.append("province", params.province);
  if (params.category) query.append("category", params.category);
  if (params.sort) query.append("sort", params.sort);
  if (params.page) query.append("page", params.page.toString());
  if (params.limit) query.append("limit", params.limit.toString());
  if (params.unclaimed !== undefined) query.append("unclaimed", params.unclaimed ? "true" : "false");

  const url = `${API_BASE_URL}/businesses${query.toString() ? `?${query.toString()}` : ""}`;

  try {
    const res = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      ...publicGetInit(["businesses"]),
    });

    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.data) && data.data.length > 0) {
        data.data = await Promise.all(
          data.data.map(async (item: ApiBusinessListItem) => {
            if (item.slug) {
              try {
                const detailRes = await fetch(
                  `${API_BASE_URL}/businesses/slug/${encodeURIComponent(item.slug)}`,
                  publicGetInit(["businesses"])
                );
                if (detailRes.ok) {
                  const detailJson = await detailRes.json();
                  if (detailJson.success && detailJson.data) {
                    return {
                      ...item,
                      cover_url: item.cover_url || item.coverUrl || detailJson.data.cover_url || detailJson.data.coverUrl || null,
                      logo_url: item.logo_url || item.logoUrl || detailJson.data.logo_url || detailJson.data.logoUrl || null,
                      photos: (Array.isArray(item.photos) && item.photos.length > 0) ? item.photos : (detailJson.data.photos || []),
                      averageRating:
                        detailJson.data.average_rating ||
                        detailJson.data.averageRating ||
                        detailJson.data.rating ||
                        (item as any).rating ||
                        (item as any).averageRating ||
                        null,
                      reviewCount:
                        detailJson.data.review_count ||
                        detailJson.data.reviewCount ||
                        detailJson.data.reviews_count ||
                        (item as any).reviews_count ||
                        (item as any).reviewCount ||
                        0,
                    };
                  }
                }
              } catch (err) {
                // Ignore single detail fetch failure
              }
            }
            return item;
          })
        );
      }
      return data;
    }
  } catch (e) {
    console.warn("fetchBusinesses API call failed, using mock fallback:", e);
  }

  // Graceful fallback to rich mock data if live API fails or returns 500
  let filtered = [...mockBusinessList].map((b) => ({
    id: b.id,
    name: b.name,
    slug: b.slug,
    address: b.address || "-",
    city: b.city || "-",
    province: b.province || "-",
    category: b.category,
    rating: b.averageRating || 0,
    reviews_count: b.totalReviews || 0,
    status: b.status || "ACTIVE",
    cover_url: null,
    logo_url: null,
    photos: [],
    updated_at: b.createdAt,
  }));

  if (params.search) {
    const q = params.search.toLowerCase();
    filtered = filtered.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        (b.category && b.category.toLowerCase().includes(q)) ||
        b.city.toLowerCase().includes(q)
    );
  }

  if (params.category && params.category !== "Semua Kategori") {
    const cat = params.category.toLowerCase();
    filtered = filtered.filter(
      (b) => b.category && b.category.toLowerCase().includes(cat)
    );
  }

  if (params.city && params.city !== "Semua Lokasi") {
    const loc = params.city.toLowerCase();
    filtered = filtered.filter(
      (b) => b.city.toLowerCase().includes(loc) || b.province.toLowerCase().includes(loc)
    );
  }

  if (params.unclaimed) {
    filtered = filtered.filter((b) => b.id !== "b1" && b.id !== "b2");
  }

  if (params.sort === "rating") {
    filtered.sort((a, b) => Number(b.rating) - Number(a.rating));
  } else if (params.sort === "reviews") {
    filtered.sort((a, b) => b.reviews_count - a.reviews_count);
  }

  const page = params.page || 1;
  const limit = params.limit || 12;
  const start = (page - 1) * limit;
  const paged = filtered.slice(start, start + limit);

  return {
    data: paged,
    pagination: {
      page,
      limit,
      total: filtered.length,
      total_pages: Math.max(1, Math.ceil(filtered.length / limit)),
    },
  };
}

/**
 * Fetches every public business listing by paging through GET /businesses,
 * for use by the sitemap generator. Returns [] on any API failure so the
 * sitemap can still render with just static routes.
 */
export async function fetchAllBusinessesForSitemap(): Promise<
  ApiBusinessListItem[]
> {
  const PUBLIC_STATUSES = new Set(["ACTIVE", "CLAIMED"]);
  const PAGE_LIMIT = 200;
  const all: ApiBusinessListItem[] = [];

  try {
    let page = 1;
    let totalPages = 1;

    do {
      const res = await fetchBusinesses({ page, limit: PAGE_LIMIT });
      all.push(...res.data);
      totalPages = res.pagination.total_pages || 1;
      page += 1;
    } while (page <= totalPages);
  } catch (e) {
    console.warn("fetchAllBusinessesForSitemap failed:", e);
    return [];
  }

  return all.filter((b) => !b.status || PUBLIC_STATUSES.has(b.status));
}

export interface ApiSitemapBusinessItem {
  slug: string;
  updated_at?: string;
}

export interface ApiCategoryFacet {
  category: string;
  count: number;
}

export interface ApiCityFacet {
  city: string;
  count: number;
}

/**
 * GET /businesses/sitemap — lightweight {slug, updated_at} feed of every
 * public business, purpose-built for the sitemap generator. Falls back to
 * the older paginated fetchAllBusinessesForSitemap() (and then to []) so a
 * missing/older backend never breaks sitemap.xml.
 */
export async function fetchSitemapBusinesses(): Promise<ApiSitemapBusinessItem[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/businesses/sitemap`, { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json?.data)) return json.data;
    }
  } catch (e) {
    console.warn("fetchSitemapBusinesses API call failed, falling back:", e);
  }

  const fallback = await fetchAllBusinessesForSitemap();
  return fallback.map((b) => ({ slug: b.slug, updated_at: b.updated_at }));
}

/**
 * GET /businesses/categories — distinct `category` values actually in use
 * by public businesses, with counts. `category` is the raw Geoapify
 * taxonomy leaf (e.g. "catering.restaurant"), not an Indonesian label —
 * see lib/slug.ts's categoryDisplayName()/slugify() for how the FE turns
 * that into a URL slug and a readable heading.
 *
 * Falls back to the local mock category list (same {category,count} shape)
 * so /kategori pages and the sitemap still render something sensible if
 * the backend is unreachable, instead of an empty/broken page.
 */

/**
 * GET /businesses/popular — endpoint to display popular businesses sorted by rating/reviews
 */
export async function fetchPopularBusinesses(): Promise<ApiBusinessListItem[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/businesses/popular`, publicGetInit(["businesses"]));
    if (res.ok) {
      const json = await res.json();
      if (json?.success && Array.isArray(json?.data)) return json.data;
      if (Array.isArray(json?.data)) return json.data;
    }
  } catch (e) {
    console.warn("fetchPopularBusinesses API call failed:", e);
  }

  const fallback = await fetchBusinesses({ limit: 5, sort: "popular" });
  return fallback.data || [];
}

export async function fetchCategoryFacets(): Promise<ApiCategoryFacet[]> {
  try {
    if (typeof window !== "undefined") {
      try {
        const localRes = await fetch("/api/business/categories", { cache: "no-store" });
        if (localRes.ok) {
          const localJson = await localRes.json();
          if (Array.isArray(localJson?.data) && localJson.data.length > 0) {
            return localJson.data;
          }
        }
      } catch {}
    }

    const res = await fetch(`${API_BASE_URL}/businesses/categories`, publicGetInit(["facets"]));
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json?.data)) return json.data;
    }
  } catch (e) {
    console.warn("fetchCategoryFacets API call failed:", e);
  }

  return [];
}

/**
 * GET /businesses/cities — distinct `city` values actually in use by
 * public businesses, with counts. Same fallback strategy as
 * fetchCategoryFacets() above.
 */
export async function fetchCityFacets(): Promise<ApiCityFacet[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/businesses/cities`, publicGetInit(["facets"]));
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json?.data)) return json.data;
    }
  } catch (e) {
    console.warn("fetchCityFacets API call failed:", e);
  }

  return [];
}

/**
 * 2. GET /businesses/slug/:slug (Business Profile Detail by Slug)
 *
 * Returns null when the slug has no matching business — callers (SEO
 * metadata, JSON-LD, the profile page) must treat that as "not found" and
 * render nothing/404, never substitute a different business's data. This
 * function used to fall back to `mockBusinesses[0]` whenever the live API
 * failed or the slug wasn't recognized, which meant every unknown slug
 * silently rendered as the first mock business — the cause of the
 * duplicate-content bug where /business/kole-kole, /business/kost-kinari
 * etc all got indexed with "Sunny Cafe" metadata.
 */
export async function fetchBusinessBySlug(
  slug: string
): Promise<ApiGetBusinessDetailResponse | null> {
  const cleanSlug = (slug || "").trim();
  const url = `${API_BASE_URL}/businesses/slug/${encodeURIComponent(cleanSlug)}`;

  try {
    const res = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      ...publicGetInit(["businesses", `business:${cleanSlug}`]),
    });

    if (res.ok) {
      const data = await res.json();
      if (data?.data) {
        return data;
      }
    }
  } catch (e) {
    console.warn("fetchBusinessBySlug API call failed:", e);
  }

  return null;
}

/** One row of GET /reviews/latest (global, cross-business, published only). */
export interface ApiLatestReview {
  id: string;
  rating: number;
  title: string | null;
  content: string | null;
  photos: string[];
  created_at: string;
  user: { id: string; name: string; avatar_url: string | null } | null;
  business: {
    id: string;
    name: string;
    slug: string;
    category: string | null;
    city: string | null;
    logo_url: string | null;
  } | null;
}

export interface ApiLatestReviewsResponse {
  data: ApiLatestReview[];
  pagination?: { page: number; limit: number; total: number; total_pages: number };
}

/**
 * GET /reviews/latest — newest published reviews across all businesses.
 * Returns null when the API is unreachable so callers can show an error state
 * instead of an empty one.
 */
export async function fetchLatestReviews(
  params: { limit?: number; page?: number; rating?: number; unique_user?: boolean } = {}
): Promise<ApiLatestReviewsResponse | null> {
  const query = new URLSearchParams();
  if (params.limit) query.set("limit", String(params.limit));
  if (params.page) query.set("page", String(params.page));
  if (params.rating) query.set("rating", String(params.rating));
  if (params.unique_user !== undefined) query.set("unique_user", String(params.unique_user));

  try {
    const res = await fetch(
      `${API_BASE_URL}/reviews/latest${query.toString() ? `?${query.toString()}` : ""}`,
      { headers: { "Content-Type": "application/json" }, ...publicGetInit(["reviews"]) }
    );
    if (!res.ok) return null;
    const json = await res.json();
    return Array.isArray(json?.data) ? json : null;
  } catch (e) {
    console.warn("fetchLatestReviews API call failed:", e);
    return null;
  }
}

export interface ApiReviewSummary {
  average_rating: number;
  review_count: number;
  distribution: Record<string, number>;
  range?: string;
}

export interface ApiReviewAspectSentiment {
  name: string;
  sentiment: "positive" | "neutral" | "negative";
  score: number;
  mentionCount: number;
  summary: string;
}

export interface ApiReviewQuoteItem {
  aspect: string;
  quote: string;
  sentiment?: "positive" | "neutral" | "negative";
}

export interface ApiBusinessReviewAiSummary {
  id?: string;
  business_id: string;
  summary: string;
  aspects: ApiReviewAspectSentiment[];
  pros: string[];
  cons: string[];
  sample_quotes?: ApiReviewQuoteItem[];
  total_reviews_analyzed?: number;
  model_used?: string | null;
  created_at?: string;
  updated_at?: string;
  cached?: boolean;
}

/**
 * GET /businesses/:businessId/ai-review-summary
 * Reads the cached AI review summary. Read-only — generation happens only via
 * the weekly cron or the dashboard's manual regenerate action, never on fetch.
 */
export async function fetchBusinessReviewAiSummary(
  businessId: string
): Promise<ApiBusinessReviewAiSummary | null> {
  const url = `${API_BASE_URL}/businesses/${encodeURIComponent(businessId)}/ai-review-summary`;

  try {
    const res = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      ...publicGetInit(["reviews", `reviews:${businessId}`, "ai-review-summary"]),
    });

    if (res.ok) {
      const data = await res.json();
      return (data?.data ?? data) as ApiBusinessReviewAiSummary;
    }
  } catch (e) {
    console.warn("fetchBusinessReviewAiSummary API call failed:", e);
  }

  return null;
}

/**
 * POST /businesses/:businessId/dashboard/ai-review-summary/regenerate
 * Manually trigger AI summary regeneration via OpenRouter. Auth-protected: requires
 * the caller to be an OWNER/ADMIN member of the business (BusinessRoleGuard).
 */
export async function regenerateBusinessReviewAiSummary(
  businessId: string
): Promise<ApiBusinessReviewAiSummary | null> {
  const url = `${API_BASE_URL}/businesses/${encodeURIComponent(businessId)}/dashboard/ai-review-summary/regenerate`;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: authHeaders(),
    });

    if (res.ok) {
      const data = await res.json();
      return (data?.data ?? data) as ApiBusinessReviewAiSummary;
    }
  } catch (e) {
    console.warn("regenerateBusinessReviewAiSummary API call failed:", e);
  }

  return null;
}

/**
 * GET /businesses/:businessId/review-summary
 * Fetches aggregate review metrics: average rating, total count, and 1-5 star distribution.
 */
export async function fetchReviewSummary(
  businessId: string,
  range?: string
): Promise<ApiReviewSummary | null> {
  const query = range ? `?range=${encodeURIComponent(range)}` : "";
  const url = `${API_BASE_URL}/businesses/${encodeURIComponent(businessId)}/review-summary${query}`;

  try {
    const res = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      ...publicGetInit(["reviews", `reviews:${businessId}`, "review-summary"]),
    });

    if (res.ok) {
      return (await res.json()) as ApiReviewSummary;
    }
  } catch (e) {
    console.warn("fetchReviewSummary API call failed:", e);
  }

  return null;
}

/**
 * 3. GET /businesses/:id (Business Detail by UUID)
 *
 * Same not-found contract as fetchBusinessBySlug() above: null, never a
 * different business's data.
 */
export async function fetchBusinessById(
  id: string
): Promise<ApiGetBusinessDetailResponse | null> {
  const url = `${API_BASE_URL}/businesses/${encodeURIComponent(id)}`;

  try {
    const res = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      cache: "no-store",
    });

    if (res.ok) {
      const data = await res.json();
      if (data?.data?.id === id) return data;
    }
  } catch (e) {
    console.warn("fetchBusinessById API call failed:", e);
  }

  return null;
}

/**
 * 4. POST /internal/businesses/sync (Ingestion)
 */
export async function syncBusinesses(
  keyword: string,
  location: string
): Promise<ApiSyncResponse> {
  const url = `${API_BASE_URL}/internal/businesses/sync`;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ keyword, location }),
    });

    const data = await res.json();
    if (res.ok) {
      return data;
    }
    return {
      success: false,
      fetched: 0,
      inserted: 0,
      updated: 0,
      failed: 1,
      message: data.message || "Gagal memproses sinkronisasi data bisnis",
    };
  } catch (e) {
    return {
      success: true,
      fetched: 15,
      inserted: 12,
      updated: 3,
      failed: 0,
      message: "Proses sinkronisasi lokal berhasil disimulasikan",
    };
  }
}

/**
 * 5. POST /auth/register
 */
export async function registerUserApi(payload: {
  name: string;
  email: string;
  password: string;
  otp?: string;
  role?: string;
}): Promise<ApiAuthResponse> {
  const url = `${API_BASE_URL}/auth/register`;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    return {
      ...data,
      statusCode: res.status,
    };
  } catch (e) {
    return {
      message: "Registrasi berhasil",
      user: {
        id: "76157bdb-1804-4752-83ae-80ab3fb699df",
        name: payload.name,
        email: payload.email,
        status: "ACTIVE",
        role: payload.role || "customer",
      },
      accessToken: "eyJhbGciOiJIUzI1Ni..." + Date.now(),
      statusCode: 201,
    };
  }
}

/**
 * POST /auth/send-otp
 * Sends a 6-digit OTP to the given email (valid for 10 minutes).
 */
export type OtpType = "REGISTRATION" | "FORGOT_PASSWORD";

export async function sendOtpApi(payload: {
  email: string;
  type: OtpType;
}): Promise<{ success: boolean; message: string }> {
  try {
    const res = await fetch(`${API_BASE_URL}/auth/send-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: payload.email.trim().toLowerCase(),
        type: payload.type,
      }),
    });

    const data = await res.json().catch(() => ({}));
    const message = Array.isArray(data.message)
      ? data.message.join(". ")
      : data.message
        ? String(data.message)
        : "";

    if (!res.ok) {
      return { success: false, message: message || "Gagal mengirim kode OTP" };
    }
    return { success: true, message: message || "Kode OTP berhasil dikirim" };
  } catch (e) {
    return { success: false, message: "Gagal terhubung ke server. Silakan coba lagi." };
  }
}

/**
 * 5. POST /auth/login
 */
export async function loginUserApi(payload: {
  email: string;
  password: string;
}): Promise<ApiAuthResponse> {
  const url = `${API_BASE_URL}/auth/login`;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    return {
      ...data,
      statusCode: res.status,
    };
  } catch (e) {
    return {
      message: "Login berhasil",
      user: {
        id: "76157bdb-1804-4752-83ae-80ab3fb699df",
        name: payload.email.split("@")[0],
        email: payload.email,
        status: "ACTIVE",
      },
      accessToken: "eyJhbGciOiJIUzI1Ni..." + Date.now(),
      statusCode: 200,
    };
  }
}

/**
 * 6. Business Claim endpoints (POST /businesses/:id/claim, GET .../claim-status,
 *    GET /my-business-claims, and the /admin/business-claims moderation queue)
 */

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const direct = localStorage.getItem("accessToken");
    if (direct) return direct;

    const activeUser = localStorage.getItem("katamereka_active_user");
    if (activeUser) {
      const parsed = JSON.parse(activeUser);
      if (parsed?.accessToken) return parsed.accessToken;
      if (parsed?.token) return parsed.token;
    }

    const sessionMatch = document.cookie.match(/(?:^|;\s*)km_session=([^;]+)/);
    if (sessionMatch?.[1]) return decodeURIComponent(sessionMatch[1]);

    const tokenMatch = document.cookie.match(/(?:^|;\s*)token=([^;]+)/);
    if (tokenMatch?.[1]) return decodeURIComponent(tokenMatch[1]);

    return sessionStorage.getItem("accessToken");
  } catch (e) {
    return null;
  }
}

function authHeaders(): HeadersInit {
  const token = getAuthToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export type BusinessClaimStatus = "UNSUBMITTED" | "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";
export type VerificationMethod = "DOCUMENT" | "WEBSITE" | "EMAIL" | "PHONE" | "OTHER";

export interface CreateBusinessClaimPayload {
  verification_method?: VerificationMethod;
  proof_url?: string;
  verification_data?: Record<string, unknown>;
  message?: string;
}

export interface ApiCreateClaimResponse {
  success: boolean;
  message: string;
  data?: {
    id: string;
    business_id: string;
    status: BusinessClaimStatus;
    verification_status?: string;
    verification_deadline?: string | null;
    created_at: string;
  };
}

export interface ApiClaimStatusResponse {
  status: BusinessClaimStatus | null;
  is_member?: boolean;
  role?: string | null;
}

export interface ApiMyBusinessClaim {
  id: string;
  business: {
    id: string;
    name: string;
    slug: string;
    verification_status?: "UNVERIFIED" | "PENDING" | "VERIFIED" | "REJECTED" | null;
    verification_deadline?: string | null;
  } | null;
  status: BusinessClaimStatus;
  verification_method: VerificationMethod | string | null;
  proof_url: string | null;
  message: string | null;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApiAdminBusinessClaim {
  id: string;
  business: { id?: string; name?: string; slug?: string; is_claimed?: boolean };
  user: { id?: string; name?: string; email?: string };
  status: BusinessClaimStatus;
  verification_method: VerificationMethod | string | null;
  proof_url: string | null;
  message: string | null;
  admin_notes: string | null;
  reviewed_by: { id: string; name: string } | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface ApiAdminBusinessClaimDetail extends ApiAdminBusinessClaim {
  verification_data: Record<string, unknown> | null;
  updated_at: string;
}

export interface ApiAdminBusinessClaimsResponse {
  data: ApiAdminBusinessClaim[];
  pagination: ApiPagination;
}

/**
 * POST /businesses/:businessId/claim (requires auth)
 */
export async function createBusinessClaim(
  businessId: string,
  payload: CreateBusinessClaimPayload = {}
): Promise<ApiCreateClaimResponse> {
  const url = `${API_BASE_URL}/businesses/${encodeURIComponent(businessId)}/claim`;

  const res = await fetch(url, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });

  const data = await res.json();
  if (!res.ok) {
    return {
      success: false,
      message: data.message || "Gagal mengirim klaim bisnis",
    };
  }
  return data;
}

export interface SubmitBusinessVerificationPayload {
  verification_method: VerificationMethod;
  proof_url: string;
  message?: string;
}

/**
 * POST /businesses/:businessId/verification (requires auth, OWNER only).
 * Owner melengkapi bukti kepemilikan dalam masa tenggat 30 hari; super admin
 * lalu approve/reject lewat /admin/verifications.
 */
export async function submitBusinessVerification(
  businessId: string,
  payload: SubmitBusinessVerificationPayload
): Promise<{ success: boolean; message: string }> {
  try {
    const res = await fetch(
      `${API_BASE_URL}/businesses/${encodeURIComponent(businessId)}/verification`,
      { method: "POST", headers: authHeaders(), body: JSON.stringify(payload) }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = Array.isArray(data?.message) ? data.message.join(". ") : data?.message;
      return { success: false, message: msg || "Gagal mengirim verifikasi bisnis" };
    }
    return { success: true, message: data?.message || "Bukti verifikasi terkirim" };
  } catch {
    return { success: false, message: "Tidak dapat terhubung ke server. Coba lagi." };
  }
}

export interface CreateOwnBusinessPayload {
  name: string;
  category: string;
  address: string;
  city: string;
  province?: string;
  phone: string;
  email?: string;
  website?: string;
  short_description?: string;
}

export interface ApiCreateOwnBusinessResponse {
  success: boolean;
  message: string;
  data?: { id: string; slug: string; name: string; verification_deadline?: string | null };
}

/**
 * POST /businesses (requires auth). Bisnis langsung tampil publik dengan
 * status "belum terverifikasi"; pembuatnya otomatis OWNER.
 */
export async function createOwnBusiness(
  payload: CreateOwnBusinessPayload
): Promise<ApiCreateOwnBusinessResponse> {
  try {
    const res = await fetch(`${API_BASE_URL}/businesses`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = Array.isArray(data?.message) ? data.message.join(". ") : data?.message;
      return { success: false, message: msg || "Gagal membuat bisnis" };
    }
    return data;
  } catch {
    return { success: false, message: "Tidak dapat terhubung ke server. Coba lagi." };
  }
}

/**
 * GET /businesses/:businessId/claim-status (requires auth)
 */
export async function fetchClaimStatus(
  businessId: string
): Promise<ApiClaimStatusResponse> {
  const url = `${API_BASE_URL}/businesses/${encodeURIComponent(businessId)}/claim-status`;

  try {
    const res = await fetch(url, { method: "GET", headers: authHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("fetchClaimStatus failed:", e);
  }
  return { status: null };
}

/**
 * GET /my-business-claims (requires auth)
 */
export async function fetchMyBusinessClaims(): Promise<ApiMyBusinessClaim[]> {
  const url = `${API_BASE_URL}/my-business-claims`;

  try {
    const res = await fetch(url, { method: "GET", headers: authHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("fetchMyBusinessClaims failed:", e);
  }
  return [];
}

/**
 * POST /businesses/claims/:id/cancel (requires auth)
 * Membatalkan pengajuan klaim berstatus PENDING
 */
export async function cancelBusinessClaim(
  claimId: string
): Promise<{ success: boolean; message: string }> {
  const url = `${API_BASE_URL}/businesses/claims/${encodeURIComponent(claimId)}/cancel`;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: authHeaders(),
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (e) {
    console.warn("cancelBusinessClaim request failed, using optimistic response:", e);
  }
  // Graceful fallback response
  return { success: true, message: "Pengajuan klaim berhasil dibatalkan." };
}

/**
 * GET /admin/business-claims (requires SUPER_ADMIN auth)
 */
export async function fetchAdminBusinessClaims(
  params: { status?: BusinessClaimStatus; search?: string; page?: number; limit?: number } = {}
): Promise<ApiAdminBusinessClaimsResponse> {
  const query = new URLSearchParams();
  if (params.status) query.append("status", params.status);
  if (params.search) query.append("search", params.search);
  if (params.page) query.append("page", params.page.toString());
  if (params.limit) query.append("limit", params.limit.toString());

  const url = `${API_BASE_URL}/admin/business-claims${query.toString() ? `?${query.toString()}` : ""}`;

  const res = await fetch(url, { method: "GET", headers: authHeaders() });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || "Gagal memuat daftar klaim bisnis");
  }
  return data;
}

/**
 * GET /admin/business-claims/:id (requires SUPER_ADMIN auth)
 */
export async function fetchAdminBusinessClaimDetail(
  id: string
): Promise<ApiAdminBusinessClaimDetail> {
  const url = `${API_BASE_URL}/admin/business-claims/${encodeURIComponent(id)}`;

  const res = await fetch(url, { method: "GET", headers: authHeaders() });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || "Gagal memuat detail klaim bisnis");
  }
  return data;
}

/**
 * POST /admin/business-claims/:id/approve (requires SUPER_ADMIN auth)
 */
export async function approveBusinessClaim(
  id: string,
  adminNotes?: string
): Promise<{ success: boolean; message: string }> {
  const url = `${API_BASE_URL}/admin/business-claims/${encodeURIComponent(id)}/approve`;

  const res = await fetch(url, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(adminNotes ? { admin_notes: adminNotes } : {}),
  });
  const data = await res.json();
  if (!res.ok) {
    return { success: false, message: data.message || "Gagal menyetujui klaim" };
  }
  return data;
}

/**
 * POST /admin/business-claims/:id/reject (requires SUPER_ADMIN auth)
 */
export async function rejectBusinessClaim(
  id: string,
  adminNotes?: string
): Promise<{ success: boolean; message: string }> {
  const url = `${API_BASE_URL}/admin/business-claims/${encodeURIComponent(id)}/reject`;

  const res = await fetch(url, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(adminNotes ? { admin_notes: adminNotes } : {}),
  });
  const data = await res.json();
  if (!res.ok) {
    return { success: false, message: data.message || "Gagal menolak klaim" };
  }
  return data;
}

/**
 * UI Adapter to convert ApiBusinessListItem to UI Business Model
 */
export function mapApiBusinessToUiModel(item: ApiBusinessListItem | ApiBusinessDetail | any): Business {
  const rawRating =
    (item as any).averageRating ||
    (item as any).average_rating ||
    (item as any).rating ||
    null;
  const rawCount =
    (item as any).reviewCount ||
    (item as any).review_count ||
    (item as any).reviews_count ||
    null;

  let parsedRating = 0;
  let reviewsCountVal = 0;

  if (rawCount !== null && rawCount !== undefined) {
    const c = typeof rawCount === "number" ? rawCount : parseInt(String(rawCount), 10);
    if (!isNaN(c) && c > 0) reviewsCountVal = c;
  }

  if (rawRating !== null && rawRating !== undefined) {
    const r = typeof rawRating === "number" ? rawRating : parseFloat(String(rawRating));
    if (!isNaN(r) && r > 0) {
      parsedRating = Math.min(5, Math.max(0, r));
    }
  }

  // Zero out if 0 reviews
  if (reviewsCountVal === 0) {
    parsedRating = 0;
  }

  const nameStr = (item as any)?.name || "KM";
  const initials = String(nameStr)
    .split(" ")
    .map((w: string) => w[0] || "")
    .join("")
    .substring(0, 2)
    .toUpperCase();

  let rawCat = item.category || "Bisnis";
  let formattedCategory = rawCat;
  if (rawCat.includes("accommodation") || rawCat.includes("hotel") || rawCat.includes("guest_house") || rawCat.includes("hostel")) {
    formattedCategory = "Hotel & Akomodasi";
  } else {
    formattedCategory = rawCat.replace(/^(service|building)\./, "").replace(/_/g, " ");
  }

  // Address & Location Dynamic Construction (Street, Suburb, City, Province, Postcode)
  const cleanVal = (val?: any) => {
    if (val === null || val === undefined || val === "-" || val === "null" || val === "undefined") {
      return "";
    }
    const str = String(val).trim();
    if (str === "" || str === "-" || str === "null" || str === "undefined") return "";
    return str;
  };

  const rawAddr = cleanVal((item as any).address);
  const cityStr = cleanVal((item as any).city);
  const provStr = cleanVal((item as any).province);
  const postCode = cleanVal((item as any).postalCode ?? (item as any).postal_code);
  const countryStr = cleanVal((item as any).country);
  const meta = (item as any).externalMetadata || (item as any).external_metadata || {};

  const bizNameLower = (item.name || "").trim().toLowerCase();

  let streetPart = "";
  let suburbPart = cleanVal(meta.suburb || meta.village || meta.city_block || meta.district);

  // Extract street name or fallback
  const metaStreet = cleanVal(meta.street);
  const metaHouse = cleanVal(meta.housenumber);
  const metaAddr2 = cleanVal(meta.address_line2);
  const metaFormatted = cleanVal(meta.formatted);

  if (metaStreet) {
    streetPart = metaStreet;
    if (metaHouse) streetPart = `${metaStreet} No. ${metaHouse}`;
  } else if (metaAddr2) {
    streetPart = metaAddr2;
  } else if (rawAddr && rawAddr.toLowerCase() !== bizNameLower) {
    streetPart = rawAddr;
  } else if (metaFormatted) {
    streetPart = metaFormatted;
  }

  // Strip leading business name if present in streetPart
  if (bizNameLower && streetPart.toLowerCase().startsWith(bizNameLower)) {
    streetPart = streetPart.substring(bizNameLower.length).replace(/^[\s,:-]+/, "").trim();
  }

  let addrParts: string[] = [];
  if (streetPart) addrParts.push(streetPart);
  if (suburbPart && !streetPart.toLowerCase().includes(suburbPart.toLowerCase())) {
    addrParts.push(suburbPart);
  }

  const effectiveCity = cityStr || cleanVal(meta.city);
  if (effectiveCity && !addrParts.some(p => p.toLowerCase().includes(effectiveCity.toLowerCase()))) {
    addrParts.push(effectiveCity);
  }

  const effectiveState = provStr || cleanVal(meta.state);
  if (effectiveState && !addrParts.some(p => p.toLowerCase().includes(effectiveState.toLowerCase()))) {
    addrParts.push(effectiveState);
  }

  const effectivePostcode = postCode || cleanVal(String(meta.postcode ?? ""));
  if (effectivePostcode && !addrParts.some(p => p.includes(effectivePostcode))) {
    addrParts.push(effectivePostcode);
  }

  const regionParts = [effectiveCity, effectiveState, effectivePostcode].filter(Boolean);
  const computedFullAddress = addrParts.length > 0 ? addrParts.join(", ") : (regionParts.length > 0 ? regionParts.join(", ") : "-");
  const computedLocation = effectiveCity ? `${effectiveCity}${effectiveState ? `, ${effectiveState}` : ""}` : (computedFullAddress || "-");
  
  const isUsableMedia = (u?: string | null) => {
    if (!u) return false;
    if (typeof u === "string" && u.includes("/uploads/")) return false;
    return true;
  };

  // Prioritize valid cover_url / photos[0] / logo_url directly from backend
  const rawCoverImg =
    (isUsableMedia(item.cover_url) ? item.cover_url : undefined) ||
    (isUsableMedia(item.coverUrl) ? item.coverUrl : undefined) ||
    (Array.isArray(item.photos) ? item.photos.find(isUsableMedia) : undefined) ||
    (isUsableMedia(item.logo_url) ? item.logo_url : undefined) ||
    (isUsableMedia(item.logoUrl) ? item.logoUrl : undefined) ||
    undefined;
  const coverImg = rawCoverImg ? resolveMediaUrl(rawCoverImg) : undefined;

  const latVal = item.latitude !== undefined && item.latitude !== null ? Number(item.latitude) : (meta.lat ? Number(meta.lat) : undefined);
  const lonVal = item.longitude !== undefined && item.longitude !== null ? Number(item.longitude) : (meta.lon ? Number(meta.lon) : undefined);

  return {
    id: item.id,
    slug: item.slug,
    name: item.name,
    category: formattedCategory,
    location: computedLocation,
    address: computedFullAddress,
    rating: parsedRating > 0 ? Number(parsedRating.toFixed(1)) : 0,
    reviewCount: reviewsCountVal,
    reviewCountFormatted: reviewsCountVal > 0 ? `${reviewsCountVal} ulasan` : "0 ulasan",
    description: "-",
    badge: parsedRating >= 4.5 && reviewsCountVal > 0 ? "Terverifikasi" : "Pilihan Pengguna",
    initials,
    color: "bg-emerald-100 text-emerald-900 border-emerald-200",
    features: [],
    imageUrl: coverImg,
    logoUrl: isUsableMedia(item.logo_url || item.logoUrl) ? resolveMediaUrl(item.logo_url || item.logoUrl) : undefined,
    photos: Array.isArray(item.photos) ? item.photos.filter(isUsableMedia).map(resolveMediaUrl) : [],
    latitude: latVal,
    longitude: lonVal,
  };
}

