/**
 * Vị trí các lá bài trên bàn (hàm thuần túy, đơn vị px). Lá dùng tỉ lệ 5:7.
 * `places[i]` ứng với lá thứ i tính từ trên xuống: góc trên trái, độ nghiêng và thứ tự đè.
 * `height` là chiều cao sân khấu: lá thu nhỏ để cả vùng học nằm gọn trong một màn hình.
 */
const RATIO = 1.4;
const SIDE = 8;
const STACK = { maxWidth: 290, minHeightFit: 150, tilt: 2.5, peek: 16, narrowPeek: 14, narrowBelow: 420, pad: 12 };
// Hẹp hơn minWidth thì chữ trên lá khó đọc: chuyển sang hai hàng, không đủ chỗ thì vuốt ngang
const FAN = { minWidth: 160, maxWidth: 290, wrapWidth: 220, gap: 10, tilt: 1.5, arc: 4, pad: 16, swipeBelow: 520 };

const sin = (degrees) => Math.sin((degrees * Math.PI) / 180);

/** Xếp chồng: lá sau hé mép phải và nghiêng thêm một nấc. */
export function stackLayout(count, width, height = Infinity) {
  const peek = width < STACK.narrowBelow ? STACK.narrowPeek : STACK.peek;
  const steps = count - 1;
  const maxTilt = steps * STACK.tilt;
  // Phần chiều ngang tăng thêm do lá cuối nghiêng, tính theo bề rộng lá
  const lean = RATIO * sin(maxTilt);
  const widthFit = Math.floor((width - SIDE * 2 - steps * peek) / (1 + lean));
  const heightFit = Math.floor((height - STACK.pad * 2 - 2) / (RATIO + sin(maxTilt)));
  const cardWidth = Math.min(STACK.maxWidth, widthFit, Math.max(STACK.minHeightFit, heightFit));
  const cardHeight = Math.round(cardWidth * RATIO);
  const left = (width - cardWidth * (1 + lean) - steps * peek) / 2;
  const top = Math.ceil((cardWidth * sin(maxTilt)) / 2) + STACK.pad;

  const places = Array.from({ length: count }, (_, i) => ({
    // Bù nửa độ lệch do xoay quanh tâm để đáy các lá vẫn chụm lại như cầm trên tay
    x: left + i * peek + (sin(i * STACK.tilt) * cardHeight) / 2,
    y: top,
    rotate: i * STACK.tilt,
    order: count - i,
  }));
  return { cardWidth, cardHeight, places, width, height: cardHeight + top * 2 };
}

/** Xòe quạt: mọi lá hiện trọn, không che nhau. */
export function fanLayout(count, width, height = Infinity) {
  const arcAt = (columns) => ((columns - 1) / 2) ** 2 * FAN.arc;
  const widthFit = (columns) => Math.floor((width - SIDE * 2 - FAN.gap * (columns - 1)) / columns);
  const heightFit = (rows, columns) => Math.floor((height - FAN.pad * (rows + 1) - arcAt(columns)) / rows / RATIO);
  let columns = count;
  let cardWidth = Math.min(FAN.maxWidth, widthFit(count), Math.max(FAN.minWidth, heightFit(1, count)));
  let swipe = false;

  if (cardWidth < FAN.minWidth) {
    const half = Math.ceil(count / 2);
    if (width >= FAN.swipeBelow && heightFit(2, half) >= FAN.minWidth) {
      columns = half;
      cardWidth = Math.min(FAN.wrapWidth, widthFit(half), heightFit(2, half));
    } else {
      swipe = true;
      const preferred = Math.max(FAN.minWidth, Math.min(width * 0.68, heightFit(1, 1)));
      cardWidth = Math.round(Math.min(FAN.wrapWidth, preferred));
    }
  }

  const cardHeight = Math.round(cardWidth * RATIO);
  const rows = Math.ceil(count / columns);
  const rowWidth = (cards) => cards * cardWidth + (cards - 1) * FAN.gap;
  const trackWidth = swipe ? rowWidth(count) + SIDE * 2 : width;
  const arcOf = (offset) => (swipe ? 0 : offset * offset * FAN.arc);

  const places = Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / columns);
    const column = i % columns;
    const inRow = Math.min(columns, count - row * columns);
    const offset = column - (inRow - 1) / 2;
    return {
      x: (trackWidth - rowWidth(inRow)) / 2 + column * (cardWidth + FAN.gap),
      y: FAN.pad + row * (cardHeight + FAN.pad) + arcOf(offset),
      rotate: swipe ? 0 : offset * FAN.tilt,
      order: i + 1,
    };
  });

  const fanHeight = FAN.pad + rows * (cardHeight + FAN.pad) + arcOf((columns - 1) / 2);
  return { cardWidth, cardHeight, places, width: trackWidth, height: fanHeight, swipe };
}
