import { useSyncExternalStore } from "react";
import { deviceTimeZone, manualTimeZone, subscribeTimeZone } from "../utils/timeZonePreference";

/** { timeZone: đang dùng, manual: đã chọn tay ("" = tự động), device: của thiết bị } */
export default function useTimeZone() {
  const manual = useSyncExternalStore(subscribeTimeZone, manualTimeZone);
  const device = deviceTimeZone();
  return { timeZone: manual || device, manual, device };
}
