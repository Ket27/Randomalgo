const API_BASE_URL =
  (import.meta.env.VITE_API_URL || "http://localhost:8443").replace(/\/$/, "");
const TOKEN_COOKIE_NAME = "token";

function getCookie(name) {
  if (typeof window === "undefined") {
    return null;
  }

  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop().split(";").shift();
  return null;
}

function setCookie(name, value, options = {}) {
  if (typeof window === "undefined") {
    return;
  }

  const defaults = {
    path: "/",
    maxAge: 7 * 24 * 60 * 60, // 7 days
    ...options,
  };

  let cookieString = `${name}=${encodeURIComponent(value)}`;
  Object.keys(defaults).forEach((key) => {
    cookieString += `; ${key}=${defaults[key]}`;
  });

  document.cookie = cookieString;
}

function deleteCookie(name) {
  if (typeof window === "undefined") {
    return;
  }

  document.cookie = `${name}=; path=/; maxAge=0`;
}

export function getStoredToken() {
  return getCookie(TOKEN_COOKIE_NAME);
}

export function setStoredToken(token) {
  setCookie(TOKEN_COOKIE_NAME, token);
}

export function clearStoredToken() {
  deleteCookie(TOKEN_COOKIE_NAME);
}

export function getGoogleAuthUrl() {
  return `${API_BASE_URL}/auth/google`;
}

async function parseResponse(response) {
  const rawBody = await response.text();
  const contentType = response.headers.get("content-type") || "";
  let data = {};

  if (rawBody && contentType.includes("application/json")) {
    try {
      data = JSON.parse(rawBody);
    } catch {
      data = { message: rawBody };
    }
  } else if (rawBody) {
    data = { message: rawBody };
  }

  if (!response.ok) {
    throw new Error(data.error || data.message || "Request failed");
  }

  return data;
}

async function request(path, { method = "GET", body, token } = {}) {
  const headers = {
    Accept: "application/json",
  };

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: "include",
  });
  return parseResponse(response);
}

export const authApi = {
  signup: (payload) => request("/auth/signup", { method: "POST", body: payload }),
  login: (payload) => request("/auth/login", { method: "POST", body: payload }),
  logout: () => request("/auth/logout", { method: "POST" }),
  me: (token) => request("/me", { token }),
};

export function consumeOAuthHash() {
  if (typeof window === "undefined") {
    return { token: null, error: null };
  }

  const hash = window.location.hash.replace(/^#/, "");
  if (!hash) {
    return { token: null, error: null };
  }

  const params = new URLSearchParams(hash);
  const token = params.get("token");
  const error = params.get("error");

  if (token) {
    setStoredToken(token);
  }

  window.history.replaceState(
    {},
    document.title,
    `${window.location.pathname}${window.location.search}`
  );

  return { token, error };
}
