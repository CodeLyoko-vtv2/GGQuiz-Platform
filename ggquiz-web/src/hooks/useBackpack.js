import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { equipItem, getBackpack, reorderStages, setStageDone, unequipItem } from "../api/folderApi";
import { featureErrorMessage } from "../api/featureError";
import { getApiErrorMessage } from "../api/client";
import { moveItem } from "../domain/roadmap";
import { adAtBackpackHalf } from "../ads/backpackAd";
import { t } from "../i18n";

const EMPTY = { id: null, folder: null, denied: "", failed: "" };

/**
 * Hành trang đang mở và các thao tác trên lộ trình của nó.
 * `failed` có chữ khi không tải được (trang quyết định đưa người dùng đi đâu), `denied` khi bị chặn.
 */
export default function useBackpack(folderId) {
  const [state, setState] = useState(EMPTY);
  // Câu trả lời của hành trang trước không được đè lên hành trang đang xem
  const latest = useRef(folderId);

  const reload = useCallback(async () => {
    try {
      const folder = await getBackpack(folderId);
      if (latest.current === folderId) setState({ ...EMPTY, id: folderId, folder });
    } catch (error) {
      if (latest.current !== folderId) return;
      const reason = error.response?.status === 403 ? "denied" : "failed";
      setState({ ...EMPTY, id: folderId, [reason]: getApiErrorMessage(error) });
    }
  }, [folderId]);

  useEffect(() => {
    latest.current = folderId;
    reload();
  }, [folderId, reload]);

  const patchFolder = useCallback(
    (patch) =>
      setState((current) => (current.folder ? { ...current, folder: { ...current.folder, ...patch } } : current)),
    []
  );

  const patchItems = (change) =>
    setState((current) =>
      current.folder
        ? { ...current, folder: { ...current.folder, items: change(current.folder.items) } }
        : current
    );

  // Đổi ngay trên màn hình; máy chủ từ chối thì tải lại cho đúng
  const run = async ({ apply, request, success }) => {
    apply?.();
    try {
      await request();
      if (success) toast.success(success);
      return true;
    } catch (error) {
      toast.error(featureErrorMessage(error));
      await reload();
      return false;
    }
  };

  const toggleDone = (item) => {
    const completed = !item.completed;
    const items = state.folder.items;
    return run({
      apply: () =>
        patchItems((list) => list.map((entry) => (entry.id === item.id ? { ...entry, completed } : entry))),
      request: () => setStageDone(folderId, item.id, completed),
      success: completed ? t("Đã chinh phục chặng này!") : "",
    }).then((ok) => {
      if (ok) adAtBackpackHalf(folderId, items, item.id, completed);
      return ok;
    });
  };

  const move = (from, to) => {
    const next = moveItem(state.folder.items, from, to);
    if (next === state.folder.items) return Promise.resolve(false);
    return run({
      apply: () => patchItems(() => next),
      request: () => reorderStages(folderId, next.map((item) => item.id)),
    });
  };

  const unequip = (item) =>
    run({
      apply: () => patchItems((items) => items.filter((entry) => entry.id !== item.id)),
      request: () => unequipItem(folderId, item.id),
      success: t("Đã tháo khỏi hành trang"),
    });

  const equip = (stage) =>
    run({
      request: async () => {
        await equipItem(folderId, stage);
        await reload();
      },
      success: t("Đã trang bị vào hành trang"),
    });

  const fresh = state.id === folderId;
  return {
    folder: fresh ? state.folder : null,
    denied: fresh ? state.denied : "",
    failed: fresh ? state.failed : "",
    loading: !fresh,
    patchFolder,
    toggleDone,
    move,
    equip,
    unequip,
  };
}
