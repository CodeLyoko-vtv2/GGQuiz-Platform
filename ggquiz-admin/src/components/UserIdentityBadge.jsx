import { Typography } from "antd";

/** Danh tính hai dòng: tên hiển thị ở trên, @username ngay bên dưới. */
export default function UserIdentityBadge({ user, fallback = "—", strong = true }) {
  return (
    <div style={{ minWidth: 0, textAlign: "left", overflowWrap: "anywhere" }}>
      <div>
        <Typography.Text strong={strong}>{user?.displayName || fallback}</Typography.Text>
      </div>
      {user?.username ? (
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          @{user.username}
        </Typography.Text>
      ) : null}
    </div>
  );
}
