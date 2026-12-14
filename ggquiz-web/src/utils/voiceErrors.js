// Lời báo cho các mã lỗi nhận diện giọng nói của trình duyệt (hooks/useSpeechInput).
import { msg, t } from "../i18n";

const VOICE_ERRORS = {
  unsupported: msg("Trình duyệt này chưa hỗ trợ nhập bằng giọng nói. Hãy dùng Chrome, Edge hoặc Safari."),
  "not-allowed": msg("Bạn chưa cho phép dùng micro. Hãy cấp quyền micro cho trang web rồi thử lại."),
  "service-not-allowed": msg("Trình duyệt đang chặn nhận diện giọng nói. Hãy cấp quyền micro rồi thử lại."),
  "audio-capture": msg("Không tìm thấy micro. Hãy kiểm tra thiết bị thu âm."),
  network: msg("Không kết nối được dịch vụ nhận diện giọng nói. Hãy kiểm tra mạng rồi thử lại."),
  "no-speech": msg("Mình chưa nghe thấy gì. Hãy bấm micro và nói lại."),
  "language-not-supported": msg("Trình duyệt chưa nhận diện được ngôn ngữ này."),
};

export const voiceErrorMessage = (code) =>
  t(VOICE_ERRORS[code] || msg("Không nhận diện được giọng nói. Hãy thử lại."));
