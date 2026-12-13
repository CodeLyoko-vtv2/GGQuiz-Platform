import { useEffect } from "react";
import { ConfigProvider } from "antd";
import viVN from "antd/locale/vi_VN";
import useAdminTheme from "./useAdminTheme";
import { buildAntdTheme } from "./antdTheme";
import ThematicLoader from "../components/loader/ThematicLoader";

// Mọi Spin (kể cả Table đang tải) dùng hiệu ứng theo phong cách
const SPIN = { indicator: <ThematicLoader size="inline" /> };

/** ConfigProvider đi theo giao diện đang chọn, kể cả message / Modal.confirm dạng tĩnh. */
export default function ThemeRoot({ children }) {
  const { mode, palette } = useAdminTheme();
  const config = buildAntdTheme(palette, mode);

  // Thông báo dạng tĩnh nằm ngoài cây React nên phải đưa giao diện vào riêng
  useEffect(() => {
    ConfigProvider.config({
      holderRender: (content) => (
        <ConfigProvider locale={viVN} theme={buildAntdTheme(palette, mode)} spin={SPIN}>
          {content}
        </ConfigProvider>
      ),
    });
  }, [palette, mode]);

  return (
    <ConfigProvider locale={viVN} theme={config} spin={SPIN}>
      {children}
    </ConfigProvider>
  );
}
