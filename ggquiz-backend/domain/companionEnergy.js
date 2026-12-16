// Năng lượng trò chuyện của Siêu thú hộ mệnh: mỗi câu trả lời tốn 1 điểm, điểm tự hồi theo thời gian
// (thay cho hạn mức theo ngày / tuần cũ, phải chờ tới hôm sau hay tuần sau mới hỏi lại được).
// Hết năng lượng thì Siêu thú ngủ (web: bong bóng MƠ MÀNG) tới khi hồi đủ 1 điểm. Hàm thuần túy.

const ENERGY = {
  // Mỗi điểm hồi sau ngần này phút; dạng Gattai hồi nhanh hơn (RESONANCE.regen trong domain/gattai.js)
  regenMinutes: 2,
  // Chặn chi phí AI: tổng số câu trả lời trong một ngày (giờ Việt Nam) tối đa = dung lượng × hệ số này
  dailyCapFactor: 4,
};

const clampEnergy = (value, max) => Math.max(0, Math.min(max, value));

/** Thời gian hồi 1 điểm (ms). `factor` > 1 là hồi nhanh hơn. */
const regenMs = (factor = 1) => (ENERGY.regenMinutes * 60000) / Math.max(1, factor);

/**
 * Năng lượng hiện tại. `state`: { energy, energyAt } như lưu trong cơ sở dữ liệu (energy null = đầy).
 */
function currentEnergy(state, max, now = new Date(), factor = 1) {
  if (state?.energy === null || state?.energy === undefined || !state.energyAt) return max;
  const elapsed = Math.max(0, new Date(now).getTime() - new Date(state.energyAt).getTime());
  return clampEnergy(state.energy + elapsed / regenMs(factor), max);
}

/** Ảnh chụp để trả cho trình duyệt: điểm hiện có (làm tròn xuống), tối đa, bao lâu nữa có điểm kế tiếp / đầy. */
function energySnapshot(state, max, now = new Date(), factor = 1) {
  const value = currentEnergy(state, max, now, factor);
  const step = regenMs(factor);
  const fraction = value - Math.floor(value);
  return {
    current: Math.floor(value + 1e-9),
    max,
    nextInMs: value >= max ? 0 : Math.ceil((1 - fraction) * step),
    fullInMs: value >= max ? 0 : Math.ceil((max - value) * step),
    regenMs: step,
  };
}

/** Tiêu 1 điểm: trạng thái mới, hoặc null khi chưa đủ 1 điểm. */
function spendEnergy(state, max, now = new Date(), factor = 1) {
  const value = currentEnergy(state, max, now, factor);
  if (value < 1) return null;
  return { energy: value - 1, energyAt: new Date(now) };
}

const dailyCap = (max) => Math.max(1, Math.round(max * ENERGY.dailyCapFactor));

module.exports = { ENERGY, regenMs, currentEnergy, energySnapshot, spendEnergy, dailyCap };
