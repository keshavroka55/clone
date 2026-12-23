import * as SecureStore from "expo-secure-store";

/**
 * Single HTTP client for the whole app.
 * - Bearer token comes from secure storage (Android Keystore).
 * - Unwraps the backend's { success, message, data } envelope.
 * - A 401 anywhere signs the user out (see auth.store).
 */

const DEFAULT_API_URL = process.env.EXPO_PUBLIC_API_URL ?? "https://store.keshavdev.me:8443/api";
const TOKEN_KEY = "auth_token";
const URL_KEY = "api_url_override";
const TIMEOUT_MS = 20000;

let baseUrl = DEFAULT_API_URL;
let token: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export const getDefaultApiUrl = () => DEFAULT_API_URL;
export const getApiUrl = () => baseUrl;
export const onUnauthorized = (handler: () => void) => { unauthorizedHandler = handler; };

export const normalizeApiUrl = (value: string): string => value.trim().replace(/\/+$/, "");

/** Load persisted token + server override. Call once at startup. */
export const hydrateClient = async (): Promise<string | null> => {
  const [savedToken, savedUrl] = await Promise.all([
    SecureStore.getItemAsync(TOKEN_KEY),
    SecureStore.getItemAsync(URL_KEY),
  ]);
  token = savedToken;
  if (savedUrl) baseUrl = savedUrl;
  return savedToken;
};

export const setToken = async (value: string | null) => {
  token = value;
  if (value) await SecureStore.setItemAsync(TOKEN_KEY, value);
  else await SecureStore.deleteItemAsync(TOKEN_KEY);
};

/** Pass null / empty to go back to the built-in address. */
export const setApiUrl = async (value: string | null) => {
  const normalized = value ? normalizeApiUrl(value) : "";
  if (normalized && normalized !== DEFAULT_API_URL) {
    baseUrl = normalized;
    await SecureStore.setItemAsync(URL_KEY, normalized);
  } else {
    baseUrl = DEFAULT_API_URL;
    await SecureStore.deleteItemAsync(URL_KEY);
  }
};

type Params = Record<string, string | number | boolean | undefined | null>;

interface Options {
  body?: unknown;
  params?: Params;
  /** false for endpoints that must work without a session (login) */
  auth?: boolean;
}

const buildQuery = (params?: Params): string => {
  if (!params) return "";
  const parts = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
  return parts.length ? `?${parts.join("&")}` : "";
};

export async function request<T>(method: string, path: string, options: Options = {}): Promise<T> {
  const { body, params, auth = true } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}${buildQuery(params)}`, {
      method,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(auth && token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (e) {
    const aborted = e instanceof Error && e.name === "AbortError";
    throw new ApiError(
      aborted ? "The server took too long to respond. Please try again." : "Can't reach the server. Check your internet connection.",
      0
    );
  } finally {
    clearTimeout(timer);
  }

  let json: any = null;
  try {
    json = await response.json();
  } catch {
    /* empty or non-JSON body */
  }

  if (!response.ok) {
    if (response.status === 401 && auth) unauthorizedHandler?.();
    const detail = Array.isArray(json?.error) ? json.error.join(", ") : "";
    const message = json?.message || `Request failed (${response.status})`;
    throw new ApiError(detail && message === "Validation failed" ? detail : message, response.status);
  }

  if (json && typeof json === "object" && json.success === true && "data" in json) return json.data as T;
  return json as T;
}

export const api = {
  get: <T>(path: string, params?: Params) => request<T>("GET", path, { params }),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, { body }),
  put: <T>(path: string, body?: unknown) => request<T>("PUT", path, { body }),
  del: <T>(path: string) => request<T>("DELETE", path),
};
