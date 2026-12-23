import { create } from "zustand";
import { authApi } from "../api/auth";
import { ApiError, hydrateClient, onUnauthorized, setToken } from "../api/client";
import type { User } from "../types";

type Status = "loading" | "signedOut" | "signedIn";

interface AuthState {
  status: Status;
  user: User | null;
  /** Restore a saved session on app start */
  init: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  status: "loading",
  user: null,

  init: async () => {
    try {
      const saved = await hydrateClient();
      if (!saved) return set({ status: "signedOut", user: null });
      const user = await authApi.me();
      set({ status: "signedIn", user });
    } catch (e) {
      // Only an invalid/expired token ends the session. A network error keeps
      // the token so the owner is not logged out just because they are offline.
      if (e instanceof ApiError && e.status === 401) {
        await setToken(null);
        set({ status: "signedOut", user: null });
      } else {
        set({ status: "signedOut", user: null });
      }
    }
  },

  login: async (email, password) => {
    const { token, user } = await authApi.login(email.trim(), password);
    await setToken(token);
    set({ status: "signedIn", user });
  },

  logout: async () => {
    try {
      await authApi.logout();
    } catch {
      /* the token is discarded locally either way */
    }
    await setToken(null);
    set({ status: "signedOut", user: null });
  },

  refreshUser: async () => {
    if (get().status !== "signedIn") return;
    const user = await authApi.me();
    set({ user });
  },
}));

// Any 401 from any request signs the user out
onUnauthorized(() => {
  if (useAuthStore.getState().status === "signedIn") {
    void setToken(null);
    useAuthStore.setState({ status: "signedOut", user: null });
  }
});
