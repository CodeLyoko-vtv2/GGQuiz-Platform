import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { Phone } from "lucide-react";
import ImageLightbox from "../components/ImageLightbox";
import StudyTable from "../components/studyset/StudyTable";
import TermList from "../components/studyset/TermList";
import ResourceActionDropdown from "../components/common/ResourceActionDropdown";
import AuthorLink from "../components/profile/AuthorLink";
import AccessDenied from "../components/AccessDenied";
import GameSection from "../components/games/GameSection";
import StageBar from "../components/roadmap/StageBar";
import { openRoleplay, useRoleplayRequest } from "../components/roleplay/roleplayStore";
import api, {
  getApiErrorMessage,
  getStoredUser,
  isTokenValid,
} from "../api/client";
import { targetLanguagesOf } from "../domain/cardLanguages";
import DefinitionPicker from "../components/studyset/DefinitionPicker";
import useDefinitionLimit from "../hooks/useDefinitionLimit";
import { t } from "../i18n";
import ThematicLoader from "../components/common/ThematicLoader";

const recentViewPosts = new Map();

function recordStudySetViewOnce(id) {
  const key = String(id);
  const last = recentViewPosts.get(key);
  if (last && Date.now() - last < 15_000) return;
  recentViewPosts.set(key, Date.now());
  api.post(`/studysets/${id}/view`).catch(() => {});
}

const NO_CARDS = [];

function StudySetDetail() {
  const [zoomImage, setZoomImage] = useState(null);
  const closeZoom = useCallback(() => setZoomImage(null), []);
  const { id } = useParams();
  // Mở từ xấp bài hay cuộn bí kíp đang lao tới: trang hiện ra nối tiếp chuyển cảnh
  const arriveClass = useLocation().state?.fromZoom ? "gg-arrive" : "";
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const currentUser = useMemo(() => getStoredUser(), []);

  const [studySet, setStudySet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [denied, setDenied] = useState("");
  // Menu "..." hoặc trò chơi đang mở: khu học thẻ phía sau không nhận phím, không tự chạy
  const [menuOpen, setMenuOpen] = useState(false);
  const [gameOpen, setGameOpen] = useState(false);
  // Đang trong phòng hội thoại thì khu học thẻ cũng đứng yên như khi mở trò chơi
  const inCall = useRoleplayRequest() !== null;

  useEffect(() => {
    let cancelled = false;

    const fetchStudySet = async () => {
      setLoading(true);
      setError("");
      setDenied("");
      try {
        const { data } = await api.get(`/studysets/${id}`);
        if (!cancelled) {
          setStudySet(data.studySet);
          recordStudySetViewOnce(id);
        }
      } catch (err) {
        if (!cancelled) {
          const message = getApiErrorMessage(err);
          // Không giữ lại học phần đang xem trước đó khi link mới bị chặn
          setStudySet(null);
          if (err.response?.status === 403) {
            setDenied(message);
          } else {
            setError(message);
            toast.error(message);
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchStudySet();
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Hook phải chạy trước các nhánh trả về sớm
  const practice = useDefinitionLimit(
    studySet?.id,
    studySet?.cards || NO_CARDS,
    targetLanguagesOf(studySet)
  );

  if (loading) {
    return (
      <div className="px-8 py-12">
        <ThematicLoader size="page" label={t("Đang tải bộ thẻ...")} />
      </div>
    );
  }

  if (denied) return <AccessDenied message={denied} />;

  if (!studySet) {
    return (
      <div className="px-8 py-12">
        <p className="text-center text-sm text-red-600">
          {error || t("Không tìm thấy bộ thẻ")}
        </p>
      </div>
    );
  }

  const cards = studySet.cards || [];
  const sourceLanguage = studySet.sourceLanguage || "";
  const targets = targetLanguagesOf(studySet);
  const isOwner =
    currentUser?.id != null &&
    studySet.userId != null &&
    Number(currentUser.id) === Number(studySet.userId);

  const talkAboutSet = () => {
    if (isTokenValid()) openRoleplay({ studySetId: studySet.id });
    else navigate(`/login?next=${encodeURIComponent(`/set/${studySet.id}`)}`);
  };

  return (
    <div className={`gg-launcher-clear ${arriveClass} min-h-[calc(100vh-4rem)] bg-gg-bg px-4 text-gg-text sm:px-8`}>
      <div className="mx-auto max-w-6xl">
        <StageBar className="mt-3" />
        {/* Tiêu đề, sân khấu bài và thanh điều khiển vừa trong một màn hình */}
        <section className="gg-study mb-10">
          <header className="mb-2 flex flex-wrap items-start gap-x-4 gap-y-2">
            <div className="min-w-0 flex-1 basis-64">
              <h1 className="text-2xl font-extrabold sm:text-3xl">{studySet.title}</h1>
              {studySet.description ? <p className="mt-1 text-sm text-gg-muted">{studySet.description}</p> : null}
            </div>
            <div className="ml-auto flex flex-wrap items-center justify-end gap-3">
              {cards.length > 0 ? (
                <button type="button" onClick={talkAboutSet} className="gg-btn gap-2 px-3 py-1.5 text-sm">
                  <Phone className="h-4 w-4 shrink-0" />
                  {t("Luyện hội thoại theo bộ thẻ này")}
                </button>
              ) : null}
              <AuthorLink author={studySet.user} />
              <ResourceActionDropdown
                type="studyset"
                variant="page"
                resource={studySet}
                isOwner={isOwner}
                onChange={(patch) => setStudySet((current) => (current ? { ...current, ...patch } : current))}
                onDeleted={() => navigate("/flashcards")}
                onOpenChange={setMenuOpen}
              />
            </div>
          </header>

          {cards.length === 0 ? (
            <p className="py-10 text-center text-sm text-gg-muted">{t("Bộ thẻ này chưa có thẻ nào.")}</p>
          ) : (
            <>
              {practice.limited ? (
                <DefinitionPicker
                  targets={targets}
                  index={practice.index}
                  onChoose={practice.choose}
                  onUnlock={practice.unlock}
                />
              ) : null}
              <StudyTable
                setId={studySet.id}
                // Đổi định nghĩa thì bắt đầu lại phiên học với bộ lá mới
                key={`${studySet.id}:${practice.limited ? practice.index : "all"}`}
                cards={practice.cards}
                sourceLanguage={sourceLanguage}
                targets={practice.targets}
                menuOpen={menuOpen}
                gameOpen={gameOpen || inCall}
                zoomOpen={Boolean(zoomImage)}
                onZoom={setZoomImage}
              />
            </>
          )}
        </section>

        <GameSection
          key={studySet.id}
          setId={studySet.id}
          cards={practice.cards}
          sourceLanguage={sourceLanguage}
          targetLanguages={practice.targets}
          isOwner={isOwner}
          autoGame={searchParams.get("game")}
          onOpenChange={setGameOpen}
        />

        {cards.length > 0 ? (
          <TermList cards={cards} sourceLanguage={sourceLanguage} targets={targets} onZoom={setZoomImage} />
        ) : null}
      </div>

      {zoomImage ? <ImageLightbox src={zoomImage.src} alt={zoomImage.alt} onClose={closeZoom} /> : null}
    </div>
  );
}

export default StudySetDetail;
