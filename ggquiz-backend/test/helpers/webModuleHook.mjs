// Hook nạp module cho kiểm thử đồng bộ: web viết import không đuôi ".js" và gọi "../i18n"
// (Vite xử lý, Node thì không). Hook thêm đuôi còn thiếu và thay i18n bằng bản giả giữ nguyên câu gốc.
const I18N_STUB = "export const msg = (s) => s; export const t = (s, params = {}) => s.split('##')[0].replace(/\\{(\\w+)\\}/g, (m, k) => params[k] ?? m); export const intlLocale = () => 'vi'; export default {};";

export async function resolve(specifier, context, next) {
  if (/(^|\/)i18n(\/index(\.js)?)?$/.test(specifier)) {
    return { url: `data:text/javascript,${encodeURIComponent(I18N_STUB)}`, shortCircuit: true };
  }
  try {
    return await next(specifier, context);
  } catch (error) {
    if (error.code === "ERR_MODULE_NOT_FOUND" && !/\.\w+$/.test(specifier)) return next(`${specifier}.js`, context);
    throw error;
  }
}
