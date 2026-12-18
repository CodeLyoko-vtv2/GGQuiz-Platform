import { useEffect, useImperativeHandle, useRef } from "react";
import BookFlip from "../../utils/bookFlip";
import { needsLining, pageOfSheet, sheetOfPage } from "../../utils/bookSheets";
import { openPages } from "../../utils/lessonPageMatcher";
import { playPageFlip } from "../../utils/pageFlipSound";
import { createPageImages } from "../../utils/pdfPageImages";

const FLIP_TIME = 700;
// Các trang vẽ sẵn quanh trang trái đang mở, xếp theo thứ tự cần trước
const NEARBY = { spread: [0, 1, 2, 3, -2, -1, 4, 5], single: [0, 1, -1, 2, -2] };

function createPageElement(number) {
  const page = document.createElement("div");
  page.className = "gg-flip-page";
  const image = document.createElement("img");
  image.alt = `Trang ${number}`;
  image.draggable = false;
  page.append(image);
  return page;
}

// Mặt trong bìa sau: giấy trắng, không nội dung, không số trang
function createLiningElement() {
  const page = document.createElement("div");
  page.className = "gg-flip-page gg-flip-page--lining";
  page.setAttribute("aria-hidden", "true");
  return page;
}

function showImage(page, url) {
  const image = page?.querySelector("img");
  if (!image) return;
  if (url) image.src = url;
  else image.removeAttribute("src");
}

/**
 * Cuốn sách lật được. `page` là trang đang đọc (đếm từ 1): đổi từ bên ngoài thì sách lật tới đó,
 * người đọc tự lật thì `onPageChange` báo trang trái mới. `ref` có next() và prev().
 * Thư viện page-flip tự quản DOM bên trong khung, React không đụng vào.
 */
function FlipBook({ ref, pdf, page, pageWidth, pageHeight, spread, onPageChange }) {
  const hostRef = useRef(null);
  const bookRef = useRef(null);
  const imagesRef = useRef(null);
  const elementsRef = useRef([]);
  // Trang do chính cuốn sách vừa báo ra, đang chờ quay lại qua `page`
  const reportedRef = useRef([]);
  const silentRef = useRef(false);
  const latestRef = useRef({ page, onPageChange });

  useEffect(() => {
    latestRef.current = { page, onPageChange };
  });

  useImperativeHandle(
    ref,
    () => ({
      next: () => bookRef.current?.flipNext(),
      prev: () => bookRef.current?.flipPrev(),
    }),
    []
  );

  // Ảnh trang giữ theo tệp PDF, đổi khổ sách không phải vẽ lại từ đầu
  useEffect(() => {
    const images = createPageImages(pdf, (number, url) => showImage(elementsRef.current[number - 1], url));
    imagesRef.current = images;
    return () => images.dispose();
  }, [pdf]);

  // Mỗi khổ sách (cỡ trang, một hay hai trang) là một cuốn page-flip riêng
  useEffect(() => {
    const host = hostRef.current;
    const images = imagesRef.current;
    const total = pdf.numPages;
    const layout = { spread, numPages: total };
    const pixelWidth = Math.round(pageWidth * Math.min(window.devicePixelRatio || 1, 2));

    const root = document.createElement("div");
    root.style.width = `${pageWidth * (spread ? 2 : 1)}px`;
    root.style.height = `${pageHeight}px`;
    host.append(root);

    const elements = Array.from({ length: total }, (_, index) => {
      const element = createPageElement(index + 1);
      showImage(element, images.urlOf(index + 1));
      return element;
    });
    elementsRef.current = elements;
    reportedRef.current = [];
    const sheets = [...elements];
    if (needsLining(total, spread)) sheets.splice(total - 1, 0, createLiningElement());

    const book = new BookFlip(root, {
      width: pageWidth,
      height: pageHeight,
      startPage: sheetOfPage(Math.min(latestRef.current.page, total), total, spread),
      showCover: true,
      autoSize: false,
      flippingTime: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : FLIP_TIME,
      maxShadowOpacity: 0.5,
      // Chỉ bấm vào góc trang mới lật, tránh lật nhầm lúc đang đọc; kéo thì kéo đâu cũng được
      disableFlipByClick: true,
    });

    book.prepare = (left) => {
      const steps = spread ? NEARBY.spread : NEARBY.single;
      images.request(
        steps.map((step) => left + step).filter((number) => number >= 1 && number <= total),
        pixelWidth
      );
    };
    // Trong lúc dựng, thư viện báo "trang 1" trước khi mở đúng trang bắt đầu: không tính là người đọc lật
    let ready = false;
    book.on("flip", ({ data }) => {
      if (!ready || book.disposed) return;
      const left = pageOfSheet(data, total);
      book.prepare(left);
      const { page: current, onPageChange: report } = latestRef.current;
      if (silentRef.current || openPages(current, layout).includes(left)) return;
      reportedRef.current.push(left);
      report(left);
    });
    // CSS dời sách theo data-closed để bìa đang đóng nằm giữa vùng đọc
    const place = (step) => {
      host.dataset.closed = book.closedSide(step);
    };
    book.on("changeState", ({ data }) => {
      if (book.disposed) return;
      // Dời ngay khi bắt đầu lật, sách trượt cùng nhịp với trang giấy
      if (data === "flipping") {
        playPageFlip();
        place(book.flipStep());
      } else if (data === "read") place();
    });

    // Kéo tay rồi thả thì thư viện không báo "flipping": tự nghe lúc thả, khi trang đã qua gáy.
    // Bắt ở pha capture để chạy trước bộ nghe của thư viện.
    const release = () => {
      if (book.getState() !== "user_fold") return;
      if (book.getFlipController().getCalculation()?.getPosition().x > 0) return;
      playPageFlip();
      place(book.flipStep());
    };
    book.loadFromHTML(sheets);
    ready = true;
    book.prepare(openPages(pageOfSheet(book.getCurrentPageIndex(), total), layout)[0]);
    // Lúc mới dựng thì đặt thẳng vào chỗ, không trượt
    host.dataset.instant = "";
    place();
    host.getBoundingClientRect();
    delete host.dataset.instant;
    window.addEventListener("mouseup", release, true);
    window.addEventListener("touchend", release, true);
    bookRef.current = book;

    return () => {
      window.removeEventListener("mouseup", release, true);
      window.removeEventListener("touchend", release, true);
      bookRef.current = null;
      book.dispose();
    };
  }, [pdf, pageWidth, pageHeight, spread]);

  // Trang đổi từ bên ngoài (nút mục lục, ô nhập số trang...) thì lật tới
  useEffect(() => {
    const echo = reportedRef.current.indexOf(page);
    if (echo >= 0) {
      reportedRef.current.splice(0, echo + 1);
      return;
    }
    const book = bookRef.current;
    silentRef.current = true;
    book.settle();
    silentRef.current = false;

    const layout = { spread, numPages: pdf.numPages };
    const target = Math.min(page, pdf.numPages);
    if (openPages(pageOfSheet(book.getCurrentPageIndex(), pdf.numPages), layout).includes(target)) return;
    book.prepare(openPages(target, layout)[0]);
    book.goTo(sheetOfPage(target, pdf.numPages, spread));
  }, [page, pdf, spread]);

  // Khung luôn rộng đủ hai trang. Đang đóng thì bìa trước nằm nửa phải, bìa sau nửa trái,
  // và cả khung được dời (data-closed trong index.css) để bìa vào chính giữa
  return (
    <div
      ref={hostRef}
      className="gg-flipbook shrink-0"
      data-spread={spread ? "" : undefined}
      style={{ width: pageWidth * (spread ? 2 : 1), height: pageHeight }}
    />
  );
}

export default FlipBook;
