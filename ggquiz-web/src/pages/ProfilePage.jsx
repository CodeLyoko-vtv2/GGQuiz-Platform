import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import {
  BookOpen,
  ChevronRight,
  CircleHelp,
  ClipboardList,
  Clock,
  Folder,
  Layers,
  Lock,
  Plus,
  RefreshCw,
  Search,
  SearchX,
  UserX,
  X,
} from "lucide-react";
import api, { isTokenValid } from "../api/client";
import AvatarMark from "../components/profile/AvatarMark";
import UserIdentityBadge from "../components/profile/UserIdentityBadge";
import VisibilityBadge from "../components/VisibilityBadge";
import { useUserSettings } from "../context/UserSettingsContext";
import { displayNameOf } from "../domain/username";

/**
 * Trang hồ sơ người dùng (/u/:username): dùng chung cho hồ sơ của chính mình và của người khác.
 * /users/u/:username trả hồ sơ kèm học phần và đề thi; thư mục tải khi mở tab.
 * /user/:id (liên kết cũ) chuyển sang địa chỉ theo username.
 */

const TABS = [
  {
    key: "sets",
    label: "Thẻ ghi nhớ",
    path: "studysets",
    field: "studySets",
    placeholder: "Tìm thẻ ghi nhớ",
    icon: Layers,
    empty: {
      own: "Bạn chưa tạo thẻ ghi nhớ nào",
      other: "Người dùng này chưa chia sẻ thẻ ghi nhớ công khai nào",
      action: { to: "/create-set", label: "Tạo học phần" },
    },
  },
  {
    key: "exams",
    label: "Đề thi",
    path: "exams",
    field: "exams",
    placeholder: "Tìm đề thi",
    icon: ClipboardList,
    empty: {
      own: "Bạn chưa tạo đề thi nào",
      other: "Người dùng này chưa chia sẻ đề thi công khai nào",
      action: { to: "/exams/create", label: "Tạo đề thi" },
    },
  },
  {
    key: "folders",
    label: "Thư viện",
    path: "folders",
    field: "folders",
    placeholder: "Tìm thư mục",
    icon: Folder,
    empty: {
      own: "Bạn chưa tạo thư mục nào",
      other: "Người dùng này chưa chia sẻ thư mục công khai nào",
      action: { to: "/library?create=1", label: "Tạo thư mục" },
    },
  },
];

/** Bỏ dấu + chữ thường để gõ "tieng han" vẫn tìm ra "Tiếng Hàn". */
function fold(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

function searchHaystack(item) {
  return fold([item.title, item.description, item.subject, item.grade].filter(Boolean).join(" "));
}

function formatDate(value) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("vi-VN");
}

function loadErrorMessage(error) {
  const message = error?.response?.data?.message;
  if (typeof message === "string" && message) return message;
  // Có phản hồi nhưng không phải JSON của API (vd. máy chủ chưa cập nhật) khác với mất kết nối hẳn
  return error?.response
    ? "Máy chủ chưa phản hồi đúng yêu cầu. Vui lòng thử lại sau."
    : "Không thể kết nối máy chủ. Vui lòng kiểm tra mạng và thử lại.";
}

function Meta({ icon: Icon, children }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <Icon className="h-3.5 w-3.5 text-gg-accent" />
      {children}
    </span>
  );
}

function IconThumb({ icon: Icon }) {
  return (
    <span className="gg-cut-sm flex h-11 w-11 shrink-0 items-center justify-center bg-gg-accent/15 text-gg-accent">
      <Icon className="h-5 w-5" />
    </span>
  );
}

function ProfileRow({ to, thumb, title, description, meta, badge }) {
  return (
    <Link to={to} className="gg-card group flex items-center gap-4 px-4 py-3.5 sm:px-5">
      {thumb}
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="min-w-0 truncate text-base font-bold text-gg-text transition-colors group-hover:text-gg-accent">
            {title}
          </span>
          {badge}
        </span>
        {description ? (
          <span className="mt-0.5 line-clamp-1 block text-sm text-gg-muted">{description}</span>
        ) : null}
        <span className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-gg-muted">
          {meta}
        </span>
      </span>
      <ChevronRight className="h-5 w-5 shrink-0 text-gg-muted transition group-hover:translate-x-0.5 group-hover:text-gg-accent" />
    </Link>
  );
}

function StudySetRow({ item }) {
  const created = formatDate(item.createdAt);
  return (
    <ProfileRow
      to={`/set/${item.id}`}
      thumb={<IconThumb icon={Layers} />}
      title={item.title}
      description={item.description}
      badge={<VisibilityBadge visibility={item.visibility} />}
      meta={
        <>
          <Meta icon={BookOpen}>{item.cardCount} thuật ngữ</Meta>
          {created ? <span>Tạo ngày {created}</span> : null}
        </>
      }
    />
  );
}

function ExamRow({ item, loggedIn }) {
  // Trang đề thi yêu cầu đăng nhập: khách được đưa qua đăng nhập rồi quay lại đúng đề này
  const target = `/exams/${item.id}`;
  return (
    <ProfileRow
      to={loggedIn ? target : `/login?next=${encodeURIComponent(target)}`}
      thumb={<IconThumb icon={ClipboardList} />}
      title={item.title}
      description={item.description}
      badge={<VisibilityBadge visibility={item.visibility} />}
      meta={
        <>
          {item.grade ? <Meta icon={BookOpen}>{item.grade}</Meta> : null}
          <Meta icon={Clock}>{item.durationMinutes} phút</Meta>
          <Meta icon={CircleHelp}>{item.questionCount || 0} câu</Meta>
        </>
      }
    />
  );
}

function FolderRow({ item }) {
  const updated = formatDate(item.updatedAt);
  return (
    <ProfileRow
      to={`/folder/${item.id}`}
      thumb={<IconThumb icon={Folder} />}
      title={item.title}
      badge={<VisibilityBadge visibility={item.visibility} />}
      meta={
        <>
          <Meta icon={Layers}>{item.itemCount} tài liệu</Meta>
          {updated ? <span>Cập nhật {updated}</span> : null}
        </>
      }
    />
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-3" aria-hidden="true">
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={index} className="h-[78px] animate-pulse border border-gg-border bg-gg-panel" />
      ))}
    </div>
  );
}

function Notice({ icon: Icon, title, children, action }) {
  return (
    <div className="flex flex-col items-center border border-dashed border-gg-border bg-gg-panel/60 px-6 py-14 text-center">
      <Icon className="h-10 w-10 text-gg-accent" />
      <p className="mt-3 text-lg font-bold text-gg-text">{title}</p>
      {children ? <p className="mt-1 max-w-md text-sm text-gg-muted">{children}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

function ProfileHeader({ person, isOwner }) {
  const { openModal } = useUserSettings();
  return (
    <header className="flex items-center gap-5 pb-8 sm:gap-6">
      <AvatarMark user={person} size="xl" className="shrink-0 sm:h-28 sm:w-28 sm:text-4xl" />
      <div className="min-w-0">
        <UserIdentityBadge user={person} size="lg" copyable as="h1" />
        {isOwner ? (
          <button
            type="button"
            onClick={() => openModal("settings")}
            className="mt-2 text-sm font-semibold text-gg-accent hover:underline"
          >
            Chỉnh sửa hồ sơ
          </button>
        ) : null}
      </div>
    </header>
  );
}

const readyList = (items) => ({
  status: "ready",
  items: (items || []).map((item) => ({ ...item, hay: searchHaystack(item) })),
  message: "",
});

function ProfileView({ username }) {
  const { user: me, openModal } = useUserSettings();
  const navigate = useNavigate();
  const loggedIn = isTokenValid();

  const [profile, setProfile] = useState(null);
  const [loadState, setLoadState] = useState("loading"); // loading | ready | notfound | error
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [tab, setTab] = useState("sets");
  const [query, setQuery] = useState("");
  // Mỗi tab tải một lần khi mở lần đầu: { status: loading | ready | error, items, message }
  const [lists, setLists] = useState({});
  const requestedTabs = useRef(new Set());
  const tabRefs = useRef({});

  useEffect(() => {
    let cancelled = false;
    api
      .get(`/users/u/${encodeURIComponent(username)}`, { skipAuthHandler: true })
      .then(({ data }) => {
        if (cancelled) return;
        setProfile(data.user);
        // Học phần và đề thi đã có sẵn trong phản hồi nên tab không phải tải lại
        requestedTabs.current.add("sets").add("exams");
        setLists((prev) => ({
          ...prev,
          sets: readyList(data.studySets),
          exams: readyList(data.exams),
        }));
        setLoadState("ready");
      })
      .catch((err) => {
        if (cancelled) return;
        // 404 có thông điệp từ máy chủ = người dùng không tồn tại
        if (err.response?.status === 404 && err.response.data?.message) {
          setLoadState("notfound");
          return;
        }
        setLoadError(loadErrorMessage(err));
        setLoadState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [username, reloadKey]);

  const profileId = profile?.id;

  // Vừa đổi username trong phần Cài đặt khi đang đứng ở hồ sơ của mình: chuyển sang địa chỉ mới
  const myUsername = useRef(me?.username);
  useEffect(() => {
    const previous = myUsername.current;
    myUsername.current = me?.username;
    if (previous && me?.username && previous !== me.username && profile?.username === previous) {
      navigate(`/u/${me.username}`, { replace: true });
    }
  }, [me?.username, profile?.username, navigate]);

  const retryProfile = () => {
    setLoadState("loading");
    setReloadKey((value) => value + 1);
  };

  const isOwner = Boolean(profile?.isOwner);
  const canSeeContent = loadState === "ready" && (isOwner || profile?.profilePublic !== false);

  const loadTab = useCallback(
    async (key) => {
      const def = TABS.find((item) => item.key === key);
      if (!def) return;
      setLists((prev) => ({ ...prev, [key]: { status: "loading", items: [], message: "" } }));
      try {
        const { data } = await api.get(`/users/${profileId}/${def.path}`, { skipAuthHandler: true });
        setLists((prev) => ({ ...prev, [key]: readyList(data[def.field]) }));
      } catch (err) {
        setLists((prev) => ({
          ...prev,
          [key]: { status: "error", items: [], message: loadErrorMessage(err) },
        }));
      }
    },
    [profileId]
  );

  // Chỉ tải danh sách của tab đang mở, và chỉ một lần cho mỗi tab
  useEffect(() => {
    if (!canSeeContent || requestedTabs.current.has(tab)) return;
    requestedTabs.current.add(tab);
    loadTab(tab);
  }, [canSeeContent, tab, loadTab]);

  const retryTab = () => {
    requestedTabs.current.add(tab);
    loadTab(tab);
  };

  const selectTab = (key) => {
    if (key === tab) return;
    setTab(key);
    setQuery("");
  };

  const onTabKeyDown = (event) => {
    const index = TABS.findIndex((item) => item.key === tab);
    let next = -1;
    if (event.key === "ArrowRight") next = (index + 1) % TABS.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = TABS.length - 1;
    if (next < 0) return;
    event.preventDefault();
    selectTab(TABS[next].key);
    tabRefs.current[TABS[next].key]?.focus();
  };

  const activeTab = TABS.find((item) => item.key === tab) || TABS[0];
  const current = lists[tab];
  const items = current?.items;

  const visibleItems = useMemo(() => {
    if (!items) return [];
    const tokens = fold(query).split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return items;
    return items.filter((item) => tokens.every((token) => item.hay.includes(token)));
  }, [items, query]);

  const hasQuery = query.trim().length > 0;

  if (loadState === "loading") {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-gg-bg px-4 py-8 text-gg-text sm:px-8">
        <div className="mx-auto max-w-5xl">
          <div className="flex items-center gap-5 pb-8 sm:gap-6" aria-busy="true">
            <div className="h-24 w-24 shrink-0 animate-pulse rounded-full border border-gg-border bg-gg-panel sm:h-28 sm:w-28" />
            <div className="h-9 w-56 animate-pulse border border-gg-border bg-gg-panel" />
          </div>
          <ListSkeleton />
        </div>
      </div>
    );
  }

  if (loadState === "notfound" || loadState === "error") {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-gg-bg px-4 py-8 text-gg-text sm:px-8">
        <div className="mx-auto max-w-3xl pt-8">
          {loadState === "notfound" ? (
            <Notice
              icon={UserX}
              title="Không tìm thấy người dùng"
              action={
                <Link to="/" className="gg-btn-primary px-5 py-2.5 text-sm">
                  Về trang chủ
                </Link>
              }
            >
              Hồ sơ này không tồn tại hoặc không còn khả dụng.
            </Notice>
          ) : (
            <Notice
              icon={RefreshCw}
              title="Không thể tải hồ sơ"
              action={
                <button type="button" onClick={retryProfile} className="gg-btn-primary px-5 py-2.5 text-sm">
                  Thử lại
                </button>
              }
            >
              {loadError}
            </Notice>
          )}
        </div>
      </div>
    );
  }

  // Hồ sơ của chính mình luôn phản ánh ngay thay đổi tên/ảnh từ phần Cài đặt
  const person =
    isOwner && me
      ? {
          ...profile,
          displayName: displayNameOf(me, profile.displayName),
          username: me.username || profile.username,
          avatar: me.avatar ?? profile.avatar,
        }
      : profile;

  const renderList = () => {
    if (!current || current.status === "loading") return <ListSkeleton />;

    if (current.status === "error") {
      return (
        <Notice
          icon={RefreshCw}
          title="Không thể tải danh sách"
          action={
            <button type="button" onClick={retryTab} className="gg-btn px-5 py-2.5 text-sm">
              Thử lại
            </button>
          }
        >
          {current.message}
        </Notice>
      );
    }

    if (current.items.length === 0) {
      const { empty } = activeTab;
      return (
        <Notice
          icon={activeTab.icon}
          title={isOwner ? empty.own : empty.other}
          action={
            isOwner ? (
              <Link to={empty.action.to} className="gg-btn-primary px-5 py-2.5 text-sm">
                <Plus className="h-4 w-4" />
                {empty.action.label}
              </Link>
            ) : null
          }
        />
      );
    }

    if (visibleItems.length === 0) {
      return (
        <Notice
          icon={SearchX}
          title="Không tìm thấy kết quả"
          action={
            <button type="button" onClick={() => setQuery("")} className="gg-btn px-5 py-2.5 text-sm">
              Xóa tìm kiếm
            </button>
          }
        >
          Không có mục nào khớp với “{query.trim()}”. Thử từ khóa khác nhé.
        </Notice>
      );
    }

    return (
      <div className="space-y-3">
        {visibleItems.map((item) => {
          if (tab === "sets") return <StudySetRow key={item.id} item={item} />;
          if (tab === "exams") return <ExamRow key={item.id} item={item} loggedIn={loggedIn} />;
          return <FolderRow key={item.id} item={item} />;
        })}
      </div>
    );
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gg-bg px-4 py-8 text-gg-text sm:px-8">
      <div className="mx-auto max-w-5xl">
        <ProfileHeader person={person} isOwner={isOwner} />

        {!canSeeContent ? (
          <Notice icon={Lock} title="Hồ sơ này ở chế độ riêng tư">
            {person.displayName} đã chọn không chia sẻ nội dung của mình với người khác.
          </Notice>
        ) : (
          <>
            {isOwner && profile.profilePublic === false ? (
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border border-gg-border bg-gg-panel px-4 py-3 text-sm text-gg-muted">
                <span className="inline-flex items-center gap-2">
                  <Lock className="h-4 w-4 shrink-0 text-gg-accent" />
                  Hồ sơ của bạn đang ở chế độ riêng tư — chỉ bạn xem được nội dung bên dưới.
                </span>
                <button
                  type="button"
                  onClick={() => openModal("privacy")}
                  className="font-bold text-gg-accent hover:underline"
                >
                  Đổi quyền riêng tư
                </button>
              </div>
            ) : null}

            <div
              role="tablist"
              aria-label="Nội dung đã tạo"
              onKeyDown={onTabKeyDown}
              // Đường kẻ vẽ bằng bóng trong: vạch của tab đang chọn vẫn đè lên khi hàng tab cuộn ngang
              className="flex gap-1 overflow-x-auto shadow-[inset_0_-1px_0_var(--gg-border)]"
            >
              {TABS.map((item) => {
                const active = item.key === tab;
                return (
                  <button
                    key={item.key}
                    ref={(node) => {
                      tabRefs.current[item.key] = node;
                    }}
                    type="button"
                    role="tab"
                    id={`profile-tab-${item.key}`}
                    aria-selected={active}
                    aria-controls="profile-panel"
                    tabIndex={active ? 0 : -1}
                    onClick={() => selectTab(item.key)}
                    className={`shrink-0 border-b-2 px-3 py-3 sm:px-4 text-sm font-bold whitespace-nowrap transition-colors ${
                      active
                        ? "border-gg-accent text-gg-text"
                        : "border-transparent text-gg-muted hover:text-gg-text"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div
              id="profile-panel"
              role="tabpanel"
              aria-labelledby={`profile-tab-${tab}`}
              className="pt-5"
            >
              <div className="flex items-center gap-4">
                <div role="search" className="relative w-full min-w-0 sm:max-w-md">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-gg-muted" />
                  <input
                    type="text"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") setQuery("");
                    }}
                    placeholder={activeTab.placeholder}
                    aria-label={activeTab.placeholder}
                    autoComplete="off"
                    enterKeyHint="search"
                    className="h-11 w-full border border-gg-border pr-10 pl-10 text-sm outline-none transition-colors placeholder:text-gg-muted focus:border-gg-accent"
                  />
                  {hasQuery ? (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      aria-label="Xóa từ khóa"
                      title="Xóa từ khóa"
                      className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center text-gg-muted transition-colors hover:text-gg-text"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  ) : null}
                </div>
                {/* Số kết quả nằm cùng hàng với ô tìm kiếm nên không làm danh sách bị đẩy xuống */}
                <p aria-live="polite" className="shrink-0 text-xs font-medium text-gg-muted">
                  {hasQuery && current?.status === "ready" ? `${visibleItems.length} kết quả` : ""}
                </p>
              </div>

              <div className="mt-5">{renderList()}</div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/** Liên kết cũ /user/:id: tra username rồi chuyển hướng. */
function LegacyProfileRedirect({ userId }) {
  const [target, setTarget] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    api
      .get(`/users/${encodeURIComponent(userId)}`, { skipAuthHandler: true })
      .then(({ data }) => {
        if (!cancelled) setTarget(`/u/${data.user.username}`);
      })
      .catch((err) => {
        if (!cancelled) setError(loadErrorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (target) return <Navigate to={target} replace />;
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gg-bg px-4 py-8 text-gg-text sm:px-8">
      <div className="mx-auto max-w-3xl pt-8">
        {error ? <Notice icon={UserX} title={error} /> : <ListSkeleton />}
      </div>
    </div>
  );
}

function ProfilePage() {
  const { id, username } = useParams();
  if (!username) return <LegacyProfileRedirect key={id} userId={id} />;
  // key: đổi sang hồ sơ khác thì dựng lại, không giữ tab/từ khóa/dữ liệu của người trước
  return <ProfileView key={username} username={username} />;
}

export default ProfilePage;
