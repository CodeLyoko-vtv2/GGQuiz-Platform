/** Hàng công cụ của trang danh sách: các ô chọn bên trái, ô tìm kiếm bên phải, hẹp thì xuống dòng. */
function ListToolbar({ children, search, className = "" }) {
  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 ${className}`}>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
      {search}
    </div>
  );
}

export default ListToolbar;
