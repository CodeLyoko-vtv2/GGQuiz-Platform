import { useId } from "react";
import useUiStyle from "../../hooks/useUiStyle";
import { backpackOf } from "../../domain/backpack";
import FantasyPack from "./FantasyPack";
import TacticalPack from "./TacticalPack";
import "./backpack.css";

/**
 * Balo 2.5D của một hành trang: balo da (Fantasy) hoặc balo chiến thuật (Valorant).
 * `open` lật nắp, bật khóa và để lộ học liệu bên trong. Chỉ để trang trí, không có chữ cho trình đọc.
 */
function AdventureBackpack({ folder, variant = backpackOf(folder), open = false, className = "" }) {
  const { uiStyle } = useUiStyle();
  // useId có ký tự không dùng được trong url(#...)
  const uid = `pack${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const Art = uiStyle === "fantasy" ? FantasyPack : TacticalPack;

  return (
    <svg
      viewBox="0 0 200 224"
      className={`gg-pack ${className}`}
      data-variant={variant}
      data-open={open}
      aria-hidden="true"
      focusable="false"
    >
      <Art uid={uid} code={`GG-${String((folder?.id ?? 0) % 100).padStart(2, "0")}`} />
    </svg>
  );
}

export default AdventureBackpack;
