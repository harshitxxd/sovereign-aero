const API_BASE = "http://127.0.0.1:8000/api";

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

export const getAuthToken = () => localStorage.getItem("sovereign_token");
export const setAuthToken = (token) => {
  if (token) localStorage.setItem("sovereign_token", token);
  else localStorage.removeItem("sovereign_token");
};

export const getCurrentUserFromStorage = () => {
  try {
    const raw = localStorage.getItem("sovereign_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const setCurrentUserInStorage = (user) => {
  if (user) localStorage.setItem("sovereign_user", JSON.stringify(user));
  else localStorage.removeItem("sovereign_user");
};

const authHeaders = () => {
  const token = getAuthToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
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
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) throw new Error(await parseError(res, "Login failed"));
    const data = await res.json();
    setAuthToken(data.access_token);
    setCurrentUserInStorage(data.user);
    return data;
  },

  sendOtp: async (payload) => {
    const res = await fetch(`${API_BASE}/auth/send-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to send verification OTP"));
    return res.json();
  },

  register: async (payload) => {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(await parseError(res, "Registration failed"));
    const data = await res.json();
    setAuthToken(data.access_token);
    setCurrentUserInStorage(data.user);
    return data;
  },

  getMe: async () => {
    const res = await fetch(`${API_BASE}/auth/me`, { headers: authHeaders() });
    if (!res.ok) return null;
    return res.json();
  },

  logout: () => {
    setAuthToken(null);
    setCurrentUserInStorage(null);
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
      headers: authHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to register aircraft"));
    return res.json();
  },

  updateAircraft: async (aircraftId, data) => {
    const res = await fetch(`${API_BASE}/aircraft/${aircraftId}`, {
      method: "PUT",
      headers: authHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to update aircraft"));
    return res.json();
  },

  deleteAircraft: async (aircraftId) => {
    const res = await fetch(`${API_BASE}/aircraft/${aircraftId}`, {
      method: "DELETE",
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
    const res = await fetch(`${API_BASE}/charter-requests`, { headers: authHeaders() });
    if (!res.ok) throw new Error(await parseError(res, "Failed to fetch charter requests"));
    return res.json();
  },

  getCharterRequest: async (id) => {
    const res = await fetch(`${API_BASE}/charter-requests/${id}`, { headers: authHeaders() });
    if (!res.ok) throw new Error(await parseError(res, "Failed to fetch charter request"));
    return res.json();
  },

  createCharterRequest: async (payload) => {
    const res = await fetch(`${API_BASE}/charter-requests`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to create charter request"));
    return res.json();
  },

  updateRequestStatus: async (requestId, status) => {
    const res = await fetch(`${API_BASE}/charter-requests/${requestId}/status`, {
      method: "PUT",
      headers: authHeaders(),
      body: JSON.stringify({ status }),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to update status"));
    return res.json();
  },

  cancelCharterRequest: async (requestId) => {
    const res = await fetch(`${API_BASE}/charter-requests/${requestId}/cancel`, {
      method: "PUT",
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to cancel request"));
    return res.json();
  },

  // Quotes
  getQuotes: async () => {
    const res = await fetch(`${API_BASE}/quotes`, { headers: authHeaders() });
    if (!res.ok) throw new Error(await parseError(res, "Failed to fetch quotes"));
    return res.json();
  },

  createQuote: async (payload) => {
    const res = await fetch(`${API_BASE}/quotes`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to create quote"));
    return res.json();
  },

  approveQuote: async (quoteId) => {
    const res = await fetch(`${API_BASE}/quotes/${quoteId}/approve`, {
      method: "PUT",
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to approve quote"));
    return res.json();
  },

  acceptQuote: async (quoteId) => {
    const res = await fetch(`${API_BASE}/quotes/${quoteId}/accept`, {
      method: "PUT",
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to accept quote"));
    return res.json();
  },

  rejectQuote: async (quoteId) => {
    const res = await fetch(`${API_BASE}/quotes/${quoteId}/reject`, {
      method: "PUT",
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
      headers: authHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to post empty leg deal"));
    return res.json();
  },

  bookEmptyLeg: async (dealId) => {
    const res = await fetch(`${API_BASE}/empty-legs/${dealId}/book`, {
      method: "PUT",
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to book empty leg"));
    return res.json();
  },

  deleteEmptyLeg: async (dealId) => {
    const res = await fetch(`${API_BASE}/empty-legs/${dealId}`, {
      method: "DELETE",
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to delete empty leg"));
    return res.json();
  },

  // Users / Operator Verification (Broker/Admin)
  getUsers: async () => {
    const res = await fetch(`${API_BASE}/users`, { headers: authHeaders() });
    if (!res.ok) throw new Error(await parseError(res, "Failed to load users"));
    return res.json();
  },

  updateUserStatus: async (userId, status) => {
    const res = await fetch(`${API_BASE}/users/${userId}/status`, {
      method: "PUT",
      headers: authHeaders(),
      body: JSON.stringify({ status }),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to update user status"));
    return res.json();
  },

  // Stats
  getStats: async () => {
    const res = await fetch(`${API_BASE}/stats`);
    if (!res.ok) throw new Error("Failed to fetch stats");
    return res.json();
  },
};
