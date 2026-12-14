// Đại sảnh huyền thoại: bảng xếp hạng người học, banner gói VIP và các bảng học liệu
import { useEffect, useState } from "react";
import { getApiErrorMessage } from "../api/client";
import { getPopularResources } from "../api/discoveryApi";
import ThematicLoader from "../components/common/ThematicLoader";
import VipShowcase from "../components/home/VipShowcase";
import PopularBoards from "../components/leaderboard/PopularBoards";
import RankingHall from "../components/leaderboard/RankingHall";
import { t } from "../i18n";

/** { data, error } của một lời gọi; mỗi khối của trang tải riêng nên lỗi khối này không che khối khác. */
function useLoaded(load) {
  const [state, setState] = useState({ data: null, error: "" });
  useEffect(() => {
    let cancelled = false;
    load()
      .then((data) => !cancelled && setState({ data, error: "" }))
      .catch((err) => !cancelled && setState({ data: null, error: getApiErrorMessage(err) }));
    return () => {
      cancelled = true;
    };
  }, [load]);
  return state;
}

function Popular() {
  const { data, error } = useLoaded(getPopularResources);
  if (error) return <p className="text-sm text-gg-danger-text">{error}</p>;
  if (!data) return <ThematicLoader size="section" label={t("Đang tải...")} />;
  return <PopularBoards data={data} />;
}

function Home() {
  return (
    <div className="bg-gg-bg text-gg-text">
      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        <RankingHall />
        <div className="gg-launcher-clear space-y-12 pt-8 pb-8">
          <VipShowcase />
          <Popular />
        </div>
      </div>
    </div>
  );
}

export default Home;
