import { useState } from "react";
import { BookOpen, ChevronRight, Flag, MessageSquarePlus } from "lucide-react";
import { Compass } from "../icons";
import SupportDialog from "../support/SupportDialog";
import ReportUserForm from "../support/ReportUserForm";
import FeedbackForm from "../support/FeedbackForm";
import { startTour } from "../tour/tourStore";
import { useUserSettings } from "../../context/UserSettingsContext";
import { t } from "../../i18n";

const VIEWS = {
  report: {
    get title() { return t("Báo cáo vi phạm tiêu chuẩn cộng đồng"); },
    Form: ReportUserForm,
  },
  feedback: {
    get title() { return t("Gửi phản hồi & Góp ý"); },
    Form: FeedbackForm,
  },
};

function Action({ icon: Icon, title, description, onClick }) {
  return (
    <button type="button" onClick={onClick} className="gg-card flex w-full items-center gap-3 px-4 py-3.5 text-left">
      <span className="gg-cut-sm flex h-11 w-11 shrink-0 items-center justify-center bg-gg-accent/15 text-gg-accent">
        <Icon className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-gg-text">{title}</span>
        <span className="mt-0.5 block text-xs text-gg-muted">{description}</span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-gg-muted" />
    </button>
  );
}

function HelpCenter({ onClose }) {
  const { openModal } = useUserSettings();
  const [view, setView] = useState("");
  const [busy, setBusy] = useState(false);
  const current = VIEWS[view];

  return (
    <SupportDialog
      eyebrow="GGQuiz"
      title={current ? current.title : t("Trung tâm trợ giúp")}
      onClose={onClose}
      onBack={current ? () => setView("") : null}
      busy={busy}
    >
      {current ? (
        <current.Form onBusyChange={setBusy} onDone={onClose} />
      ) : (
        <div className="space-y-3">
          <Action
            icon={BookOpen}
            title={t("Hướng dẫn sử dụng chi tiết")}
            description={t("Cách dùng từng khu vực, quy định thi thật, rank, XP và GGCoin.")}
            onClick={() => openModal("guide")}
          />
          <Action
            icon={Compass}
            title={t("Xem lại hướng dẫn sử dụng trang web")}
            description={t("Đi một vòng các khu vực chính, từng bước một.")}
            onClick={() => {
              onClose();
              startTour("global");
            }}
          />
          <Action
            icon={Flag}
            title={t("Báo cáo vi phạm tiêu chuẩn cộng đồng")}
            description={t("Tên, ảnh đại diện, học liệu hay hành vi không phù hợp.")}
            onClick={() => setView("report")}
          />
          <Action
            icon={MessageSquarePlus}
            title={t("Gửi phản hồi & Góp ý")}
            description={t("Báo lỗi, đề xuất tính năng, ý tưởng mới.")}
            onClick={() => setView("feedback")}
          />
        </div>
      )}
    </SupportDialog>
  );
}

function HelpModal() {
  const { modal, closeModal } = useUserSettings();
  // Đóng là gỡ hẳn nên lần mở sau bắt đầu lại từ menu
  return modal === "help" ? <HelpCenter onClose={closeModal} /> : null;
}

export default HelpModal;
