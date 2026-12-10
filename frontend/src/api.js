const API_BASE = "/api";

export const CURRENCY_CONFIG = {
  USD: { symbol: "$", rate: 1, label: "USD ($)" },
  INR: { symbol: "₹", rate: 84.5, label: "INR (₹)" },
  EUR: { symbol: "€", rate: 0.92, label: "EUR (€)" },
  GBP: { symbol: "£", rate: 0.79, label: "GBP (£)" },
};

export const formatMoney = (usdAmount, currency = "USD") => {
  const cfg = CURRENCY_CONFIG[currency] || CURRENCY_CONFIG.USD;
  const converted = Math.round((Number(usdAmount) || 0) * cfg.rate);
  const locale = currency === "INR" ? "en-IN" : "en-US";
  return `${cfg.symbol}${converted.toLocaleString(locale)}`;
};

const authHeaders = () => {
  return {
    "Content-Type": "application/json",
  };
};

const parseError = async (res, fallback) => {
  const err = await res.json().catch(() => ({ detail: fallback }));
  return err.detail || fallback;
};

export const api = {
  // Auth
  login: async (email, password) => {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) throw new Error(await parseError(res, "Login failed"));
    return res.json();
  },

  sendOtp: async (payload) => {
    const res = await fetch(`${API_BASE}/auth/send-otp`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to send verification OTP"));
    return res.json();
  },

  register: async (payload) => {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(await parseError(res, "Registration failed"));
    return res.json();
  },

  requestPasswordReset: async (email) => {
    const res = await fetch(`${API_BASE}/auth/password-reset/request`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    if (!res.ok) throw new Error(await parseError(res, "Password reset request failed"));
    return res.json();
  },

  confirmPasswordReset: async (payload) => {
    const res = await fetch(`${API_BASE}/auth/password-reset/confirm`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(await parseError(res, "Password reset failed"));
    return res.json();
  },

  getMe: async () => {
    const res = await fetch(`${API_BASE}/auth/me`, {
      credentials: "include",
      headers: authHeaders(),
    });
    if (!res.ok) return null;
    return res.json();
  },

  logout: async () => {
    await fetch(`${API_BASE}/auth/logout`, {
      method: "POST",
      credentials: "include",
    });
  },

  // Airports
  searchAirports: async (query = "") => {
    const res = await fetch(`${API_BASE}/airports?query=${encodeURIComponent(query)}`);
    if (!res.ok) throw new Error("Failed to fetch airports");
    return res.json();
  },

  getAirport: async (id) => {
    const res = await fetch(`${API_BASE}/airports/${id}`);
    if (!res.ok) throw new Error("Airport not found");
    return res.json();
  },

  // Aircraft
  getAircraft: async (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.seats) params.append("seats", filters.seats);
    if (filters.category && filters.category !== "All") params.append("category", filters.category);
    if (filters.max_hourly_rate) params.append("max_hourly_rate", filters.max_hourly_rate);
    if (filters.min_range) params.append("min_range", filters.min_range);
    if (filters.availability_status) params.append("availability_status", filters.availability_status);

    const res = await fetch(`${API_BASE}/aircraft?${params.toString()}`);
    if (!res.ok) throw new Error("Failed to fetch aircraft");
    return res.json();
  },

  createAircraft: async (data) => {
    const res = await fetch(`${API_BASE}/aircraft`, {
      method: "POST",
      credentials: "include",
      headers: authHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to register aircraft"));
    return res.json();
  },

  updateAircraft: async (aircraftId, data) => {
    const res = await fetch(`${API_BASE}/aircraft/${aircraftId}`, {
      method: "PUT",
      credentials: "include",
      headers: authHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to update aircraft"));
    return res.json();
  },

  deleteAircraft: async (aircraftId) => {
    const res = await fetch(`${API_BASE}/aircraft/${aircraftId}`, {
      method: "DELETE",
      credentials: "include",
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to remove aircraft"));
    return res.json();
  },

  // Quotes Calculation
  calculateQuote: async (payload) => {
    const res = await fetch(`${API_BASE}/quotes/calculate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(await parseError(res, "Calculation failed"));
    return res.json();
  },

  downloadQuotePdf: (quoteId) => {
    window.open(`${API_BASE}/quotes/${quoteId}/pdf`, "_blank");
  },

  // Charter Requests
  getCharterRequests: async () => {
    const res = await fetch(`${API_BASE}/charter-requests`, { credentials: "include", headers: authHeaders() });
    if (!res.ok) throw new Error(await parseError(res, "Failed to fetch charter requests"));
    return res.json();
  },

  getCharterRequest: async (id) => {
    const res = await fetch(`${API_BASE}/charter-requests/${id}`, { credentials: "include", headers: authHeaders() });
    if (!res.ok) throw new Error(await parseError(res, "Failed to fetch charter request"));
    return res.json();
  },

  createCharterRequest: async (payload) => {
    const res = await fetch(`${API_BASE}/charter-requests`, {
      method: "POST",
      credentials: "include",
      headers: authHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to create charter request"));
    return res.json();
  },

  instantBookCharter: async (payload) => {
    const res = await fetch(`${API_BASE}/charter-requests/instant-book`, {
      method: "POST",
      credentials: "include",
      headers: authHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to book charter mission"));
    return res.json();
  },

  updateRequestStatus: async (requestId, status) => {
    const res = await fetch(`${API_BASE}/charter-requests/${requestId}/status`, {
      method: "PUT",
      credentials: "include",
      headers: authHeaders(),
      body: JSON.stringify({ status }),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to update status"));
    return res.json();
  },

  cancelCharterRequest: async (requestId) => {
    const res = await fetch(`${API_BASE}/charter-requests/${requestId}/cancel`, {
      method: "PUT",
      credentials: "include",
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to cancel request"));
    return res.json();
  },

  // Quotes
  getQuotes: async () => {
    const res = await fetch(`${API_BASE}/quotes`, { credentials: "include", headers: authHeaders() });
    if (!res.ok) throw new Error(await parseError(res, "Failed to fetch quotes"));
    return res.json();
  },

  createQuote: async (payload) => {
    const res = await fetch(`${API_BASE}/quotes`, {
      method: "POST",
      credentials: "include",
      headers: authHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to create quote"));
    return res.json();
  },

  approveQuote: async (quoteId) => {
    const res = await fetch(`${API_BASE}/quotes/${quoteId}/approve`, {
      method: "PUT",
      credentials: "include",
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to approve quote"));
    return res.json();
  },

  acceptQuote: async (quoteId) => {
    const res = await fetch(`${API_BASE}/quotes/${quoteId}/accept`, {
      method: "PUT",
      credentials: "include",
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to accept quote"));
    return res.json();
  },

  rejectQuote: async (quoteId) => {
    const res = await fetch(`${API_BASE}/quotes/${quoteId}/reject`, {
      method: "PUT",
      credentials: "include",
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to reject quote"));
    return res.json();
  },

  // Empty Legs
  getEmptyLegs: async (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.origin_city) params.append("origin_city", filters.origin_city);
    if (filters.dest_city) params.append("dest_city", filters.dest_city);
    if (filters.min_seats) params.append("min_seats", filters.min_seats);
    if (filters.max_price) params.append("max_price", filters.max_price);

    const res = await fetch(`${API_BASE}/empty-legs?${params.toString()}`);
    if (!res.ok) throw new Error("Failed to fetch empty leg deals");
    return res.json();
  },

  createEmptyLeg: async (payload) => {
    const res = await fetch(`${API_BASE}/empty-legs`, {
      method: "POST",
      credentials: "include",
      headers: authHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to post empty leg deal"));
    return res.json();
  },

  bookEmptyLeg: async (dealId) => {
    const res = await fetch(`${API_BASE}/empty-legs/${dealId}/book`, {
      method: "PUT",
      credentials: "include",
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to book empty leg"));
    return res.json();
  },

  deleteEmptyLeg: async (dealId) => {
    const res = await fetch(`${API_BASE}/empty-legs/${dealId}`, {
      method: "DELETE",
      credentials: "include",
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to delete empty leg"));
    return res.json();
  },

  // Users / Operator Verification (Broker/Admin)
  getUsers: async () => {
    const res = await fetch(`${API_BASE}/users`, { credentials: "include", headers: authHeaders() });
    if (!res.ok) throw new Error(await parseError(res, "Failed to load users"));
    return res.json();
  },

  updateUserStatus: async (userId, status) => {
    const res = await fetch(`${API_BASE}/users/${userId}/status`, {
      method: "PUT",
      credentials: "include",
      headers: authHeaders(),
      body: JSON.stringify({ status }),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to update user status"));
    return res.json();
  },

  // Stats
  getPublicStats: async () => {
    const res = await fetch(`${API_BASE}/public-stats`);
    if (!res.ok) throw new Error("Failed to fetch public stats");
    return res.json();
  },

  getStats: async () => {
    const res = await fetch(`${API_BASE}/stats`, {
      credentials: "include",
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error("Failed to fetch stats");
    return res.json();
  },
};
