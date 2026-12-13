import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  ArrowLeftRight,
  ArrowRight,
  Check,
  ChevronDown,
  ClipboardPaste,
  CloudUpload,
  Copy,
  FileText,
  Globe,
  Image as ImageIcon,
  Mic,
  MicOff,
  ScanText,
  Type,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import api, { getApiErrorMessage } from "../api/client";
import { DETECT_LANG, getLanguageLabel, speechLocale } from "../data/languages";
import useDictionarySlots, { isDictionaryLanguage } from "../hooks/useDictionarySlots";
import { speakText, stopSpeaking } from "../utils/speech";
import { prepareImage } from "../utils/imageTranslation";
import { classifyFile, fileToAttachment } from "./ai/aiAttachments";
import DocumentTranslateView from "./translate/DocumentTranslateView";
import ImageTranslateView from "./translate/ImageTranslateView";
import LanguageSlots from "./translate/LanguageSlots";
import useTranslatedPdf from "./translate/useTranslatedPdf";
import { FEATURES } from "../domain/features";
import TranslatorBadge from "./brand/TranslatorBadge";
import BreadSlice from "./translate/BreadSlice";
import { msg, t } from "../i18n";
import ThematicLoader from "./common/ThematicLoader";

const TABS = [
  { id: "text", get label() { return t("Văn bản"); }, icon: Type },
  { id: "image", get label() { return t("Hình ảnh"); }, icon: ImageIcon },
  { id: "document", get label() { return t("Tài liệu"); }, icon: FileText },
  { id: "web", get label() { return t("Trang web"); }, icon: Globe },
];

// Nội dung dài được dịch theo nhiều đoạn nên phải chờ lâu hơn
const TEXT_TIMEOUT = 60000;
const CONTENT_TIMEOUT = 180000;
const NEED_TARGET = msg("Hãy chọn ngôn ngữ đích ở thanh phía trên.");

const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp";
const IMAGE_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);

// Kéo thả và dán không đi qua `accept` nên phải kiểm tra lại ở đây
function isSupportedImage(file) {
  const type = String(file?.type || "").toLowerCase();
  return type ? IMAGE_TYPES.has(type) : /\.(jpe?g|png|webp)$/i.test(file?.name || "");
}
// Ảnh được thu nhỏ trước khi gửi nên chỉ chặn tệp quá khổ
const IMAGE_MAX_BYTES = 20 * 1024 * 1024;
const DOC_ACCEPT =
  ".docx,.pdf,.pptx,.xlsx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/plain";

function normalizeTranslateSuggestions(payload) {
  const list = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.suggestions)
      ? payload.suggestions
      : [];
  return list
    .map((item) => {
      if (typeof item === "string") {
        return { text: item.trim(), translation: "" };
      }
      const text = String(item?.text || item?.word || "").trim();
      const translation = String(item?.translation || item?.meaning || "").trim();
      return text ? { text, translation } : null;
    })
    .filter(Boolean)
    .slice(0, 6);
}

/** Địa chỉ web hợp lệ (tự thêm https:// khi chỉ gõ tên miền), nếu không thì chuỗi rỗng. */
function toWebUrl(value) {
  const raw = String(value || "").trim();
  if (!raw || /\s/.test(raw)) return "";
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`);
    return /^https?:$/.test(url.protocol) && url.hostname.includes(".") && !url.username
      ? url.href
      : "";
  } catch {
    return "";
  }
}

// Google Dịch dùng mã khác ở vài ngôn ngữ
const GOOGLE_LANG_CODES = { zh: "zh-CN", he: "iw" };

/** Đường dẫn mở `url` đã được Google Dịch dịch theo cặp ngôn ngữ đang chọn. */
function googleTranslatePageUrl(url, sourceLang, targetLang) {
  const params = new URLSearchParams({
    sl: GOOGLE_LANG_CODES[sourceLang] || sourceLang,
    tl: GOOGLE_LANG_CODES[targetLang] || targetLang,
    hl: "vi",
    u: url,
  });
  return `https://translate.google.com/translate?${params}`;
}

function warnIncomplete(data) {
  if (data.truncated) {
    toast(t("Nội dung quá dài nên chỉ dịch được phần đầu."), { id: "translate-truncated", icon: "⚠️" });
  }
  if (data.partial) {
    toast(t("Một số đoạn chưa dịch được, đang giữ nguyên bản gốc."), { id: "translate-partial", icon: "⚠️" });
  }
}

/**
 * Gửi `request` ({ endpoint, body }) mỗi khi nó đổi, tức là khi có nội dung mới hoặc đổi
 * cặp ngôn ngữ. Yêu cầu cũ bị hủy nên không bao giờ ghi đè kết quả mới.
 */
function useTranslateRequest(request) {
  const [done, setDone] = useState(null);

  useEffect(() => {
    if (!request) return undefined;
    const controller = new AbortController();
    api
      .post(request.endpoint, request.body, {
        timeout: CONTENT_TIMEOUT,
        signal: controller.signal,
      })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        setDone({ request, data });
        warnIncomplete(data);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        const message = getApiErrorMessage(error);
        toast.error(message);
        setDone({ request, error: message });
      });
    return () => controller.abort();
  }, [request]);

  const current = request && done?.request === request ? done : null;
  return {
    loading: Boolean(request) && !current,
    data: current?.data || null,
    error: current?.error || "",
    translatedText: String(current?.data?.translatedText || ""),
  };
}

function TranslateDropzone({ accept, formats, onFile, onPasteClick, leftLabel = t("Kéo và thả") }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const dragCount = useRef(0);

  const handleFiles = (list) => {
    const file = list?.[0];
    if (!file) return;
    onFile(file);
  };

  return (
    <div className="grid min-h-0 flex-1 gap-0 overflow-y-auto md:min-h-[320px] md:grid-cols-2">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragEnter={(event) => {
          event.preventDefault();
          dragCount.current += 1;
          setDragging(true);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={(event) => {
          event.preventDefault();
          dragCount.current = Math.max(0, dragCount.current - 1);
          if (dragCount.current === 0) setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          dragCount.current = 0;
          setDragging(false);
          handleFiles(event.dataTransfer?.files);
        }}
        className={`flex min-h-[200px] flex-col items-center justify-center gap-4 border-b border-gray-100 px-6 py-6 text-center transition md:min-h-[280px] md:border-r md:border-b-0 md:py-10 ${
          dragging ? "bg-blue-50" : "bg-white hover:bg-slate-50"
        }`}
      >
        <span className="flex h-28 w-28 items-center justify-center rounded-full bg-blue-50 text-blue-400">
          <CloudUpload className="h-16 w-16" strokeWidth={1.25} />
        </span>
        <p className="text-lg font-medium text-slate-500">{leftLabel}</p>
      </button>

      <div className="flex min-h-[200px] flex-col items-center justify-center gap-4 px-6 py-6 text-center md:min-h-[280px] md:py-10">
        <p className="text-lg font-medium text-slate-600">{t("Hoặc chọn một tệp")}</p>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center rounded-md bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
        >
          {t("Duyệt qua các tệp")}
        </button>
        {onPasteClick ? (
          <button
            type="button"
            onClick={onPasteClick}
            className="inline-flex items-center gap-2 rounded-md border border-blue-200 px-5 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-50"
            title={t("Dán ảnh đã sao chép hoặc vừa chụp màn hình (Ctrl + V)")}
          >
            <ClipboardPaste className="h-4 w-4" />
            {t("Dán tệp từ bảng nhớ tạm")}
          </button>
        ) : null}
        {formats ? <p className="max-w-xs text-center text-xs leading-relaxed text-slate-400">{formats}</p> : null}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(event) => {
          handleFiles(event.target.files);
          event.target.value = "";
        }}
      />
    </div>
  );
}

/** Nút loa bật/tắt: bấm để đọc, bấm lần nữa để dừng. */
function SpeakToggle({ speaking, disabled, onClick, label, idleClass }) {
  const title = speaking ? t("Dừng phát âm") : label;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled && !speaking}
      className={`inline-flex h-10 w-10 items-center justify-center rounded-full transition disabled:cursor-not-allowed disabled:opacity-40 ${
        speaking ? "bg-blue-600 text-white shadow-md shadow-blue-200" : idleClass
      }`}
      title={title}
      aria-label={title}
      aria-pressed={speaking}
    >
      {speaking ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
    </button>
  );
}

function ResultActions({ text, onCopy, copied, speaking, onToggleSpeak }) {
  return (
    <div className="flex items-center justify-end gap-1">
      <button
        type="button"
        onClick={onCopy}
        disabled={!text?.trim()}
        className="inline-flex h-10 w-10 items-center justify-center rounded-full text-gray-500 transition hover:bg-white hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
        title={t("Sao chép")}
        aria-label={t("Sao chép bản dịch")}
      >
        {copied ? <Check className="h-5 w-5 text-green-600" /> : <Copy className="h-5 w-5" />}
      </button>
      <SpeakToggle
        speaking={speaking}
        disabled={!text?.trim()}
        onClick={onToggleSpeak}
        label={t("Phát âm bản dịch")}
        idleClass="text-gray-500 hover:bg-white hover:text-blue-700"
      />
    </div>
  );
}

function TranslateModal({ open, onClose }) {
  const [tab, setTab] = useState("text");
  const languages = useDictionarySlots();
  const { sourceLang, targetLang } = languages;
  const [sourceText, setSourceText] = useState("");
  const [translatedText, setTranslatedText] = useState("");
  const [detectedLang, setDetectedLang] = useState(null);
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [copied, setCopied] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  // Hidden: tự ẩn khi bấm ra ngoài hoặc đã chọn gợi ý. Collapsed: người dùng tự thu gọn
  const [suggestHidden, setSuggestHidden] = useState(false);
  const [suggestCollapsed, setSuggestCollapsed] = useState(false);
  const [speakingKey, setSpeakingKey] = useState(null);
  const [mediaFile, setMediaFile] = useState(null);
  const [webUrl, setWebUrl] = useState("");

  const mediaPickRef = useRef(0);
  const suggestIdRef = useRef(0);
  const recognitionRef = useRef(null);
  const textareaRef = useRef(null);
  const sourcePaneRef = useRef(null);
  const speakRunRef = useRef(0);

  const mediaRequest = useMemo(
    () =>
      mediaFile && targetLang
        ? {
            endpoint: "/ai/translate-media",
            body: {
              sourceLang,
              targetLang,
              attachment: {
                name: mediaFile.name,
                mimeType: mediaFile.mimeType,
                kind: mediaFile.kind,
                data: mediaFile.data || null,
                text: mediaFile.text || null,
              },
            },
          }
        : null,
    [mediaFile, sourceLang, targetLang]
  );
  const media = useTranslateRequest(mediaRequest);

  // Tài liệu dịch xong thì dựng luôn PDF để hai nút tải / mở bấm được ngay
  const pdfSource = useMemo(
    () =>
      mediaFile && mediaFile.kind !== "image" && media.data?.translatedText
        ? {
            text: media.data.translatedText,
            title: `${mediaFile.name.replace(/\.[^.]+$/, "")} (${getLanguageLabel(media.data.targetLang)})`,
            targetLang: media.data.targetLang,
          }
        : null,
    [mediaFile, media.data]
  );
  const pdf = useTranslatedPdf(pdfSource);

  const stopAudio = useCallback(() => {
    speakRunRef.current += 1;
    stopSpeaking();
    setSpeakingKey(null);
  }, []);

  // Đóng cửa sổ hoặc đổi tab thì dừng đọc, vì nút dừng không còn trên màn hình
  useEffect(() => stopAudio, [open, tab, stopAudio]);

  useEffect(() => {
    if (!open) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
        recognitionRef.current = null;
      }
      setListening(false);
      return undefined;
    }

    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open || tab !== "text") return undefined;

    const text = sourceText.trim();
    if (!text || !targetLang) {
      setTranslatedText("");
      setDetectedLang(null);
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.post(
          "/ai/translate",
          { text, sourceLang, targetLang },
          { timeout: TEXT_TIMEOUT, signal: controller.signal }
        );
        if (controller.signal.aborted) return;
        setTranslatedText(String(data.translatedText || ""));
        setDetectedLang(data.detectedSourceLang || null);
        setLoading(false);
        warnIncomplete(data);
      } catch (error) {
        if (controller.signal.aborted) return;
        setTranslatedText("");
        setLoading(false);
        toast.error(getApiErrorMessage(error));
      }
    }, 450);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [sourceText, sourceLang, targetLang, open, tab]);

  useEffect(() => {
    if (!open || tab !== "text") {
      setSuggestions([]);
      return undefined;
    }

    const text = sourceText.trim();
    const shouldSuggest =
      Boolean(targetLang) && text.length >= 1 && text.length <= 60 && !sourceText.includes("\n");
    if (!shouldSuggest) {
      suggestIdRef.current += 1;
      setSuggestions([]);
      return undefined;
    }

    const timer = setTimeout(async () => {
      const requestId = ++suggestIdRef.current;
      try {
        const { data } = await api.post(
          "/ai/suggest-translate",
          { query: text, sourceLang, targetLang },
          { timeout: 12000 }
        );
        if (requestId !== suggestIdRef.current) return;
        setSuggestions(normalizeTranslateSuggestions(data));
      } catch {
        if (requestId !== suggestIdRef.current) return;
        setSuggestions([]);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [sourceText, sourceLang, targetLang, open, tab]);

  // Dùng "click" thay vì "mousedown": ẩn gợi ý làm cửa sổ co lại, nếu ẩn ngay khi
  // vừa nhấn chuột thì nút đang bấm bị dời chỗ và cú bấm bị mất
  useEffect(() => {
    const onOutsideClick = (event) => {
      if (sourcePaneRef.current && !sourcePaneRef.current.contains(event.target)) {
        setSuggestHidden(true);
      }
    };
    document.addEventListener("click", onOutsideClick, true);
    return () => document.removeEventListener("click", onOutsideClick, true);
  }, []);

  const suggestExpanded = suggestions.length > 0 && !suggestHidden && !suggestCollapsed;

  const toggleSuggestions = () => {
    setSuggestCollapsed(suggestExpanded);
    setSuggestHidden(false);
  };

  // Mọi cách đổi ngôn ngữ đều đi qua đây. Văn bản, ảnh và tài liệu đang mở tự dịch lại
  // vì ngôn ngữ nằm trong yêu cầu của chúng. Tab Trang web dùng cặp mới ở lần mở kế tiếp.
  const changeLanguage = (current, next, apply) => {
    if (next !== current) {
      stopAudio();
      setDetectedLang(null);
    }
    apply();
  };

  const swapLanguages = () => {
    if (!targetLang) return;
    let nextTarget = sourceLang;
    // Đang "Phát hiện ngôn ngữ": lấy ngôn ngữ vừa nhận ra, không thì ô nguồn khác đích
    if (sourceLang === DETECT_LANG.code) {
      const detected = tab === "text" ? detectedLang : media.data?.detectedSourceLang;
      nextTarget =
        isDictionaryLanguage(detected) && detected !== targetLang
          ? detected
          : languages.source.slots.find((code) => code && code !== targetLang) ||
            (targetLang === "vi" ? "en" : "vi");
    }
    const nextSource = targetLang;
    // Chỉ đưa bản dịch lên ô nguồn khi đã dịch xong, nếu không sẽ mất chữ đang nhập
    if (tab === "text" && translatedText && !loading) {
      setSourceText(translatedText.slice(0, 5000));
      setTranslatedText(sourceText);
    }
    changeLanguage(sourceLang, nextSource, () => languages.exchange(nextSource, nextTarget));
  };

  const clearSource = () => {
    // Tắt micro đang thu, nếu không kết quả đến sau sẽ ghi lại chữ vừa xóa
    const recognition = recognitionRef.current;
    if (recognition) {
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
      recognition.abort();
      recognitionRef.current = null;
      setListening(false);
    }
    stopAudio();
    // Bỏ qua gợi ý còn đang trên đường về (yêu cầu dịch tự hủy khi chữ đổi)
    suggestIdRef.current += 1;
    setSourceText("");
    setTranslatedText("");
    setDetectedLang(null);
    setLoading(false);
    setSuggestions([]);
    textareaRef.current?.focus();
  };

  const copyText = async (value) => {
    if (!String(value || "").trim()) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success(t("Đã sao chép bản dịch"));
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error(t("Không sao chép được văn bản"));
    }
  };

  const toggleSpeak = async (key, text, lang) => {
    if (speakingKey === key) {
      stopAudio();
      return;
    }
    if (!text?.trim()) return;

    const run = ++speakRunRef.current;
    setSpeakingKey(key);
    try {
      const ok = await speakText(text, { lang });
      if (!ok) toast.error(t("Không phát âm được lúc này"));
    } catch {
      toast.error(t("Không phát âm được lúc này"));
    } finally {
      // Lượt cũ kết thúc muộn không được tắt trạng thái của lượt mới
      if (run === speakRunRef.current) setSpeakingKey(null);
    }
  };

  /** Props cho nút Sao chép và Phát âm dưới khung kết quả. */
  const resultActions = (text) => ({
    text,
    copied,
    onCopy: () => copyText(text),
    speaking: speakingKey === "result",
    onToggleSpeak: () => toggleSpeak("result", text, targetLang),
  });

  const toggleMic = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      toast.error(t("Trình duyệt không hỗ trợ nhận diện giọng nói"));
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang =
      sourceLang === DETECT_LANG.code ? navigator.language || "vi-VN" : speechLocale(sourceLang);

    let finalChunk = sourceText;

    recognition.onstart = () => setListening(true);
    recognition.onerror = (event) => {
      setListening(false);
      if (event.error !== "aborted" && event.error !== "no-speech") {
        toast.error(t("Không dùng được micro. Kiểm tra quyền truy cập."));
      }
    };
    recognition.onend = () => {
      setListening(false);
      recognitionRef.current = null;
    };
    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const transcript = event.results[i][0]?.transcript || "";
        if (event.results[i].isFinal) {
          finalChunk = `${finalChunk}${finalChunk && !finalChunk.endsWith(" ") ? " " : ""}${transcript}`.trimStart();
          setSourceText(finalChunk);
        } else {
          interim += transcript;
        }
      }
      setSuggestHidden(false);
      if (interim) {
        const preview = `${finalChunk}${finalChunk && !finalChunk.endsWith(" ") ? " " : ""}${interim}`;
        setSourceText(preview);
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      toast.error(t("Không khởi động được micro"));
      setListening(false);
    }
  };

  // Bỏ tệp đang dịch (yêu cầu còn chạy dở sẽ bị hủy theo)
  const resetMedia = () => {
    mediaPickRef.current += 1;
    stopAudio();
    setMediaFile(null);
  };

  const handleTabClick = (id) => {
    if (id !== "text" || tab !== "text") resetMedia();
    setTab(id);
  };

  const handleImageFile = useCallback(
    async (file) => {
      if (!isSupportedImage(file)) {
        toast.error(t("Hãy chọn tệp hình ảnh (JPG, JPEG, PNG, WEBP)."));
        return;
      }
      if (file.size > IMAGE_MAX_BYTES) {
        toast.error(t("Ảnh quá lớn (tối đa 20MB)."));
        return;
      }
      const pick = ++mediaPickRef.current;
      try {
        const image = await prepareImage(file);
        // Đã chuyển tab hoặc chọn ảnh khác trong lúc đang đọc ảnh
        if (pick !== mediaPickRef.current) return;
        stopAudio();
        setMediaFile({
          id: pick,
          kind: "image",
          name: file.name || "anh-dan.png",
          mimeType: image.mimeType,
          data: image.data,
          image,
        });
      } catch {
        if (pick === mediaPickRef.current) {
          toast.error(t("Không đọc được ảnh này. Hãy dùng ảnh JPG, PNG hoặc WEBP."));
        }
      }
    },
    [stopAudio]
  );

  // Tab Hình ảnh: Ctrl + V dán thẳng ảnh vừa chụp hoặc sao chép
  useEffect(() => {
    if (!open || tab !== "image") return undefined;
    const onPaste = (event) => {
      if (event.defaultPrevented) return;
      const item = Array.from(event.clipboardData?.items || []).find(
        (entry) => entry.kind === "file" && entry.type.startsWith("image/")
      );
      const file = item?.getAsFile();
      if (!file) return;
      event.preventDefault();
      handleImageFile(file);
    };
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, [open, tab, handleImageFile]);

  const pasteFromClipboard = async () => {
    const denied = t("Không đọc được bộ nhớ tạm. Hãy cho phép quyền truy cập hoặc nhấn Ctrl + V.");
    if (!navigator.clipboard?.read) {
      toast.error(t("Trình duyệt không cho đọc bộ nhớ tạm. Hãy nhấn Ctrl + V để dán."));
      return;
    }
    const pick = mediaPickRef.current;
    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const type = item.types.find((value) => value.startsWith("image/"));
        if (!type) continue;
        const blob = await item.getType(type);
        // Trong lúc chờ cấp quyền người dùng đã chuyển sang việc khác
        if (pick !== mediaPickRef.current) return;
        handleImageFile(new File([blob], `anh-dan.${type.split("/")[1]}`, { type }));
        return;
      }
      toast.error(t("Bộ nhớ tạm không có hình ảnh. Hãy sao chép ảnh hoặc chụp màn hình rồi dán lại."));
    } catch {
      toast.error(denied);
    }
  };

  const handleDocumentFile = async (file) => {
    if (classifyFile(file) === "image") {
      toast.error(t("Hãy chọn tài liệu (PDF, Word, PowerPoint, Excel)."));
      return;
    }
    const pick = ++mediaPickRef.current;
    try {
      const attachment = await fileToAttachment(file, {
        textLimit: Infinity,
        unsupportedMessage: t("Định dạng tệp chưa được hỗ trợ. Vui lòng chọn tài liệu (.docx, .pdf, .pptx, .xlsx, .txt)."),
      });
      // Đã chuyển tab hoặc chọn tệp khác trong lúc đang đọc tệp
      if (pick !== mediaPickRef.current) return;
      stopAudio();
      setMediaFile({ ...attachment, size: file.size });
    } catch (error) {
      toast.error(error.message);
    }
  };

  const openTranslatedPage = () => {
    const url = toWebUrl(webUrl);
    if (!url) {
      toast.error(t("Địa chỉ trang web chưa hợp lệ. Hãy nhập một URL như https://example.com"));
      return;
    }
    if (!targetLang) {
      toast.error(t(NEED_TARGET));
      return;
    }
    window.open(googleTranslatePageUrl(url, sourceLang, targetLang), "_blank", "noopener,noreferrer");
  };

  if (!open) return null;

  const detectedLabel =
    sourceLang === "auto" && detectedLang
      ? t("Phát hiện: {getLanguageLabel}", { getLanguageLabel: getLanguageLabel(detectedLang) })
      : null;

  const sourceSlots = (
        <LanguageSlots
          side={t("nguồn")}
          slots={languages.source.slots}
          active={languages.source.active}
          onSelect={(index) =>
            changeLanguage(sourceLang, languages.source.slots[index], () => languages.selectSource(index))
          }
          onAssign={(index, code) =>
            changeLanguage(sourceLang, code, () => languages.assignSource(index, code))
          }
        >
          <button
            type="button"
            onClick={() =>
              changeLanguage(sourceLang, DETECT_LANG.code, () => languages.selectSource(DETECT_LANG.code))
            }
            aria-pressed={sourceLang === DETECT_LANG.code}
            title={DETECT_LANG.name}
            data-active={sourceLang === DETECT_LANG.code}
            className="gg-seg inline-flex shrink-0 items-center gap-1 px-2.5 py-1.5 text-sm font-semibold"
          >
            <ScanText className="h-3.5 w-3.5 shrink-0" />
            <span className="sr-only sm:not-sr-only lg:sr-only xl:not-sr-only">{t("Phát hiện")}</span>
          </button>
        </LanguageSlots>
  );
  const swapButton = (
        <button
          type="button"
          onClick={swapLanguages}
          disabled={!targetLang}
          className="gg-seg flex h-10 w-10 shrink-0 items-center justify-center self-center"
          title={targetLang ? t("Hoán đổi ngôn ngữ") : t("Chọn ngôn ngữ đích để hoán đổi")}
          aria-label={t("Hoán đổi ngôn ngữ")}
        >
          <ArrowLeftRight className="h-4 w-4" />
        </button>
  );
  const targetSlots = (
        <LanguageSlots
          side={t("đích")}
          align="right"
          slots={languages.target.slots}
          active={languages.target.active}
          onSelect={(index) =>
            changeLanguage(targetLang, languages.target.slots[index], () => languages.selectTarget(index))
          }
          onAssign={(index, code) =>
            changeLanguage(targetLang, code, () => languages.assignTarget(index, code))
          }
        />
  );

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6">
      <button
        type="button"
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]"
        aria-label={t("Đóng overlay")}
        onClick={onClose}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={FEATURES.translator.label}
        className="gg-dialog relative z-10 flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <TranslatorBadge />
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-gray-900">{FEATURES.translator.label}</h2>
              <p className="text-xs text-gray-500">{t("Dịch văn bản, hình ảnh, tài liệu và trang web.")}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-800"
            aria-label={t("Đóng")}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-gray-100 px-3 pt-3 sm:px-6">
          <div className="flex gap-1.5 overflow-x-auto pb-3">
            {TABS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTabClick(item.id)}
                  data-active={active}
                  aria-pressed={active}
                  className="gg-seg inline-flex shrink-0 items-center gap-2 px-4 py-2 text-sm font-semibold"
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {tab === "text" ? (
          <div className="gg-bread-board min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-4">
            <div className="relative flex flex-col gap-2 lg:grid lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-x-1">
              <div className="flex lg:col-start-1 lg:row-start-1">{sourceSlots}</div>
              <BreadSlice className="lg:col-start-1 lg:row-start-2" busy={listening}>
                <div ref={sourcePaneRef} className="flex min-h-0 flex-1 flex-col">
                  {detectedLabel ? (
                    <p className="text-xs font-medium text-blue-600">{detectedLabel}</p>
                  ) : null}
                  <div className="relative flex min-h-0 grow flex-col">
                    <textarea
                      ref={textareaRef}
                      value={sourceText}
                      onChange={(e) => {
                        setSourceText(e.target.value.slice(0, 5000));
                        setSuggestHidden(false);
                      }}
                      onFocus={() => setSuggestHidden(false)}
                      placeholder={t("Nhập văn bản cần dịch...")}
                      maxLength={5000}
                      rows={suggestExpanded ? 2 : 6}
                      className={`w-full resize-none bg-transparent py-2 text-lg leading-relaxed text-gray-900 outline-none [field-sizing:content] placeholder:text-gray-400 sm:text-xl ${
                        suggestExpanded ? "max-h-24 min-h-[72px]" : "max-h-[38vh] min-h-[170px] grow"
                      }`}
                    />
                    {suggestions.length > 0 ? (
                      <div
                        className={`flex flex-col border-t border-slate-100 ${
                          suggestExpanded ? "max-h-[min(280px,32vh)] min-h-0 grow" : "shrink-0"
                        }`}
                      >
                        <div className="flex shrink-0 items-center justify-between py-1">
                          <span className="text-xs font-semibold tracking-wide text-slate-400 uppercase">
                            {t("Gợi ý ({length})", { length: suggestions.length })}
                          </span>
                          <button
                            type="button"
                            onClick={toggleSuggestions}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-gray-500 transition hover:bg-blue-50 hover:text-blue-700"
                            title={suggestExpanded ? t("Thu gọn gợi ý") : t("Mở rộng gợi ý")}
                            aria-label={suggestExpanded ? t("Thu gọn gợi ý") : t("Mở rộng gợi ý")}
                            aria-expanded={suggestExpanded}
                          >
                            <ChevronDown
                              className={`h-4 w-4 transition ${suggestExpanded ? "rotate-180" : ""}`}
                            />
                          </button>
                        </div>
                        {suggestExpanded ? (
                          <ul className="min-h-0 flex-1 overflow-y-auto">
                            {suggestions.map((item) => (
                              <li
                                key={item.text}
                                className="border-b border-slate-100 last:border-b-0"
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSourceText(item.text);
                                    setSuggestHidden(true);
                                  }}
                                  className="block w-full px-2 py-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-white/10"
                                >
                                  <span className="block text-[17px] leading-snug font-medium text-slate-900">
                                    {item.text}
                                  </span>
                                  {item.translation ? (
                                    <span className="mt-1 block text-[13px] leading-snug text-slate-400">
                                      {item.translation}
                                    </span>
                                  ) : null}
                                </button>
                              </li>
                            ))}
                          </ul>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                  <div className="mt-auto flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={toggleMic}
                        className={`inline-flex h-10 w-10 items-center justify-center rounded-full transition ${
                          listening
                            ? "bg-red-500 text-white shadow-md shadow-red-200"
                            : "text-gray-500 hover:bg-blue-50 hover:text-blue-700"
                        }`}
                        title={listening ? t("Dừng thu âm") : t("Thu âm giọng nói")}
                        aria-label={listening ? t("Dừng thu âm") : t("Thu âm giọng nói")}
                      >
                        {listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                      </button>
                      <SpeakToggle
                        speaking={speakingKey === "source"}
                        disabled={!sourceText.trim()}
                        onClick={() =>
                          toggleSpeak(
                            "source",
                            sourceText,
                            sourceLang === "auto" ? detectedLang || "auto" : sourceLang
                          )
                        }
                        label={t("Phát âm văn bản nguồn")}
                        idleClass="text-gray-500 hover:bg-blue-50 hover:text-blue-700"
                      />
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="mr-2 text-xs text-gray-400">
                        {sourceText.length}/5000
                      </span>
                      {sourceText ? (
                        <button
                          type="button"
                          onClick={clearSource}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-full text-gray-500 transition hover:bg-gray-100 hover:text-gray-800"
                          title={t("Xóa văn bản")}
                          aria-label={t("Xóa văn bản")}
                        >
                          <X className="h-5 w-5" />
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              </BreadSlice>

              <div className="gg-bread-bridge lg:col-start-2 lg:row-start-2">{swapButton}</div>

              <div className="flex lg:col-start-3 lg:row-start-1">{targetSlots}</div>
              <BreadSlice className="lg:col-start-3 lg:row-start-2" busy={loading} pulse={translatedText}>
                <div className="max-h-[38vh] min-h-[170px] grow overflow-y-auto py-2">
                  {loading ? (
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <ThematicLoader size="inline" />
                      {t("Đang dịch...")}
                    </div>
                  ) : translatedText ? (
                    <p className="whitespace-pre-wrap text-lg leading-relaxed text-gray-900 sm:text-xl">
                      {translatedText}
                    </p>
                  ) : (
                    <p className="text-lg text-gray-400 sm:text-xl">
                      {targetLang ? t("Bản dịch sẽ hiện ở đây") : t("Chọn ngôn ngữ đích để xem bản dịch")}
                    </p>
                  )}
                </div>
                <ResultActions {...resultActions(translatedText)} />
              </BreadSlice>

              {loading ? <span className="gg-bread-laser" aria-hidden="true" /> : null}
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-stretch gap-2 border-b border-gray-100 px-3 py-3 sm:px-6 lg:flex-row lg:items-center">
            {sourceSlots}
            {swapButton}
            {targetSlots}
          </div>
        )}

        {tab === "image" ? (
          mediaFile?.image ? (
            <ImageTranslateView
              key={mediaFile.id}
              image={mediaFile.image}
              fileName={mediaFile.name}
              loading={media.loading}
              error={targetLang ? media.error : t(NEED_TARGET)}
              data={media.data}
              targetLang={targetLang}
              copied={copied}
              onCopy={copyText}
              onClose={resetMedia}
            />
          ) : (
            <TranslateDropzone
              accept={IMAGE_ACCEPT}
              formats={t("Các loại tệp được hỗ trợ: .jpg, .jpeg, .png, .webp.")}
              onFile={handleImageFile}
              onPasteClick={pasteFromClipboard}
            />
          )
        ) : null}

        {tab === "document" ? (
          mediaFile ? (
            <DocumentTranslateView
              file={mediaFile}
              translating={media.loading}
              creating={pdf.loading}
              error={
                (targetLang ? "" : t(NEED_TARGET)) ||
                media.error ||
                pdf.error ||
                (media.data && !media.data.translatedText ? t("Không đọc được nội dung tài liệu.") : "")
              }
              pdfUrl={pdf.url}
              targetLang={targetLang}
              onClose={resetMedia}
            />
          ) : (
            <TranslateDropzone
              accept={DOC_ACCEPT}
              formats={t("Các loại tệp được hỗ trợ: .docx, .pdf, .pptx, .xlsx.")}
              onFile={handleDocumentFile}
            />
          )
        ) : null}

        {tab === "web" ? (
          <div className="flex min-h-[320px] flex-1 flex-col items-center justify-center px-4 py-10">
            <form
              className="flex w-full max-w-xl items-center gap-2"
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                openTranslatedPage();
              }}
            >
              <input
                type="url"
                value={webUrl}
                onChange={(e) => setWebUrl(e.target.value)}
                placeholder="Trang web"
                aria-label={t("Địa chỉ trang web")}
                className="h-12 min-w-0 flex-1 rounded-full border border-blue-200 px-5 text-base text-slate-800 outline-none ring-blue-100 placeholder:text-slate-400 focus:border-blue-500 focus:ring-4"
              />
              <button
                type="submit"
                className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white shadow-sm transition hover:bg-blue-700"
                aria-label={t("Dịch trang web")}
                title={t("Mở trang đã dịch trong tab mới")}
              >
                <ArrowRight className="h-5 w-5" />
              </button>
            </form>
            <p className="mt-3 text-center text-xs text-slate-400">
              {t("Nhập hoặc dán địa chỉ trang web (URL) bạn muốn dịch (ví dụ: https://example.com)")}
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default TranslateModal;
