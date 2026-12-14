import "../../styles/pedestalAura.css";

// Hạt lấp lánh: hạng càng cao càng nhiều
const SPARK_COUNT = { gold: 24, silver: 14, bronze: 14 };
const SPARKS = Array.from({ length: SPARK_COUNT.gold }, (_, index) => ({
  "--x": `${6 + ((index * 53) % 88)}%`,
  "--delay": `${-((index * 0.61) % 3.6)}s`,
  "--speed": `${2.2 + ((index * 7) % 5) * 0.4}s`,
  "--scale": 0.55 + ((index * 3) % 5) * 0.2,
}));

const RINGS = { gold: 4, silver: 3, bronze: 3, standard: 3 };

/**
 * Vầng hào quang dưới chân nhân vật, dùng chung cho bục vinh quang và trang hồ sơ.
 * `tier`: "gold" | "silver" | "bronze" | "standard". Phủ kín khung cha (position: relative);
 * khung cha đặt `--aura-base` (độ cao tâm mặt bệ tính từ đáy) và `--aura-rise` (quãng hạt bay lên).
 */
function CharacterPedestalAura({ tier = "standard" }) {
  return (
    <span className="gg-aura" data-tier={tier} aria-hidden="true">
      <span className="gg-aura__glow" />
      <span className="gg-aura__wave" />
      <span className="gg-aura__wave gg-aura__wave--late" />
      <span className="gg-aura__disc">
        {Array.from({ length: RINGS[tier] }, (_, index) => (
          <span key={index} />
        ))}
      </span>
      {SPARK_COUNT[tier] ? (
        <span className="gg-aura__sparks">
          {SPARKS.slice(0, SPARK_COUNT[tier]).map((style, index) => (
            <i key={index} style={style} />
          ))}
        </span>
      ) : null}
    </span>
  );
}

export default CharacterPedestalAura;
