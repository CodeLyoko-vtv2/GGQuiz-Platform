import { message } from "antd";
import { getApiErrorMessage } from "../api/client";

/** Chạy một thao tác ghi: lỗi luôn được báo ra; trả về true khi thành công. */
export async function runAction(action, success) {
  try {
    await action();
    if (success) message.success(success);
    return true;
  } catch (error) {
    message.error(getApiErrorMessage(error));
    return false;
  }
}
