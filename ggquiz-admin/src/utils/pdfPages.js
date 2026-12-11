/** Đếm số trang của tệp PDF vừa chọn. Thư viện PDF chỉ được tải khi cần. */
export async function countPdfPages(file) {
  const { pdfjs } = await import("react-pdf");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url
  ).toString();

  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const document = await task.promise;
    return document.numPages;
  } finally {
    task.destroy();
  }
}
