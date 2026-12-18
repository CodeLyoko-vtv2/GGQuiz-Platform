import VisibilityModal from "../VisibilityModal";
import { EXAM_VISIBILITY_OPTIONS } from "../../utils/examVisibility";
import { t } from "../../i18n";

function ExamPrivacyModal(props) {
  return (
    <VisibilityModal
      {...props}
      options={EXAM_VISIBILITY_OPTIONS}
      description={t("Chọn rõ trước khi tạo bí kíp. Hệ thống không tự gán Công khai hay Riêng tư giúp bạn.")}
      noLinkMessage={t("Liên kết đầy đủ sẽ có sau khi bạn tạo bí kíp.")}
    />
  );
}

export default ExamPrivacyModal;
