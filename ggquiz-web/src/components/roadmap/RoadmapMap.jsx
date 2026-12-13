import { useEffect, useRef, useState } from "react";
import StageNode from "./StageNode";
import { MapBackdrop, TreasureChest } from "./MapArt";
import { MAP_HEIGHT, MAP_WIDTH, layoutArea } from "../../domain/roadmap";
import useClickOutside from "../../hooks/useClickOutside";
import useUiStyle from "../../hooks/useUiStyle";
import { t } from "../../i18n";
import "./roadmap.css";

/**
 * Bản đồ lộ trình một khu vực. `currentId` là chặng đang thực hiện, `hrefOf(item)` là đường dẫn mở chặng;
 * `children` là lớp phủ (lời mời khi hành trang còn trống).
 */
function RoadmapMap({ items, area, currentId, hrefOf, canTrack, onToggleDone, children }) {
  const { uiStyle } = useUiStyle();
  const { nodes, treasure, path, travelled } = layoutArea(items, area, uiStyle);
  const complete = items.length > 0 && items.every((item) => item.completed);

  // Thẻ thông tin: rê chuột thì xem tạm, bấm vào trạm thì ghim
  const [hovered, setHovered] = useState(null);
  const [pinned, setPinned] = useState(null);
  const mapRef = useRef(null);
  const scrollRef = useRef(null);
  const hoverTimer = useRef(null);
  const openId = pinned ?? hovered;

  useClickOutside(mapRef, () => setPinned(null), { enabled: pinned !== null });
  useEffect(() => () => clearTimeout(hoverTimer.current), []);

  // Chờ một nhịp trước khi đóng để con trỏ kịp đi từ trạm sang thẻ
  const hover = (id) => {
    clearTimeout(hoverTimer.current);
    if (id !== null) setHovered(id);
    else hoverTimer.current = setTimeout(() => setHovered(null), 180);
  };

  // Màn hình hẹp: bản đồ cuộn ngang, đưa chặng đang làm vào giữa
  const focus = nodes.find((node) => node.item.id === currentId)?.x;
  useEffect(() => {
    const box = scrollRef.current;
    if (focus !== undefined) box.scrollLeft = (focus / 100) * box.scrollWidth - box.clientWidth / 2;
  }, [focus, area]);

  return (
    <div ref={scrollRef} className="gg-map-scroll">
      <div ref={mapRef} className="gg-map">
        <MapBackdrop uiStyle={uiStyle} />
        <svg className="gg-map__route" viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} aria-hidden="true">
          <path className="gg-map__road-shadow" d={path} />
          <path className="gg-map__road" d={path} />
          {travelled ? <path className="gg-map__travelled" d={travelled} /> : null}
        </svg>

        {nodes.map((node) => (
          <StageNode
            key={node.item.id}
            node={node}
            uiStyle={uiStyle}
            current={node.item.id === currentId}
            open={openId === node.item.id}
            href={hrefOf(node.item)}
            canTrack={canTrack}
            onHover={hover}
            onPin={(id) => setPinned((value) => (value === id ? null : id))}
            onToggleDone={onToggleDone}
          />
        ))}

        {treasure ? (
          <div className="gg-treasure" style={{ left: `${treasure.x}%`, top: `${treasure.y}%` }} data-complete={complete}>
            <TreasureChest open={complete} />
            <span className="gg-node__tag">{complete ? t("Đã hoàn thành!") : t("Kho báu")}</span>
          </div>
        ) : null}

        {children}
      </div>
    </div>
  );
}

export default RoadmapMap;
