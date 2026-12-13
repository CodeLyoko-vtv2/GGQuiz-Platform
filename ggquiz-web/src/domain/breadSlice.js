/**
 * Đường viền một lát bánh mì gối, tính theo kích thước thật (px) của khung: đỉnh vòm phình hơn thân,
 * thắt eo ngay dưới vòm. Vẽ theo px nên khung cao thấp thế nào hình cũng không bị kéo méo.
 */
const PAD = 3; // chừa chỗ cho nét viền ngoài và hào quang

const n = (value) => Math.round(value * 10) / 10;
const toPath = (commands) =>
  `${commands.map(([command, ...points]) => command + points.map(n).join(" ")).join("")}Z`;

/** Fantasy: vòm cong mềm, sườn thắt nhẹ, đáy bo tròn. */
function roundedSlice(width, height) {
  const x0 = PAD;
  const x1 = width - PAD;
  const y0 = PAD;
  const y1 = height - PAD;
  const w = x1 - x0;
  const waist = 18; // độ lõm ở cổ bánh
  const neck = y0 + Math.min(82, height * 0.24);
  const foot = waist * 0.6; // đáy xòe ra lại một chút so với cổ
  const round = 28;
  const side = y1 - neck;

  return toPath([
    ["M", x0 + waist, neck],
    ["C", x0 + waist * 0.3, neck - 6, x0, neck - 14, x0, neck - 28],
    ["C", x0, y0 + 16, x0 + w * 0.17, y0, x0 + w / 2, y0],
    ["C", x1 - w * 0.17, y0, x1, y0 + 16, x1, neck - 28],
    ["C", x1, neck - 14, x1 - waist * 0.3, neck - 6, x1 - waist, neck],
    ["C", x1 - waist * 1.35, neck + side * 0.3, x1 - foot, y1 - side * 0.4, x1 - foot, y1 - round],
    ["Q", x1 - foot, y1, x1 - foot - round, y1],
    ["L", x0 + foot + round, y1],
    ["Q", x0 + foot, y1, x0 + foot, y1 - round],
    ["C", x0 + foot, y1 - side * 0.4, x0 + waist * 1.35, neck + side * 0.3, x0 + waist, neck],
  ]);
}

/** Valorant: vòm đa giác vát 45°, hai bên sườn có ngạnh, đáy vát chéo. */
function tacticalSlice(width, height) {
  const x0 = PAD;
  const x1 = width - PAD;
  const y0 = PAD;
  const y1 = height - PAD;
  const w = x1 - x0;
  const waist = 17;
  const neck = y0 + 66;
  const step = 9; // độ cao mỗi bậc vát của vòm
  const shoulder = 17;
  const inner = w * 0.11; // nơi bậc thứ nhất và bậc thứ hai của vòm bắt đầu
  const ridge = w * 0.25;
  const notch = 7;
  const middle = (neck + y1) / 2;
  const half = Math.min(34, (y1 - neck) * 0.16);
  const cut = 18;
  const left = x0 + waist;
  const right = x1 - waist;

  return toPath([
    ["M", left, neck],
    ["L", x0 + 10, neck],
    ["L", x0, neck - 10],
    ["L", x0, y0 + step * 2 + shoulder],
    ["L", x0 + shoulder, y0 + step * 2],
    ["L", x0 + inner, y0 + step * 2],
    ["L", x0 + inner + step, y0 + step],
    ["L", x0 + ridge, y0 + step],
    ["L", x0 + ridge + step, y0],
    ["L", x1 - ridge - step, y0],
    ["L", x1 - ridge, y0 + step],
    ["L", x1 - inner - step, y0 + step],
    ["L", x1 - inner, y0 + step * 2],
    ["L", x1 - shoulder, y0 + step * 2],
    ["L", x1, y0 + step * 2 + shoulder],
    ["L", x1, neck - 10],
    ["L", x1 - 10, neck],
    ["L", right, neck],
    ["L", right, middle - half - notch],
    ["L", right - notch, middle - half],
    ["L", right - notch, middle + half],
    ["L", right, middle + half + notch],
    ["L", right, y1 - cut],
    ["L", right - cut, y1],
    ["L", left + cut, y1],
    ["L", left, y1 - cut],
    ["L", left, middle + half + notch],
    ["L", left + notch, middle + half],
    ["L", left + notch, middle - half],
    ["L", left, middle - half - notch],
  ]);
}

export function breadSlicePath(style, width, height) {
  return style === "fantasy" ? roundedSlice(width, height) : tacticalSlice(width, height);
}
