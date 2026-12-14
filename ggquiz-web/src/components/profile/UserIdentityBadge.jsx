import { Copy } from "lucide-react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import { displayNameOf, profilePath } from "../../domain/username";
import { t } from "../../i18n";
import AvatarMark from "./AvatarMark";

const SIZES = {
  sm: { name: "text-sm font-bold", handle: "text-xs" },
  md: { name: "text-base font-extrabold", handle: "text-xs" },
  lg: { name: "text-3xl leading-tight font-bold sm:text-4xl", handle: "mt-1 text-sm sm:text-base" },
};

async function copy(text, done) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(done);
  } catch {
    toast.error(t("Trình duyệt không cho sao chép. Hãy chọn và sao chép thủ công."));
  }
}

function CopyButton({ label, onClick, inverse }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`flex h-7 w-7 shrink-0 items-center justify-center border transition hover:border-gg-accent ${
        inverse ? "border-white/30 text-white/80 hover:text-white" : "border-gg-border text-gg-muted hover:text-gg-text"
      }`}
    >
      <Copy className="h-3.5 w-3.5" />
    </button>
  );
}

/**
 * Danh tính hai dòng: tên hiển thị ở trên, @username ngay bên dưới.
 * `inverse` dùng trên nền màu đậm; `copyable` thêm nút sao chép @username (liên kết hồ sơ nằm trong "Chia sẻ");
 * `avatar` thêm chân dung agent trong khung hạng ở bên trái.
 */
function UserIdentityBadge({ user, size = "sm", inverse = false, copyable = false, avatar = false, as: Name = "span" }) {
  const styles = SIZES[size] || SIZES.sm;
  const name = displayNameOf(user);
  const handle = user?.username ? `@${user.username}` : "";

  const lines = (
    <span className="flex min-w-0 flex-col text-left">
      <Name className={`min-w-0 [overflow-wrap:anywhere] ${styles.name} ${inverse ? "text-white" : "text-gg-text"}`}>
        {name}
      </Name>
      {handle ? (
        <span className="flex min-w-0 items-center gap-2">
          <span
            className={`min-w-0 font-medium [overflow-wrap:anywhere] ${styles.handle} ${
              inverse ? "text-white/80" : "text-gg-muted"
            }`}
          >
            {handle}
          </span>
          {copyable ? (
            <CopyButton
              inverse={inverse}
              label={t("Sao chép tên người dùng")}
              onClick={() => copy(handle, t("Đã sao chép {handle}", { handle }))}
            />
          ) : null}
        </span>
      ) : null}
    </span>
  );
  if (!avatar) return lines;
  return (
    <span className="flex min-w-0 items-center gap-3">
      <AvatarMark user={user} />
      {lines}
    </span>
  );
}

/**
 * Tên tác giả một dòng, bấm vào mở hồ sơ. `relative z-10` để nằm trên liên kết phủ cả thẻ
 * (không lồng thẻ <a> trong <a>).
 */
export function AuthorName({ user, fallback = t("Người dùng"), className = "" }) {
  const name = displayNameOf(user, fallback);
  const to = profilePath(user);
  if (!to) return <span className={className}>{name}</span>;
  return (
    <Link
      to={to}
      title={user.username ? `@${user.username}` : undefined}
      className={`relative z-10 hover:text-gg-accent hover:underline ${className}`}
    >
      {name}
    </Link>
  );
}

export default UserIdentityBadge;
