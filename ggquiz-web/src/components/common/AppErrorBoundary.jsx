import { Component } from "react";
import { useLocation } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import GGQuizLogo from "../brand/GGQuizLogo";
import { t } from "../../i18n";

// Bản mới vừa triển khai thì gói mã cũ của trang không còn: tải lại là đủ
const isChunkError = (error) => /dynamically imported module|Loading chunk|Importing a module script failed/i.test(String(error?.message || error));

function ErrorScreen({ error, onRetry }) {
  return (
    <div role="alert" className="flex min-h-[70vh] flex-col items-center justify-center bg-gg-bg px-5 py-16 text-center text-gg-text">
      <GGQuizLogo className="h-14 w-14" />
      <p className="mt-4 font-mono text-xs tracking-[0.2em] text-gg-accent-text">ERROR // {isChunkError(error) ? "UPDATE" : "UNEXPECTED"}</p>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-wide uppercase">
        {isChunkError(error) ? t("GGQuiz vừa được cập nhật") : t("Đã có lỗi bất ngờ")}
      </h1>
      <p className="mt-3 max-w-md text-sm text-gg-muted">
        {isChunkError(error)
          ? t("Hãy tải lại trang để dùng phiên bản mới nhất.")
          : t("Trang này gặp sự cố. Thử tải lại; nếu vẫn lỗi, hãy về trang chủ và gửi phản hồi trong Trung tâm trợ giúp.")}
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <button type="button" className="gg-btn-primary px-6 py-3" onClick={() => window.location.reload()}>
          <RefreshCw className="h-4 w-4" />
          {t("Tải lại")}
        </button>
        <a href="/" className="gg-btn px-6 py-3" onClick={onRetry}>
          {t("Về trang chủ")}
        </a>
      </div>
    </div>
  );
}

class Boundary extends Component {
  state = { error: null, resetKey: this.props.resetKey };

  static getDerivedStateFromError(error) {
    return { error };
  }

  // Đổi trang thì thử vẽ lại, không giữ màn hình lỗi của trang trước
  static getDerivedStateFromProps(props, state) {
    return props.resetKey === state.resetKey ? null : { error: null, resetKey: props.resetKey };
  }

  componentDidCatch(error, info) {
    console.error("GGQuiz UI error:", error, info?.componentStack);
  }

  render() {
    if (this.state.error) return <ErrorScreen error={this.state.error} onRetry={() => this.setState({ error: null })} />;
    return this.props.children;
  }
}

/** Bắt lỗi vẽ giao diện của mọi trang; tự thử lại khi người dùng sang trang khác. */
function AppErrorBoundary({ children }) {
  const { pathname } = useLocation();
  return <Boundary resetKey={pathname}>{children}</Boundary>;
}

export default AppErrorBoundary;
