/** Học liệu nhô lên khỏi miệng balo: thẻ bài, cuộn bí kíp, sách điện tử. Dùng chung cho hai dáng balo. */
export default function PackLoot() {
  return (
    <g className="gg-pack__loot">
      {/* Thẻ bài */}
      <g transform="rotate(-16 66 62)">
        <rect className="gg-pack__card" x="52" y="40" width="28" height="42" rx="3" />
        <path className="gg-pack__ink" d="m66 51 6 8-6 8-6-8Z" />
      </g>
      {/* Cuộn bí kíp */}
      <g transform="rotate(8 104 54)">
        <rect className="gg-pack__paper" x="92" y="34" width="24" height="46" rx="2" />
        <rect className="gg-pack__roll" x="88" y="30" width="32" height="8" rx="4" />
        <path className="gg-pack__ink-line" d="M98 46h12M98 53h12M98 60h8" />
      </g>
      {/* Sách điện tử */}
      <g transform="rotate(18 139 62)">
        <rect className="gg-pack__ebook" x="124" y="42" width="30" height="40" rx="3" />
        <rect className="gg-pack__screen" x="128" y="46" width="22" height="30" rx="1" />
        <path className="gg-pack__ink-line" d="M132 53h14M132 59h14M132 65h9" />
      </g>
    </g>
  );
}
