import { useEffect } from "react";
import { BGM_DUCK, duckBgm } from "../utils/bgm";

/** Giữ nhạc nền ở mức rất nhỏ khi `active`; rời màn hình thì tự trả lại như cũ. */
export default function useAudioDucking(active = true, level = BGM_DUCK.call) {
  useEffect(() => (active ? duckBgm(level) : undefined), [active, level]);
}
