import { useState } from "react";
import { AutoComplete } from "antd";
import { matchesText } from "../../utils/textSearch";

/**
 * Ô combobox: bấm vào thì hiện cả danh sách gợi ý, gõ thì lọc (bỏ qua dấu), và vẫn nhận giá trị tự gõ
 * ngoài danh sách. Dùng được trong Form.Item như một ô nhập (value / onChange).
 * `options`: mảng chuỗi.
 */
export default function Combobox({ options = [], value, onChange, placeholder, maxLength, ...props }) {
  // Chỉ lọc theo chữ người dùng đang gõ; vừa mở ô (giá trị đã chọn sẵn) thì hiện đủ danh sách
  const [query, setQuery] = useState("");
  const shown = options.filter((option) => matchesText(option, query)).map((option) => ({ value: option, label: option }));

  return (
    <AutoComplete
      {...props}
      value={value}
      options={shown}
      placeholder={placeholder}
      maxLength={maxLength}
      allowClear
      onFocus={() => setQuery("")}
      onSearch={setQuery}
      onSelect={() => setQuery("")}
      onChange={(next) => onChange?.(next ?? "")}
      notFoundContent={null}
      popupMatchSelectWidth
    />
  );
}
