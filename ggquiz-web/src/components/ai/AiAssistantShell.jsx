import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import Markdown from "react-markdown";
import {
  ArrowLeft,
  FileText,
  History,
  Image as ImageIcon,
  MessageSquarePlus,
  Mic,
  Music,
  Paperclip,
  Phone,
  SendHorizontal,
  Square,
  Trash2,
  X,
} from "lucide-react";
import api, { getApiErrorMessage } from "../../api/client";
import useSpeechInput from "../../hooks/useSpeechInput";
import VoiceWave from "./VoiceWave";
import VoiceLangPicker from "./VoiceLangPicker";
import { findVoiceLanguage, saveVoiceLang, savedVoiceLang } from "./voiceLanguages";
import BatPerch from "./BatPerch";
import { openRoleplay } from "../roleplay/roleplayStore";
import { useCompanions } from "../../context/CompanionContext";
import { SPECIES } from "../../domain/companions";
import useScrollPhase from "./useScrollPhase";
import ImageLightbox from "../ImageLightbox";
import ConfirmDeleteModal from "../ConfirmDeleteModal";
import {
  FILE_ACCEPT,
  MAX_ATTACHMENTS,
  UNSUPPORTED_FILE_MESSAGE,
  collectImageKeys,
  fileToAttachment,
  imagesToStore,
  looksLikePastedDocument,
  mergeAttachments,
  persistChats,
  sanitizeChats,
  textToAttachment,
  toApiAttachments,
  toMessageAttachments,
} from "./aiAttachments";
import { deleteChatImages, openChatImage, pruneChatImages, saveChatImage } from "./aiImageStore";
import { currentAccountId, restoreActiveChatId, saveActiveChatId } from "./aiActiveChat";
import AiDraftCard from "./AiDraftCard";
import { CREATE_TOOLS, detectCreateRequest, detectRevision, draftAsText } from "./aiCreateTools";
import { DRAFT_PATHS, saveDraftContent } from "./draftSaver";
import AssistantBuilderOptions from "../common/AssistantBuilderOptions";
import {
  applyOptionsToDraft,
  draftLanguagesOf,
  optionsInstruction,
  optionsSummary,
} from "../../domain/assistantOptions";
import { intlLocale, msg, t } from "../../i18n";
import { latestProgress, readDraftResult } from "../../domain/draftStream";
import { voiceErrorMessage } from "../../utils/voiceErrors";

const CHATS_KEY = "ggquiz_ai_chats_v1";
export const AI_SIDEBAR_WIDTH = 360;
const NO_ORIGINAL_NOTE = msg("Bản gốc của ảnh này không còn trong trình duyệt nên chỉ hiện được bản xem trước.");
// Máy chủ nhận tối đa 40MB mỗi lần gửi (dữ liệu tệp mã hóa base64)
const MAX_UPLOAD_CHARS = 36 * 1024 * 1024;

/** Lời chào theo Siêu thú đang làm chủ chiến và lĩnh vực của nó. */
function defaultWelcome(companion) {
  const name = companion?.name || SPECIES["huyet-doi"].name;
  const domains = companion?.domains || ["language"];
  const content =
    domains.length > 1
      ? t("Xin chào! Mình là **{name}**. Hỏi mình về ngoại ngữ hay công nghệ thông tin, hoặc nhờ mình tạo bộ thẻ và bí kíp nhé!", { name })
      : domains[0] === "it"
        ? t("Xin chào! Mình là **{name}**. Hỏi mình về lập trình, thuật toán, cơ sở dữ liệu, mạng máy tính, hoặc nhờ mình tạo bộ thẻ và bí kíp nhé!", { name })
        : t("Xin chào! Mình là **{name}**. Hỏi mình về từ vựng, ngữ pháp, mẹo học, hoặc nhờ mình tạo bộ thẻ và bí kíp nhé!", { name });
  return { id: `msg-welcome`, role: "assistant", content, createdAt: new Date().toISOString() };
}

// Màn hình "Cuộc trò chuyện mới" chỉ là bản nháp trên trình duyệt: chưa có phiên nào được tạo.
const DRAFT_MESSAGES = [defaultWelcome()];

// Chỉ gọi khi gửi tin nhắn đầu tiên; tiêu đề lấy theo nội dung tin nhắn đó.
function createChat(firstText) {
  const title = Array.from(firstText.replace(/\s+/g, " ").trim()).slice(0, 42).join("").trim();
  return {
    id: `chat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    updatedAt: new Date().toISOString(),
    messages: [defaultWelcome()],
  };
}

function loadChats() {
  try {
    const raw = localStorage.getItem(CHATS_KEY);
    if (!raw) return [];
    // Lọc cả các phiên trống mà cơ chế cũ đã lưu (chưa có tin nhắn nào của người dùng).
    const welcome = defaultWelcome().content;
    return sanitizeChats(JSON.parse(raw))
      .filter((chat) => chat.messages.some((msg) => msg.role === "user"))
      .map((chat) => ({
        ...chat,
        messages: chat.messages.map((msg) => (msg.id === "msg-welcome" ? { ...msg, content: welcome } : msg)),
      }));
  } catch {
    try {
      localStorage.removeItem(CHATS_KEY);
    } catch {
      /* ignore */
    }
    return [];
  }
}

// Công cụ đang dở của một cuộc trò chuyện: Siêu thú hộ mệnh vừa hỏi thêm thông tin để biên soạn
const askingOf = (chat) => chat?.messages.at(-1)?.asking || null;

// Câu liệt kê định dạng khá dài: để lâu hơn cho kịp đọc, chọn sai liên tiếp cũng chỉ hiện một thông báo
const showFileError = (message) =>
  toast.error(message, message === t(UNSUPPORTED_FILE_MESSAGE) ? { id: "ai-unsupported-file", duration: 8000 } : undefined);

function attachmentIcon(kind) {
  if (kind === "image") return ImageIcon;
  if (kind === "audio") return Music;
  return FileText;
}

// Ảnh còn nằm trong bộ nhớ của phiên làm việc: tệp đang soạn, hoặc tin vừa gửi chưa tải lại trang.
function liveImageSrc(item) {
  if (!item) return "";
  if (typeof item.viewUrl === "string" && item.viewUrl.startsWith("data:image")) {
    return item.viewUrl;
  }
  if (item.data && item.mimeType) {
    return `data:${item.mimeType};base64,${item.data}`;
  }
  return "";
}

function AttachmentChip({ item, onRemove, onPreview }) {
  const Icon = attachmentIcon(item.kind);
  // Chip chỉ hiện ảnh thu nhỏ; ảnh lớn được nạp khi bấm vào (xem openImage)
  const thumb = item.previewUrl || liveImageSrc(item);
  const canPreview = item.kind === "image" && Boolean(thumb || item.imageKey);
  return (
    <div className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-purple-100 bg-purple-50/80 px-1.5 py-1 text-[11px] text-purple-800">
      {canPreview ? (
        <button
          type="button"
          onClick={() => onPreview?.(item)}
          className="shrink-0"
          title={t("Xem ảnh lớn")}
        >
          {thumb ? (
            <img
              src={thumb}
              alt={item.name || ""}
              className="h-10 w-10 cursor-zoom-in rounded object-cover"
            />
          ) : (
            <span className="flex h-10 w-10 cursor-zoom-in items-center justify-center">
              <ImageIcon className="h-5 w-5" />
            </span>
          )}
        </button>
      ) : (
        <Icon className="h-3.5 w-3.5 shrink-0" />
      )}
      <span className="max-w-[8rem] truncate">{item.name}</span>
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          className="rounded p-0.5 text-purple-400 hover:bg-white hover:text-purple-700"
          aria-label={t("Gỡ {name}", { name: item.name })}
        >
          <X className="h-3 w-3" />
        </button>
      ) : null}
    </div>
  );
}

// Lời của Siêu thú hộ mệnh trên màn hình chào, theo việc đang làm
const MOOD_CAPTIONS = {
  idle: msg("Hỏi mình bất cứ điều gì nhé!"),
  listening: msg("Mình đang lắng nghe..."),
  thinking: msg("Đợi mình suy nghĩ chút nhé..."),
  happy: msg("Xong rồi! Còn gì nữa không?"),
};

function AiAssistantShell({ open, onClose }) {
  const { active: companion, reload: reloadCompanions } = useCompanions();
  const name = companion?.name || SPECIES["huyet-doi"].name;
  const phase = useScrollPhase(open);
  const [view, setView] = useState("chat");
  const [chats, setChats] = useState(loadChats);
  // Khung AI được tạo lại khi đổi tài khoản (đăng nhập/đăng xuất đều rời MainLayout) nên chỉ cần đọc một lần
  const [accountId] = useState(currentAccountId);
  // null = đang ở cuộc trò chuyện mới, chưa gửi tin nhắn nào.
  const [activeChatId, setActiveChatId] = useState(() => restoreActiveChatId(accountId, chats));
  const [input, setInput] = useState("");
  const [attachments, setAttachments] = useState([]);
  const [pendingChatIds, setPendingChatIds] = useState([]);
  const [mood, setMood] = useState("idle");
  const [dragging, setDragging] = useState(false);
  const [lightbox, setLightbox] = useState(null);
  const [chatToDelete, setChatToDelete] = useState(null);
  // null = chat thường; "studyset" | "exam" = đang dùng công cụ biên soạn
  const [createTool, setCreateTool] = useState(() => askingOf(chats.find((c) => c.id === activeChatId)));
  // Cuộc trò chuyện nào đang chờ bản nháp loại gì
  const [drafting, setDrafting] = useState({});
  // Trích đề dài theo cụm: { [chatId]: { found, total, done, chunks } }
  const [draftProgress, setDraftProgress] = useState({});
  const [savingDraftId, setSavingDraftId] = useState(null);
  // Tùy chọn nhanh của từng công cụ: { studyset: {...}, exam: {...} }
  const [builderOptions, setBuilderOptions] = useState({});
  // Câu trả lời có thể về sau khi người dùng đã chuyển cuộc trò chuyện
  const activeChatIdRef = useRef(activeChatId);
  activeChatIdRef.current = activeChatId;
  // Bản chat mới nhất cho các thao tác chạy xong sau một lượt chờ máy chủ
  const chatsRef = useRef(chats);
  chatsRef.current = chats;
  const navigate = useNavigate();
  const listRef = useRef(null);
  const fileRef = useRef(null);
  const composerRef = useRef(null);
  const textRef = useRef(null);
  const [voiceCode, setVoiceCode] = useState(savedVoiceLang);
  const voiceLang = findVoiceLanguage(voiceCode);
  const wasListeningRef = useRef(false);
  const voice = useSpeechInput({
    onTranscript: (text) => {
      setInput(text);
      // Cuộn theo chữ đang được điền vào
      requestAnimationFrame(() => {
        if (textRef.current) textRef.current.scrollTop = textRef.current.scrollHeight;
      });
    },
    onError: (code) =>
      toast.error(voiceErrorMessage(code), { id: "ai-voice" }),
  });
  const cancelVoice = voice.cancel;
  const dragCountRef = useRef(0);
  const typingTimerRef = useRef(null);
  const happyTimerRef = useRef(null);
  // Địa chỉ blob của ảnh đang xem (nếu có) để nhả bộ nhớ khi đóng, và số thứ tự lần mở gần nhất
  const lightboxRevokeRef = useRef(null);
  const openRequestRef = useRef(0);

  const activeChat = useMemo(
    () => chats.find((c) => c.id === activeChatId) || null,
    [chats, activeChatId]
  );
  const messages = activeChat?.messages || DRAFT_MESSAGES;

  // Trạng thái chờ trả lời tính riêng cho từng phiên.
  const sending = pendingChatIds.includes(activeChatId);
  const mascotMood = sending ? "thinking" : voice.listening ? "listening" : mood;
  const lastQuestion = [...messages].reverse().find((m) => m.role === "user")?.content || "";
  const progress = draftProgress[activeChatId];
  const busyText = progress
    ? t("Đang phân tích tài liệu và trích xuất câu hỏi... Đã nhận diện {found}/{total} câu", progress)
    : drafting[activeChatId]
    ? t("{name} đang soạn {noun}, có thể mất một phút...", { name, noun: CREATE_TOOLS[drafting[activeChatId]].noun })
    : /https?:\/\/\S/i.test(lastQuestion)
      ? t("Đang đọc trang web...")
      : t("{name} đang suy nghĩ...", { name });
  const toolInfo = createTool ? CREATE_TOOLS[createTool] : null;
  // Lời gợi ý khi vừa bật công cụ mà chưa nhắn gì
  const showHint = Boolean(toolInfo) && !sending && messages.at(-1)?.asking !== createTool;

  const showMascotHero = view === "chat" && messages.length <= 1 && !sending;

  /** Chuyển từ hỏi đáp bằng chữ sang phòng luyện hội thoại. */
  const startVoiceCall = () => {
    cancelVoice();
    onClose();
    openRoleplay();
  };

  const canSend = Boolean(input.trim() || attachments.length) && !sending;

  useEffect(() => {
    persistChats(CHATS_KEY, chats);
  }, [chats]);

  // Chỉ ghi khi khung đang mở, tức là người dùng thực sự đang xem cuộc trò chuyện đó
  useEffect(() => {
    if (!open || saveActiveChatId(accountId, activeChatId)) return;
    toast(t("Trình duyệt không cho lưu nên lần sau có thể không mở lại đúng cuộc trò chuyện này."), {
      id: "ai-active-chat",
      icon: "⚠️",
    });
  }, [open, accountId, activeChatId]);

  // Mỗi lần mở ứng dụng, dọn ảnh gốc của những cuộc trò chuyện không còn trong lịch sử
  const initialChatsRef = useRef(chats);
  useEffect(() => {
    pruneChatImages(collectImageKeys(initialChatsRef.current));
  }, []);

  useEffect(() => {
    if (!open || view !== "chat") return;
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [open, view, activeChatId, messages.length, sending, createTool]);

  useEffect(() => {
    if (!open) {
      setMood("idle");
      setDragging(false);
      closeLightbox();
      setChatToDelete(null);
      dragCountRef.current = 0;
      cancelVoice();
    }
  }, [open, cancelVoice]);

  // Đổi về màn hình chat sau khi cuộn đã đóng hẳn, kẻo nội dung nhảy giữa lúc đang thu lên
  useEffect(() => {
    if (phase === "closed") setView("chat");
  }, [phase]);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      if (happyTimerRef.current) clearTimeout(happyTimerRef.current);
      releaseLightbox();
    };
  }, []);

  function releaseLightbox() {
    lightboxRevokeRef.current?.();
    lightboxRevokeRef.current = null;
  }

  function showLightbox(next, revoke) {
    releaseLightbox();
    lightboxRevokeRef.current = revoke || null;
    setLightbox(next);
  }

  function closeLightbox() {
    // Hủy cả lần mở ảnh còn đang chờ đọc từ kho ảnh
    openRequestRef.current += 1;
    releaseLightbox();
    setLightbox(null);
  }

  // Mở ảnh lớn: bản gốc đã cất trong trình duyệt (còn nguyên cả sau khi tải lại trang), rồi ảnh
  // còn trong bộ nhớ phiên này, cuối cùng mới đến ảnh thu nhỏ (phóng lên kèm lời giải thích).
  const openImage = async (item) => {
    const request = ++openRequestRef.current;
    const alt = item?.name || "";
    if (item?.imageKey) {
      const stored = await openChatImage(item.imageKey);
      if (request !== openRequestRef.current) {
        stored?.revoke();
        return;
      }
      if (stored) {
        showLightbox({ src: stored.url, alt }, stored.revoke);
        return;
      }
    }
    const live = liveImageSrc(item);
    if (live) {
      showLightbox({ src: live, alt });
      return;
    }
    if (item?.previewUrl) {
      showLightbox({ src: item.previewUrl, alt, upscale: true, note: t(NO_ORIGINAL_NOTE) });
    }
  };

  // Mascot chăm chú một lát khi người dùng gõ hoặc đính kèm. Không để treo "Mình đang lắng nghe...",
  // kẻo trông như micro vẫn đang bật.
  const perkUpMascot = () => {
    setMood("listening");
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => setMood("idle"), 1200);
  };

  const addIncomingFiles = async (fileList) => {
    const files = Array.from(fileList || []).filter(Boolean);
    if (files.length === 0) return;
    const incoming = [];
    const errors = [];
    for (const file of files) {
      try {
        incoming.push(await fileToAttachment(file));
      } catch (error) {
        errors.push(error.message || t("Không đọc được {value}", { value: file.name || t("tệp") }));
      }
    }
    if (incoming.length === 0) {
      showFileError(errors[0] || t("Không thể đính kèm tệp."));
      return;
    }
    let skipped = 0;
    setAttachments((prev) => {
      const merged = mergeAttachments(prev, incoming);
      skipped = merged.skipped;
      return merged.items;
    });
    if (skipped > 0) {
      toast.error(t("Chỉ đính kèm tối đa {MAX_ATTACHMENTS} tệp mỗi lần gửi.", { MAX_ATTACHMENTS }));
    }
    // Nhiều tệp sai cùng kiểu chỉ cần báo một lần
    new Set(errors).forEach(showFileError);
    perkUpMascot();
  };

  const addPastedText = (text) => {
    const item = textToAttachment(text);
    if (!item) return;
    let skipped = 0;
    setAttachments((prev) => {
      const merged = mergeAttachments(prev, [item]);
      skipped = merged.skipped;
      return merged.items;
    });
    if (skipped > 0) {
      toast.error(t("Chỉ đính kèm tối đa {MAX_ATTACHMENTS} tệp mỗi lần gửi.", { MAX_ATTACHMENTS }));
      return;
    }
    perkUpMascot();
  };

  const startNewChat = () => {
    setView("chat");
    // Đang ở cuộc trò chuyện mới chưa nhắn gì thì giữ nguyên màn hình, kể cả nội dung đang soạn.
    if (!activeChat) return;
    cancelVoice();
    setActiveChatId(null);
    setInput("");
    setAttachments([]);
    setCreateTool(null);
    setBuilderOptions({});
    setMood("idle");
  };

  const focusComposer = () => textRef.current?.focus({ preventScroll: true });

  // Nút công cụ trong khung: bấm lại để tắt; đã có chữ hoặc tệp thì biên soạn luôn
  const pressTool = (tool) => {
    if (createTool === tool) {
      setCreateTool(null);
      return;
    }
    if ((input.trim() || attachments.length) && !sending) {
      handleSend(tool);
      return;
    }
    setCreateTool(tool);
    focusComposer();
  };

  // Lưu bản nháp vào tài khoản rồi mở ngay trang của nó
  const saveDraft = async (message) => {
    const { draft } = message;
    const { api: path, page: pageOf } = DRAFT_PATHS[draft.type];
    setSavingDraftId(message.id);
    const progressToast = `draft-save-${message.id}`;
    try {
      if (draft.savedId) {
        // Đã lưu rồi thì mở lại; bị xóa hoặc thuộc tài khoản khác thì lưu bản mới
        const exists = await api.get(`${path}/${draft.savedId}`).then(
          () => true,
          (error) => {
            if ([403, 404].includes(error.response?.status)) return false;
            throw error;
          }
        );
        if (exists) {
          navigate(pageOf(draft.savedId));
          onClose();
          return;
        }
      }
      const { type } = draft;
      const { id, skipped } = await saveDraftContent(draft, {
        onStep: (text) => toast.loading(text, { id: progressToast }),
      });
      toast.dismiss(progressToast);
      if (skipped.length) {
        toast.error(
          t("Không trang bị được {count} chặng (học liệu không còn mở được). Các chặng khác đã lưu.", { count: skipped.length })
        );
      }
      // Trong lúc lưu có thể đã thêm tin nhắn, không dùng bản `chats` chụp lúc bấm nút
      const next = chatsRef.current.map((chat) => ({
        ...chat,
        messages: chat.messages.map((msg) =>
          msg.id === message.id ? { ...msg, draft: { ...draft, savedId: id } } : msg
        ),
      }));
      setChats(next);
      // Khung chat có thể bị gỡ ngay khi chuyển trang nên phải lưu tại chỗ
      persistChats(CHATS_KEY, next);
      toast.success(t("Đã lưu {noun} vào tài khoản của bạn", { noun: CREATE_TOOLS[type].noun }));
      navigate(pageOf(id));
      onClose();
    } catch (error) {
      toast.dismiss(progressToast);
      toast.error(getApiErrorMessage(error));
    } finally {
      setSavingDraftId(null);
    }
  };

  const deleteChat = (id) => {
    const target = chats.find((c) => c.id === id);
    const remaining = chats.filter((c) => c.id !== id);
    setChats((prev) => prev.filter((c) => c.id !== id));
    if (activeChatId === id) {
      setActiveChatId(remaining[0]?.id ?? null);
      setCreateTool(askingOf(remaining[0]));
    }
    // Ảnh gốc của cuộc trò chuyện vừa xóa không còn ai tham chiếu
    if (target) deleteChatImages(collectImageKeys([target]));
  };

  // Gắn tin nhắn vào đúng phiên đã gửi, kể cả khi người dùng đã chuyển sang phiên khác.
  const appendMessage = (chatId, message) => {
    setChats((prev) =>
      prev.map((chat) =>
        chat.id === chatId
          ? { ...chat, updatedAt: new Date().toISOString(), messages: [...chat.messages, message] }
          : chat
      )
    );
  };

  // Cất ảnh gốc vào kho ảnh của trình duyệt (khóa = imageKey của tin nhắn) để lịch sử luôn phóng
  // to được đủ nét, kể cả sau khi tải lại trang. Chạy song song với việc hỏi AI; lỗi không chặn
  // chat nhưng phải báo, để người dùng biết vì sao ảnh cũ sau này chỉ còn bản xem trước.
  const storeOriginalImages = (items) => {
    const images = imagesToStore(items);
    if (images.length === 0) return;
    Promise.all(images.map(({ key, blob }) => saveChatImage(key, blob))).then((saved) => {
      if (saved.every(Boolean)) return;
      toast(t("Không lưu được ảnh gốc trong trình duyệt nên sau khi tải lại trang chỉ còn bản xem trước."), {
        id: "ai-image-store",
        icon: "⚠️",
      });
    });
  };

  // Mở danh sách khi đang thu thì tạm dừng, kẻo hết giờ im lặng trong lúc còn đang tìm ngôn ngữ
  const pauseForLangList = () => {
    wasListeningRef.current = voice.listening;
    if (voice.listening) voice.stop();
  };

  const pickVoiceLang = (code) => {
    setVoiceCode(code);
    saveVoiceLang(code);
    if (wasListeningRef.current) voice.start(input, findVoiceLanguage(code).locale);
    wasListeningRef.current = false;
  };

  const onInputChange = (value) => {
    // Gõ tay thì ngừng nghe, kẻo chữ nhận diện ghi đè phần vừa sửa
    cancelVoice();
    setInput(value);
    if (sending) return;
    if (value.trim() || attachments.length) perkUpMascot();
    else setMood("idle");
  };

  const finishPending = (chatId) => {
    setPendingChatIds((prev) => prev.filter((id) => id !== chatId));
  };

  const cheer = () => {
    setMood("happy");
    if (happyTimerRef.current) clearTimeout(happyTimerRef.current);
    happyTimerRef.current = setTimeout(() => setMood("idle"), 2800);
  };

  const requestReply = async ({ chatId, text, historyForApi, pending, tool, options }) => {
    try {
      if (tool) {
        setDrafting((prev) => ({ ...prev, [chatId]: tool }));
        const response = await api.post(
          "/ai/draft",
          {
            type: tool,
            message: [text, optionsInstruction(tool, options)].filter(Boolean).join("\n\n"),
            history: historyForApi,
            attachments: toApiAttachments(pending),
            ...(tool === "studyset" ? { languages: draftLanguagesOf(options) } : {}),
            // Đề dài trong tệp được trích theo cụm, máy chủ báo dần số câu đã nhận diện
            stream: true,
          },
          {
            // Trích đề 100+ câu theo cụm có thể mất vài phút; máy chủ tự dừng trước mốc này
            timeout: 300000,
            responseType: "text",
            onDownloadProgress: (event) => {
              const next = latestProgress(event.event?.target?.responseText);
              if (next) setDraftProgress((prev) => ({ ...prev, [chatId]: next }));
            },
          }
        );
        const { status, data } = readDraftResult(response.data, response.status);
        if (status !== 200 || !data) {
          throw Object.assign(new Error(t("Mất kết nối khi đang soạn. Vui lòng thử lại.")), {
            response: status ? { status, data: data || {} } : undefined,
          });
        }
        const reply = { id: `msg-${Date.now()}-a`, role: "assistant", createdAt: new Date().toISOString() };
        if (data.action !== "create") {
          appendMessage(chatId, { ...reply, content: data.message, asking: tool });
          setMood("idle");
          return;
        }
        const done = t("Mình đã soạn {noun} bên dưới. Xem qua rồi bấm **Lưu & Mở {noun}**, hoặc nhắn mình cần sửa gì.", { noun: CREATE_TOOLS[tool].noun });
        appendMessage(chatId, {
          ...reply,
          content: [data.notice, done].filter(Boolean).join("\n\n"),
          draft: { ...applyOptionsToDraft(tool, data.draft, options), type: tool },
        });
        // Đã soạn xong thì bỏ tùy chọn, kẻo lần sửa sau bị ép lại số câu/thẻ cũ
        setBuilderOptions((prev) => ({ ...prev, [tool]: {} }));
        if (activeChatIdRef.current === chatId) setCreateTool(null);
        cheer();
        return;
      }
      const { data } = await api.post(
        "/ai/chat",
        {
          message: text,
          history: historyForApi,
          attachments: toApiAttachments(pending),
        },
        // Đọc trang web, tài liệu rồi trả lời có thể lâu; máy chủ tự dừng trước mốc này
        { timeout: 90000 }
      );
      appendMessage(chatId, {
        id: `msg-${Date.now()}-a`,
        role: "assistant",
        content: String(data.reply || "").trim() || t("Mình chưa có câu trả lời phù hợp."),
        createdAt: new Date().toISOString(),
      });
      cheer();
    } catch (error) {
      // /ai/draft nhận về văn bản (để đọc luồng), nên lỗi JSON của máy chủ cũng là chuỗi
      if (typeof error.response?.data === "string") {
        error.response.data = readDraftResult(error.response.data, error.response.status).data || {};
      }
      // /ai/draft trả 404 nghĩa là máy chủ còn chạy mã cũ
      const message =
        tool && error.response?.status === 404
          ? t("Máy chủ chưa có tính năng này. Hãy khởi động lại backend rồi thử lại.")
          : getApiErrorMessage(error);
      toast.error(message);
      appendMessage(chatId, {
        id: `msg-${Date.now()}-err`,
        role: "assistant",
        content: t("Xin lỗi, mình gặp lỗi: **{message}**", { message }),
        ...(tool ? { asking: tool } : {}),
        createdAt: new Date().toISOString(),
      });
      setMood("idle");
    } finally {
      // Lượt hỏi còn lại vừa đổi
      reloadCompanions();
      finishPending(chatId);
      setDrafting((prev) => {
        const next = { ...prev };
        delete next[chatId];
        return next;
      });
      setDraftProgress((prev) => {
        if (!prev[chatId]) return prev;
        const next = { ...prev };
        delete next[chatId];
        return next;
      });
    }
  };

  const handleSend = async (forcedTool) => {
    let chatId = null;
    try {
    const text = input.trim();
    if ((!text && attachments.length === 0) || sending) return;

    const pending = attachments;
    const uploadSize = pending.reduce((sum, item) => sum + (item.data?.length || item.text?.length || 0), 0);
    if (uploadSize > MAX_UPLOAD_CHARS) {
      toast.error(t("Tổng dung lượng tệp quá lớn (tối đa khoảng 25MB mỗi lần gửi). Hãy bớt tệp rồi gửi lại."));
      return;
    }
    cancelVoice();
    const userMsg = {
      id: `msg-${Date.now()}-u`,
      role: "user",
      content: text,
      attachments: toMessageAttachments(pending),
      createdAt: new Date().toISOString(),
    };

    // Đây là lúc duy nhất một phiên mới được tạo.
    const chat = activeChat || createChat(text || pending[0]?.name || t("Tệp đính kèm"));
    // Người dùng đã thấy lời gợi ý của công cụ trước khi nhắn: giữ nó trong phiên mới
    if (!activeChat && createTool) {
      chat.messages.push({
        id: "msg-hint",
        role: "assistant",
        content: CREATE_TOOLS[createTool].hint,
        createdAt: new Date().toISOString(),
      });
    }
    chatId = chat.id;

    const historyForApi = chat.messages
      .filter((m) => m.role === "user" || m.role === "assistant")
      .filter((m) => m.id !== "msg-welcome" && m.id !== "msg-hint")
      .map((m) => ({
        role: m.role,
        content: m.draft
          ? `${m.content}\n${draftAsText(m.draft)}`
          : [m.content, optionsInstruction(m.options?.tool, m.options)].filter(Boolean).join("\n"),
      }));

    const tool = forcedTool || detectCreateRequest(text) || createTool || detectRevision(text, chat.messages);
    if (tool) setCreateTool(tool);
    const options = tool && optionsSummary(tool, builderOptions[tool]) ? builderOptions[tool] : null;
    if (options) userMsg.options = { tool, ...options };

    setInput("");
    setAttachments([]);
    setPendingChatIds((prev) => [...prev, chatId]);
    setMood("idle");
    if (activeChat) {
      appendMessage(chatId, userMsg);
    } else {
      setChats((prev) => [{ ...chat, messages: [...chat.messages, userMsg] }, ...prev]);
      setActiveChatId(chatId);
    }

    storeOriginalImages(pending);
    await requestReply({ chatId, text, historyForApi, pending, tool, options });
    } catch (error) {
      console.error("AI send crashed:", error);
      toast.error(t("Không gửi được tin nhắn. Hãy thử lại."));
      finishPending(chatId);
      setMood("idle");
    }
  };

  // Câu hỏi do trang gửi sang (VD: "Tạo đáp án mẫu" ở đề thi): luôn mở phiên mới và giữ nguyên
  // phần người dùng đang soạn dở trong ô nhập
  const askFromPage = (text) => {
    setView("chat");
    // Bấm lại khi AI còn đang trả lời đúng câu đó thì chỉ mở lại phiên ấy
    const waiting = chats.find(
      (chat) =>
        pendingChatIds.includes(chat.id) &&
        chat.messages.some((msg) => msg.role === "user" && msg.content === text)
    );
    if (waiting) {
      setActiveChatId(waiting.id);
      setCreateTool(null);
      return;
    }
    cancelVoice();
    setCreateTool(null);
    const chat = createChat(text);
    const userMsg = {
      id: `msg-${Date.now()}-u`,
      role: "user",
      content: text,
      attachments: [],
      createdAt: new Date().toISOString(),
    };
    setChats((prev) => [{ ...chat, messages: [...chat.messages, userMsg] }, ...prev]);
    setActiveChatId(chat.id);
    setPendingChatIds((prev) => [...prev, chat.id]);
    setMood("idle");
    requestReply({ chatId: chat.id, text, historyForApi: [], pending: [], tool: null });
  };

  // "Tạo bằng Siêu thú hộ mệnh" từ trang: mở cuộc trò chuyện mới, bật sẵn công cụ, giữ phần đang soạn dở
  const startFromPage = (tool) => {
    setView("chat");
    cancelVoice();
    setActiveChatId(null);
    setMood("idle");
    setCreateTool(tool);
    setBuilderOptions({});
    // Chờ khung trượt ra rồi mới đặt con trỏ
    setTimeout(focusComposer, 80);
  };

  const pageRequestRef = useRef(null);
  pageRequestRef.current = { askFromPage, startFromPage };

  useEffect(() => {
    const onAsk = (event) => {
      const tool = event.detail?.tool;
      if (CREATE_TOOLS[tool]) {
        pageRequestRef.current.startFromPage(tool);
        return;
      }
      const prompt = String(event.detail?.prompt || "").trim();
      if (prompt) pageRequestRef.current.askFromPage(prompt);
    };
    window.addEventListener("ggquiz:open-ai", onAsk);
    return () => window.removeEventListener("ggquiz:open-ai", onAsk);
  }, []);

  const handleDragEnter = (event) => {
    event.preventDefault();
    event.stopPropagation();
    dragCountRef.current += 1;
    const types = event.dataTransfer?.types;
    const hasFiles =
      Boolean(types) &&
      (typeof types.includes === "function"
        ? types.includes("Files")
        : types.contains?.("Files"));
    if (hasFiles || event.dataTransfer?.files?.length) setDragging(true);
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    event.stopPropagation();
    dragCountRef.current -= 1;
    if (dragCountRef.current <= 0) {
      dragCountRef.current = 0;
      setDragging(false);
    }
  };

  const handleDrop = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    dragCountRef.current = 0;
    setDragging(false);
    await addIncomingFiles(event.dataTransfer?.files);
  };

  const handlePaste = async (event) => {
    const clipboard = event.clipboardData;
    if (!clipboard) return;

    const files = [];
    if (clipboard.items) {
      for (const item of clipboard.items) {
        if (item.kind === "file") {
          const file = item.getAsFile();
          if (file) files.push(file);
        }
      }
    }
    if (files.length === 0 && clipboard.files?.length) {
      files.push(...Array.from(clipboard.files));
    }

    if (files.length > 0) {
      event.preventDefault();
      await addIncomingFiles(files);
      return;
    }

    const pasted = clipboard.getData("text/plain");
    if (looksLikePastedDocument(pasted)) {
      event.preventDefault();
      addPastedText(pasted);
    }
  };

  return (
    <>
    <aside
      className={`gg-ai gg-scroll fixed top-0 right-0 z-40 flex h-full flex-col text-gg-text ${
        open ? "pointer-events-auto" : "pointer-events-none"
      }`}
      style={{ width: `min(${AI_SIDEBAR_WIDTH}px, 100vw)` }}
      data-phase={phase}
      aria-hidden={!open}
      role="complementary"
      aria-label={name}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <BatPerch phase={phase} mood={mascotMood} />
      <div className="gg-scroll__rod gg-scroll__rod--top" aria-hidden="true" />
      <div className="gg-scroll__body">
      <div className="gg-scroll__reveal">
      <div className="gg-scroll__sheet">
      <div className="gg-scroll__page">
      {dragging ? (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center border-4 border-dashed border-purple-400 bg-purple-50/80 px-6 text-center backdrop-blur-[2px]">
          <Paperclip className="mb-2 h-8 w-8 text-purple-600" />
          <p className="text-sm font-bold text-purple-800">{t("Thả một hoặc nhiều tệp vào đây")}</p>
          <p className="mt-1 text-xs text-purple-600">
            {t("Ảnh, PDF, Word, văn bản hoặc âm thanh · tối đa {MAX_ATTACHMENTS} tệp", { MAX_ATTACHMENTS })}
          </p>
        </div>
      ) : null}
      <div className="relative z-10 flex h-full min-h-0 flex-col">
        <div className="gg-ai__header flex items-center justify-between gap-2 bg-gg-panel/80 px-3 py-3 backdrop-blur">
          <div className="flex min-w-0 items-center gap-2">
            <div className="min-w-0 pl-1">
              <p className="truncate font-display text-base font-bold tracking-wide text-gg-text">{name}</p>
              {view === "history" ? (
                <p className="truncate text-[11px] text-gg-accent">{t("Lịch sử trò chuyện")}</p>
              ) : companion ? (
                <p className="truncate text-[11px] text-gg-muted">
                  {companion.unlimited
                    ? t("Đang hỏi không giới hạn.")
                    : t("{used}/{limit} lượt hôm nay", { used: companion.usage.today, limit: companion.limits.day })}
                </p>
              ) : null}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {view === "chat" ? (
              <>
                <button
                  type="button"
                  onClick={startVoiceCall}
                  className="gg-cut-sm p-2 text-gray-500 transition hover:bg-gg-accent/15 hover:text-gg-accent"
                  title={t("Luyện hội thoại")}
                  aria-label={t("Luyện hội thoại")}
                >
                  <Phone className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={startNewChat}
                  className="gg-cut-sm p-2 text-gray-500 transition hover:bg-gg-accent/15 hover:text-gg-accent"
                  title={t("Cuộc trò chuyện mới")}
                >
                  <MessageSquarePlus className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    cancelVoice();
                    setView("history");
                  }}
                  className="gg-cut-sm p-2 text-gray-500 transition hover:bg-gg-accent/15 hover:text-gg-accent"
                  title={t("Lịch sử trò chuyện")}
                >
                  <History className="h-5 w-5" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setView("chat")}
                className="gg-cut-sm inline-flex items-center gap-1 px-2 py-1.5 text-xs font-bold text-gg-accent transition hover:bg-gg-accent/15"
              >
                <ArrowLeft className="h-4 w-4" />
                {t("Quay lại")}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="gg-cut-sm p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 dark:hover:bg-white/10 dark:hover:text-white"
              aria-label={t("Đóng")}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {view === "history" ? (
          <div className="relative z-10 flex-1 overflow-y-auto px-3 py-3">
            <p className="mb-2 px-1 text-xs font-bold tracking-wide text-purple-500/80 uppercase">
              {t("Các phiên gần đây")}
            </p>
            {chats.length === 0 ? (
              <p className="px-1 py-6 text-center text-xs text-gray-400">
                {t("Chưa có cuộc trò chuyện nào. Phiên mới sẽ xuất hiện ở đây sau khi bạn gửi tin nhắn đầu tiên.")}
              </p>
            ) : null}
            <ul className="space-y-2">
              {chats.map((chat) => (
                <li key={chat.id}>
                  <div className="gg-card group flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveChatId(chat.id);
                        setCreateTool(askingOf(chat));
                        setView("chat");
                        setMood("idle");
                      }}
                      className="min-w-0 flex-1 px-3 py-2.5 text-left"
                    >
                      <p className="truncate text-sm font-semibold text-gray-900">
                        {chat.title || t("Không tiêu đề")}
                      </p>
                      <p className="mt-0.5 text-[11px] text-gray-400">
                        {new Date(chat.updatedAt).toLocaleString(intlLocale())}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setChatToDelete(chat)}
                      className="mr-1 rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-500"
                      aria-label={t("Xóa cuộc trò chuyện")}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <>
            <div ref={listRef} className="relative z-10 flex-1 space-y-3 overflow-y-auto px-3 py-3">
              {showMascotHero ? (
                <div className="gg-card mb-2 px-3 py-4">
                  <p className="text-center text-xs font-semibold text-gg-muted">{t(MOOD_CAPTIONS[mascotMood])}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {Object.entries(CREATE_TOOLS).map(([key, tool]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => pressTool(key)}
                        aria-pressed={createTool === key}
                        className={`${createTool === key ? "gg-btn-primary" : "gg-btn"} px-2 py-2 text-xs whitespace-nowrap`}
                      >
                        <tool.icon className="h-4 w-4 shrink-0" />
                        {tool.label}
                      </button>
                    ))}
                    <button type="button" onClick={startVoiceCall} className="gg-btn-primary col-span-2 gap-2 px-2 py-2 text-xs">
                      <Phone className="h-4 w-4 shrink-0" />
                      {t("Gọi thoại nhập vai")}
                    </button>
                  </div>
                </div>
              ) : null}

              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`min-w-0 px-3.5 py-2.5 [overflow-wrap:anywhere] ${
                      msg.draft ? "w-full" : "max-w-[90%]"
                    } ${
                      msg.role === "user"
                        ? "gg-bubble--user bg-gg-accent text-sm leading-relaxed text-gg-on-accent"
                        : "gg-bubble--bot bg-gg-panel text-gg-text"
                    }`}
                  >
                    {Array.isArray(msg.attachments) && msg.attachments.length ? (
                      <div className="mb-2 flex flex-wrap gap-1.5">
                        {msg.attachments.filter(Boolean).map((item, index) => (
                          <AttachmentChip
                            key={`${msg.id}-att-${index}`}
                            item={{
                              name: item?.name || t("Tệp"),
                              kind: item?.kind || "file",
                              mimeType: item?.mimeType || "",
                              previewUrl: item?.previewUrl || null,
                              viewUrl: item?.viewUrl || null,
                              imageKey: item?.imageKey || null,
                              data: item?.data || null,
                            }}
                            onPreview={openImage}
                          />
                        ))}
                      </div>
                    ) : null}
                    {msg.role === "user" ? (
                      <>
                        {(msg.content ? <span className="whitespace-pre-wrap">{msg.content}</span> : null) ||
                          (msg.attachments?.length ? (
                            <span className="text-white/80 italic">{t("Đã gửi tệp đính kèm")}</span>
                          ) : null)}
                        {msg.options ? (
                          <span className="mt-1.5 block border-t border-current/20 pt-1 text-[11px] font-semibold">
                            {optionsSummary(msg.options.tool, msg.options)}
                          </span>
                        ) : null}
                      </>
                    ) : (
                      <div className="ai-chat-markdown">
                        <Markdown
                          components={{
                            img: ({ src, alt }) =>
                              src ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    openRequestRef.current += 1;
                                    showLightbox({ src, alt: alt || "" });
                                  }}
                                  className="my-1 block max-w-full"
                                >
                                  <img
                                    src={src}
                                    alt={alt || ""}
                                    className="max-h-48 max-w-full cursor-zoom-in rounded-lg object-contain"
                                  />
                                </button>
                              ) : null,
                          }}
                        >
                          {/* Lời chào dịch lúc vẽ để đổi theo ngôn ngữ đang dùng */}
                          {msg.id === "msg-welcome" ? defaultWelcome(companion).content : String(msg.content || "")}
                        </Markdown>
                        {msg.draft ? (
                          <AiDraftCard
                            draft={msg.draft}
                            busy={savingDraftId === msg.id}
                            onSave={() => saveDraft(msg)}
                          />
                        ) : null}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {showHint ? (
                <div className="flex justify-start">
                  <div className="ai-chat-markdown gg-bubble--bot max-w-[90%] min-w-0 bg-gg-panel px-3.5 py-2.5">
                    <Markdown>{toolInfo.hint}</Markdown>
                  </div>
                </div>
              ) : null}

              {sending ? (
                <div className="flex justify-start">
                  <div className="gg-bubble--bot bg-gg-panel px-3.5 py-2.5 text-sm text-gg-accent" role="status" aria-live="polite">
                    {busyText}
                    {progress?.total ? (
                      <div className="gg-draftbar" aria-hidden="true">
                        <span style={{ width: `${Math.min(100, Math.round((progress.found / progress.total) * 100))}%` }} />
                      </div>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>

            <div className="relative z-10 border-t border-gg-accent/20 bg-gg-panel/90 p-3">
              {toolInfo ? (
                <div className="mb-2 flex items-center justify-between border border-gg-accent/25 bg-gg-accent/5 px-2 py-1.5">
                  <p className="inline-flex items-center gap-1.5 text-xs font-bold text-gg-accent">
                    <toolInfo.icon className="h-3.5 w-3.5" />
                    {toolInfo.label}
                  </p>
                  <button
                    type="button"
                    onClick={() => setCreateTool(null)}
                    aria-label={t("Tắt công cụ {label}", { label: toolInfo.label.toLowerCase() })}
                    className="p-0.5 text-gray-400 hover:text-gg-accent"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : null}
              {toolInfo && createTool !== "folder" ? (
                <AssistantBuilderOptions
                  key={createTool}
                  tool={createTool}
                  value={builderOptions[createTool]}
                  onChange={(next) => setBuilderOptions((prev) => ({ ...prev, [createTool]: next }))}
                />
              ) : null}
              <div
                ref={composerRef}
                className="gg-composer bg-gg-input p-2"
              >
                {attachments.length > 0 ? (
                  <div className="mb-1.5 flex flex-wrap gap-1.5 px-1">
                    {attachments.filter(Boolean).map((item) => (
                      <AttachmentChip
                        key={item.id || item.name}
                        item={item}
                        onPreview={openImage}
                        onRemove={() =>
                          setAttachments((prev) => prev.filter((att) => att.id !== item.id))
                        }
                      />
                    ))}
                  </div>
                ) : null}
                <textarea
                  ref={textRef}
                  value={input}
                  onChange={(e) => onInputChange(e.target.value)}
                  onPaste={handlePaste}
                  onKeyDown={(e) => {
                    // Enter để chốt chữ khi đang gõ tiếng Trung/Nhật/Hàn thì chưa gửi (Safari báo keyCode 229).
                    const composing = e.nativeEvent.isComposing || e.keyCode === 229;
                    if (e.key === "Enter" && !e.shiftKey && !composing) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  rows={2}
                  placeholder={
                    voice.listening
                      ? t("Đang nghe {replace}, bạn cứ nói...", { replace: voiceLang.name.replace(/^Tiếng/, "tiếng") })
                      : toolInfo?.placeholder || t("Hỏi {name}...", { name })
                  }
                  className="w-full resize-none bg-transparent px-2 py-1.5 text-sm text-gg-text outline-none placeholder:text-gg-muted"
                />
                <div className="mt-1 flex items-center gap-1.5 px-1">
                  <div className="inline-flex shrink-0 items-center">
                    <input
                      ref={fileRef}
                      type="file"
                      accept={FILE_ACCEPT}
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        addIncomingFiles(e.target.files);
                        e.target.value = "";
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="gg-cut-sm inline-flex h-9 w-9 items-center justify-center text-gray-500 transition hover:bg-gg-accent/15 hover:text-gg-accent"
                      title={t("Đính kèm tệp (tối đa {MAX_ATTACHMENTS})", { MAX_ATTACHMENTS })}
                    >
                      <Paperclip className="h-5 w-5" />
                    </button>
                    {Object.entries(CREATE_TOOLS).map(([key, tool]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => pressTool(key)}
                        aria-pressed={createTool === key}
                        className={`gg-cut-sm inline-flex h-9 w-9 items-center justify-center transition hover:bg-gg-accent/15 hover:text-gg-accent ${
                          createTool === key ? "bg-gg-accent/20 text-gg-accent" : "text-gray-500"
                        }`}
                        title={tool.label}
                        aria-label={tool.label}
                      >
                        <tool.icon className="h-5 w-5" />
                      </button>
                    ))}
                    {attachments.length > 0 ? (
                      <span className="ml-1 text-[11px] font-medium text-purple-500">
                        {attachments.length}/{MAX_ATTACHMENTS}
                      </span>
                    ) : null}
                  </div>
                  {voice.listening ? (
                    <>
                      <VoiceWave getLevel={voice.getLevel} />
                      <span className="sr-only" role="status">
                        {t("Đang nghe")}
                      </span>
                    </>
                  ) : null}
                  <div className="ml-auto flex shrink-0 items-center gap-1">
                    <VoiceLangPicker value={voiceCode} onChange={pickVoiceLang} onOpen={pauseForLangList} />
                    {voice.listening ? (
                      <button
                        type="button"
                        onClick={voice.stop}
                        className="gg-cut-sm inline-flex h-9 w-9 items-center justify-center bg-gg-accent/20 text-gg-accent transition hover:bg-gg-accent/30"
                        title={t("Dừng thu âm")}
                        aria-label={t("Dừng thu âm")}
                      >
                        <Square className="h-3.5 w-3.5 fill-current" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => voice.start(input, voiceLang.locale)}
                        className="gg-cut-sm inline-flex h-9 w-9 items-center justify-center text-gray-500 transition hover:bg-gg-accent/15 hover:text-gg-accent"
                        title={t("Nhập bằng giọng nói")}
                        aria-label={t("Nhập bằng giọng nói")}
                      >
                        <Mic className="h-5 w-5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleSend()}
                      disabled={!canSend}
                      className="gg-btn-primary px-3.5 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {t("Gửi")}
                      <SendHorizontal className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
      </div>
      </div>
      </div>
      <div className="gg-scroll__rod gg-scroll__rod--bottom" aria-hidden="true" />
      </div>
    </aside>
    {/* Đặt ngoài <aside>: khung cuộn cắt theo hình (clip-path) nên popup fixed bên trong sẽ bị xén */}
    {chatToDelete ? (
      <ConfirmDeleteModal
        title={t("Xóa cuộc trò chuyện?")}
        itemName={chatToDelete.title || t("Không tiêu đề")}
        warning={t("Toàn bộ tin nhắn trong cuộc trò chuyện này sẽ bị xóa vĩnh viễn, không thể khôi phục.")}
        onCancel={() => setChatToDelete(null)}
        onConfirm={() => {
          deleteChat(chatToDelete.id);
          setChatToDelete(null);
        }}
      />
    ) : null}
    {lightbox?.src ? (
      <ImageLightbox
        src={lightbox.src}
        alt={lightbox.alt}
        upscale={lightbox.upscale}
        note={lightbox.note}
        onClose={closeLightbox}
      />
    ) : null}
    </>
  );
}

export default AiAssistantShell;
