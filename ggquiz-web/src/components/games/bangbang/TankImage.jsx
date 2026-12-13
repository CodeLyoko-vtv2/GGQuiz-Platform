import { useState } from "react";
import { Bot } from "lucide-react";
import { spriteUrl } from "./sprites";

/** Ảnh đại diện chiến xa; thiếu tệp thì hiện biểu tượng cùng màu. */
export default function TankImage({ tank, className = "" }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <Bot className={className} style={{ color: tank.color }} aria-hidden="true" />;
  return (
    <img
      src={spriteUrl(tank.sprite)}
      alt=""
      loading="lazy"
      draggable="false"
      className={`object-contain ${className}`}
      onError={() => setFailed(true)}
    />
  );
}
