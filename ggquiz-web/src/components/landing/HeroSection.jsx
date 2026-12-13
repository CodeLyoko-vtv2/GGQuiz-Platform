import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowDown } from "lucide-react";
import { Sparkles } from "../icons";
import HeroMockup from "./HeroMockup";
import { t } from "../../i18n";

const EASE = [0.22, 1, 0.36, 1];

function HeroSection() {
  return (
    <section className="relative overflow-hidden px-5 pt-10 pb-20 sm:px-8 sm:pt-16 sm:pb-28">
      <div className="landing-grid pointer-events-none absolute inset-0 opacity-40" />
      <span className="gg-landing-watermark" aria-hidden="true">GGQUIZ</span>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,color-mix(in_srgb,var(--gg-accent)_16%,transparent),transparent_55%)]" />

      <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8">
        <div>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EASE }}
            className="gg-cut-sm mb-5 inline-flex items-center gap-2 border border-gg-accent/50 bg-gg-accent/10 px-3 py-1 font-display text-[11px] font-bold tracking-[0.2em] text-gg-accent uppercase"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {t("Nền tảng học ngoại ngữ đa tiện ích")}
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.08, ease: EASE }}
            className="font-display text-5xl leading-[0.98] font-bold text-white uppercase sm:text-6xl md:text-7xl lg:text-[5rem]"
          >
            {t("Mở khóa giới hạn {highlight} của bạn", {
              highlight: <span className="text-gg-accent">{t("ngoại ngữ")}</span>,
            })}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.18, ease: EASE }}
            className="mt-5 max-w-xl text-base leading-relaxed text-gg-muted sm:text-lg"
          >
            {t("Nền tảng học tập ngoại ngữ đa nền tảng. Tạo bộ thẻ, bí kíp cùng Thần thú hộ mệnh, ôn từ vựng bằng xấp bài xòe tay và luyện thi trong phòng thi thật.")}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.28, ease: EASE }}
            className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center"
          >
            <Link to="/register" className="gg-btn-primary px-7 py-3.5 text-base">
              {t("Bắt đầu học miễn phí")}
            </Link>
            <a href="#features" className="gg-btn px-7 py-3.5 text-base">
              {t("Tìm hiểu thêm")}
              <ArrowDown className="h-4 w-4" />
            </a>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.22, ease: EASE }}
        >
          <HeroMockup />
        </motion.div>
      </div>
    </section>
  );
}

export default HeroSection;
