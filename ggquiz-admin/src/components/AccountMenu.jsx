import { useEffect, useId, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  DownOutlined,
  ExportOutlined,
  HistoryOutlined,
  LockOutlined,
  LogoutOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { useAuth } from "../auth/AuthContext";
import AgentAvatar from "./AgentAvatar";
import { roleLabel } from "../domain/roles";
import { WEB_URL } from "../api/client";

/**
 * Menu tài khoản góc phải thanh đầu trang: thông tin người đang đăng nhập và 3 nhóm thao tác.
 * Đóng khi bấm ra ngoài, nhấn Esc hoặc chọn một mục; phím mũi tên đi giữa các mục.
 */
export default function AccountMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    // Mở bằng bàn phím thì đưa tiêu điểm vào mục đầu tiên
    rootRef.current?.querySelector('[role="menuitem"]')?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const go = (path) => {
    setOpen(false);
    navigate(path);
  };

  const onMenuKey = (event) => {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const items = [...rootRef.current.querySelectorAll('[role="menuitem"]')];
    const index = items.indexOf(document.activeElement);
    const next =
      event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : (index + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
    items[next]?.focus();
  };

  const groups = [
    {
      label: "Tài khoản & Bảo mật",
      items: [
        { key: "profile", icon: <UserOutlined />, label: "Hồ sơ của tôi", onSelect: () => go("/profile") },
        { key: "security", icon: <LockOutlined />, label: "Đổi mật khẩu & Bảo mật", onSelect: () => go("/profile?tab=security") },
      ],
    },
    {
      label: "Vận hành nhanh",
      items: [
        { key: "activity", icon: <HistoryOutlined />, label: "Nhật ký hoạt động", onSelect: () => go("/activity") },
        {
          key: "web",
          icon: <ExportOutlined />,
          label: "Về trang người dùng",
          hint: "Mở GGQuiz ở thẻ mới",
          onSelect: () => {
            setOpen(false);
            window.open(WEB_URL, "_blank", "noopener,noreferrer");
          },
        },
      ],
    },
  ];

  return (
    <div className="account-menu" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className="admin-user"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        <AgentAvatar user={user} />
        <span className="admin-user-meta">
          <span className="admin-user-name">{user?.displayName || "Admin"}</span>
          <span className="admin-user-role">{roleLabel(user?.role)}</span>
        </span>
        <DownOutlined className={`account-menu__caret ${open ? "is-open" : ""}`} aria-hidden="true" />
      </button>

      {open ? (
        <div id={menuId} className="account-menu__panel" role="menu" aria-label="Tài khoản" onKeyDown={onMenuKey}>
          <div className="account-menu__head">
            <AgentAvatar user={user} size={44} />
            <div className="account-menu__who">
              <strong>{user?.displayName}</strong>
              <span>{user?.email}</span>
              <span className="account-menu__badge">{roleLabel(user?.role)}</span>
            </div>
          </div>
          {groups.map((group) => (
            <div key={group.label} className="account-menu__group" role="group" aria-label={group.label}>
              <p className="account-menu__label">{group.label}</p>
              {group.items.map((item) => (
                <button key={item.key} type="button" role="menuitem" className="account-menu__item" onClick={item.onSelect}>
                  {item.icon}
                  <span>
                    {item.label}
                    {item.hint ? <small>{item.hint}</small> : null}
                  </span>
                </button>
              ))}
            </div>
          ))}
          <div className="account-menu__divider" role="separator" />
          <button
            type="button"
            role="menuitem"
            className="account-menu__item account-menu__item--danger"
            onClick={() => {
              setOpen(false);
              logout();
              navigate("/login", { replace: true });
            }}
          >
            <LogoutOutlined />
            <span>Đăng xuất</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
