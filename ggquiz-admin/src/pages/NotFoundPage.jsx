import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "antd";
import GGQuizLogo from "../components/brand/GGQuizLogo";

/** Đường dẫn không tồn tại trong khu vực quản trị. */
export default function NotFoundPage() {
  useEffect(() => {
    document.title = "Không tìm thấy trang · GGQuiz Admin";
  }, []);
  return (
    <div className="admin-notfound">
      <GGQuizLogo size={56} title="GGQuiz" />
      <p className="admin-notfound__code">404</p>
      <h1>Không tìm thấy trang</h1>
      <p>Đường dẫn này không có trong khu vực quản trị, hoặc trang đã được đổi chỗ.</p>
      <Link to="/">
        <Button type="primary">Về Tổng quan</Button>
      </Link>
    </div>
  );
}
