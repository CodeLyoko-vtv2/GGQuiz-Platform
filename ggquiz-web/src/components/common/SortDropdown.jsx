import LibraryFilterDropdown from "../LibraryFilterDropdown";
import { t } from "../../i18n";

/** Ô "Sắp xếp" cạnh ô "Hiển thị" (lựa chọn ở domain/listSort.js). */
function SortDropdown({ value, onChange, options }) {
  return <LibraryFilterDropdown value={value} onChange={onChange} options={options} prefix={t("Sắp xếp:")} />;
}

export default SortDropdown;
