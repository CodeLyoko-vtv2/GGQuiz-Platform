import VisibilityModal from "../VisibilityModal";
import { EXAM_VISIBILITY_OPTIONS } from "../../utils/examVisibility";

function ExamPrivacyModal(props) {
  return (
    <VisibilityModal
      {...props}
      options={EXAM_VISIBILITY_OPTIONS}
      description="Chọn rõ trước khi tạo đề. Hệ thống không tự gán Công khai hay Riêng tư giúp bạn."
      noLinkMessage="Liên kết đầy đủ sẽ có sau khi bạn tạo đề thi."
    />
  );
}

export default ExamPrivacyModal;
