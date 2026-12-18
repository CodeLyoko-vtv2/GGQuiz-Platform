// Đại sảnh huyền thoại: bảng xếp hạng người học và các bảng học liệu ở cột chính; cột phải hẹp (~20%)
// neo cố định khi cuộn, dành cho banner Gói VIP / đặc quyền. Màn hẹp thì banner nằm giữa hai phần.
import { useEffect, useState } from "react";
import { getApiErrorMessage } from "../api/client";
import { getPopularResources } from "../api/discoveryApi";
import ThematicLoader from "../components/common/ThematicLoader";
import VipShowcase from "../components/home/VipShowcase";
import PopularBoards from "../components/leaderboard/PopularBoards";
import RankingHall from "../components/leaderboard/RankingHall";
import useRememberedChoice from "../hooks/useRememberedChoice";
import { t } from "../i18n";

/** { data, error } của một lời gọi; mỗi khối của trang tải riêng nên lỗi khối này không che khối khác. */
function useLoaded(load, key) {
  const [state, setState] = useState({ data: null, error: "", key: null });
  useEffect(() => {
    let cancelled = false;
    load(key)
      .then((data) => !cancelled && setState({ data, error: "", key }))
      .catch((err) => !cancelled && setState({ data: null, error: getApiErrorMessage(err), key }));
    return () => {
      cancelled = true;
    };
  }, [load, key]);
  // Đổi bộ lọc thì không hiện dữ liệu của bộ lọc cũ trong lúc chờ
  return state.key === key ? state : { data: null, error: "" };
}

const PERIODS = ["all", "7d"];

function Popular() {
  const [period, setPeriod] = useRememberedChoice("hall_resources", { fallback: "all", allowed: PERIODS });
  const { data, error } = useLoaded(getPopularResources, period);
  return (
    <PopularBoards data={data} period={period} onPeriod={setPeriod}>
      {error ? <p className="text-sm text-gg-danger-text">{error}</p> : null}
      {!data && !error ? <ThematicLoader size="section" label={t("Đang tải...")} /> : null}
    </PopularBoards>
  );
}

function Home() {
  return (
    <div className="bg-gg-bg text-gg-text">
      <div className="gg-home mx-auto max-w-[96rem] px-4 sm:px-8">
        <div className="gg-home__main">
          <RankingHall />
          <div className="gg-launcher-clear space-y-12 pt-8 pb-8">
            <div className="gg-home__inline-vip">
              <VipShowcase />
            </div>
            <Popular />
          </div>
        </div>
        <aside className="gg-home__aside" aria-label={t("Gói VIP")}>
          <div className="gg-home__sticky">
            <VipShowcase tower />
          </div>
        </aside>
      </div>
    </div>
  );
}

export default Home;
