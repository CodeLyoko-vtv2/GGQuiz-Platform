/**
 * Chia đề thi thành trang theo "Phần thi": mỗi phần (tiêu đề, đề bài chung / đoạn văn / file nghe và mọi câu
 * của phần đó) là một trang. Hàm thuần túy, nhận các nhóm đề bài của groupExamQuestions (utils/examFormats.js).
 * Câu cũ không có thông tin phần thi thì cả đề là một trang.
 */

function pageKeyOf(group) {
  const meta = group.items[0]?.question?.meta || {};
  if (meta.sectionId) return `id:${meta.sectionId}`;
  return `title:${String(group.sectionTitle || meta.sectionTitle || "").trim()}`;
}

/**
 * @param {{ sectionTitle?: string, items: { question: object, index: number }[] }[]} groups
 * @returns {{ pages: { key, title, groups, indexes: number[] }[], pageOf: number[] }}
 *   `pageOf[i]` = trang chứa câu thứ i (đếm từ 0).
 */
export function paginateGroups(groups) {
  const pages = [];
  const pageOf = [];
  (groups || []).forEach((group) => {
    if (!group.items?.length) return;
    const key = pageKeyOf(group);
    let page = pages[pages.length - 1];
    if (!page || page.key !== key) {
      page = { key, title: String(group.sectionTitle || "").trim(), groups: [], indexes: [] };
      pages.push(page);
    }
    page.groups.push(group);
    group.items.forEach(({ index }) => {
      page.indexes.push(index);
      pageOf[index] = pages.length - 1;
    });
  });
  return { pages, pageOf };
}

/**
 * Các câu chưa trả lời, nhóm theo trang ("Phần thi"), theo thứ tự trong đề; trang đã làm đủ thì bỏ qua.
 * @param {{ key: string, title: string, indexes: number[] }[]} pages  kết quả `paginateGroups(...).pages`
 * @param {(index: number) => boolean} isAnswered  câu thứ `index` (đếm từ 0) đã có trả lời chưa
 * @returns {{ pageIndex: number, key: string, title: string, indexes: number[] }[]}
 */
export function unansweredByPage(pages, isAnswered) {
  return (pages || [])
    .map((page, pageIndex) => ({
      pageIndex,
      key: page.key,
      title: page.title,
      indexes: page.indexes.filter((index) => !isAnswered(index)),
    }))
    .filter((entry) => entry.indexes.length > 0);
}
