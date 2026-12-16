// Linh thú cơ giáp: thứ hạng, bộ phận đặc trưng và luật ghép bộ phận khi hợp thể (Gattai).
// Thuần, không import gì (kiểm thử: test/mechaFusion.test.js). Hình vẽ của từng bộ phận ở
// components/companion/mecha/models.js; loài, giá, chuyên môn ở domain/companions.js (web và backend).

/** Các khe bộ phận của một rig, theo thứ tự vẽ mặc định (sau ra trước). Trùng tên lớp gg-rig__* trong CSS. */
export const SLOTS = ["wings", "legs", "horn", "shell", "thorax", "head"];

/**
 * `rank`: càng cao càng được làm thân (đầu + ngực) khi hợp thể.
 * `signature`: khe bộ phận đặc trưng mà loài này góp vào thân của loài khác.
 * `cry`: tiếng kêu (utils/fxSounds.js).
 */
export const MECHA_SPECIES = {
  "thanh-giap": { rank: 1, signature: "horn", cry: "buzz" },
  "ca-map": { rank: 2, signature: "legs", cry: "sonar" },
  "bo-tot": { rank: 3, signature: "shell", cry: "stomp" },
  "dai-bang": { rank: 4, signature: "wings", cry: "screech" },
  "su-tu": { rank: 5, signature: "wings", cry: "roar" },
  "cop-trang": { rank: 6, signature: "legs", cry: "growl" },
  "ba-tuoc": { rank: 7, signature: "wings", cry: "toll" },
};

export const isMecha = (species) => Object.hasOwn(MECHA_SPECIES, species);

/**
 * Bộ phận của Siêu thú hợp thể: { core, slots: { [slot]: species } }.
 * Loài hạng cao nhất làm thân; mỗi loài còn lại (theo hạng giảm dần) lắp bộ phận đặc trưng của mình
 * nếu khe đó còn trống, rồi lắp nốt vào một khe còn trống bất kỳ (khe ngoài trước, đầu và ngực sau cùng)
 * để loài nào cũng góp ít nhất một bộ phận. Khe không ai lắp thì lấy của thân.
 * Không có loài cơ giáp nào (chỉ có dơi) thì null.
 */
export function composeFusion(speciesList) {
  const mechas = [...new Set((speciesList || []).filter(isMecha))].sort(
    (a, b) => MECHA_SPECIES[b].rank - MECHA_SPECIES[a].rank
  );
  if (!mechas.length) return null;
  const [core, ...donors] = mechas;
  const slots = {};
  const free = () => ["wings", "legs", "shell", "horn"].find((slot) => !slots[slot]);
  for (const species of donors) {
    const wanted = MECHA_SPECIES[species].signature;
    const slot = slots[wanted] ? free() : wanted;
    if (slot) slots[slot] = species;
  }
  for (const slot of SLOTS) slots[slot] ||= core;
  return { core, slots };
}

/**
 * Tiếng kêu khi Siêu thú ra trận (utils/fxSounds.js). Gattai kêu bằng giọng của loài ở vị trí Đầu
 * (fusedFrom[0]); hợp thể cũ bằng loài làm thân; dơi vỗ cánh.
 */
export function cryOf(companion) {
  const gattai = companion?.gattai && typeof companion.gattai === "object";
  const species =
    companion?.species === "fusion"
      ? gattai
        ? companion.fusedFrom?.[0]
        : composeFusion(companion.fusedFrom)?.core
      : companion?.species;
  return MECHA_SPECIES[species]?.cry || "wings";
}
