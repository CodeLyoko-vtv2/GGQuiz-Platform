import { useEffect, useMemo, useState } from "react";
import { Crosshair, Gamepad2, Mail, Target, Trophy, User } from "lucide-react";
import api, { getApiErrorMessage, getStoredUser } from "../api/client";
import UserIdentityBadge from "../components/profile/UserIdentityBadge";
import ShareButton from "../components/share/ShareButton";
import { useUserSettings } from "../context/UserSettingsContext";
import { displayNameOf } from "../domain/username";
import { t } from "../i18n";
import ThematicLoader from "../components/common/ThematicLoader";

function UserProfile() {
  const storedUser = useMemo(() => getStoredUser(), []);
  const { user: me } = useUserSettings();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const fetchStats = async () => {
      setLoading(true);
      setError("");
      try {
        const { data } = await api.get("/users/profile/stats");
        if (!cancelled) {
          setProfile(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(getApiErrorMessage(err));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchStats();
    return () => {
      cancelled = true;
    };
  }, []);

  const user = { ...storedUser, ...profile?.user, ...me };
  const stats = profile?.stats;
  const initial = Array.from(displayNameOf(user, "U"))[0].toUpperCase();

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-gg-bg px-8 py-12 text-gg-text">
        <ThematicLoader size="page" label={t("Đang tải hồ sơ tuyển thủ...")} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-gg-bg px-8 py-12 text-gg-text">
        <p className="text-center text-sm text-rose-600">{error}</p>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gg-bg px-8 py-8 text-gg-text">
      <div className="mx-auto max-w-5xl">
        <section className="gg-hero gg-ornate p-8">
          <div className="relative flex flex-col items-center gap-6 sm:flex-row sm:items-start">
            <div className="relative flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden bg-gg-accent text-gg-on-accent">
              {user?.avatar ? (
                <img src={user.avatar} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="text-4xl font-black">{initial}</span>
              )}
              <Gamepad2 className="gg-hero__eyebrow absolute -right-2 -bottom-2 h-8 w-8 rounded-full bg-(--gg-hero-bg) p-1.5" />
            </div>
            <div className="text-center sm:text-left">
              <p className="gg-hero__eyebrow font-display text-xs font-bold tracking-[0.25em] uppercase">
                Player Profile
              </p>
              <div className="mt-2">
                <UserIdentityBadge user={user} size="lg" inverse copyable as="h1" />
              </div>
              <p className="gg-hero__muted mt-2 inline-flex items-center gap-2 text-sm">
                <Mail className="gg-hero__eyebrow h-4 w-4" />
                {user?.email || "—"}
              </p>
              <p className="mt-3 inline-flex items-center gap-2 rounded-full sm:ml-3 border border-gg-accent/40 bg-gg-accent/10 px-3 py-1 text-xs font-semibold gg-hero__eyebrow">
                <User className="h-3.5 w-3.5" />
                {user?.role || "STUDENT"}
              </p>
              {user?.id && user?.username ? (
                <div className="mt-3">
                  <ShareButton
                    type="profile"
                    resourceId={user.id}
                    linkKey={user.username}
                    title={displayNameOf(user, "")}
                  />
                </div>
              ) : null}
              {stats?.rank ? (
                <p className="gg-hero__gold mt-2 text-sm font-bold">
                  Rank {stats.rank.name} · {stats.xp} XP
                </p>
              ) : null}
            </div>
          </div>
        </section>

        <section className="mt-8">
          <div className="mb-4 flex items-center gap-2">
            <Crosshair className="h-5 w-5 text-gg-accent-2" />
            <h2 className="text-lg font-extrabold tracking-wide text-gg-text uppercase">
              {t("Bảng thông số")}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <article className="gg-card p-6">
              <p className="text-xs font-bold tracking-widest text-gg-accent uppercase">
                {t("Tổng bộ thẻ đã tạo")}
              </p>
              <p className="mt-3 font-display text-4xl font-black text-gg-text">
                {stats?.studySetCount ?? 0}
              </p>
            </article>

            <article className="gg-card p-6">
              <p className="text-xs font-bold tracking-widest text-gg-accent-2 uppercase">
                {t("Số trận đã tham gia")}
              </p>
              <p className="mt-3 font-display text-4xl font-black text-gg-text">
                {stats?.quizAttemptCount ?? 0}
              </p>
              <p className="mt-1 text-xs text-gg-muted">{t("Số bài luyện thi đã hoàn thành")}</p>
            </article>

            <article className="gg-card p-6">
              <p className="flex items-center gap-1 text-xs font-bold tracking-widest text-gg-accent uppercase">
                <Trophy className="h-3.5 w-3.5" />
                {t("Độ chính xác trung bình")}
              </p>
              <p className="mt-3 font-display text-4xl font-black text-gg-text">
                {stats?.averageAccuracy ?? 0}%
              </p>
              <p className="mt-1 flex items-center gap-1 text-xs text-gg-muted">
                <Target className="h-3 w-3" />
                {t("Win rate · Điểm TB:")}{" "}{stats?.averageScore ?? 0}
              </p>
            </article>
          </div>
        </section>
      </div>
    </div>
  );
}

export default UserProfile;
