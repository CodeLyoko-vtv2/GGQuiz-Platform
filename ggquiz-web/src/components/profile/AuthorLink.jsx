import { Link } from "react-router-dom";
import AvatarMark from "./AvatarMark";

/**
 * Cụm tác giả kiểu Quizlet: avatar bên trái, bên phải có 2 dòng chữ —
 * "Tạo bởi" (nhỏ) ở trên, tên tác giả (đậm) ở dưới.
 * Cả cụm là một liên kết mở trang hồ sơ của tác giả (/user/:id).
 */
function AuthorLink({ author, className = "" }) {
  const name = String(author?.name || "").trim() || "Người dùng";
  const base = `inline-flex min-w-0 max-w-full items-center gap-3 ${className}`;

  const content = (
    <>
      <AvatarMark user={{ ...author, name }} />
      <span className="flex min-w-0 flex-col text-left leading-tight">
        <span className="text-xs font-medium text-gg-muted">Tạo bởi</span>
        <span className="truncate text-sm font-bold text-gg-text transition-colors group-hover:text-gg-accent">
          {name}
        </span>
      </span>
    </>
  );

  // Không có id (dữ liệu cũ) thì chỉ hiển thị, không thể bấm
  if (!author?.id) return <div className={base}>{content}</div>;

  return (
    <Link
      to={`/user/${author.id}`}
      title={`Xem hồ sơ của ${name}`}
      aria-label={`Tạo bởi ${name}. Xem hồ sơ`}
      className={`group ${base} outline-none focus-visible:ring-2 focus-visible:ring-gg-accent/60`}
    >
      {content}
    </Link>
  );
}

export default AuthorLink;
