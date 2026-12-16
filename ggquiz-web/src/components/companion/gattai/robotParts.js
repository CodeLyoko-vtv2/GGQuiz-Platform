/**
 * Bản vẽ Siêu Robot hợp thể (Gattai), thiết kế riêng của GGQuiz. Chỉ là dữ liệu: GattaiRobot.jsx vẽ chúng.
 * Khung 240×128 như mọi Siêu thú: robot đứng giữa (x = 120), đôi cánh của Siêu thú ở vị trí Đầu xòe phía sau.
 * Mỗi hình là [lớp, path] với lớp là hậu tố gg-rig__* (bảng màu theo data-sp của loài lắp ở vị trí đó).
 *
 * Tay và chân chỉ vẽ một nửa (tay phải / chân phải của robot = bên trái người xem); nửa kia lật gương.
 * Vai, mũ và bàn chân mượn đúng bộ phận của loài lắp vào (models.js: shell, head + horn, legs) qua `MOUNTS`.
 */

const diamond = (x, y, r) => `M${x} ${y - r}l${r} ${r}-${r} ${r}-${r}-${r}Z`;

/** Thân (lấy màu của Siêu thú ở vị trí Đầu, vì Đầu là trung tâm chỉ huy). */
export const CHASSIS = {
  back: [
    ["metal", "M108 38h24l6 44h-36Z"],
  ],
  front: [
    ["armor", "M92 40h56l-5 24-11 14h-24l-11-14Z"],
    ["shade", "M97 60h46l-4 5h-38Z"],
    ["plate", "M100 44h40l-3 12h-34Z"],
    ["trim", "M94 42h52M104 68l6 8h20l6-8"],
    ["panel", "M110 46v8M130 46v8M120 58v18"],
    ["metal", "M106 76h28l-3 9h-22Z"],
    ["accent", "M101 84h38l-5 7h-28Z"],
    ["core", diamond(120, 63, 6.5)],
    ["stud", diamond(100, 50, 2.4) + diamond(140, 50, 2.4)],
  ],
};

/** Tay phải của robot (bên trái người xem), từ khớp vai (90, 46) xuống nắm đấm (~70, 104). */
export const ARM = [
  ["metal", "M92 44a6 6 0 1 0 .1 0Z"],
  ["metal", "M82 50l12 3-4 20-12-3Z"],
  ["shade", "M86 56l6 2-3 14-5-1Z"],
  ["metal", "M80 72l6 4-6 5-5-5Z"],
  ["armor", "M74 76l15 3-4 22-15-3Z"],
  ["accent", "M76 82l10 2-1 6-10-2Z"],
  ["trim", "M73 92l13 3"],
  ["plate", "M67 98h16l1 9-9 5-9-5Z"],
  ["panel", "M70 103l11 1"],
];

/** Chân phải của robot (bên trái người xem), từ hông (112, 90) xuống bàn chân. */
export const LEG = [
  ["metal", "M104 88h16l-2 14h-12Z"],
  ["armor", "M101 90h18l-2 10h-14Z"],
  ["plate", diamond(110, 104, 5)],
  ["armor", "M101 106h17l-2 15h-13Z"],
  ["accent", "M103 110h12l-1 4h-10Z"],
  ["trim", "M102 119h14"],
];

/**
 * Bộ phận mượn của loài: chỗ đặt (tâm trên robot) và tỉ lệ, cùng điểm neo trong khung gốc 240×128.
 * Vai: nửa trái giáp vai (shell.side) neo quanh (76, 80). Mũ: head + horn neo quanh (120, 36).
 * Bàn chân: nửa trái bộ phận chân (legs.side) neo quanh (92, 114).
 */
export const MOUNTS = {
  shoulder: { at: [86, 49], scale: 0.5, anchor: [76, 80] },
  helmet: { at: [120, 21], scale: 0.55, anchor: [120, 36] },
  foot: { at: [104, 122], scale: 0.55, anchor: [92, 114] },
  wings: { at: [120, 56], scale: 1, anchor: [120, 56] },
};

/**
 * Huyết Dơi Hầu Cận không phải rig cơ giáp (BatMascot vẽ riêng), nên khi lắp vào Gattai dùng bản tóm gọn này,
 * cùng hệ khe với models.js: cánh màng ba lưỡi, giáp vai cánh gập, đầu lục giác tai lưỡi vát, vuốt.
 */
export const BAT_PARTS = {
  wings: {
    side: [
      ["membrane", "M101 48 72 23 5 13l33 25-28 15 37 7-19 21 37-12-2 22 37-24Z"],
      ["vein", "M72 27 16 52M72 27 31 77M72 27 64 86"],
      ["bone", "M102 50 72 25 6 14"],
    ],
  },
  shell: {
    side: [
      ["armor", "M100 62C86 54 64 58 56 74c-4 14 4 28 20 32l24-12Z"],
      ["membrane", "M92 70 64 76l8 18 20-8Z"],
      ["trim", "M96 64c-12-4-26 0-32 12"],
      ["stud", diamond(70, 84, 2.6)],
    ],
  },
  head: {
    base: [["armor", "M105 26h30l18 18-7 26-26 18-26-18-7-26Z"]],
    side: [
      ["plate", "M105 26h15v10l-10 7-17-4Z"],
      ["glow", "m95 46 22 10-5 9-13-4Z"],
    ],
    center: [
      ["core", diamond(120, 68, 6)],
      ["shade", "M106 76h28l-7 7h-14Z"],
    ],
  },
  horn: {
    side: [
      ["plate", "M101 44 87 5l27 22Z"],
      ["shade", "m102 36-8-22 15 13Z"],
    ],
  },
  legs: {
    side: [
      ["metal", "M98 102 88 108l-4 14 6 4 6-12 8-4Z"],
      ["plate", "M84 124l-4 3 3-6ZM90 126l-2 2 1-5Z"],
    ],
  },
};
