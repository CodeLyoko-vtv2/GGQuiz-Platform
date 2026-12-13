import { useLocation } from "react-router-dom";
import { Library } from "../../components/icons";
import HudDivider from "../../components/common/HudDivider";
import ShelfGrid from "../../components/library/ShelfGrid";
import useLibrary from "../../hooks/useLibrary";
import { FEATURES } from "../../domain/features";
import { t } from "../../i18n";
import ThematicLoader from "../../components/common/ThematicLoader";

/** /curriculum: Ngục cổ ngữ, mỗi kệ một thẻ. */
function CurriculumLibrary() {
  const { state } = useLocation();
  const { shelves, error, retry } = useLibrary();

  return (
    <div className="min-h-[calc(100vh-4rem)] overflow-x-clip bg-gg-bg px-4 py-8 text-gg-text sm:px-8">
      <div className="mx-auto max-w-6xl">
        <header>
          <h1 className="text-3xl font-bold tracking-tight">{FEATURES.library.label}</h1>
          <p className="mt-1 text-sm text-gg-muted">{t("Chọn một kệ sách để mở các sách điện tử bên trong.")}</p>
        </header>
        <HudDivider className="mt-5" />

        {error ? (
          <div className="mt-8 text-sm">
            <p role="alert" className="font-semibold text-rose-600">
              {error}
            </p>
            <button type="button" onClick={retry} className="gg-btn mt-3 px-3 py-1.5 text-sm">
              {t("Thử lại")}
            </button>
          </div>
        ) : null}
        {!shelves && !error ? <ThematicLoader label={t("Đang tải kệ sách...")} /> : null}

        {shelves && !shelves.length ? (
          <div className="gg-empty mt-8 px-6 py-14 text-center">
            <Library className="mx-auto h-8 w-8 text-gg-muted" />
            <p className="mt-3 font-bold">{t("Ngục cổ ngữ chưa có kệ sách nào")}</p>
            <p className="mt-1 text-sm text-gg-muted">{t("Sách sẽ hiện ở đây sau khi được công bố.")}</p>
          </div>
        ) : null}

        {shelves?.length ? <ShelfGrid shelves={shelves} returnFrom={state?.fromShelf} /> : null}
      </div>
    </div>
  );
}

export default CurriculumLibrary;
