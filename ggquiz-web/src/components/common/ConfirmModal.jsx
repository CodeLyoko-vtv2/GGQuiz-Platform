import ConfirmDialog from "./ConfirmDialog";

/** Hộp thoại xác nhận cho thao tác không hoàn tác được (không phải xóa — xóa đã có ConfirmDeleteModal). */
function ConfirmModal(props) {
  return <ConfirmDialog {...props} />;
}

export default ConfirmModal;
