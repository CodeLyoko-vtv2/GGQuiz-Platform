import { displayNameOf } from "../../domain/username";

function AvatarMark({ user, size = "md", className = "" }) {
  const initial = Array.from(displayNameOf(user, "U"))[0].toUpperCase();
  const box = size === "lg" ? "h-16 w-16 text-2xl" : size === "xl" ? "h-24 w-24 text-3xl" : "h-10 w-10 text-sm";
  if (user?.avatar) {
    return (
      <img
        src={user.avatar}
        alt={displayNameOf(user, "Avatar")}
        className={`gg-avatar ${box} rounded-full object-cover ring-2 ring-gg-accent/70 ${className}`}
      />
    );
  }
  return (
    <span
      className={`gg-avatar inline-flex ${box} items-center justify-center rounded-full bg-gg-accent font-bold text-gg-on-accent ${className}`}
    >
      {initial}
    </span>
  );
}

export default AvatarMark;
