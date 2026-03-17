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
    "ngrok-skip-browser-warning": "true",   // ← fixes ngrok intercept page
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
    "ngrok-skip-browser-warning": "true",   // ← fixes ngrok intercept page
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

// Auth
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

// User
export const userApi = {
  getMe: () => request<any>("/users/me"),
  updateMe: (data: any) =>
    request<any>("/users/me", { method: "PATCH", body: JSON.stringify(data) }),
};

// Games (public)
export const publicGamesApi = {
  today: () => request<any[]>("/public/games/today"),
  live: () => request<any[]>("/public/games/live"),
  startingSoon: () => request<any[]>("/public/games/starting-soon"),
  slips: () => request<any[]>("/public/games/slips"),
};

// Games (registered)
export const gamesApi = {
  today:       () => request<any[]>("/games/today"),
  live:        () => request<any[]>("/games/live"),
  liveRefresh: () => request<any[]>("/games/live/refresh", { method: "POST" }),
  featured:    () => request<any[]>("/games/featured"),
  featuredFree:() => request<any[]>("/games/featured/free"),
  upcoming:    () => request<any[]>("/games/upcoming"),
  byLeague:    (league: string) => request<any[]>(`/games/league?league=${league}`),
  byId:        (id: string) => request<any>(`/games/${id}`),
  freeSlips:   () => request<any[]>("/games/slips/free"),
};

// VIP
export const vipApi = {
  today: () => request<any[]>("/vip/games/today"),
  live: () => request<any[]>("/vip/games/live"),
  liveVipOnly: () => request<any[]>("/vip/games/live/vip-only"),
  upcoming: () => request<any[]>("/vip/games/upcoming"),
  featured: () => request<any[]>("/vip/games/featured"),
  byLeague: (league: string) => request<any[]>(`/vip/games/league?league=${league}`),
  slips: () => request<any[]>("/vip/games/slips"),
  slipsByBookmaker: (bookmaker: string) =>
    request<any[]>(`/vip/games/slips/bookmaker?bookmaker=${bookmaker}`),
  matchDetails: (fixtureId: string) =>
    request<any>(`/vip/games/match/${fixtureId}/details`),
};

// Payment
export const paymentApi = {
  // currency sent as query param → matches Spring @RequestParam(defaultValue = "GHS")
  initiate: (currency: string = "GHS") =>
    request<{ authorizationUrl: string; reference: string; amount: number; currency: string }>(
      `/payment/initiate?currency=${currency}`,
      { method: "POST" }
    ),

  verify: (reference: string) =>
    request<{ vipActivated: boolean; status: string; message?: string; vipExpiresAt?: string }>(
      `/payment/verify/${reference}`
    ),

  vipStatus: () =>
    request<{ isVip: boolean; hoursRemaining: number; expiresAt?: string }>(
      "/payment/vip/status"
    ),

  vipPrice: () =>
    request<{
      baseCurrency: string;
      basePrice: number;
      description?: string;
      exchangeRate?: number;
      rateSource?: string;
      options: { currency: string; price: number; label: string }[];
    }>("/payment/vip/price"),

  history: () =>
    request<any[]>("/payment/history"),
};

// Admin Auth
export const adminAuthApi = {
  create: (data: {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) => request<any>("/admin/create", { method: "POST", body: JSON.stringify(data) }),

  login: (data: { email: string; password: string }) =>
    request<{
      token: string;
      refreshToken: string;
      adminId: string;
      fullName: string;
      email: string;
      role: string;
    }>("/admin/login", { method: "POST", body: JSON.stringify(data) }),
};

// Admin
export const adminApi = {
  getMe: () => request<any>("/admin/me"),
  updateMe: (data: any) =>
    request<any>("/admin/me", { method: "PATCH", body: JSON.stringify(data) }),
  getUsers: () => request<any[]>("/admin/users"),
  getUser: (id: string) => request<any>(`/admin/users/${id}`),
  getStats: () =>
    request<{
      totalUsers: number;
      activeVipUsers: number;
      totalPredictions: number;
      wonPredictions: number;
      lostPredictions: number;
      winRate: number;
      totalGamesPosted: number;
      activeFreeSlips: number;
      activeVipSlips: number;
    }>("/admin/stats"),
  gamesToday: () => request<any[]>("/admin/games/today"),
  gameStats: () => request<any>("/admin/games/stats"),
  bookGame: (data: any) =>
    request<any>("/admin/games/book", { method: "POST", body: JSON.stringify(data) }),
  bookBulk: (data: any) =>
    request<any[]>("/admin/games/book/bulk", { method: "POST", body: JSON.stringify(data) }),
  unpublishGame: (gameId: string) =>
    request<any>(`/admin/games/${gameId}/unpublish`, { method: "PATCH" }),
  toggleFeatured: (gameId: string) =>
    request<any>(`/admin/games/${gameId}/toggle-featured`, { method: "PATCH" }),
  toggleVip: (gameId: string) =>
    request<any>(`/admin/games/${gameId}/toggle-vip`, { method: "PATCH" }),
  createSlip: (formData: FormData) =>
    requestMultipart<any>("/admin/games/slips", formData),
  updateSlipStatus: (slipId: string, status: string) =>
    request<any>(`/admin/games/slips/${slipId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  toggleSlipPublish: (slipId: string) =>
    request<any>(`/admin/games/slips/${slipId}/toggle-publish`, { method: "PATCH" }),
  deleteSlip: (slipId: string) =>
    request<void>(`/admin/games/slips/${slipId}`, { method: "DELETE" }),
  setVipPrice: (data: { price: number; currency: string; description: string }) =>
    request<any>("/admin/vip/price", { method: "POST", body: JSON.stringify(data) }),
  getVipPrice: () => request<any>("/admin/vip/price"),
  createPromo: (formData: FormData) =>
    requestMultipart<any>("/admin/promos", formData),
  getPromos: () => request<any[]>("/admin/promos"),
  deletePromo: (id: string) =>
    request<void>(`/admin/promos/${id}`, { method: "DELETE" }),
};

export const analyticsApi = {
  match: (params: {
    fixtureId: number;
    homeTeamId: number;
    awayTeamId: number;
    leagueId: number;
    season: number;
  }) => {
    const q = new URLSearchParams(
      Object.entries(params).map(([k, v]) => [k, String(v)])
    ).toString();
    return request<any>(`/analytics/match?${q}`);
  },
};