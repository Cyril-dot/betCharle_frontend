const API_BASE = "https://bettingbackend-y3ck.onrender.com/api/v1";

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const token = localStorage.getItem("auth_token");
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "ngrok-skip-browser-warning": "true",
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: "Request failed" }));
    throw new Error(err.message || `Error ${res.status}`);
  }

  return res.json();
}

async function requestMultipart<T>(
  endpoint: string,
  formData: FormData
): Promise<ApiResponse<T>> {
  const token = localStorage.getItem("auth_token");
  const headers: Record<string, string> = {
    "ngrok-skip-browser-warning": "true",
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${endpoint}`, {
    method: "POST",
    headers,
    body: formData,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: "Request failed" }));
    throw new Error(err.message || `Error ${res.status}`);
  }

  return res.json();
}

// ─── Auth ──────────────────────────────────────────────────────────────────

export const authApi = {
  register: (data: {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
    phoneNumber: string;
  }) => request("/auth/register", { method: "POST", body: JSON.stringify(data) }),

  login: (data: { email: string; password: string }) =>
    request<{
      token: string;
      refreshToken: string;
      userId: string;
      fullName: string;
      email: string;
      role: string;
    }>("/auth/login", { method: "POST", body: JSON.stringify(data) }),
};

// ─── User ──────────────────────────────────────────────────────────────────

export const userApi = {
  getMe:    () => request<any>("/users/me"),
  updateMe: (data: any) =>
    request<any>("/users/me", { method: "PATCH", body: JSON.stringify(data) }),
};

// ─── Games (public) ────────────────────────────────────────────────────────

export const publicGamesApi = {
  today:        () => request<any[]>("/public/games/today"),
  live:         () => request<any[]>("/public/games/live"),
  startingSoon: () => request<any[]>("/public/games/starting-soon"),
  slips:        () => request<any[]>("/public/games/slips"),
};

// ─── Games (registered) ────────────────────────────────────────────────────

export const gamesApi = {
  today:        () => request<any[]>("/games/today"),
  live:         () => request<any[]>("/games/live"),
  liveRefresh:  () => request<any[]>("/games/live/refresh", { method: "POST" }),
  featured:     () => request<any[]>("/games/featured"),
  featuredFree: () => request<any[]>("/games/featured/free"),
  upcoming:     () => request<any[]>("/games/upcoming"),
  byLeague:     (league: string) => request<any[]>(`/games/league?league=${league}`),
  byId:         (id: string) => request<any>(`/games/${id}`),
  freeSlips:    () => request<any[]>("/games/slips/free"),
};

// ─── VIP ───────────────────────────────────────────────────────────────────

export const vipApi = {
  today:            () => request<any[]>("/vip/games/today"),
  live:             () => request<any[]>("/vip/games/live"),
  liveVipOnly:      () => request<any[]>("/vip/games/live/vip-only"),
  upcoming:         () => request<any[]>("/vip/games/upcoming"),
  featured:         () => request<any[]>("/vip/games/featured"),
  byLeague:         (league: string) => request<any[]>(`/vip/games/league?league=${league}`),
  slips:            () => request<any[]>("/vip/games/slips"),
  slipsByBookmaker: (bookmaker: string) =>
    request<any[]>(`/vip/games/slips/bookmaker?bookmaker=${bookmaker}`),
  matchDetails:     (fixtureId: string) =>
    request<any>(`/vip/games/match/${fixtureId}/details`),
};

// ─── Payment ───────────────────────────────────────────────────────────────

export const paymentApi = {
  /**
   * GET /payment/vip/price
   *
   * Backend auto-detects the user's currency from their IP address.
   * Optional `currency` param lets the user manually override
   * (e.g. a Ghanaian user switching to NGN).
   *
   * Response:
   * {
   *   baseCurrency:  "USD",
   *   basePrice:     10.00,
   *   userCurrency:  "GHS",       ← auto-detected from IP
   *   userPrice:     155.00,      ← converted price for this user
   *   exchangeRate:  15.5,
   *   description:   "24-hour VIP access",
   *   options: [
   *     { currency: "GHS", price: 155.00,   label: "Pay in Ghana Cedis (GHS)",    selected: true  },
   *     { currency: "NGN", price: 16000.00, label: "Pay in Nigerian Naira (NGN)", selected: false },
   *     { currency: "USD", price: 10.00,    label: "Pay in US Dollars (USD)",     selected: false }
   *   ]
   * }
   */
  vipPrice: (currencyOverride?: string) =>
    request<{
      baseCurrency:  string;
      basePrice:     number;
      userCurrency:  string;
      userPrice:     number;
      exchangeRate:  number;
      description?:  string;
      options: {
        currency: string;
        price:    number;
        label:    string;
        selected: boolean;
      }[];
    }>(
      currencyOverride
        ? `/payment/vip/price?currency=${currencyOverride}`
        : "/payment/vip/price"
    ),

  /**
   * POST /payment/initiate
   *
   * Currency is AUTO-DETECTED from the user's IP on the backend.
   * Optional body `{ currency: "NGN" }` lets the user override the
   * currency they want to pay in (matches what they selected on the UI).
   *
   * Response:
   * { authorizationUrl, reference, amount, currency, email }
   */
  initiate: (currencyOverride?: string) =>
    request<{
      authorizationUrl: string;
      reference:        string;
      amount:           number;
      currency:         string;
      email:            string;
    }>(
      "/payment/initiate",
      {
        method: "POST",
        // Only send body when user manually overrides currency
        // If null/undefined → backend uses IP-detected currency
        body: currencyOverride
          ? JSON.stringify({ currency: currencyOverride })
          : JSON.stringify({}),
      }
    ),

  /**
   * GET /payment/verify/{reference}
   * Called after Paystack redirects user back to the app.
   */
  verify: (reference: string) =>
    request<{
      vipActivated: boolean;
      status:       string;
      message?:     string;
      vipExpiresAt?: string;
      amount?:      number;
      currency?:    string;
    }>(`/payment/verify/${reference}`),

  /**
   * GET /payment/vip/status
   * Returns the user's current VIP subscription status.
   */
  vipStatus: () =>
    request<{
      isVip:          boolean;
      hoursRemaining: number;
      activatedAt?:   string;
      expiresAt?:     string;
      basePrice?:     number;
      baseCurrency?:  string;
      description?:   string;
    }>("/payment/vip/status"),

  /**
   * GET /payment/history
   * Returns the user's full payment history.
   */
  history: () => request<any[]>("/payment/history"),
};

// ─── Admin Auth ────────────────────────────────────────────────────────────

export const adminAuthApi = {
  create: (data: {
    fullName:        string;
    email:           string;
    password:        string;
    confirmPassword: string;
  }) => request<any>("/admin/create", { method: "POST", body: JSON.stringify(data) }),

  login: (data: { email: string; password: string }) =>
    request<{
      token:        string;
      refreshToken: string;
      adminId:      string;
      fullName:     string;
      email:        string;
      role:         string;
    }>("/admin/login", { method: "POST", body: JSON.stringify(data) }),
};

// ─── Admin ─────────────────────────────────────────────────────────────────

export const adminApi = {
  getMe:    () => request<any>("/admin/me"),
  updateMe: (data: any) =>
    request<any>("/admin/me", { method: "PATCH", body: JSON.stringify(data) }),
  getUsers: () => request<any[]>("/admin/users"),
  getUser:  (id: string) => request<any>(`/admin/users/${id}`),

  getStats: () =>
    request<{
      totalUsers:        number;
      activeVipUsers:    number;
      totalPredictions:  number;
      wonPredictions:    number;
      lostPredictions:   number;
      winRate:           number;
      totalGamesPosted:  number;
      activeFreeSlips:   number;
      activeVipSlips:    number;
    }>("/admin/stats"),

  gamesToday:      () => request<any[]>("/admin/games/today"),
  gameStats:       () => request<any>("/admin/games/stats"),
  bookGame:        (data: any) =>
    request<any>("/admin/games/book", { method: "POST", body: JSON.stringify(data) }),
  bookBulk:        (data: any) =>
    request<any[]>("/admin/games/book/bulk", { method: "POST", body: JSON.stringify(data) }),
  unpublishGame:   (gameId: string) =>
    request<any>(`/admin/games/${gameId}/unpublish`, { method: "PATCH" }),
  toggleFeatured:  (gameId: string) =>
    request<any>(`/admin/games/${gameId}/toggle-featured`, { method: "PATCH" }),
  toggleVip:       (gameId: string) =>
    request<any>(`/admin/games/${gameId}/toggle-vip`, { method: "PATCH" }),
  createSlip:      (formData: FormData) =>
    requestMultipart<any>("/admin/games/slips", formData),
  updateSlipStatus:(slipId: string, status: string) =>
    request<any>(`/admin/games/slips/${slipId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  toggleSlipPublish:(slipId: string) =>
    request<any>(`/admin/games/slips/${slipId}/toggle-publish`, { method: "PATCH" }),
  deleteSlip:      (slipId: string) =>
    request<void>(`/admin/games/slips/${slipId}`, { method: "DELETE" }),

  /**
   * POST /admin/vip/price
   * Admin sets the base VIP price in any supported currency (USD, GHS, NGN, EUR, GBP).
   * Users are automatically charged in their own local currency at payment time.
   */
  setVipPrice: (data: { price: number; currency: string; description: string }) =>
    request<any>("/admin/vip/price", { method: "POST", body: JSON.stringify(data) }),

  /**
   * GET /admin/vip/price
   * Returns the raw admin price (no currency conversion).
   */
  getVipPrice: () => request<any>("/admin/vip/price"),

  /**
   * GET /admin/vip/currencies
   * Returns the list of currencies admin can set the price in,
   * and the Paystack-supported payment currencies.
   */
  getSupportedCurrencies: () =>
    request<{
      supportedBaseCurrencies:    string[];
      paystackPaymentCurrencies:  string[];
    }>("/admin/vip/currencies"),

  createPromo: (formData: FormData) =>
    requestMultipart<any>("/admin/promos", formData),
  getPromos:   () => request<any[]>("/admin/promos"),
  deletePromo: (id: string) =>
    request<void>(`/admin/promos/${id}`, { method: "DELETE" }),
};

// ─── Analytics ─────────────────────────────────────────────────────────────

export const analyticsApi = {
  match: (params: {
    fixtureId:    number;
    homeTeamId:   number;
    awayTeamId:   number;
    leagueId:     number;
    season:       number;
  }) => {
    const q = new URLSearchParams(
      Object.entries(params).map(([k, v]) => [k, String(v)])
    ).toString();
    return request<any>(`/analytics/match?${q}`);
  },
};