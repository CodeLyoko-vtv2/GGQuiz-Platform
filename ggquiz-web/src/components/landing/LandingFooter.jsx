import { Link } from "react-router-dom";

function FacebookIcon({ className = "" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M14 8h3V4h-3c-2.8 0-5 2.2-5 5v2H6v4h3v7h4v-7h3.2l.8-4H13V9c0-.6.4-1 1-1Z" />
    </svg>
  );
}

function GithubIcon({ className = "" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 2C6.5 2 2 6.6 2 12.2c0 4.5 2.9 8.3 6.9 9.6.5.1.7-.2.7-.5v-1.8c-2.8.6-3.4-1.4-3.4-1.4-.4-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.6 2.4 1.1 3 .9.1-.7.4-1.1.6-1.4-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.8 1 .8-.2 1.6-.3 2.4-.3s1.6.1 2.4.3c2-.1.3 2.8 1 2.8 1 .6.7 1 1.6 1 2.7 0 3.9-2.4 4.7-4.6 5 .4.3.7 1 .7 2v2.9c0 .3.2.6.7.5 4-1.3 6.9-5.1 6.9-9.6C22 6.6 17.5 2 12 2Z" />
    </svg>
  );
}

function YoutubeIcon({ className = "" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M23 12.4s0-3.4-.4-4.9c-.2-.9-.9-1.6-1.8-1.8C18.9 5.3 12 5.3 12 5.3s-6.9 0-8.8.4c-.9.2-1.6.9-1.8 1.8C1 9 1 12.4 1 12.4s0 3.4.4 4.9c.2.9.9 1.6 1.8 1.8 1.9.4 8.8.4 8.8.4s6.9 0 8.8-.4c.9-.2 1.6-.9 1.8-1.8.4-1.5.4-4.9.4-4.9ZM9.8 15.6V9.2l5.8 3.2-5.8 3.2Z" />
    </svg>
  );
}

const PRODUCT = [
  { href: "#features", label: "Tính năng" },
  { href: "#features", label: "Flashcard" },
  { href: "#features", label: "AI Chat" },
  { href: "#features", label: "Trắc nghiệm" },
];

const SUPPORT = [
  { href: "#how-it-works", label: "Hướng dẫn" },
  { href: "#cta", label: "Điều khoản" },
  { href: "#cta", label: "Bảo mật" },
];

const SOCIAL = [
  { href: "https://www.facebook.com", label: "Facebook", icon: FacebookIcon },
  { href: "https://github.com/CodeLyoko-vtv2/GGQuiz-Platform", label: "GitHub", icon: GithubIcon },
  { href: "https://www.youtube.com", label: "YouTube", icon: YoutubeIcon },
];

function LandingFooter() {
  return (
    <footer className="border-t border-[#8E97FD]/20 bg-[#0e0e12] px-5 pt-14 pb-8 sm:px-8">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2.5">
            <img src="/logo-icon.png" alt="" className="h-9 w-9 object-cover" />
            <span className="font-display text-lg font-bold tracking-[0.14em] text-white uppercase">
              GGQuiz
            </span>
          </div>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-[#A1A1AA]">
            Nền tảng học tập ngoại ngữ đa tiện ích: flashcard, đề thi và Trợ thủ.
          </p>
        </div>

        <div>
          <p className="font-display text-sm font-bold tracking-[0.16em] text-white uppercase">
            Sản phẩm
          </p>
          <ul className="mt-4 space-y-2.5">
            {PRODUCT.map((item) => (
              <li key={item.label}>
                <a href={item.href} className="text-sm text-[#A1A1AA] transition hover:text-white">
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="font-display text-sm font-bold tracking-[0.16em] text-white uppercase">
            Hỗ trợ
          </p>
          <ul className="mt-4 space-y-2.5">
            {SUPPORT.map((item) => (
              <li key={item.label}>
                <a href={item.href} className="text-sm text-[#A1A1AA] transition hover:text-white">
                  {item.label}
                </a>
              </li>
            ))}
            <li>
              <Link to="/login" className="text-sm text-[#A1A1AA] transition hover:text-white">
                Đăng nhập
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="font-display text-sm font-bold tracking-[0.16em] text-white uppercase">
            Kết nối
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {SOCIAL.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.label}
                  href={item.href}
                  target={item.href.startsWith("http") ? "_blank" : undefined}
                  rel={item.href.startsWith("http") ? "noreferrer" : undefined}
                  aria-label={item.label}
                  className="grid h-10 w-10 place-items-center border border-[#8E97FD]/25 text-[#A1A1AA] transition hover:border-[#8E97FD] hover:text-white"
                >
                  <Icon className="h-4 w-4" />
                </a>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mx-auto mt-12 max-w-6xl border-t border-[#8E97FD]/15 pt-6 text-center text-xs text-[#A1A1AA] sm:text-left">
        © 2026 GGQuiz Platform. All rights reserved.
      </div>
    </footer>
  );
}

export default LandingFooter;
