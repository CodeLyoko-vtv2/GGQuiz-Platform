import { Avatar } from "antd";
import { UserOutlined } from "@ant-design/icons";

/** Chân dung agent người dùng đang chọn (ảnh trong public/agents, cùng bộ với web). */
export default function AgentAvatar({ user, size }) {
  const src = user?.selectedAgent ? `/agents/${user.selectedAgent}.png` : undefined;
  return <Avatar size={size} src={src} icon={<UserOutlined />} />;
}
