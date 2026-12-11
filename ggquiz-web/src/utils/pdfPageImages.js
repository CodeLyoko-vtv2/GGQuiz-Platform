/**
 * Dựng trang PDF thành ảnh và giữ lại một số trang gần đây. Dùng ảnh thay cho canvas vì
 * thư viện lật sách nhân bản trang đang lật, mà canvas nhân bản thì trắng trơn.
 */
const KEEP = 30;

export function createPageImages(pdf, onImage) {
  const images = new Map(); // số trang -> { url, width }
  let wanted = [];
  let width = 0;
  let busy = false;
  let disposed = false;

  async function draw(pageNumber, targetWidth) {
    const page = await pdf.getPage(pageNumber);
    const scale = targetWidth / page.getViewport({ scale: 1 }).width;
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    await page.render({ canvas, viewport }).promise;
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
    canvas.width = 0; // trả bộ nhớ ngay
    canvas.height = 0;
    return blob ? URL.createObjectURL(blob) : "";
  }

  // Quá nhiều trang thì bỏ trang xa chỗ đang xem nhất
  function trim() {
    const centre = wanted[0] ?? 1;
    const spare = [...images.keys()]
      .filter((number) => !wanted.includes(number))
      .sort((a, b) => Math.abs(b - centre) - Math.abs(a - centre));
    for (const number of spare.slice(0, Math.max(0, images.size - KEEP))) {
      URL.revokeObjectURL(images.get(number).url);
      images.delete(number);
      onImage(number, "");
    }
  }

  async function work() {
    if (busy) return;
    busy = true;
    // `wanted` có thể đổi trong lúc đang vẽ: mỗi vòng chọn lại trang cần nhất
    while (!disposed) {
      const next = wanted.find((number) => images.get(number)?.width !== width);
      if (next === undefined) break;
      const targetWidth = width;
      let url = "";
      try {
        url = await draw(next, targetWidth);
      } catch {
        // Trang hỏng: để trắng, không vẽ đi vẽ lại
      }
      if (disposed) {
        URL.revokeObjectURL(url);
        break;
      }
      const previous = images.get(next);
      images.set(next, { url, width: targetWidth });
      onImage(next, url);
      // Chờ ảnh mới hiện xong rồi mới hủy ảnh cũ
      if (previous) setTimeout(() => URL.revokeObjectURL(previous.url), 1000);
      trim();
    }
    busy = false;
  }

  return {
    /** Vẽ các trang trong `pages` (ưu tiên theo thứ tự) với bề ngang `pixelWidth`. */
    request(pages, pixelWidth) {
      wanted = pages;
      width = pixelWidth;
      work();
    },
    urlOf: (number) => images.get(number)?.url || "",
    dispose() {
      disposed = true;
      images.forEach(({ url }) => URL.revokeObjectURL(url));
      images.clear();
    },
  };
}
