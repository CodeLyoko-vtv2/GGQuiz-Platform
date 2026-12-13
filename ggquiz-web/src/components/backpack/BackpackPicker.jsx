import AdventureBackpack from "./AdventureBackpack";
import { BACKPACKS, backpackName } from "../../domain/backpack";
import useUiStyle from "../../hooks/useUiStyle";
import { t } from "../../i18n";

/** Chọn mẫu balo (nhóm nút radio); hình và tên theo phong cách đang dùng. */
function BackpackPicker({ value, onChange }) {
  const { uiStyle } = useUiStyle();

  return (
    <fieldset className="mt-4">
      <legend className="mb-2 w-full text-center text-sm font-bold text-gg-text">{t("Chọn mẫu balo")}</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {BACKPACKS.map((pack) => {
          const selected = value === pack.id;
          return (
            <label
              key={pack.id}
              className={`flex cursor-pointer flex-col items-center gap-1 border p-2 text-center transition has-focus-visible:outline-2 has-focus-visible:outline-gg-accent-2 ${
                selected ? "border-gg-accent bg-gg-accent/10" : "border-gg-border hover:border-gg-accent/60"
              }`}
            >
              <input
                type="radio"
                name="backpack"
                value={pack.id}
                checked={selected}
                onChange={() => onChange(pack.id)}
                className="sr-only"
              />
              <AdventureBackpack variant={pack.id} open={selected} className="max-w-24" />
              <span className="text-xs font-semibold text-gg-muted">{backpackName(pack.id, uiStyle)}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export default BackpackPicker;
