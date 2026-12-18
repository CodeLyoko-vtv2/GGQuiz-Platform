// Đọc phần payload của JWT để biết token còn hạn hay không (không kiểm chữ ký: việc đó của máy chủ).
// Thuần (atob có sẵn ở Hermes và Node), nên test được bằng node:test.

export function decodeJwtPayload(token: string | null | undefined): { exp?: number; userId?: number } | null {
  try {
    const part = String(token).split(".")[1];
    if (!part) return null;
    const binary = atob(part.replace(/-/g, "+").replace(/_/g, "/"));
    const text = decodeURIComponent(
      binary
        .split("")
        .map((c) => `%${`00${c.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join(""),
    );
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export function isTokenValid(token: string | null | undefined, now = Date.now()): boolean {
  if (!token) return false;
  const payload = decodeJwtPayload(token);
  if (!payload) return false;
  return !(payload.exp && payload.exp * 1000 <= now);
}
