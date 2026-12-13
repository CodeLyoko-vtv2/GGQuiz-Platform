import { useNavigate, useParams } from "react-router-dom";
import JoinExamModal from "../../components/exams/JoinExamModal";
import { FEATURES } from "../../domain/features";

/**
 * /join/:code: liên kết mời vào phòng thi do giám thị chia sẻ. Mở hộp thoại có sẵn mã, người nhận
 * tự bấm "Bắt đầu thi" nên chỉ mở liên kết thì chưa bị ghi tên vào phòng.
 */
function JoinRoom() {
  const { code } = useParams();
  const navigate = useNavigate();

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gg-bg">
      <JoinExamModal
        open
        initialCode={code.toUpperCase()}
        onClose={() => navigate(FEATURES.scrolls.path)}
        onJoined={() => {}}
      />
    </div>
  );
}

export default JoinRoom;
