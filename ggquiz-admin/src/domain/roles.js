// Hai vai trò tài khoản, khớp backend domain/roles.js. Người dùng được lưu là STUDENT;
// TEACHER của dữ liệu cũ được backend trả về như Người dùng.
export const ROLE_OPTIONS = [
  { value: "ADMIN", label: "Quản trị viên" },
  { value: "STUDENT", label: "Người dùng" },
];

export const roleLabel = (role) => (role === "ADMIN" ? "Quản trị viên" : "Người dùng");
