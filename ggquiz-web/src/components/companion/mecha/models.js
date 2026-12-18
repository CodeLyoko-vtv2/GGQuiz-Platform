/**
 * Bản vẽ của các linh thú cơ giáp (thiết kế riêng của GGQuiz). Chỉ là dữ liệu: MechaRig.jsx vẽ chúng.
 *
 * Bố cục "huy hiệu chính diện" giống Huyết Dơi Hầu Cận (BatMascot): khung 240×128 như dơi, đối xứng qua
 * x = 120, đầu lớn ở giữa và đôi cánh / vai cơ khí xòe ngang gần hết khung. Mọi loài chung vị trí khe:
 *   horn   đỉnh y 0–34 (sừng, bờm, vây lưng, tai, vương miện)   head   mặt quanh (120, 46), có mắt thấu kính
 *   thorax cổ / ngực y 64–110, có lõi năng lượng                shell  giáp vai hai bên (lật ra khi Cast Off)
 *   wings  ra hai bên tới mép khung (cánh, pháo, vây, lưỡi)      legs   phần dưới y 96–128 (vuốt, móng, đuôi)
 * nhờ vậy khi hợp thể (domain/mechaFusion.js) bộ phận của loài này lắp vừa thân loài kia.
 *
 * Mỗi bộ phận: `base` (giữa, vẽ trước), `side` (nửa trái rồi lật gương sang phải), `center` (giữa, vẽ sau).
 * Một hình là [lớp, path] với lớp là hậu tố gg-rig__* (styles/companion.css):
 *   armor (giáp chính), accent (màu phụ), metal (thép / khung tối), plate (kim loại sáng), gem (ngọc),
 *   trim (nét viền vàng / bạc), vein (gân mảnh), panel (rãnh khắc), shade (mảng tối tạo chiều sâu),
 *   stud (đinh tán), bone (xương cánh), membrane (màng trong), glow (phát sáng), core (lõi), spark (tia điện).
 * Mắt là lens(cx, cy, r): thấu kính đồng tâm do MechaRig vẽ.
 * `order`: thứ tự vẽ các khe (mặc định trong MechaRig.jsx).
 */

const diamond = (x, y, r) => `M${x} ${y - r}l${r} ${r}-${r} ${r}-${r}-${r}Z`;
const studs = (...points) => points.map(([x, y, r = 2.6]) => diamond(x, y, r)).join("");
const circle = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const hexagon = (x, y, r) => {
  const h = r * 0.87;
  return `M${x - r} ${y}l${r / 2} ${-h}h${r}l${r / 2} ${h}-${r / 2} ${h}h${-r}Z`;
};
/** Mắt thấu kính đồng tâm. `tilt` (độ) nghiêng mắt, `squash` < 1 làm mắt dẹt. */
const lens = (cx, cy, r, { tilt = 0, squash = 1 } = {}) => ["lens", { cx, cy, r, tilt, squash }];

export const MECHA_MODELS = {
  // Bọ cánh cứng đỏ thẫm: sừng tê giác chẻ nhánh vươn trên trán, mắt kép xanh ngọc,
  // giáp cánh (elytra) làm vai, màng cánh trong suốt phía sau bung ra khi Cast Off
  "thanh-giap": {
    order: ["wings", "legs", "shell", "thorax", "head", "horn"],
    parts: {
      wings: {
        side: [
          ["membrane", "M100 58C76 30 40 18 4 28c18 6 34 16 46 28C32 64 18 76 8 92c30-2 62-12 90-26Z"],
          ["vein", "M98 60 16 30M96 64 28 60M94 68 20 88M60 42l-6 18M44 66l-4 14"],
          ["metal", "M102 56 92 48l-6 8 10 8Z"],
          ["stud", studs([94, 56])],
        ],
      },
      legs: {
        side: [
          ["metal", "M98 102 86 110l-8 14 5 3 8-12 11-5Z"],
          ["plate", "M80 124l-7 3 3-7Z"],
          ["plate", "M110 98c-7 8-7 18-1 26l4-8c-3-4-3-9 0-13Z"],
        ],
      },
      shell: {
        side: [
          ["armor", "M104 56C80 48 54 54 46 74c-6 16 2 32 22 38l34-6Z"],
          ["shade", "M100 98 68 108c-10-4-16-12-17-20l49 4Z"],
          ["trim", "M100 60C80 54 62 60 55 74"],
          ["panel", "M92 70C78 70 66 78 61 90M96 84c-10 2-18 8-22 16"],
          ["metal", "M104 56 94 52l-4 8 10 4Z"],
          ["stud", studs([58, 84], [73, 69], [86, 100])],
        ],
      },
      thorax: {
        center: [
          ["metal", "M98 70h44l8 18-12 20h-36l-12-20Z"],
          ["armor", "M104 74h32l5 11-6 8h-30l-6-8Z"],
          ["trim", "M102 105h36"],
          ["core", hexagon(120, 90, 7)],
        ],
      },
      head: {
        base: [
          ["metal", "M90 36 106 25h28l16 11 2 20-13 15h-38l-13-15Z"],
          ["shade", "M102 66h36l-4 5h-28Z"],
        ],
        side: [lens(105, 50, 9.5), ["armor", "M88 37l18-12h14v9h-12l-16 8Z"], ["panel", "M95 63l7 4"]],
        center: [["trim", "M108 29h24"], ["metal", "M114 60h12l-2 8h-8Z"]],
      },
      horn: {
        side: [
          ["plate", "M117 13 104 2l4 12 10 5Z"],
          ["armor", "M104 30 94 14l15 9Z"],
        ],
        center: [
          ["armor", "M110 36C108 23 112 10 120 1c8 9 12 22 10 35Z"],
          ["trim", "M120 7v26"],
          ["spark", "M120 3v32"],
        ],
      },
    },
  },

  // Sư tử đỏ son: bờm lưỡi kiếm vàng quanh đầu, hai khẩu pháo vai, giáp vai đinh tán, vuốt thép
  "su-tu": {
    order: ["wings", "horn", "legs", "shell", "thorax", "head"],
    parts: {
      wings: {
        side: [
          ["metal", "M92 60 52 20l-9 8 40 40Z"],
          ["shade", "M88 62 51 25l-3 3 38 38Z"],
          ["accent", "M52 20l-9 8-7-7 9-8Z"],
          ["metal", "M45 13l-9 8-6-6 9-8Z"],
          ["spark", "M34 11 26 3M30 16l-10-4"],
          ["accent", "M90 84 42 80l6 9 42 5Z"],
          ["trim", "M86 86 50 83"],
          ["metal", "M98 60 84 74l-8-8 14-12Z"],
          ["stud", studs([88, 64])],
        ],
      },
      horn: {
        side: [
          ["accent", "M120 6 108 1l-2 13-14-6 2 14-16-2 8 14-16 4 14 10-14 10 16 6-10 14 20-2 28-4Z"],
          ["panel", "M110 14l-6 8M96 28l-6 6M92 46h-9M96 60l-6 7"],
          ["trim", "M117 10c-14 2-26 10-32 24"],
        ],
        center: [["accent", "M112 13 120 1l8 12Z"]],
      },
      legs: {
        side: [
          ["metal", "M100 100 88 104l-2 14-6 6h21l-2-6Z"],
          ["accent", "M88 108h11l-1 4h-9Z"],
          ["plate", "M80 127l3-6 3 6ZM87 127l3-6 3 6ZM94 127l3-6 3 6Z"],
        ],
      },
      shell: {
        side: [
          ["armor", "M100 64C86 56 64 59 57 76c-4 14 4 26 19 30l24-10Z"],
          ["shade", "M98 96 76 106c-8-2-14-8-16-14l38-2Z"],
          ["trim", "M95 65c-12-4-27 0-33 12"],
          ["stud", studs([66, 82], [76, 71], [72, 95])],
        ],
      },
      thorax: {
        center: [
          ["armor", "M96 72 120 66l24 6 4 22-28 14-28-14Z"],
          ["metal", "M106 78 120 74l14 4-2 14-12 6-12-6Z"],
          ["trim", "M98 76 120 70l22 6"],
          ["core", diamond(120, 88, 8)],
        ],
      },
      head: {
        base: [
          ["armor", "M98 26 120 18l22 8 8 18-6 18-12 12-12 4-12-4-12-12-6-18Z"],
          ["trim", "M100 30 120 23l20 7"],
        ],
        side: [lens(106, 46, 7.2, { tilt: -12 }), ["armor", "M91 33l24 5-2 4-21-4Z"], ["plate", "M114 70l2 8 2-8Z"], ["panel", "M95 53l6 8"]],
        center: [
          ["plate", "M108 56 120 52l12 4-2 12-10 6-10-6Z"],
          ["metal", "M114 55h12l-6 6Z"],
          ["shade", "M113 70h14l-7 5Z"],
        ],
      },
    },
  },

  // Cá mập biển sâu: đầu rộng xanh thẫm, hàm răng thép, vây lưng, vây ngực lưỡi dao, vây đuôi và động cơ
  "ca-map": {
    order: ["wings", "legs", "horn", "shell", "thorax", "head"],
    parts: {
      wings: {
        side: [
          ["armor", "M94 58C76 46 52 38 28 38c16 8 34 18 52 30Z"],
          ["trim", "M90 58C74 50 56 44 38 42"],
          ["armor", "M94 66C70 66 40 78 6 104c30 2 60-6 86-22Z"],
          ["plate", "M94 66C72 66 44 76 14 98l6 2c26-16 52-25 74-27Z"],
          ["trim", "M90 80C68 84 44 92 26 101"],
          ["stud", studs([88, 70])],
        ],
      },
      legs: {
        side: [
          ["armor", "M112 100 94 127l22-12Z"],
          ["metal", "M100 98 96 112h10l-2-14Z"],
          ["spark", "M101 115 98 125"],
        ],
        center: [["armor", "M114 100 120 127l6-27Z"]],
      },
      horn: {
        center: [
          ["armor", "M110 30C112 18 118 8 132 1c-4 10-4 20-2 29Z"],
          ["trim", "M116 28c0-10 6-20 14-26"],
        ],
      },
      shell: {
        side: [
          ["armor", "M100 62C86 60 70 68 66 82c-2 12 6 22 18 26l18-8Z"],
          ["accent", "M78 78l8 8-3 2-8-8ZM74 87l8 8-3 2-8-8ZM74 97l7 6-3 2-6-6Z"],
          ["trim", "M96 64c-12 0-22 8-26 18"],
          ["stud", studs([94, 70])],
        ],
      },
      thorax: {
        center: [
          ["armor", "M94 66h52l-4 26-22 16-22-16Z"],
          ["plate", "M100 70C102 86 110 98 120 102c10-4 18-16 20-32Z"],
          ["panel", "M106 82h28M109 91h22"],
          ["core", diamond(120, 80, 6.5)],
        ],
      },
      head: {
        base: [
          ["armor", "M78 42C82 28 100 20 120 20s38 8 42 22c-2 12-14 22-42 24-28-2-40-12-42-24Z"],
          ["plate", "M106 22c4-1 9-2 14-2s10 1 14 2l-3 8h-22Z"],
          ["metal", "M92 50c8 10 18 14 28 14s20-4 28-14c-10 4-46 4-56 0Z"],
        ],
        side: [
          lens(91, 39, 5.5),
          ["armor", "M80 34c6-2 14-1 20 2l-2 4c-6-2-12-3-18-2Z"],
          ["plate", "M95 52l3 6 3-5ZM102 54l3 6 3-5ZM109 55l3 6 3-5ZM101 61l3-5 3 6ZM109 62l3-5 3 6Z"],
          ["panel", "M84 47l6 4M86 43l6 4"],
        ],
        center: [["plate", "M117 55l3 6 3-6Z"], ["trim", "M100 26c6-3 13-4 20-4s14 1 20 4"]],
      },
    },
  },

  // Đại bàng vàng: mào lông lưỡi dao, mỏ khoằm bạc, sải cánh thép xếp lớp xòe kín khung, móng vuốt
  "dai-bang": {
    order: ["wings", "legs", "shell", "thorax", "horn", "head"],
    parts: {
      wings: {
        side: [
          ["armor", "M96 58C78 36 46 20 4 14l14 10-14 6 16 8-14 6 18 6-12 8 20 4-8 8c24 0 48-6 64-14Z"],
          ["accent", "M92 62C74 46 50 36 18 32c22 8 40 18 54 30-16-4-30-4-42 0 22 2 44 8 60 14Z"],
          ["trim", "M18 24 60 34M20 38l42 6M28 52l38 2M44 64l30-2"],
          ["stud", studs([90, 58])],
        ],
      },
      legs: {
        side: [
          ["metal", "M106 100 99 116l6 2 6-16Z"],
          ["accent", "M97 115l-5 9 4 4 4-6 4 6 4-6-2-8Z"],
        ],
      },
      shell: {
        side: [
          ["accent", "M98 58c-14-2-26 6-30 18l14 16 16-8Z"],
          ["trim", "M92 64 76 80M96 72 84 86"],
          ["shade", "M96 84 82 92l-6-6 20-6Z"],
        ],
      },
      thorax: {
        center: [
          ["armor", "M96 62 120 56l24 6-4 32-20 12-20-12Z"],
          ["trim", "M102 72 120 78l18-6M104 84 120 90l16-6"],
          ["core", diamond(120, 99, 5)],
        ],
      },
      horn: {
        side: [
          ["accent", "M114 22 98 4l6 2-2-6 14 18Z"],
          ["accent", "M110 26 90 16h10l14 6Z"],
        ],
        center: [["accent", "M116 20 120 1l4 19Z"]],
      },
      head: {
        base: [
          ["armor", "M100 28c4-8 12-12 20-12s16 4 20 12l2 16-12 12-10 16-10-16-12-12Z"],
          ["trim", "M104 22c4-3 10-4 16-4s12 1 16 4"],
        ],
        side: [lens(108, 38, 6, { tilt: -14 }), ["accent", "M96 28l22 4-1 4-20-3Z"], ["shade", "M104 50l8 6-4 2Z"]],
        center: [
          ["plate", "M112 44h16l-2 12-6 14-6-14Z"],
          ["metal", "M117 62l3 9 3-9Z"],
          ["trim", "M114 48h12"],
        ],
      },
    },
  },

  // Bò tót đen tuyền: cặp sừng vàng cong vút, bướu giáp vai đinh tán vàng, ống xả trên lưng, móng vàng
  "bo-tot": {
    order: ["wings", "legs", "shell", "thorax", "head", "horn"],
    parts: {
      wings: {
        side: [
          ["metal", "M78 66 40 42l6-8 38 26Z"],
          ["accent", "M39 41l6-8 5 3-6 8Z"],
          ["metal", "M90 58 62 18l9-5 26 40Z"],
          ["accent", "M61 16l10-5 3 4-10 5Z"],
          ["shade", "M88 58 64 21l2-1 24 37Z"],
          ["spark", "M62 10l-4-8M68 8l-3-8M40 32l-7-6"],
        ],
      },
      legs: {
        side: [
          ["metal", "M98 100 82 104l-2 14h20Z"],
          ["accent", "M78 118h24l2 9H76Z"],
          ["panel", "M84 110h14"],
        ],
      },
      shell: {
        side: [
          ["armor", "M96 60C76 52 54 58 47 76c-5 16 5 28 21 30l28-8Z"],
          ["shade", "M94 98 68 106c-9 0-16-5-20-12l46 2Z"],
          ["trim", "M92 62C76 57 60 62 53 74M90 72c-12 0-22 6-27 16"],
          ["stud", studs([55, 84], [64, 72], [62, 96], [78, 66])],
        ],
      },
      thorax: {
        center: [
          ["armor", "M86 70 120 64l34 6-4 30-30 10-30-10Z"],
          ["metal", "M98 76 120 72l22 4-2 14-20 6-20-6Z"],
          ["core", diamond(120, 86, 7)],
        ],
      },
      head: {
        base: [
          ["armor", "M98 20h44l10 18-6 24-12 14-14 6-14-6-12-14-6-24Z"],
          ["accent", "M100 23 120 29l20-6-4 8-16 5-16-5Z"],
        ],
        side: [lens(106, 45, 7, { tilt: -10 }), ["armor", "M90 33l24 5-2 4-21-3Z"]],
        center: [
          ["metal", "M104 56h32l-2 14-14 6-14-6Z"],
          ["shade", `${circle(112, 63, 2.6)}${circle(128, 63, 2.6)}`],
          ["trim", "M114 69c0 9 12 9 12 0"],
        ],
      },
      horn: {
        side: [
          ["accent", "M100 32C78 34 48 26 34 8c-2-4 2-8 6-6 12 14 36 20 60 20Z"],
          ["trim", "M98 26C76 26 54 20 42 8"],
          ["metal", "M98 21h8v12h-8Z"],
        ],
      },
    },
  },

  // Cọp trắng vằn đen, mắt băng: tai nhọn, nanh thép, hai lưỡi kiếm sau vai, đĩa khớp bạc trên giáp vai
  "cop-trang": {
    order: ["wings", "horn", "legs", "shell", "thorax", "head"],
    parts: {
      wings: {
        side: [
          ["metal", "M96 60 42 16l9-3 50 42Z"],
          ["trim", "M50 14 97 55"],
          ["metal", "M92 72 22 52l6-6 66 18Z"],
          ["trim", "M27 47 93 65"],
          ["accent", "M100 52l-8 8 6 5 8-8Z"],
        ],
      },
      horn: {
        side: [
          ["armor", "M100 31 92 5l21 15Z"],
          ["accent", "M100 26 96 13l9 6Z"],
          ["trim", "M99 24 96 13l7 6"],
        ],
      },
      legs: {
        side: [
          ["armor", "M100 100 88 104l-2 14-6 6h21l-2-6Z"],
          ["accent", "M88 108l10 2-10 4Z"],
          ["glow", "M81 127l2-6 2 6ZM88 127l2-6 2 6ZM95 127l2-6 2 6Z"],
        ],
      },
      shell: {
        side: [
          ["armor", "M98 62C84 55 64 61 59 78c-2 12 6 22 18 26l21-8Z"],
          ["accent", "M70 69l12 6-14 2ZM63 89l11 4-13 2Z"],
          ["metal", circle(78, 84, 8)],
          ["plate", circle(78, 84, 4.4)],
          ["trim", circle(78, 84, 8)],
          ["shade", "M96 94 77 104c-6-2-11-6-14-11l33 1Z"],
        ],
      },
      thorax: {
        side: [["accent", "M100 77l12 4-10 4ZM102 91l12 2-10 4Z"]],
        base: [["armor", "M94 70 120 64l26 6-2 26-24 12-24-12Z"]],
        center: [["core", diamond(120, 86, 7)]],
      },
      head: {
        base: [["armor", "M94 28 120 18l26 10 8 18-8 18-14 12-12 4-12-4-14-12-8-18Z"]],
        side: [
          lens(106, 46, 7, { tilt: -12 }),
          ["armor", "M92 34l22 5-2 4-20-3Z"],
          ["accent", "M88 41l12 4-10 3ZM87 52l12 1-10 4ZM108 25l3 8-5-1Z"],
          ["metal", "M113 70l2 8 2-8Z"],
        ],
        center: [
          ["accent", "M117 21h6l-1 13h-4Z"],
          ["plate", "M108 56h24l-2 12-10 6-10-6Z"],
          ["metal", "M116 56h8l-4 5Z"],
        ],
      },
    },
  },

  // Huyết Dơi Bá Tước: dơi quý tộc đỏ thẫm và đen obsidian viền vàng. Cánh ba ngón mép răng cưa với vuốt bạc
  // ở khớp cổ tay, tai nhọn lót lưới đen, vương miện ba mũi, ngọc lục bảo trên trán, mắt thấu kính hổ phách
  // (một bên đeo kính một mắt), nanh bạc, cổ áo choàng dựng cao làm giáp vai, trâm lục bảo trên ngực
  "ba-tuoc": {
    order: ["wings", "horn", "legs", "shell", "thorax", "head"],
    parts: {
      wings: {
        side: [
          ["armor", "M98 50 64 22 6 24c14 10 18 22 6 34 18-2 28 8 22 22 16-10 28-6 36 4 4-12 14-16 26-6Z"],
          ["shade", "M96 78c-12-10-22-6-26 6-8-10-20-14-36-4 4-8 2-14-4-18 22 0 46 6 66 16Z"],
          ["vein", "M64 22 20 40M64 22 26 64M64 22 52 76"],
          ["trim", "M56 27c-4 4-8-1-12 3s-8-1-12 3-8-1-12 3-7 0-10 1"],
          ["bone", "M64 22 6 24M64 22 12 58M64 22 34 80M64 22 70 84"],
          ["metal", "M100 48 64 19l-4 5 36 28Z"],
          ["trim", "M95 46 66 24"],
          ["plate", "M62 21 57 4l11 14Z"],
          ["stud", studs([64, 22, 3.4])],
        ],
      },
      horn: {
        side: [
          ["armor", "M105 34 92 2l23 22Z"],
          ["metal", "M104 28 96 11l12 12Z"],
          ["panel", "M98 15l7 7M97 21l7-1M101 13l-1 9"],
        ],
        center: [["accent", "M111 22l4-11 5 6 5-6 4 11Z"]],
      },
      legs: {
        side: [
          ["metal", "M106 104 99 113l-2 9h12l3-15Z"],
          ["plate", "M95 126l2-5 2 5ZM100 126l2-5 2 5ZM105 126l2-5 2 5Z"],
        ],
        center: [["armor", "M106 104 120 120l14-16Z"]],
      },
      shell: {
        side: [
          ["armor", "M98 78 76 44l-4 34 16 26 26 4Z"],
          ["metal", "M97 77 81 53l-3 25 12 18 18 4Z"],
          ["trim", "M76 44l-4 34 16 26"],
          ["accent", "M74 50l4-2-2 8-3 1Z"],
        ],
      },
      thorax: {
        center: [
          ["metal", "M100 76h40l7 16-13 14h-28l-13-14Z"],
          ["plate", "M112 78h16l-4 10 4 10-8 6-8-6 4-10Z"],
          ["trim", "M100 76h40"],
          ["core", diamond(120, 90, 6)],
        ],
      },
      head: {
        base: [["armor", "M96 30 108 20h24l12 10 6 18-6 18-12 12h-24l-12-12-6-18Z"]],
        side: [
          ["metal", "M89 40 120 34v26l-12 4-14-8Z"],
          lens(106, 48, 8),
          ["accent", "M88 39l24-4 4 4-3 2-21 3Z"],
          ["plate", "M108 74l4 12 4-11Z"],
        ],
        center: [
          ["shade", "M105 73h30l-4 6h-22Z"],
          ["gem", diamond(120, 28, 5.5)],
          ["trim", circle(134, 48, 10.6)],
          ["vein", "M144.6 49c6 10 4 22-4 30"],
        ],
      },
    },
  },
};

export const mechaModel = (species) => MECHA_MODELS[species] || MECHA_MODELS["thanh-giap"];
