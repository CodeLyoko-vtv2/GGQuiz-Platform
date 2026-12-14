// Điểm danh, chuỗi ngày liên tiếp và phần thưởng trong rương. Hàm thuần túy; `pick(n)` trả số
// nguyên ngẫu nhiên từ 0 đến n-1 để có thể thử bằng số định sẵn.

const DAILY_COIN = 50;
// Chuỗi quay vòng: hết 21 ngày thì các mốc rương bắt đầu lại, chuỗi vẫn đếm tiếp
const CYCLE_DAYS = 21;
const MILESTONES = { 5: "day5", 12: "day12", 21: "day21" };
const CHEST_KINDS = ["day5", "day12", "day21", "birthday"];
const MULTIPLIERS = [1.5, 1.75, 2];

// Nở trúng trợ thủ đã có (hoặc đã có đủ mọi trợ thủ) thì quy đổi
const DUPLICATE_REWARD = { coin: 400, shards: 2 };
const BIRTHDAY_REWARD = { coin: DAILY_COIN * 2, shards: 3 };

/** Chuỗi mới khi điểm danh; `yesterday` là ngày lịch liền trước ngày đang điểm danh. */
const nextStreak = (streak, lastDay, yesterday) => (lastDay && lastDay === yesterday ? streak + 1 : 1);

/** Chuỗi đang còn hiệu lực để hiển thị: đứt từ trước hôm qua thì là 0. */
const liveStreak = (streak, lastDay, today, yesterday) =>
  lastDay === today || lastDay === yesterday ? streak : 0;

/** Vị trí trong vòng 21 ngày (1..21), 0 khi chưa có chuỗi. */
const cycleDay = (streak) => (streak > 0 ? ((streak - 1) % CYCLE_DAYS) + 1 : 0);

const chestForStreak = (streak) => MILESTONES[cycleDay(streak)] || null;

/** Ngày lịch "YYYY-MM-DD" có phải sinh nhật không. Sinh 29/2 thì năm thường mừng vào 28/2. */
function isBirthday(dateOfBirth, day) {
  if (!dateOfBirth) return false;
  const born = new Date(dateOfBirth).toISOString().slice(5, 10);
  const year = Number(day.slice(0, 4));
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  return day.slice(5) === (born === "02-29" && !leap ? "02-28" : born);
}

/** Phần thưởng của một rương (chưa gồm trợ thủ của Rương Sinh Nhật). */
function rollChest(kind, pick) {
  if (kind === "birthday") return { ...BIRTHDAY_REWARD, eggs: 0 };
  return {
    coin: Math.round(DAILY_COIN * MULTIPLIERS[pick(MULTIPLIERS.length)]),
    shards: kind === "day5" ? 0 : 1 + pick(3),
    eggs: kind === "day21" ? 1 : 0,
  };
}

module.exports = {
  DAILY_COIN,
  CYCLE_DAYS,
  CHEST_KINDS,
  DUPLICATE_REWARD,
  nextStreak,
  liveStreak,
  cycleDay,
  chestForStreak,
  isBirthday,
  rollChest,
};
