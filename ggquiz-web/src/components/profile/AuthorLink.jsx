import { Link } from "react-router-dom";
import { displayNameOf, profilePath } from "../../domain/username";
import AvatarMark from "./AvatarMark";
import { t } from "../../i18n";

/**
 * Cụm tác giả kiểu Quizlet: avatar bên trái, bên phải có 2 dòng chữ —
 * "Tạo bởi" (nhỏ) ở trên, tên tác giả (đậm) ở dưới.
 * Cả cụm là một liên kết mở trang hồ sơ của tác giả (/u/:username).
 */
function AuthorLink({ author, className = "" }) {
  const name = displayNameOf(author);
  const to = profilePath(author);
  const base = `inline-flex min-w-0 max-w-full items-center gap-3 ${className}`;

  const content = (
    <>
      <AvatarMark user={author} />
      <span className="flex min-w-0 flex-col text-left leading-tight">
        <span className="text-xs font-medium text-gg-muted">{t("Tạo bởi")}</span>
        <span className="truncate text-sm font-bold text-gg-text transition-colors group-hover:text-gg-accent">
          {name}
        </span>
      </span>
    </>
  );

  // Không có thông tin tác giả (dữ liệu cũ) thì chỉ hiển thị, không thể bấm
  if (!to) return <div className={base}>{content}</div>;

  return (
    <Link
      to={to}
      title={t("Xem hồ sơ của {name}", { name })}
      aria-label={t("Tạo bởi {name}. Xem hồ sơ", { name })}
      className={`group ${base} outline-none focus-visible:ring-2 focus-visible:ring-gg-accent/60`}
    >
      {content}
    </Link>
  );
}

export default AuthorLink;
