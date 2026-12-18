import api from "./client";

export type User = {
  id: number;
  displayName: string;
  username: string;
  email: string;
  role: string;
  xp: number;
  rankTier: string;
  seenRankTier?: string;
  ggCoin: number;
  selectedAgent?: string | null;
  theme?: "light" | "dark";
  language?: string;
  dateOfBirth?: string | null;
  isDobPublic?: boolean;
  displayNameLockedUntil?: string | null;
  usernameLockedUntil?: string | null;
  equippedCosmetics?: Record<string, string>;
};

export type LoginResult = { token: string; user: User; restored?: boolean };

/** Đăng nhập sai không được kích hoạt "hết phiên" nên bật skipAuthHandler. */
export const login = (email: string, password: string) =>
  api.post<LoginResult>("/auth/login", { email: email.trim(), password }, { skipAuthHandler: true }).then((r) => r.data);

export type RegisterBody = {
  displayName: string;
  username: string;
  email: string;
  password: string;
  dateOfBirth: string;
  isDobPublic?: boolean;
};
export const register = (body: RegisterBody) =>
  api.post<{ message: string; email: string; requiresVerification: boolean }>("/auth/register", body, { skipAuthHandler: true }).then((r) => r.data);

export const verifyCode = (email: string, code: string) =>
  api.post<LoginResult>("/auth/verify-code", { email: email.trim(), code: code.trim() }, { skipAuthHandler: true }).then((r) => r.data);

export const resendVerification = (email: string) =>
  api.post<{ message: string }>("/auth/resend-verification", { email: email.trim() }, { skipAuthHandler: true }).then((r) => r.data);

export const forgotPassword = (email: string) =>
  api.post<{ message: string }>("/auth/forgot-password", { email: email.trim() }, { skipAuthHandler: true }).then((r) => r.data);

export const resetPassword = (body: { email: string; code: string; password: string }) =>
  api.post<{ message: string; email: string }>("/auth/reset-password", body, { skipAuthHandler: true }).then((r) => r.data);

export const checkUsername = (username: string) =>
  api.get<{ available: boolean; reason?: string; username?: string }>("/users/check-username", { params: { username }, skipAuthHandler: true }).then((r) => r.data);

export const getMe = () => api.get<{ user: User }>("/users/me").then((r) => r.data.user ?? (r.data as unknown as User));

export const updateProfile = (body: Partial<Pick<User, "displayName" | "username" | "theme" | "language">> & { isDobPublic?: boolean }) =>
  api.patch<{ user?: User }>("/users/profile", body).then((r) => r.data);

export const changePassword = (body: { currentPassword: string; newPassword: string }) =>
  api.put<{ message?: string }>("/users/me/password", body).then((r) => r.data);

export const deleteAccount = (body: { password: string; confirm: string }) =>
  api.delete("/users/me", { data: body }).then((r) => r.data);
