import { useEffect, useState } from "react";
import * as pdfjs from "pdfjs-dist";

// Worker đi cùng bản pdfjs đã cài, không tải từ máy chủ ngoài
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).toString();

const A4_RATIO = 210 / 297;
const OPENING = { pdf: null, ratio: A4_RATIO, error: false };

/** Mở tệp PDF. `ratio` là rộng / cao của trang đầu, dùng làm khổ chung cho cả cuốn. */
export default function usePdfDocument(url) {
  const [state, setState] = useState({ url: null, ...OPENING });

  useEffect(() => {
    let cancelled = false;
    const task = pdfjs.getDocument({ url });
    task.promise
      .then(async (pdf) => {
        const { width, height } = (await pdf.getPage(1)).getViewport({ scale: 1 });
        if (!cancelled) setState({ url, pdf, ratio: width / height, error: false });
      })
      .catch(() => {
        if (!cancelled) setState({ url, ...OPENING, error: true });
      });
    return () => {
      cancelled = true;
      task.destroy();
    };
  }, [url]);

  return state.url === url ? state : OPENING;
}
