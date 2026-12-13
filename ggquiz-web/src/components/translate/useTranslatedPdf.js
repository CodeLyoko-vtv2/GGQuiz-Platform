import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import api from "../../api/client";
import { msg, t } from "../../i18n";

const FAILED = msg("Không tạo được tệp PDF. Vui lòng thử lại.");

// Yêu cầu nhận tệp (blob) nên thông báo lỗi dạng JSON cũng nằm trong blob
async function errorMessage(error) {
  try {
    const body = JSON.parse(await error.response.data.text());
    return body.message || t(FAILED);
  } catch {
    return t(FAILED);
  }
}

/**
 * Tạo PDF từ bản dịch. `source` ({ text, title, targetLang }) đổi thì tạo lại và bỏ tệp cũ.
 */
function useTranslatedPdf(source) {
  const [done, setDone] = useState(null);

  useEffect(() => {
    if (!source) return undefined;
    const controller = new AbortController();
    let url = "";
    api
      .post("/ai/translate-pdf", source, {
        responseType: "blob",
        timeout: 90000,
        signal: controller.signal,
      })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(data);
        setDone({ source, url });
      })
      .catch(async (error) => {
        const message = await errorMessage(error);
        if (controller.signal.aborted) return;
        toast.error(message);
        setDone({ source, error: message });
      });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [source]);

  const current = source && done?.source === source ? done : null;
  return {
    loading: Boolean(source) && !current,
    url: current?.url || "",
    error: current?.error || "",
  };
}

export default useTranslatedPdf;
