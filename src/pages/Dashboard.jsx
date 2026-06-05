import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/api/supabaseClient";
import { useChallenge } from "@/hooks/useChallenge";
import { getChapterForDate, PLAN_START_DATE } from "@/lib/readingPlanData";
import { calculateTotalStreak, calculateWeekStreak, calculatePoints, getMultiplier, toDateString, getReadingDate, hasUsedSocialBonusThisWeek, isSaturday, qualifiesForSaturdayMultiplier, calculateSaturdayBonusPoints, getCurrentWeekStartStr } from "@/lib/streakUtils";
import TodayReading from "@/components/TodayReading";
import MarkCompleteDialog from "@/components/MarkCompleteDialog";
import StreakDisplay from "@/components/StreakDisplay";
import MissedDaysList from "@/components/MissedDaysList";
import StatsCards from "@/components/StatsCards";
import { format, isBefore, startOfWeek } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { getTotalChapters } from "@/lib/readingPlanData";
import { Loader2 } from "lucide-react";

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const { challenge, loading: challengeLoading } = useChallenge();

  const effectiveStartDate = challenge?.start_date || PLAN_START_DATE;
  const effectiveBookIndex = challenge?.start_book_index ?? 0;

  const [saving, setSaving] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [backfillTarget, setBackfillTarget] = useState(null);
  const [showDoubleBonus, setShowDoubleBonus] = useState(false);

  const today = getReadingDate();
  const todayStr = toDateString(today);
  const todayChapter = effectiveStartDate
    ? getChapterForDate(today, effectiveStartDate, effectiveBookIndex)
    : null;

  useEffect(() => {
    async function load() {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      setUser(authUser);

      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .single();
      setProfile(profileData);

      setLoading(false);
    }
    load();
  }, []);

  useEffect(() => {
    if (!user || !challenge) return;
    async function loadLogs() {
      const { data } = await supabase
        .from('reading_logs')
        .select('*')
        .eq('user_id', user.id)
        .eq('challenge_id', challenge.id)
        .order('date', { ascending: false });
      setLogs(data || []);
    }
    loadLogs();
  }, [user, challenge]);

  const totalStreak = useMemo(() => calculateTotalStreak(logs), [logs]);
  const weekStreak = useMemo(() => calculateWeekStreak(logs), [logs]);
  const streak = totalStreak;
  const todayLog = logs.find(l => l.date === todayStr);
  const socialBonusUsedThisWeek = useMemo(() => hasUsedSocialBonusThisWeek(logs), [logs]);
  const totalPoints = logs.reduce((sum, l) => sum + (l.points_awarded || 0), 0);
  const weekStart = startOfWeek(today, { weekStartsOn: 0 });
  const weekStartStr = toDateString(weekStart);
  const weeklyPoints = logs
    .filter(l => l.date >= weekStartStr)
    .reduce((sum, l) => sum + (l.points_awarded || 0), 0);

  const missedDays = useMemo(() => {
    const logDates = new Set(logs.map(l => l.date));
    const missed = [];
    const weekStartDate = startOfWeek(today, { weekStartsOn: 0 });
    let checkDate = new Date(weekStartDate);

    while (isBefore(checkDate, today)) {
      const dateStr = toDateString(checkDate);
      if (dateStr !== todayStr && !logDates.has(dateStr)) {
        const chapter = getChapterForDate(checkDate, effectiveStartDate, effectiveBookIndex);
        if (chapter) missed.push({ ...chapter, date: dateStr });
      }
      checkDate = new Date(checkDate.getTime() + 86400000);
    }
    return missed.reverse();
  }, [logs, todayStr, effectiveStartDate, effectiveBookIndex]);

  function handleMarkComplete() {
    setBackfillTarget(null);
    setDialogOpen(true);
  }

  function handleBackfill(day) {
    setBackfillTarget(day);
    setDialogOpen(true);
  }

  async function handleConfirm({ readWithSomeone, reflection }) {
    setSaving(true);
    const isBackfill = !!backfillTarget;
    const chapter = isBackfill ? backfillTarget : todayChapter;
    const dateStr = isBackfill ? backfillTarget.date : todayStr;
    const weekStartStr = getCurrentWeekStartStr();
    const effectiveIsBackfill = isBackfill && dateStr >= weekStartStr;

    const points = calculatePoints(readWithSomeone, effectiveIsBackfill, weekStreak, socialBonusUsedThisWeek);

    const logEntry = {
      challenge_id: challenge.id,
      user_id: user.id,
      user_name: profile?.full_name || user.email,
      date: dateStr,
      book: chapter.book,
      chapter: chapter.chapter,
      read_with_someone: readWithSomeone && !socialBonusUsedThisWeek && !effectiveIsBackfill,
      is_backfill: effectiveIsBackfill,
      points_awarded: points,
      streak_at_time: streak,
      reflection: reflection || "",
    };

    const { data: created } = await supabase
      .from('reading_logs')
      .insert(logEntry)
      .select()
      .single();

    const newLogs = [created, ...logs];
    let saturdayBonusLog = null;

    if (!effectiveIsBackfill && isSaturday() && qualifiesForSaturdayMultiplier(newLogs)) {
      const bonusPoints = calculateSaturdayBonusPoints(newLogs);
      if (bonusPoints > 0) {
        const { data: bonusEntry } = await supabase
          .from('reading_logs')
          .insert({
            challenge_id: challenge.id,
            user_id: user.id,
            user_name: profile?.full_name || user.email,
            date: dateStr,
            book: "Saturday Bonus",
            chapter: 0,
            read_with_someone: false,
            is_backfill: false,
            points_awarded: bonusPoints,
            streak_at_time: streak,
            reflection: "2x Saturday streak multiplier bonus",
          })
          .select()
          .single();
        saturdayBonusLog = bonusEntry;
      }
    }

    setLogs(saturdayBonusLog ? [saturdayBonusLog, created, ...logs] : [created, ...logs]);
    if (saturdayBonusLog) setShowDoubleBonus(true);
    setDialogOpen(false);
    setBackfillTarget(null);
    setSaving(false);
  }

  if (loading || challengeLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-foreground">
            {getGreeting()}, {profile?.full_name?.split(" ")[0] || "friend"}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {format(today, "EEEE, MMMM d")}
          </p>
        </div>
        <StreakDisplay streak={totalStreak} />
      </div>

      <AnimatePresence>
        {showDoubleBonus && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-accent/10 border border-accent/40 rounded-2xl px-5 py-4 flex items-center justify-between gap-3"
          >
            <div>
              <p className="font-heading font-bold text-foreground text-base">🎉 Full Week Bonus!</p>
              <p className="text-sm text-muted-foreground mt-0.5">You read every day this week — your points were doubled!</p>
            </div>
            <button onClick={() => setShowDoubleBonus(false)} className="text-muted-foreground hover:text-foreground text-lg leading-none">✕</button>
          </motion.div>
        )}
      </AnimatePresence>

      <TodayReading
        chapter={todayChapter}
        isCompleted={!!todayLog}
        onMarkComplete={handleMarkComplete}
        log={todayLog}
      />

      <StatsCards
        totalPoints={totalPoints}
        weeklyPoints={weeklyPoints}
        totalStreak={totalStreak}
        weekStreak={weekStreak}
        daysCompleted={logs.length}
        totalDays={getTotalChapters()}
      />

      <MissedDaysList missedDays={missedDays} onBackfill={handleBackfill} />

      <MarkCompleteDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        chapter={backfillTarget || todayChapter}
        streak={streak}
        isBackfill={!!backfillTarget}
        socialBonusUsedThisWeek={socialBonusUsedThisWeek}
        onConfirm={handleConfirm}
        isLoading={saving}
      />
    </div>
  );
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}
