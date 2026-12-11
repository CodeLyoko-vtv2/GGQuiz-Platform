import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowLeft, GripVertical, Import, Lock, Plus, Trash2 } from "lucide-react";
import CardImageField, {
  createImageObjectUrl,
  normalizeImageSrc,
  resolveImageForSave,
} from "../components/CardImageField";
import ImageSuggestPanel from "../components/ImageSuggestPanel";
import ImportCardsModal from "../components/studyset/ImportCardsModal";
import SetLanguageSteps from "../components/studyset/SetLanguageSteps";
import VisibilityModal from "../components/VisibilityModal";
import { STUDY_SET_VISIBILITY_OPTIONS, visibilityLabel } from "../utils/visibility";
import {
  defaultLanguages,
  definitionLabel,
  definitionsOf,
  languageName,
  targetLanguagesOf,
} from "../domain/cardLanguages";
import api, { getApiErrorMessage } from "../api/client";
import DraftDialog from "../components/drafts/DraftDialog";
import DraftNotice from "../components/drafts/DraftNotice";
import useFormDraft from "../hooks/useFormDraft";
import useSetLanguages from "../hooks/useSetLanguages";

const OLD_SERVER_MESSAGE =
  "Máy chủ đang chạy bản cũ nên chưa lưu được nhiều định nghĩa. Hãy khởi động lại backend rồi lưu lại.";

function createEmptyCard(entering = false) {
  return {
    localId: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    id: null,
    term: "",
    // Một ô cho mỗi ngôn ngữ đích; ô của ngôn ngữ đã bỏ vẫn giữ đến khi lưu
    definitions: [""],
    image: null,
    termImage: null,
    entering,
  };
}

const withDefinition = (definitions, column, value) =>
  Array.from({ length: Math.max(definitions.length, column + 1) }, (_, i) =>
    i === column ? value : definitions[i] || ""
  );

const hasCardContent = (card) =>
  Boolean(
    card.term.trim() ||
      card.definitions.some((value) => value.trim()) ||
      card.image ||
      card.termImage
  );

function initialLanguages(studySet) {
  if (studySet) {
    // Học phần cũ chưa khai báo ngôn ngữ thì để trống cho người dùng tự chọn
    return { source: studySet.sourceLanguage || "", targets: targetLanguagesOf(studySet) };
  }
  const { sourceLanguage, targetLanguages } = defaultLanguages();
  return { source: sourceLanguage, targets: targetLanguages };
}

function cardsFromSet(studySet) {
  const list = Array.isArray(studySet?.cards) ? studySet.cards : [];
  if (list.length === 0) return [createEmptyCard()];

  return list.map((card) => ({
    localId: card.id
      ? `saved-${card.id}`
      : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    id: card.id || null,
    term: card.term || "",
    definitions: definitionsOf(card),
    image: card.image || null,
    termImage: card.termImage || null,
  }));
}

function highlightMatch(text, query) {
  const value = String(text || "");
  const q = String(query || "").trim();
  if (!q) return value;

  const lowerValue = value.toLowerCase();
  const lowerQuery = q.toLowerCase();
  const index = lowerValue.indexOf(lowerQuery);
  if (index === -1) return value;

  return (
    <>
      {value.slice(0, index)}
      <span className="font-bold text-gray-900">{value.slice(index, index + q.length)}</span>
      {value.slice(index + q.length)}
    </>
  );
}

function normalizeSuggestions(payload) {
  if (payload == null) return [];
  const raw = Array.isArray(payload)
    ? payload
    : Array.isArray(payload.suggestions)
      ? payload.suggestions
      : Array.isArray(payload.data)
        ? payload.data
        : typeof payload === "string"
          ? (() => {
              try {
                const parsed = JSON.parse(payload);
                return Array.isArray(parsed) ? parsed : [];
              } catch {
                return payload
                  .split(/\r?\n|,/)
                  .map((line) => line.trim())
                  .filter(Boolean);
              }
            })()
          : [];

  return raw
    .map((item) => {
      if (typeof item === "string") return item.trim();
      if (item && typeof item === "object") {
        return String(
          item.text || item.word || item.suggestion || item.definition || item.meaning || ""
        ).trim();
      }
      return String(item || "").trim();
    })
    .filter(Boolean)
    .slice(0, 3);
}

function SuggestionList({
  items,
  loading,
  onPick,
  emptyText,
  errorText,
  highlightQuery = "",
  // Nhiều ô định nghĩa xếp dọc: gợi ý đẩy nội dung xuống thay vì che mất ô bên dưới
  inline = false,
}) {
  const position = inline ? "relative mt-1.5" : "absolute top-full right-0 left-0 z-20 mt-1.5";

  if (loading) {
    return (
      <div className={`${position} space-y-1.5`}>
        <div className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-500 shadow-md">
          Đang gợi ý...
        </div>
      </div>
    );
  }

  if (errorText) {
    return (
      <div className={position}>
        <div className="rounded-xl border border-red-200 bg-white px-3 py-2.5 text-sm text-red-500 shadow-md">
          {errorText}
        </div>
      </div>
    );
  }

  if (!items?.length) {
    if (!emptyText) return null;
    return (
      <div className={position}>
        <div className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-400 shadow-md">
          {emptyText}
        </div>
      </div>
    );
  }

  return (
    <ul className={`${position} space-y-1.5`}>
      {items.map((item) => (
        <li key={item}>
          <button
            type="button"
            onMouseDown={(event) => {
              event.preventDefault();
              onPick(item);
            }}
            className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-left text-sm text-gray-800 shadow-md transition hover:border-purple-300 hover:bg-purple-50 hover:text-purple-700"
          >
            {highlightMatch(item, highlightQuery)}
          </button>
        </li>
      ))}
    </ul>
  );
}

function StudySetEditor({ mode = "create", studySetId = null, initialSet = null }) {
  const isEdit = mode === "edit";
  const navigate = useNavigate();
  const [title, setTitle] = useState(initialSet?.title || "");
  const [description, setDescription] = useState(initialSet?.description || "");
  const {
    source,
    targets,
    setSource,
    setCount,
    setTarget,
    reset: resetLanguages,
  } = useSetLanguages(initialLanguages(initialSet));
  const [cards, setCards] = useState(() =>
    isEdit ? cardsFromSet(initialSet) : [createEmptyCard(), createEmptyCard()]
  );
  const [loading, setLoading] = useState(false);
  // Tạo mới thì bắt buộc người dùng tự chọn, không gán sẵn
  const [visibility, setVisibility] = useState(initialSet?.visibility || null);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const closePrivacy = useCallback(() => setPrivacyOpen(false), []);
  const [importOpen, setImportOpen] = useState(false);
  const [activeSuggest, setActiveSuggest] = useState(null);
  const [termSuggestions, setTermSuggestions] = useState([]);
  const [defSuggestions, setDefSuggestions] = useState([]);
  const [termSuggestLoading, setTermSuggestLoading] = useState(false);
  const [defSuggestLoading, setDefSuggestLoading] = useState(false);
  const [termSuggestError, setTermSuggestError] = useState("");
  const [defSuggestError, setDefSuggestError] = useState("");
  const termDebounceRef = useRef(null);
  const defDebounceRef = useRef(null);
  const termRequestIdRef = useRef(0);
  const defRequestIdRef = useRef(0);
  const dragIndexRef = useRef(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);
  const [imagePicker, setImagePicker] = useState(null); // { index, field }

  useEffect(() => {
    return () => {
      if (termDebounceRef.current) clearTimeout(termDebounceRef.current);
      if (defDebounceRef.current) clearTimeout(defDebounceRef.current);
      termRequestIdRef.current += 1;
      defRequestIdRef.current += 1;
      setTermSuggestLoading(false);
      setDefSuggestLoading(false);
    };
  }, []);

  const handleCardChange = (index, field, value) => {
    setCards((prev) =>
      prev.map((card, i) => (i === index ? { ...card, [field]: value } : card))
    );
  };

  const handleDefinitionChange = (index, column, value) => {
    setCards((prev) =>
      prev.map((card, i) =>
        i === index
          ? { ...card, definitions: withDefinition(card.definitions, column, value) }
          : card
      )
    );
  };

  const addCard = () => {
    setCards((prev) => [...prev, createEmptyCard(true)]);
  };

  const removeCard = (index) => {
    const visibleCount = cards.filter((card) => !card.exiting).length;
    if (visibleCount <= 1) return;
    const target = cards[index];
    if (!target || target.exiting) return;

    setImagePicker((prev) => (prev?.index === index ? null : prev));
    setActiveSuggest((prev) => (prev?.index === index ? null : prev));
    setCards((prev) =>
      prev.map((card, i) => (i === index ? { ...card, exiting: true } : card))
    );
  };

  const finishRemove = (localId) => {
    setCards((prev) => {
      const next = prev.filter((card) => card.localId !== localId);
      return next.length > 0 ? next : [createEmptyCard()];
    });
  };

  const openImagePicker = (index, field) => {
    setImagePicker((prev) =>
      prev?.index === index && prev?.field === field ? null : { index, field }
    );
  };

  const applyPickedImage = async (fileOrUrl) => {
    if (!imagePicker) return;
    const { index, field } = imagePicker;

    if (typeof fileOrUrl === "string") {
      const url = normalizeImageSrc(fileOrUrl);
      if (!url) {
        toast.error("URL ảnh không hợp lệ.");
        return;
      }
      handleCardChange(index, field, url);
      setImagePicker(null);
      return;
    }

    try {
      const objectUrl = createImageObjectUrl(fileOrUrl);
      handleCardChange(index, field, objectUrl);
      setImagePicker(null);
    } catch (error) {
      toast.error(error.message || "Không tải được ảnh.");
    }
  };

  const handleImport = (importedCards) => {
    const mapped = importedCards.map((card) => ({
      ...createEmptyCard(),
      term: card.term,
      definitions: card.definitions,
    }));

    setCards((prev) => {
      const kept = prev.filter(hasCardContent);
      const next = [...kept, ...mapped];
      return next.length > 0 ? next : [createEmptyCard()];
    });
    setImportOpen(false);
    toast.success(`Đã nhập ${mapped.length} thẻ`);
  };

  const insertCardAt = (index) => {
    setCards((prev) => {
      const next = [...prev];
      next.splice(index, 0, createEmptyCard(true));
      return next;
    });
  };

  const handleCardAnimationEnd = (card) => {
    if (card.exiting) {
      finishRemove(card.localId);
      return;
    }
    if (card.entering) {
      setCards((prev) =>
        prev.map((item) =>
          item.localId === card.localId && item.entering
            ? { ...item, entering: false }
            : item
        )
      );
    }
  };

  const clearSuggestions = () => {
    if (termDebounceRef.current) clearTimeout(termDebounceRef.current);
    if (defDebounceRef.current) clearTimeout(defDebounceRef.current);
    termRequestIdRef.current += 1;
    defRequestIdRef.current += 1;
    setTermSuggestions([]);
    setDefSuggestions([]);
    setTermSuggestError("");
    setDefSuggestError("");
    setTermSuggestLoading(false);
    setDefSuggestLoading(false);
  };

  const moveCard = (fromIndex, toIndex) => {
    if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
    // Bảng chọn ảnh gắn theo vị trí, đổi chỗ thẻ thì đóng để ảnh không vào nhầm thẻ
    setImagePicker(null);
    setCards((prev) => {
      if (fromIndex >= prev.length || toIndex >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  };

  const fetchTermSuggestions = (index, query) => {
    if (termDebounceRef.current) clearTimeout(termDebounceRef.current);

    const q = String(query || "").trim();
    if (q.length < 1 || !source) {
      termRequestIdRef.current += 1;
      setTermSuggestions([]);
      setTermSuggestError("");
      setTermSuggestLoading(false);
      return;
    }

    setActiveSuggest({ index, field: "term" });
    setTermSuggestLoading(true);
    setTermSuggestError("");

    termDebounceRef.current = setTimeout(async () => {
      const requestId = ++termRequestIdRef.current;
      try {
        const { data } = await api.post(
          "/ai/suggest-term",
          { query: q, lang: source },
          { timeout: 20000 }
        );
        if (requestId !== termRequestIdRef.current) return;
        const suggestions = normalizeSuggestions(data);
        setTermSuggestions(suggestions);
        if (!suggestions.length) {
          setTermSuggestError(data?.message || "Không tìm thấy gợi ý thuật ngữ.");
        }
      } catch (err) {
        if (requestId !== termRequestIdRef.current) return;
        setTermSuggestions([]);
        const message = getApiErrorMessage(err);
        setTermSuggestError(message);
        console.error("[suggest-term]", message, err);
      } finally {
        if (requestId === termRequestIdRef.current) {
          setTermSuggestLoading(false);
        }
      }
    }, 280);
  };

  const fetchDefSuggestions = (index, termValue, column) => {
    if (defDebounceRef.current) clearTimeout(defDebounceRef.current);

    const term = String(termValue ?? cards[index]?.term ?? "").trim();
    const targetLang = targets[column];

    setActiveSuggest({ index, field: "definition", column });
    setDefSuggestError("");

    if (!term || !targetLang) {
      defRequestIdRef.current += 1;
      setDefSuggestions([]);
      setDefSuggestLoading(false);
      return;
    }

    setDefSuggestLoading(true);
    setDefSuggestions([]);

    defDebounceRef.current = setTimeout(async () => {
      const requestId = ++defRequestIdRef.current;
      const sourceLang = source || "auto";
      try {
        const { data } = await api.post(
          "/ai/suggest-def",
          { term, lang: targetLang, sourceLang },
          { timeout: 25000 }
        );
        if (requestId !== defRequestIdRef.current) return;
        const suggestions = normalizeSuggestions(data);
        setDefSuggestions(suggestions);
        if (!suggestions.length) {
          setDefSuggestError(
            data?.message || "Không tìm thấy gợi ý cho từ này. Thử lại hoặc nhập thủ công."
          );
        }
      } catch (err) {
        if (requestId !== defRequestIdRef.current) return;
        setDefSuggestions([]);
        const message = getApiErrorMessage(err);
        setDefSuggestError(message);
        console.error("[suggest-def]", message, err);
      } finally {
        if (requestId === defRequestIdRef.current) {
          setDefSuggestLoading(false);
        }
      }
    }, 200);
  };

  const [draftDialogOpen, setDraftDialogOpen] = useState(false);
  const [draftBusy, setDraftBusy] = useState(false);

  // Bản nháp chỉ dành cho trang tạo mới
  const draft = useFormDraft(isEdit ? null : "studyset", (data) => {
    setTitle(data.title || "");
    setDescription(data.description || "");
    // Bản nháp cũ chỉ có termLang / defLang và một định nghĩa
    resetLanguages({
      source: data.sourceLanguage ?? (data.termLang === "auto" ? "" : data.termLang),
      targets: data.targetLanguages ?? [data.defLang],
    });
    setVisibility(data.visibility || null);
    if (data.cards?.length) {
      setCards(
        data.cards.map((card) => ({
          ...createEmptyCard(),
          ...card,
          definitions: definitionsOf(card),
        }))
      );
    }
  });

  const hasContent =
    Boolean(title.trim() || description.trim()) ||
    cards.some((card) => !card.exiting && hasCardContent(card));

  const goBack = () => {
    // idx = 0 nghĩa là mở thẳng trang này, không có trang trước trong ứng dụng
    if (window.history.state?.idx > 0) {
      navigate(-1);
    } else {
      navigate(isEdit && studySetId ? `/set/${studySetId}` : "/flashcards");
    }
  };

  const handleBack = () => {
    if (isEdit) {
      goBack();
      return;
    }
    if (hasContent) {
      setDraftDialogOpen(true);
      return;
    }
    // Người dùng đã xóa hết nội dung vừa khôi phục: bản nháp cũ không còn ý nghĩa
    if (draft.restored) draft.clear().catch(() => {});
    goBack();
  };

  const discardDraft = async () => {
    try {
      await draft.clear();
      goBack();
    } catch {
      toast.error("Không xóa được bản nháp. Hãy thử lại.");
    }
  };

  const saveDraft = async () => {
    setDraftBusy(true);
    try {
      // Ảnh tải từ máy đang là blob: URL, mất sau khi tải lại trang nên phải đổi sang data URL
      const savedCards = await Promise.all(
        cards
          .filter((card) => !card.exiting)
          .map(async ({ term, definitions, image, termImage }) => ({
            term,
            definitions,
            image: await resolveImageForSave(image),
            termImage: await resolveImageForSave(termImage),
          }))
      );
      await draft.save({
        title,
        description,
        sourceLanguage: source,
        targetLanguages: targets,
        visibility,
        cards: savedCards,
      });
      toast.success("Đã lưu bản nháp.");
      goBack();
    } catch (err) {
      console.error(err);
      toast.error("Không lưu được bản nháp trong trình duyệt. Nội dung vẫn còn trên trang.");
      setDraftBusy(false);
    }
  };

  const resetForm = async () => {
    try {
      await draft.clear();
    } catch {
      toast.error("Không xóa được bản nháp. Hãy thử lại.");
      return;
    }
    clearSuggestions();
    setImagePicker(null);
    setActiveSuggest(null);
    setTitle("");
    setDescription("");
    resetLanguages(initialLanguages(null));
    setVisibility(null);
    setCards([createEmptyCard(), createEmptyCard()]);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (loading) return;
    if (!visibility) {
      toast.error("Hãy chọn quyền riêng tư trước khi tạo học phần.");
      setPrivacyOpen(true);
      return;
    }
    if (!isEdit && !source) {
      toast.error("Hãy chọn Ngôn ngữ nguồn.");
      return;
    }
    // Học phần cũ 1 cột được lưu mà không cần khai báo ngôn ngữ
    if ((!isEdit || targets.length > 1) && targets.some((code) => !code)) {
      toast.error("Hãy chọn đủ ngôn ngữ đích cho các cột định nghĩa.");
      return;
    }
    setLoading(true);

    try {
      const payloadCards = await Promise.all(
        cards
          .filter((card) => !card.exiting)
          .map(async ({ id, term, definitions, image, termImage }) => {
            const columns = targets.map((_, column) => definitions[column] || "");
            return {
              id: isEdit && id ? id : undefined,
              term,
              definition: columns[0],
              definitions: columns,
              image: (await resolveImageForSave(image)) || null,
              termImage: (await resolveImageForSave(termImage)) || null,
            };
          })
      );
      const payload = {
        title,
        description,
        sourceLanguage: source,
        targetLanguages: targets,
        visibility,
        cards: payloadCards,
      };
      // Máy chủ bản cũ trả học phần không có targetLanguages và chỉ lưu định nghĩa đầu
      const lostColumns = (data) =>
        targets.length > 1 && !Array.isArray(data?.studySet?.targetLanguages);

      if (isEdit) {
        if (!studySetId) {
          throw new Error("Thiếu mã học phần để cập nhật.");
        }
        const { data } = await api.put(`/studysets/${studySetId}`, payload);
        if (lostColumns(data)) {
          toast.error(OLD_SERVER_MESSAGE, { duration: 10000 });
          return;
        }
        toast.success("Đã lưu thay đổi học phần!");
        navigate(`/set/${studySetId}`);
        return;
      }

      const { data } = await api.post("/studysets", payload);
      if (lostColumns(data)) {
        // Xóa bản thiếu cột vừa tạo để bấm lưu lại không bị trùng; nội dung vẫn trên trang
        await api.delete(`/studysets/${data?.studySet?.id}`).catch(() => {});
        toast.error(OLD_SERVER_MESSAGE, { duration: 10000 });
        return;
      }
      toast.success("Tạo học phần thành công!");
      await draft
        .clear()
        .catch(() => toast.error("Học phần đã tạo nhưng chưa xóa được bản nháp cũ."));
      const createdId = data?.studySet?.id;
      navigate(createdId ? `/set/${createdId}` : "/flashcards");
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const privacyButton = (
    <button
      type="button"
      onClick={() => setPrivacyOpen(true)}
      className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
    >
      <Lock className="h-4 w-4" />
      {visibility ? visibilityLabel(visibility) : "Quyền riêng tư"}
    </button>
  );

  if (!draft.ready) {
    return <p className="px-8 py-12 text-center text-sm text-gray-500">Đang tải...</p>;
  }

  return (
    <div className="relative z-0 min-h-[calc(100vh-4rem)] bg-gg-bg px-8 py-8 text-gg-text">
      {importOpen ? (
        <div className="mx-auto max-w-5xl">
          <ImportCardsModal
            onClose={() => setImportOpen(false)}
            onImport={handleImport}
            sourceLanguage={source}
            targetLanguages={targets}
          />
        </div>
      ) : (
      <form
        onSubmit={handleSubmit}
        autoComplete="off"
        className="mx-auto max-w-4xl"
      >
        <button
          type="button"
          onClick={handleBack}
          className="mb-4 inline-flex items-center gap-2 text-sm font-bold text-slate-700 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại
        </button>

        {draft.restored ? <DraftNotice onClear={resetForm} /> : null}

        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900">
              {isEdit ? "Chỉnh sửa học phần" : "Tạo học phần mới"}
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              {isEdit
                ? "Cập nhật tiêu đề, mô tả và danh sách thẻ của bạn"
                : "Thêm tiêu đề và các thẻ thuật ngữ cho học phần của bạn"}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-purple-200 bg-white px-5 py-3 text-sm font-bold text-purple-700 shadow-sm transition hover:bg-purple-50"
            >
              <Import className="h-4 w-4" />
              Nhập
            </button>
            {privacyButton}
            <button
              type="submit"
              disabled={loading || !visibility}
              title={!visibility ? "Hãy chọn quyền riêng tư trước" : undefined}
              className="rounded-xl bg-purple-600 px-6 py-3 text-sm font-bold tracking-wide text-white uppercase shadow-md transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading
                ? isEdit
                  ? "Đang lưu..."
                  : "Đang tạo..."
                : isEdit
                  ? "LƯU THAY ĐỔI"
                  : "TẠO HỌC PHẦN"}
            </button>
          </div>
        </div>

        <section className="mb-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <input
            type="text"
            name="flashcard-set-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Nhập tiêu đề học phần..."
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            className="w-full border-0 border-b-2 border-gray-200 bg-transparent pb-3 text-2xl font-bold text-gray-900 outline-none placeholder:text-gray-400 focus:border-purple-600"
            required
          />
          <textarea
            name="flashcard-set-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Thêm mô tả (không bắt buộc)..."
            rows={2}
            autoComplete="off"
            className="mt-4 w-full resize-none rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-800 outline-none focus:border-purple-500 focus:bg-white focus:ring-2 focus:ring-purple-200"
          />
        </section>

        <SetLanguageSteps
          source={source}
          targets={targets}
          onSourceChange={setSource}
          onCountChange={setCount}
          onTargetChange={setTarget}
          hasHiddenDefinitions={cards.some((card) =>
            card.definitions.slice(targets.length).some((value) => value.trim())
          )}
        />

        <section className="space-y-3">
          {cards.map((card, index) => (
            <div
              key={card.localId}
              // Nâng thẻ đang gõ lên trên để danh sách gợi ý không bị thẻ bên dưới che
              className={`relative ${activeSuggest?.index === index ? "z-30" : ""} ${
                card.exiting
                  ? "flashcard-row-exit"
                  : card.entering
                    ? "flashcard-row-enter"
                    : ""
              }`}
              onAnimationEnd={() => handleCardAnimationEnd(card)}
            >
              {index > 0 && !card.exiting ? (
                <div className="group/insert pointer-events-none absolute -top-5 right-0 left-0 z-20 flex h-10 items-center justify-center">
                  <div className="absolute inset-x-8 top-1/2 h-px -translate-y-1/2 bg-transparent transition group-hover/insert:bg-purple-200" />
                  <button
                    type="button"
                    onClick={() => insertCardAt(index)}
                    title="Thêm thẻ"
                    aria-label="Thêm thẻ ở giữa"
                    className="pointer-events-auto relative flex h-8 w-8 items-center justify-center rounded-full bg-purple-600 text-white opacity-0 shadow-md transition group-hover/insert:scale-100 group-hover/insert:opacity-100 hover:bg-purple-700"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              ) : null}

              <article
                onDragOver={(event) => {
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                  if (dragOverIndex !== index) setDragOverIndex(index);
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  const from = Number(
                    event.dataTransfer.getData("text/plain") || dragIndexRef.current
                  );
                  if (!Number.isInteger(from)) return;
                  moveCard(from, index);
                  dragIndexRef.current = null;
                  setDragOverIndex(null);
                }}
                className={`relative z-0 overflow-visible rounded-2xl border bg-white p-5 shadow-sm transition ${
                  dragOverIndex === index && dragIndexRef.current !== index
                    ? "border-purple-400 ring-2 ring-purple-200"
                    : "border-gray-200"
                }`}
              >
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-sm font-bold text-gray-500">{index + 1}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      draggable
                      data-cursor="grab"
                      onDragStart={(event) => {
                        dragIndexRef.current = index;
                        setDragOverIndex(index);
                        event.dataTransfer.effectAllowed = "move";
                        event.dataTransfer.setData("text/plain", String(index));
                        const article = event.currentTarget.closest("article");
                        if (article) {
                          const rect = article.getBoundingClientRect();
                          event.dataTransfer.setDragImage(
                            article,
                            event.clientX - rect.left,
                            event.clientY - rect.top
                          );
                        }
                        event.currentTarget.classList.add("is-grabbing");
                      }}
                      onDragEnd={(event) => {
                        event.currentTarget.classList.remove("is-grabbing");
                        dragIndexRef.current = null;
                        setDragOverIndex(null);
                      }}
                      className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
                      aria-label="Kéo để sắp xếp thẻ"
                      title="Kéo để sắp xếp"
                    >
                      <GripVertical className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeCard(index)}
                      disabled={cards.filter((item) => !item.exiting).length <= 1}
                      className="rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-40"
                      aria-label="Xóa thẻ"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="relative">
                    <div className="flex items-start gap-3">
                      <CardImageField
                        image={card.termImage}
                        onChange={(value) => handleCardChange(index, "termImage", value)}
                        onOpenPicker={() => openImagePicker(index, "termImage")}
                        active={
                          imagePicker?.index === index &&
                          imagePicker?.field === "termImage"
                        }
                      />
                      <div className="relative min-w-0 flex-1">
                        <input
                          type="text"
                          name={`flashcard-term-${card.localId}`}
                          value={card.term}
                          onChange={(e) => {
                            handleCardChange(index, "term", e.target.value);
                            fetchTermSuggestions(index, e.target.value);
                          }}
                          onFocus={() => {
                            setActiveSuggest({ index, field: "term" });
                            if (card.term.trim()) {
                              fetchTermSuggestions(index, card.term);
                            } else {
                              clearSuggestions();
                            }
                          }}
                          onBlur={() => {
                            setTimeout(() => {
                              setActiveSuggest((prev) =>
                                prev?.index === index && prev?.field === "term"
                                  ? null
                                  : prev
                              );
                            }, 150);
                          }}
                          placeholder="Thuật ngữ"
                          aria-label={`Thuật ngữ thẻ ${index + 1}`}
                          className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-gray-900 outline-none transition focus:border-purple-500 focus:bg-white focus:ring-2 focus:ring-purple-200"
                          required
                          autoComplete="off"
                          autoCorrect="off"
                          autoCapitalize="off"
                          spellCheck={false}
                          data-lpignore="true"
                          data-1p-ignore="true"
                        />
                        <p className="mt-1.5 text-xs font-medium tracking-wide text-gray-400 uppercase">
                          {source ? `Thuật ngữ · ${languageName(source)}` : "Thuật ngữ"}
                        </p>
                        {activeSuggest?.index === index &&
                        activeSuggest?.field === "term" &&
                        card.term.trim() ? (
                          <SuggestionList
                            items={termSuggestions}
                            loading={termSuggestLoading}
                            errorText={termSuggestError}
                            highlightQuery={card.term}
                            emptyText={
                              source ? undefined : "Chọn Ngôn ngữ nguồn ở trên để nhận gợi ý"
                            }
                            onPick={(value) => {
                              handleCardChange(index, "term", value);
                              setTermSuggestions([]);
                              setTermSuggestError("");
                              setActiveSuggest(null);
                            }}
                          />
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div className="relative">
                    <div className="flex items-start gap-3">
                      <div className="min-w-0 flex-1 space-y-3">
                        {targets.map((code, column) => {
                          const label = definitionLabel(code, column, targets.length);
                          const open =
                            activeSuggest?.index === index &&
                            activeSuggest?.field === "definition" &&
                            activeSuggest?.column === column;
                          return (
                            <div key={column} className="relative">
                              <input
                                type="text"
                                name={`flashcard-definition-${card.localId}-${column}`}
                                value={card.definitions[column] || ""}
                                onChange={(e) =>
                                  handleDefinitionChange(index, column, e.target.value)
                                }
                                onFocus={() => {
                                  clearSuggestions();
                                  setActiveSuggest({ index, field: "definition", column });
                                  if (card.term.trim()) {
                                    fetchDefSuggestions(index, card.term, column);
                                  }
                                }}
                                onBlur={() => {
                                  setTimeout(() => {
                                    setActiveSuggest((prev) =>
                                      prev?.index === index &&
                                      prev?.field === "definition" &&
                                      prev?.column === column
                                        ? null
                                        : prev
                                    );
                                  }, 150);
                                }}
                                placeholder={
                                  targets.length > 1 && code
                                    ? `Định nghĩa (${languageName(code)})`
                                    : "Định nghĩa"
                                }
                                aria-label={`${label} thẻ ${index + 1}`}
                                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-gray-900 outline-none transition focus:border-purple-500 focus:bg-white focus:ring-2 focus:ring-purple-200"
                                required
                                autoComplete="off"
                                autoCorrect="off"
                                autoCapitalize="off"
                                spellCheck={false}
                                data-lpignore="true"
                                data-1p-ignore="true"
                              />
                              <p className="mt-1.5 text-xs font-medium tracking-wide text-gray-400 uppercase">
                                {label}
                              </p>
                              {open && card.term.trim() ? (
                                <SuggestionList
                                  inline={targets.length > 1}
                                  items={defSuggestions}
                                  loading={defSuggestLoading}
                                  errorText={defSuggestError}
                                  onPick={(value) => {
                                    handleDefinitionChange(index, column, value);
                                    setDefSuggestions([]);
                                    setDefSuggestError("");
                                    setActiveSuggest(null);
                                  }}
                                  emptyText={
                                    code ? undefined : "Chọn ngôn ngữ cho cột này ở trên để nhận gợi ý"
                                  }
                                />
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                      <CardImageField
                        image={card.image}
                        onChange={(value) => handleCardChange(index, "image", value)}
                        onOpenPicker={() => openImagePicker(index, "image")}
                        active={
                          imagePicker?.index === index && imagePicker?.field === "image"
                        }
                      />
                    </div>
                  </div>
                </div>

                {imagePicker?.index === index ? (
                  <ImageSuggestPanel
                    initialQuery={
                      imagePicker.field === "termImage"
                        ? card.term
                        : card.term || card.definitions[0] || ""
                    }
                    onSelect={(url) => applyPickedImage(url)}
                    onUploadFile={(file) => applyPickedImage(file)}
                    onClose={() => setImagePicker(null)}
                  />
                ) : null}
              </article>
            </div>
          ))}
        </section>

        <div className="mt-6 flex flex-col items-stretch gap-4 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={addCard}
            className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-purple-300 bg-white px-5 py-3 text-sm font-bold text-purple-700 transition hover:border-purple-500 hover:bg-purple-50"
          >
            <Plus className="h-4 w-4" />
            Thêm thẻ
          </button>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {privacyButton}
            <button
              type="submit"
              disabled={loading || !visibility}
              title={!visibility ? "Hãy chọn quyền riêng tư trước" : undefined}
              className="rounded-xl bg-purple-600 px-8 py-4 text-base font-bold tracking-wide text-white uppercase shadow-lg transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading
                ? isEdit
                  ? "Đang lưu..."
                  : "Đang tạo..."
                : isEdit
                  ? "LƯU THAY ĐỔI"
                  : "Tạo học phần"}
            </button>
          </div>
        </div>
        {!visibility ? (
          <p className="mt-3 text-right text-xs font-semibold text-amber-600">
            Chọn quyền riêng tư trước khi tạo học phần. Hệ thống không tự gán Công khai hay Riêng tư.
          </p>
        ) : null}
      </form>
      )}
      <VisibilityModal
        open={privacyOpen}
        value={visibility}
        options={STUDY_SET_VISIBILITY_OPTIONS}
        description={
          isEdit
            ? "Chọn ai được xem học phần này. Thay đổi có hiệu lực khi bạn lưu."
            : "Chọn rõ trước khi tạo học phần. Hệ thống không tự gán Công khai hay Riêng tư giúp bạn."
        }
        onClose={closePrivacy}
        onConfirm={setVisibility}
        shareUrl={isEdit && studySetId ? `${window.location.origin}/set/${studySetId}` : ""}
        noLinkMessage="Liên kết đầy đủ sẽ có sau khi bạn tạo học phần."
      />
      <DraftDialog
        open={draftDialogOpen}
        subject="học phần"
        busy={draftBusy}
        onClose={() => setDraftDialogOpen(false)}
        onDiscard={discardDraft}
        onSave={saveDraft}
      />
    </div>
  );
}

export default StudySetEditor;
