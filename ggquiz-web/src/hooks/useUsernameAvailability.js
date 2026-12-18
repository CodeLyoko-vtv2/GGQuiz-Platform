import { useEffect, useState } from "react";
import api from "../api/client";
import { normalizeUsername, usernameFormatError } from "../domain/username";
import { t } from "../i18n";

const DEBOUNCE_MS = 400;
const NONE = { status: "idle", message: "", suggestion: "" };

/**
 * Kiểm tra username khi đang gõ. Trả về { status, message, suggestion } với status:
 * idle | checking | available | taken | invalid | unknown (không hỏi được máy chủ).
 * `currentUsername` là tên đang dùng của chính người này, không cần kiểm tra.
 */
export default function useUsernameAvailability(value, { currentUsername = "" } = {}) {
  const username = normalizeUsername(value);
  const skip = !username || username === currentUsername;
  const formatError = skip ? "" : usernameFormatError(username);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (skip || formatError) return undefined;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const { data } = await api.get("/users/check-username", {
          params: { username },
          signal: controller.signal,
          skipAuthHandler: true,
        });
        setResult({
          username,
          status: data.available ? "available" : "taken",
          message: data.available ? t("Tên người dùng khả dụng") : data.reason,
          suggestion: data.suggestion || "",
        });
      } catch {
        if (controller.signal.aborted) return;
        setResult({
          username,
          status: "unknown",
          message: t("Chưa kiểm tra được, máy chủ sẽ kiểm tra khi lưu."),
          suggestion: "",
        });
      }
    }, DEBOUNCE_MS);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [username, skip, formatError]);

  if (skip) return NONE;
  if (formatError) return { status: "invalid", message: formatError, suggestion: "" };
  if (result?.username !== username) {
    return { status: "checking", message: t("Đang kiểm tra..."), suggestion: "" };
  }
  return result;
}
