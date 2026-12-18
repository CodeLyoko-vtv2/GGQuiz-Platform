import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as authApi from "../api/auth";
import api, { loadStoredToken, onUnauthorized, setMemoryToken } from "../api/client";
import { clearToken, prefs, writeToken } from "../storage/session";
import { useSettings } from "./SettingsContext";

type AuthState = {
  /** false khi đang đọc token đã lưu lúc mở app. */
  ready: boolean;
  user: authApi.User | null;
  /** Đặt khi phiên hết hạn giữa chừng, màn đăng nhập hiện lý do. */
  sessionExpired: boolean;
  signIn: (result: authApi.LoginResult) => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
  patchUser: (patch: Partial<authApi.User>) => void;
};

const USER_KEY = "ggquiz_user";
const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { adoptAccount } = useSettings();
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<authApi.User | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);
  const adopt = useRef(adoptAccount);
  useEffect(() => {
    adopt.current = adoptAccount;
  });

  const signOut = useCallback(async () => {
    setMemoryToken(null);
    setUser(null);
    await Promise.all([clearToken(), prefs.remove(USER_KEY)]);
  }, []);

  useEffect(() => {
    onUnauthorized(() => {
      setSessionExpired(true);
      signOut();
    });
    return () => onUnauthorized(null);
  }, [signOut]);

  // Mở app: nạp token đã lưu, hiện ngay hồ sơ đã chép, rồi hỏi máy chủ để cập nhật (hết hạn thì 401 → đăng xuất)
  useEffect(() => {
    let alive = true;
    (async () => {
      const token = await loadStoredToken();
      if (!token) return alive && setReady(true);
      const cached = await prefs.get(USER_KEY);
      if (cached && alive) {
        try {
          setUser(JSON.parse(cached));
        } catch {
          // bản chép hỏng: bỏ qua
        }
      }
      if (alive) setReady(true);
      try {
        const fresh = await authApi.getMe();
        if (!alive) return;
        setUser(fresh);
        prefs.set(USER_KEY, JSON.stringify(fresh));
        adopt.current(fresh);
      } catch {
        // mất mạng: giữ bản chép; 401: onUnauthorized đã xử lý
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const signIn = useCallback(async ({ token, user: next }: authApi.LoginResult) => {
    await writeToken(token);
    setMemoryToken(token);
    setSessionExpired(false);
    setUser(next);
    prefs.set(USER_KEY, JSON.stringify(next));
    adopt.current(next);
  }, []);

  const refresh = useCallback(async () => {
    const fresh = await authApi.getMe();
    setUser(fresh);
    prefs.set(USER_KEY, JSON.stringify(fresh));
  }, []);

  const patchUser = useCallback((patch: Partial<authApi.User>) => {
    setUser((current) => {
      if (!current) return current;
      const next = { ...current, ...patch };
      prefs.set(USER_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const value = useMemo(() => ({ ready, user, sessionExpired, signIn, signOut, refresh, patchUser }), [ready, user, sessionExpired, signIn, signOut, refresh, patchUser]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthState {
  const value = useContext(Ctx);
  if (!value) throw new Error("useAuth phải nằm trong AuthProvider");
  return value;
}

// api được import để chắc chắn interceptor đã đăng ký trước khi màn hình đầu tiên gọi API
void api;
