/**
 * Phần đầu thẻ kiểu "thẻ đặc vụ": mảng tối sọc chéo, số thứ tự làm chữ chìm, mép dưới cắt bậc thang.
 * Chỉ hiện ở phong cách Valorant (styles/hud.css); thẻ chứa nó cần lớp `gg-agent`.
 */
export default function CardArt({ index, kind, icon: Icon }) {
  const code = String(index + 1).padStart(2, "0");
  return (
    <span className="gg-agent__art" aria-hidden="true">
      <span className="gg-agent__mark">{code}</span>
      <span className="gg-agent__tag">
        // {code} · {kind}
      </span>
      {Icon ? <Icon className="gg-agent__icon" /> : null}
    </span>
  );
}
