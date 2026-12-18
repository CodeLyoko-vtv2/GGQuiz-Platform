import { test } from "node:test";
import assert from "node:assert/strict";
import { assignSlot, autoFill, gattaiName, GATTAI_SLOTS, isComplete, nextEmptySlot } from "../src/domain/gattai.js";
import { BUBBLE_KINDS, bubbleFrame, bubbleShape } from "../src/domain/bubbleShapes.js";
import {
  bubbleText,
  dreamAt,
  DREAMS,
  greetingFor,
  kindForEvent,
  kindForText,
  pickReminder,
  REMINDER_COOLDOWN,
} from "../src/domain/companionDialogue.js";

/* ---------- Gattai ---------- */

test("gattaiName lấy từ đầu theo thứ tự vị trí, không lặp từ", () => {
  assert.equal(
    gattaiName(["Sư Tử Cuồng Nộ", "Cá Mập Biển Sâu", "Đại Bàng Kiêu Hãnh", "Bò Tót Dũng Mãnh", "Hào Hoa Cọp Trắng"]),
    "Hợp Thể: Sư Cá Đại Bò Hào"
  );
  assert.equal(gattaiName(["Huyết Dơi Hầu Cận", "Huyết Dơi Bá Tước", "Thánh Giáp Trùng"]), "Hợp Thể: Huyết Dơi Thánh");
});

test("assignSlot đổi chỗ khi Siêu thú đã ở vị trí khác", () => {
  const slots = assignSlot({ head: 1, rightArm: 2 }, "head", 2);
  assert.equal(slots.head, 2);
  assert.equal(slots.rightArm, 1);
});

test("autoFill lấp các vị trí trống theo thứ tự lắp ráp", () => {
  const slots = autoFill({ leftArm: 9 }, [1, 9, 2, 3, 4, 5]);
  assert.deepEqual(slots, { head: 1, rightArm: 2, leftArm: 9, rightLeg: 3, leftLeg: 4 });
  assert.ok(isComplete(slots));
  assert.equal(nextEmptySlot(slots), null);
  assert.equal(nextEmptySlot({}), GATTAI_SLOTS[0]);
});

/* ---------- Bong bóng ---------- */

test("bubbleShape vẽ được cả 9 sắc thái với đường viền hợp lệ", () => {
  assert.equal(BUBBLE_KINDS.length, 9);
  for (const kind of BUBBLE_KINDS) {
    const shape = bubbleShape(kind, 220, 70, 3);
    assert.match(shape.body, /^M/, kind);
    assert.doesNotMatch(shape.body + shape.tail, /NaN|undefined/, kind);
    const [, , vw, vh] = shape.viewBox.split(" ").map(Number);
    assert.ok(vw >= 220 && vh > 70, kind);
  }
});

/** Điểm (x, y) nằm trong đa giác "M x y L x y ... Z" (viền gai, sóng). */
function insidePolygon(d, x, y) {
  const points = d.replace(/[MZ]/g, "").split("L").map((pair) => pair.trim().split(" ").map(Number));
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i];
    const [xj, yj] = points[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

test("bubbleFrame: viền bao trọn bốn góc khối chữ, dù chữ một dòng dài hay nhiều dòng", () => {
  for (const [cw, ch] of [[240, 19], [200, 60], [120, 90], [60, 19]]) {
    for (const kind of ["roar", "blast", "spooky", "shout"]) {
      const { w, h, pad } = bubbleFrame(kind, cw, ch);
      assert.ok(Math.abs(pad[1] * 2 + cw - w) < 0.01 && Math.abs(pad[0] * 2 + ch - h) < 0.01, kind);
      const { body } = bubbleShape(kind, w, h, 4);
      for (const [x, y] of [[pad[3], pad[0]], [w - pad[1], pad[0]], [pad[3], h - pad[2]], [w - pad[1], h - pad[2]]]) {
        assert.ok(insidePolygon(body, x, y), `${kind} ${cw}×${ch}: góc (${x}, ${y}) lọt ra ngoài viền`);
      }
    }
    // Elip trơn (CƠ BẢN, THÌ THẦM): kiểm bằng phương trình elip
    const { w, h, pad } = bubbleFrame("basic", cw, ch);
    const rx = w / 2 - 3;
    const ry = h / 2 - 3;
    const value = ((w / 2 - pad[3]) / rx) ** 2 + ((h / 2 - pad[0]) / ry) ** 2;
    assert.ok(value < 1, `basic ${cw}×${ch}`);
  }
});

test("bubbleFrame: dòng chữ dài chỉ phình chủ yếu theo chiều cao, khung kỹ thuật số giữ lề cố định", () => {
  const line = bubbleFrame("basic", 240, 19);
  assert.ok(line.pad[1] < 30, "lề ngang nhỏ cho dòng dài");
  assert.deepEqual(bubbleFrame("tech", 200, 40), { w: 252, h: 68, pad: [14, 26, 14, 26] });
});

test("bubbleShape ổn định với cùng hạt giống", () => {
  assert.deepEqual(bubbleShape("roar", 200, 60, 5), bubbleShape("roar", 200, 60, 5));
});

test("SUY NGẪM có vòng tròn, MƠ MÀNG và CƠ BẢN có đuôi nhọn", () => {
  assert.ok(bubbleShape("think", 200, 60).dots.length >= 3);
  assert.ok(bubbleShape("dream", 200, 60).tail);
  assert.ok(bubbleShape("basic", 200, 60).tail);
});

/* ---------- Lời thoại ---------- */

test("kindForText chọn sắc thái theo nội dung", () => {
  assert.equal(kindForText("TUYỆT VỜI QUÁ BẠN ƠI"), "blast");
  assert.equal(kindForText("Giỏi lắm!! Tiếp nào"), "roar");
  assert.equal(kindForText("Mách nhỏ: ôn lại thẻ khó trước"), "whisper");
  assert.equal(kindForText("Cẩn thận kẻo mất chuỗi"), "spooky");
  assert.equal(kindForText("Tỉ lệ đúng của bạn là 82%"), "tech");
  assert.equal(kindForText("Vì sao câu này sai nhỉ?"), "think");
  assert.equal(kindForText("Cố lên!"), "shout");
  assert.equal(kindForText("Chào bạn."), "basic");
});

test("kindForEvent", () => {
  assert.equal(kindForEvent({ type: "reward", rankUp: true }), "blast");
  assert.equal(kindForEvent({ type: "reward", xp: 5, resonance: true }), "roar");
  assert.equal(kindForEvent({ type: "dream" }), "dream");
  assert.equal(kindForEvent(null), "basic");
});

test("bubbleText bỏ markdown và cắt ở cuối câu", () => {
  assert.deepEqual(bubbleText("**Đậm** và [link](http://x)"), { text: "Đậm và link", more: false });
  const long = `${"Câu một dài. ".repeat(30)}`;
  const cut = bubbleText(long, 100);
  assert.ok(cut.more);
  assert.ok(cut.text.length <= 101);
  assert.match(cut.text, /\.…$/);
});

test("greetingFor theo giờ", () => {
  assert.equal(greetingFor(2).kind, "spooky");
  assert.ok(greetingFor(8).key.startsWith("Chào buổi sáng"));
});

test("pickReminder: buổi tối ưu tiên giữ chuỗi, rồi tôn trọng thời gian chờ", () => {
  const now = 1_000_000_000_000;
  const state = { hour: 21, checkedInToday: false, streak: 6, eggsReady: 1 };
  const first = pickReminder(state, {}, now);
  assert.equal(first.key, "streak");
  assert.equal(first.kind, "spooky");
  const second = pickReminder(state, { streak: now, checkIn: now }, now);
  assert.equal(second.key, "egg");
  assert.equal(second.action.type, "hatch");
  const later = pickReminder(state, { streak: now }, now + REMINDER_COOLDOWN.streak);
  assert.equal(later.key, "streak");
});

test("pickReminder nhắc chặng hành trang dang dở, và im lặng khi không có gì", () => {
  const reminder = pickReminder({ checkedInToday: true, backpack: { id: 4, name: "IELTS", left: 2 } }, {}, 0);
  assert.equal(reminder.action.target, "/folder/4");
  assert.equal(pickReminder({ checkedInToday: true }, {}, 0), null);
});

test("dreamAt quay vòng an toàn cả với số âm", () => {
  assert.equal(dreamAt(0), DREAMS[0]);
  assert.equal(dreamAt(DREAMS.length), DREAMS[0]);
  assert.equal(dreamAt(-1), DREAMS.at(-1));
});
