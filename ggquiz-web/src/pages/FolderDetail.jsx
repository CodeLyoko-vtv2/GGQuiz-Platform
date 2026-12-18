import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { motion as Motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import BackButton from "../components/common/BackButton";
import { BattleGear } from "../components/icons";
import CreateGlyph from "../components/common/CreateGlyph";
import { isTokenValid } from "../api/client";
import { trackView } from "../api/discoveryApi";
import AccessDenied from "../components/AccessDenied";
import VisibilityBadge from "../components/VisibilityBadge";
import ResourceActionDropdown from "../components/common/ResourceActionDropdown";
import HudDivider from "../components/common/HudDivider";
import ThematicLoader from "../components/common/ThematicLoader";
import AuthorLink from "../components/profile/AuthorLink";
import RoadmapMap from "../components/roadmap/RoadmapMap";
import StageList from "../components/roadmap/StageList";
import EquipModal from "../components/equip/EquipModal";
import useBackpack from "../hooks/useBackpack";
import {
  STAGES_PER_AREA,
  XP_PER_STAGE,
  areaCount,
  currentStageIndex,
  needsLogin,
  stageHref,
} from "../domain/roadmap";
import { t } from "../i18n";

function Progress({ done, total }) {
  return (
    <div className="mb-4">
      <p className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2 text-sm font-bold text-gg-text">
        <span>{t("Đã vượt qua {done} / {total} chặng", { done, total })}</span>
        <span className="font-mono text-xs text-gg-muted">
          XP {done * XP_PER_STAGE} / {total * XP_PER_STAGE}
        </span>
      </p>
      <span
        className="gg-xp"
        role="progressbar"
        aria-label={t("Tiến độ hành trang")}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
      >
        <span style={{ width: `${(done / total) * 100}%` }} />
      </span>
    </div>
  );
}

function AreaPager({ area, count, onChange }) {
  return (
    <div className="mb-3 flex items-center justify-center gap-3">
      <button
        type="button"
        className="gg-tool h-9 w-9"
        disabled={area === 0}
        onClick={() => onChange(area - 1)}
        aria-label={t("Khu vực trước")}
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <span className="font-display text-sm font-bold tracking-wide text-gg-text uppercase">
        {t("Khu vực {number} / {total}", { number: area + 1, total: count })}
      </span>
      <button
        type="button"
        className="gg-tool h-9 w-9"
        disabled={area === count - 1}
        onClick={() => onChange(area + 1)}
        aria-label={t("Khu vực sau")}
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

/** Bên trong một hành trang: bản đồ lộ trình và danh sách chặng. */
function FolderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const fromBackpack = Boolean(useLocation().state?.fromBackpack);
  const backpack = useBackpack(id);
  const { folder, loading, denied, failed } = backpack;
  const [equipOpen, setEquipOpen] = useState(false);
  // null: bản đồ tự theo khu vực của chặng đang làm
  const [pickedArea, setPickedArea] = useState(null);

  // Lượt xem hành trang cho bảng xếp hạng
  const viewedId = folder?.id;
  useEffect(() => {
    if (viewedId) trackView("folder", viewedId);
  }, [viewedId]);

  useEffect(() => {
    if (!failed) return;
    toast.error(failed);
    navigate(isTokenValid() ? "/inventory" : "/", { replace: true });
  }, [failed, navigate]);

  if (loading || failed) {
    return (
      <div className="px-8 py-12">
        <ThematicLoader size="page" label={t("Đang tải hành trang...")} />
      </div>
    );
  }
  if (denied) return <AccessDenied message={denied} />;
  if (!folder) return null;

  const items = folder.items || [];
  const loggedIn = isTokenValid();
  const isOwner = loggedIn && folder.isOwner === true;
  const done = items.filter((item) => item.completed).length;
  const current = currentStageIndex(items);
  const areas = areaCount(items.length);
  const autoArea = current === -1 ? areas - 1 : Math.floor(current / STAGES_PER_AREA);
  const area = Math.min(pickedArea ?? autoArea, areas - 1);

  // Chủ hành trang được chia sẻ cần biết chặng nào người khác không thấy
  const shared = folder.visibility === "public" || folder.visibility === "unlisted";
  const hiddenFromOthers = (item) =>
    item.visibility === "private" || (item.visibility === "unlisted" && folder.visibility === "public");
  const hasHiddenItems = isOwner && shared && items.some(hiddenFromOthers);

  const hrefOf = (item) => {
    const href = stageHref(item, folder.id);
    return !loggedIn && needsLogin(item) ? `/login?next=${encodeURIComponent(href)}` : href;
  };
  const stageProps = {
    items,
    currentId: items[current]?.id,
    hrefOf,
  };
  const equipButton = (className) => (
    <button type="button" onClick={() => setEquipOpen(true)} className={`gg-btn-primary px-5 py-2.5 text-sm ${className}`}>
      <CreateGlyph icon={BattleGear} />
      <span className="ml-1">{t("Trang bị")}</span>
    </button>
  );

  return (
    <div className="min-h-[calc(100vh-4rem)] overflow-x-clip bg-gg-bg px-4 py-6 text-gg-text sm:px-8">
      <Motion.div
        className="mx-auto max-w-6xl"
        initial={fromBackpack ? { opacity: 0, scale: 0.9 } : false}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      >
        <BackButton to="/inventory" className="mb-3" />

        <header className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-widest text-gg-accent-text uppercase">{t("Hành trang")}</p>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="min-w-0 text-2xl font-extrabold [overflow-wrap:anywhere] sm:text-3xl">{folder.name}</h1>
              {isOwner ? <VisibilityBadge visibility={folder.visibility} /> : null}
            </div>
            {folder.description ? (
              <p className="mt-1.5 max-w-3xl text-sm text-gg-muted [overflow-wrap:anywhere]">{folder.description}</p>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {/* Người tạo ở góc phải, ngay bên trái nút "..." (chủ balo cũng thấy tên mình) */}
            {folder.owner ? <AuthorLink author={folder.owner} /> : null}
            <ResourceActionDropdown
              type="folder"
              variant="page"
              resource={folder}
              isOwner={isOwner}
              onChange={backpack.patchFolder}
              onDeleted={() => navigate("/inventory")}
            />
            {isOwner ? equipButton("") : null}
          </div>
        </header>
        <HudDivider className="mb-3" />

        {items.length ? <Progress done={done} total={items.length} /> : null}
        {!loggedIn && items.length ? (
          <p className="mb-3 text-sm text-gg-muted">{t("Đăng nhập để lưu tiến độ chinh phục của bạn.")}</p>
        ) : null}
        {hasHiddenItems ? (
          <p className="mb-3 text-sm text-gg-muted">
            {folder.visibility === "public"
              ? t("Người khác chỉ thấy các chặng có học liệu Công khai trong hành trang này.")
              : t("Người có liên kết không thấy các học liệu Riêng tư trong hành trang này.")}
          </p>
        ) : null}
        {areas > 1 ? <AreaPager area={area} count={areas} onChange={setPickedArea} /> : null}

        <RoadmapMap {...stageProps} area={area}>
          {items.length ? null : (
            <div className="absolute inset-0 z-[5] flex items-center justify-center p-6">
              <div className="gg-dialog max-w-md px-6 py-6 text-center shadow-2xl">
                <h2 className="text-lg font-extrabold">
                  {isOwner ? t("Bắt đầu chuẩn bị hành trang của bạn") : t("Chưa có chặng nào")}
                </h2>
                <p className="mt-2 text-sm text-gg-muted">
                  {isOwner
                    ? t("Trang bị bộ thẻ, trò chơi, bí kíp hoặc sách để mở lộ trình.")
                    : t("Hành trang này chưa có học liệu được chia sẻ.")}
                </p>
                {isOwner ? equipButton("mt-4") : null}
              </div>
            </div>
          )}
        </RoadmapMap>

        {items.length ? (
          <section className="mt-6" aria-labelledby="gg-stage-list">
            <h2 id="gg-stage-list" className="mb-1 text-lg font-bold">
              {t("Các chặng trên lộ trình")}
            </h2>
            {isOwner ? (
              <p className="mb-3 text-sm text-gg-muted">{t("Kéo thả hoặc dùng mũi tên để sắp xếp thứ tự học.")}</p>
            ) : null}
            <StageList
              {...stageProps}
              isOwner={isOwner}
              showVisibility={isOwner && shared}
              onMove={backpack.move}
              onRemove={backpack.unequip}
            />
          </section>
        ) : null}
      </Motion.div>

      {equipOpen && isOwner ? (
        <EquipModal
          items={items}
          onEquip={backpack.equip}
          onUnequip={backpack.unequip}
          onClose={() => setEquipOpen(false)}
        />
      ) : null}
    </div>
  );
}

export default FolderDetail;
