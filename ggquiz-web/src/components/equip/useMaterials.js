import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { getApiErrorMessage } from "../../api/client";

/** Danh sách học liệu để chọn: tải lại khi `load` đổi. `{ materials, loading }`. */
export default function useMaterials(load) {
  const [state, setState] = useState({ load: null, materials: [] });

  useEffect(() => {
    let cancelled = false;
    load()
      .then((materials) => {
        if (!cancelled) setState({ load, materials });
      })
      .catch((error) => {
        if (cancelled) return;
        toast.error(getApiErrorMessage(error));
        setState({ load, materials: [] });
      });
    return () => {
      cancelled = true;
    };
  }, [load]);

  const loading = state.load !== load;
  return { materials: loading ? [] : state.materials, loading };
}
