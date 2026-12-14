import toast from "react-hot-toast";
import { SOCIAL_ICONS } from "./SocialIcons";
import { SHARE_PLATFORMS } from "../../domain/shareTargets";
import { copyText } from "../../utils/clipboard";
import { t } from "../../i18n";

const openTab = (url, features = "") => window.open(url, "_blank", `noopener,noreferrer${features}`);

/** Điện thoại, máy tính bảng: có bảng chia sẻ của hệ điều hành, tiện hơn chép rồi dán. */
const hasNativeShare = () => Boolean(navigator.share) && window.matchMedia("(pointer: coarse)").matches;

async function shareTo(platform, { url, title, message }) {
  if (platform.href) {
    openTab(platform.href(url, message), ",width=600,height=640");
    return;
  }
  if (hasNativeShare()) {
    try {
      await navigator.share({ title, text: message, url });
      return;
    } catch (error) {
      if (error.name === "AbortError") return; // người dùng tự đóng bảng chia sẻ
    }
  }
  // Chép trước khi mở tab mới: tab mới lấy mất tiêu điểm thì không chép được nữa
  const copying = copyText(`${message}\n${url}`);
  openTab(platform.open);
  if (await copying) {
    toast.success(t("Đã sao chép liên kết — dán vào bài đăng/tin nhắn để chia sẻ!"), { duration: 6000 });
  } else {
    toast.error(t("Không thể sao chép liên kết. Hãy chép thủ công."));
  }
}

function SocialShareGrid({ url, title, message, onShared }) {
  return (
    <ul aria-label={t("Chia sẻ qua mạng xã hội")} className="grid grid-cols-4 gap-2 sm:grid-cols-7">
      {SHARE_PLATFORMS.map((platform) => {
        const Glyph = SOCIAL_ICONS[platform.id];
        return (
          <li key={platform.id}>
            <button
              type="button"
              data-sfx
              data-platform={platform.id}
              onClick={() => {
                onShared?.();
                shareTo(platform, { url, title, message });
              }}
              title={t("Chia sẻ trên {name}", { name: platform.name })}
              aria-label={t("Chia sẻ trên {name}", { name: platform.name })}
              className="gg-tool flex aspect-square w-full flex-col items-center justify-center gap-1.5 !px-0"
            >
              <Glyph />
              <span className="max-w-full truncate text-[10px] font-semibold tracking-tighter">{platform.name}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export default SocialShareGrid;
