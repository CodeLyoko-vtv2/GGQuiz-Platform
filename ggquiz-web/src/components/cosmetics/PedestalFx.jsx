// Hiệu ứng bục đứng (vật phẩm trang trí) vẽ thêm quanh vầng hào quang: lửa, lốc sét hoặc dải ngân hà.
// Khung cha có `--aura-base` (độ cao mặt bệ) giống CharacterPedestalAura (styles/cosmetics.css).
const TONGUES = Array.from({ length: 9 }, (_, index) => ({ "--i": index }));

function PedestalFx({ id }) {
  if (!id) return null;
  return (
    <span className="gg-pedfx" data-pedestal={id} aria-hidden="true">
      {id === "pedestal_flame" ? TONGUES.map((style, index) => <i key={index} style={style} />) : null}
      {id === "pedestal_storm" ? (
        <svg viewBox="0 0 100 40" preserveAspectRatio="none">
          <path d="M8 30 22 12 30 24 44 6 52 22 66 8 74 26 92 10" />
          <path d="M4 18 18 32 34 14 46 30 60 12 76 30 96 18" />
        </svg>
      ) : null}
      {id === "pedestal_galaxy" ? (
        <>
          <span className="gg-pedfx__spiral" />
          {TONGUES.map((style, index) => (
            <b key={index} style={style} />
          ))}
        </>
      ) : null}
    </span>
  );
}

export default PedestalFx;
