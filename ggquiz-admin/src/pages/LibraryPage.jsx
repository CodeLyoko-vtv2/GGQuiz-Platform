import { useSearchParams } from "react-router-dom";
import { Tabs, Typography } from "antd";
import BookshelvesPanel from "../components/curriculum/BookshelvesPanel";
import TextbooksPanel from "./TextbooksPage";

const TABS = [
  { key: "shelves", label: "Kệ sách", children: <BookshelvesPanel /> },
  { key: "books", label: "Sách điện tử", children: <TextbooksPanel /> },
];

/** Thư viện Hogwarts & Sách điện tử: hai thẻ, thẻ đang mở nằm trên đường dẫn (?tab=). */
export default function LibraryPage() {
  const [params, setParams] = useSearchParams();
  const active = params.get("tab") === "books" ? "books" : "shelves";

  return (
    <div>
      <Typography.Title level={3} style={{ marginTop: 0 }}>
        Thư viện Hogwarts & Sách điện tử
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
