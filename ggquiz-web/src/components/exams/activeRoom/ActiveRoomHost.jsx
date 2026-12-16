import { useNavigate } from "react-router-dom";
import ConfirmDialog from "../../common/ConfirmDialog";
import { t } from "../../../i18n";
import { closeActiveRoom, useActiveRoomNotice } from "./activeRoomStore";

/** Hộp thoại "đang ở một phòng thi khác" kèm nút quay lại phòng đó. Gắn một lần ở App. */
function ActiveRoomHost() {
  const active = useActiveRoomNotice();
  const navigate = useNavigate();
  const params = { code: active?.code || "", title: active?.examTitle || t("Bí kíp") };

  return (
    <ConfirmDialog
      open={Boolean(active)}
      title={t("Bạn đang ở một phòng thi khác")}
      message={
        active?.role === "host"
          ? t("Bạn đang tổ chức phòng thi {code} ({title}) chưa kết thúc. Mỗi tài khoản chỉ được tham gia hoặc tổ chức một phòng thi tại một thời điểm: hãy kết thúc hoặc hủy phòng đó trước.", params)
          : t("Bạn đang có lượt thi ở phòng {code} ({title}) chưa nộp bài. Mỗi tài khoản chỉ được tham gia hoặc tổ chức một phòng thi tại một thời điểm: hãy nộp bài hoặc rời phòng chờ trước.", params)
      }
      cancelLabel={t("Đóng")}
      confirmLabel={t("Quay lại phòng thi đang hoạt động")}
      onCancel={closeActiveRoom}
      onConfirm={() => {
        const path = active.path;
        closeActiveRoom();
        navigate(path);
      }}
    />
  );
}

export default ActiveRoomHost;
