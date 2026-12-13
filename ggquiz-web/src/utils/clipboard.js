/**
 * Chép chữ vào khay nhớ tạm, trả về Promise<boolean>. Cách cũ (execCommand) chạy trước và đồng bộ
 * để vẫn chép được khi ngay sau đó mở tab mới, hoặc khi trang mở bằng http qua địa chỉ IP.
 */
export function copyText(text) {
  if (copyWithSelection(text)) return Promise.resolve(true);
  return navigator.clipboard?.writeText(text).then(() => true, () => false) ?? Promise.resolve(false);
}

function copyWithSelection(text) {
  const previous = document.activeElement;
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.cssText = "position:fixed;top:0;left:0;opacity:0;";
  document.body.append(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  area.remove();
  previous?.focus?.({ preventScroll: true });
  return ok;
}
