import { GiSlicedBread } from "react-icons/gi";
import useUiStyle from "../../hooks/useUiStyle";
import BanhMiLogo from "./BanhMiLogo";

/** Huy hiệu tiêu đề của từ điển: cùng biểu tượng ổ bánh với sidebar, khung theo phong cách. */
function TranslatorBadge() {
  const { uiStyle } = useUiStyle();
  const Icon = uiStyle === "fantasy" ? GiSlicedBread : BanhMiLogo;

  return (
    <span className="gg-bm-badge">
      <Icon className="h-8 w-8" />
    </span>
  );
}

export default TranslatorBadge;
