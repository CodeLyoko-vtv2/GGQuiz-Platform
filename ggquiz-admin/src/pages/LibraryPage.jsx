import { useSearchParams } from "react-router-dom";
import { Tabs, Typography } from "antd";
import BookshelvesPanel from "../components/curriculum/BookshelvesPanel";
import TextbooksPanel from "./TextbooksPage";

const TABS = [
  { key: "shelves", label: "Kệ sách", children: <BookshelvesPanel /> },
  { key: "books", label: "Sách", children: <TextbooksPanel /> },
];

/** Hầm ngục cổ ngữ & Sách: hai thẻ, thẻ đang mở nằm trên đường dẫn (?tab=). */
export default function LibraryPage() {
  const [params, setParams] = useSearchParams();
  const active = params.get("tab") === "books" ? "books" : "shelves";

  return (
    <div>
      <Typography.Title level={3} style={{ marginTop: 0 }}>
        Hầm ngục cổ ngữ & Sách
      </Typography.Title>
      <Tabs
        activeKey={active}
        destroyOnHidden
        // Đổi thẻ thì bỏ bộ lọc của thẻ cũ
        onChange={(key) => setParams(key === "books" ? { tab: "books" } : {}, { replace: true })}
        items={TABS}
      />
    </div>
  );
}
