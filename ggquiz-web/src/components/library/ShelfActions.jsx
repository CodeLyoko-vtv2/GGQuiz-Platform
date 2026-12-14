import { useUserSettings } from "../../context/UserSettingsContext";
import { t } from "../../i18n";
import ResourceActionDropdown from "../common/ResourceActionDropdown";

/**
 * Menu "..." của một kệ sách. Kệ do quản trị biên soạn, không thuộc riêng ai: giáo viên và quản trị viên
 * được "Chỉnh sửa", chỉ quản trị viên được "Xóa" (khớp routes/adminRoutes.js).
 */
function ShelfActions({ shelf, variant, onChange, onDeleted }) {
  const { user } = useUserSettings();
  return (
    <ResourceActionDropdown
      type="bookshelf"
      variant={variant}
      resource={shelf}
      isOwner={user?.role === "ADMIN" || user?.role === "TEACHER"}
      canDelete={user?.role === "ADMIN"}
      label={t("Tùy chọn {noun} {title}", { noun: t("kệ sách"), title: shelf.title })}
      onChange={onChange}
      onDeleted={onDeleted}
    />
  );
}

export default ShelfActions;
