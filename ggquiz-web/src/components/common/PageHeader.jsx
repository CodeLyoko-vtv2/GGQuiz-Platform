/**
 * Đầu trang của bốn kho tri thức: tiêu đề, một đoạn mô tả và các nút bên phải.
 * Dùng chung để cỡ chữ, màu và khoảng cách của các trang luôn như nhau.
 */
function PageHeader({ title, description, children }) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-3xl font-bold tracking-tight text-gg-text sm:text-4xl">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-pretty text-gg-muted sm:text-base">{description}</p>
      </div>
      {children ? <div className="flex shrink-0 flex-wrap items-stretch gap-2">{children}</div> : null}
    </header>
  );
}

export default PageHeader;
