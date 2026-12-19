// Cột "Trạng thái" và bộ lọc của trang Người dùng. Máy chủ lọc theo cùng các giá trị (services/adminUserService.js).
export const ACCOUNT_STATES = {
  active: { label: "Hoạt động", color: "green" },
  pending: { label: "Chờ xác minh", color: "orange" },
  banned: { label: "Đã khóa", color: "red" },
};

export const ACCOUNT_STATE_OPTIONS = Object.entries(ACCOUNT_STATES).map(([value, { label }]) => ({ value, label }));

/** Bị khóa được ưu tiên hơn chờ xác minh. */
export function accountStateOf(user) {
  if (user.status === "banned") return "banned";
  return user.emailPending ? "pending" : "active";
}
