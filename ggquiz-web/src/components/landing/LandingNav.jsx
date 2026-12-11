import { Link } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useState } from "react";

const LINKS = [
  { href: "#features", label: "Tính năng" },
  { href: "#how-it-works", label: "Lộ trình" },
  { href: "#cta", label: "Tham gia" },
];

function LandingNav() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-[#8E97FD]/20 bg-[#121216]/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
        <a href="#top" className="flex items-center gap-2.5">
          <img src="/logo-icon.png" alt="" className="h-9 w-9 object-cover" />
          <span className="font-display text-lg font-bold tracking-[0.14em] text-white uppercase">
            GGQuiz
          </span>
        </a>

        <nav className="hidden items-center gap-8 md:flex">
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="font-display text-sm font-semibold tracking-[0.12em] text-[#A1A1AA] uppercase transition hover:text-white"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Link to="/login" className="gg-btn px-4 py-2 text-sm">
            Đăng nhập
          </Link>
          <Link to="/register" className="gg-btn-primary px-4 py-2 text-sm">
            Bắt đầu học
          </Link>
        </div>

        <button
          type="button"
          className="gg-cut-sm grid h-10 w-10 place-items-center border border-[#8E97FD]/30 text-white md:hidden"
          aria-label={open ? "Đóng menu" : "Mở menu"}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open ? (
        <div className="border-t border-[#8E97FD]/20 bg-[#121216] px-5 py-4 md:hidden">
          <nav className="flex flex-col gap-3">
            {LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="font-display text-sm font-semibold tracking-wide text-[#A1A1AA] uppercase"
              >
                {link.label}
              </a>
            ))}
            <div className="mt-2 flex gap-2">
              <Link to="/login" className="gg-btn flex-1 py-2.5 text-sm">
                Đăng nhập
              </Link>
              <Link to="/register" className="gg-btn-primary flex-1 py-2.5 text-sm">
                Bắt đầu học
              </Link>
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}

export default LandingNav;
