/**
 * Ổ khóa theo phong cách, hai bản vẽ cùng nằm trong SVG và CSS chọn theo data-style:
 * Valorant là khóa số lục giác, Fantasy là khóa sắt khắc chữ rune.
 */
function Padlock({ className = "h-12 w-12" }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={`gg-padlock ${className}`}>
      <g className="gg-padlock__tech">
        <path className="gg-padlock__shackle" d="M20 30V16l6-7h12l6 7v14" />
        <path className="gg-padlock__body" d="M12 30h40v20l-8 9H20l-8-9Z" />
        <path className="gg-padlock__trim" d="M17 35h30v13l-5 6H22l-5-6Z" />
        <path className="gg-padlock__core" d="m32 38 7 6.5-7 6.5-7-6.5Z" />
        <path className="gg-padlock__tick" d="M6 36v10M58 36v10" />
      </g>
      <g className="gg-padlock__rune">
        <path className="gg-padlock__shackle" d="M19 31V21a13 13 0 0 1 26 0v10" />
        <rect className="gg-padlock__body" x="11" y="29" width="42" height="31" rx="7" />
        <circle className="gg-padlock__trim" cx="32" cy="44.5" r="11" />
        <path className="gg-padlock__core" d="M32 36v17M32 41l-6-5M32 41l6-5M28 49l4 4 4-4" />
        <circle className="gg-padlock__rivet" cx="17" cy="35" r="1.8" />
        <circle className="gg-padlock__rivet" cx="47" cy="35" r="1.8" />
        <circle className="gg-padlock__rivet" cx="17" cy="54" r="1.8" />
        <circle className="gg-padlock__rivet" cx="47" cy="54" r="1.8" />
      </g>
    </svg>
  );
}

export default Padlock;
