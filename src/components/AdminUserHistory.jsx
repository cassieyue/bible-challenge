import { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import { calculateTotalStreak, calculateWeekStreak, getMultiplier, toDateString, hasUsedSocialBonusThisWeek, calculatePoints, getCurrentWeekStartStr, qualifiesForSaturdayMultiplier, calculateSaturdayBonusPoints, getReadingDate, isSaturday } from "@/lib/streakUtils";
import { getChapterForDate } from "@/lib/readingPlanData";
import { format, subDays, eachDayOfInterval } from "date-fns";
import { CheckCircle2, Trash2, Loader2, Flame, CalendarDays, Zap, Users, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function AdminUserHistory({ user, challenge, adminUser, adminProfile }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(null);
  const [marking, setMarking] = useState(null);

  const startDate = challenge?.start_date;
  const startBookIndex = challenge?.start_book_index ?? 0;

  useEffect(() => {
    if (!user || !challenge) return;
    setLoading(true);
    supabase
      .from('reading_logs')
      .select('*')
      .eq('user_id', user.id)
      .eq('challenge_id', challenge.id)
      .then(({ data }) => {
        setLogs(data || []);
        setLoading(false);
      });
  }, [user, challenge]);

  const totalStreak = calculateTotalStreak(logs);
  const weekStreak = calculateWeekStreak(logs);
  const multiplier = getMultiplier(weekStreak);

  const today = getReadingDate();
  const days = eachDayOfInterval({ start: subDays(today, 29), end: today }).reverse();

  async function markComplete(date, readWithSomeone) {
    const dateStr = toDateString(date);
    const chapter = startDate ? getChapterForDate(date, startDate, startBookIndex) : null;
    if (!chapter) return;

    setMarking(null);
    setWorking(dateStr);

    const alreadyUsedSocial = hasUsedSocialBonusThisWeek(logs);
    const points = calculatePoints(readWithSomeone, false, 0, alreadyUsedSocial);

    const { data: newLog } = await supabase
      .from('reading_logs')
      .insert({
        challenge_id: challenge.id,
        user_id: user.id,
        user_name: user.full_name,
        date: dateStr,
        book: chapter.book,
        chapter: chapter.chapter,
        read_with_someone: readWithSomeone,
        is_backfill: false,
        points_awarded: points,
      })
      .select()
      .single();

    await supabase.from('admin_logs').insert({
      challenge_id: challenge.id,
      admin_id: adminUser.id,
      admin_email: adminUser.email,
      admin_name: adminProfile?.full_name || adminUser.email,
      target_user_id: user.id,
      target_user_name: user.full_name,
      action: "mark_complete",
      date_changed: dateStr,
      book: chapter.book,
      chapter: chapter.chapter,
    });

    const updatedLogs = [...logs, newLog];

    if (isSaturday() && qualifiesForSaturdayMultiplier(updatedLogs)) {
      const bonusPts = calculateSaturdayBonusPoints(updatedLogs);
      const { data: bonusLog } = await supabase
        .from('reading_logs')
        .insert({
          challenge_id: challenge.id,
          user_id: user.id,
          user_name: user.full_name,
          date: dateStr,
          book: "Saturday Bonus",
          chapter: 0,
          read_with_someone: false,
          is_backfill: false,
          points_awarded: bonusPts,
        })
        .select()
        .single();
      updatedLogs.push(bonusLog);
      toast.success(`🎉 Full week! Saturday 2x bonus applied (+${bonusPts} pts)`);
    }

    setLogs(updatedLogs);
    setWorking(null);
    toast.success(`Marked ${chapter.book} ${chapter.chapter} complete for ${user.full_name} (+${points} pts)`);
  }

  async function removeLog(date) {
    const dateStr = toDateString(date);
    const existing = logs.find(l => l.date === dateStr);
    if (!existing) return;

    setWorking(dateStr);
    await supabase.from('reading_logs').delete().eq('id', existing.id);
    await supabase.from('admin_logs').insert({
      challenge_id: challenge.id,
      admin_id: adminUser.id,
      admin_email: adminUser.email,
      admin_name: adminProfile?.full_name || adminUser.email,
      target_user_id: user.id,
      target_user_name: user.full_name,
      action: "remove_log",
      date_changed: dateStr,
      book: existing.book,
      chapter: existing.chapter,
    });
    setLogs(prev => prev.filter(l => l.id !== existing.id));
    setWorking(null);
    toast.success(`Removed log for ${user.full_name} on ${dateStr}`);
  }

  if (loading) return (
    <div className="flex items-center justify-center py-10">
      <Loader2 className="w-6 h-6 animate-spin text-primary" />
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-card border rounded-xl p-3 text-center">
          <CalendarDays className="w-4 h-4 text-accent mx-auto mb-1" />
          <p className="text-lg font-bold">{weekStreak}</p>
          <p className="text-xs text-muted-foreground">Week Streak</p>
        </div>
        <div className="bg-card border rounded-xl p-3 text-center">
          <Flame className="w-4 h-4 text-destructive mx-auto mb-1" />
          <p className="text-lg font-bold">{totalStreak}</p>
          <p className="text-xs text-muted-foreground">Total Streak</p>
        </div>
        <div className="bg-card border rounded-xl p-3 text-center">
          <Zap className="w-4 h-4 text-accent mx-auto mb-1" />
          <p className="text-lg font-bold">{multiplier}x</p>
          <p className="text-xs text-muted-foreground">Multiplier</p>
        </div>
      </div>

      <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
        {(() => {
          const socialAlreadyUsed = hasUsedSocialBonusThisWeek(logs);
          const weekStartStr = getCurrentWeekStartStr();

          return days.map(day => {
            const dateStr = toDateString(day);
            const log = logs.find(l => l.date === dateStr);
            const isWorking = working === dateStr;
            const isMarkingThis = marking === dateStr;
            const chapter = startDate ? getChapterForDate(day, startDate, startBookIndex) : null;
            const isThisWeek = dateStr >= weekStartStr;

            return (
              <div key={dateStr} className={`rounded-xl border px-4 py-3 ${log ? "bg-green-50 border-green-200 dark:bg-green-950/20 dark:border-green-800" : "bg-card border-border"}`}>
                <div className="flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{format(day, "EEE, MMM d")}</p>
                    {chapter && <p className="text-xs text-muted-foreground">{chapter.book} {chapter.chapter}</p>}
                    {log && <p className="text-xs text-green-600 dark:text-green-400 mt-0.5">{log.is_backfill ? "Backfilled" : "Completed"}{log.read_with_someone ? " · With someone" : ""}</p>}
                  </div>
                  <div className="ml-3 shrink-0">
                    {isWorking ? (
                      <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                    ) : log ? (
                      <Button size="sm" variant="ghost" onClick={() => removeLog(day)} className="h-8 px-2 text-destructive hover:text-destructive hover:bg-destructive/10">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    ) : chapter ? (
                      <Button size="sm" variant="outline" onClick={() => setMarking(isMarkingThis ? null : dateStr)} className="h-8 px-3 text-xs">
                        <CheckCircle2 className="w-3 h-3 mr-1" /> Mark
                      </Button>
                    ) : null}
                  </div>
                </div>

                {isMarkingThis && !log && chapter && (
                  <div className="mt-3 pt-3 border-t border-border flex items-center gap-2 flex-wrap">
                    <span className="text-xs text-muted-foreground mr-1">Read with:</span>
                    <Button size="sm" variant="outline" onClick={() => markComplete(day, false)} className="h-7 px-3 text-xs gap-1">
                      <User className="w-3 h-3" /> Alone (+1)
                    </Button>
                    {isThisWeek && !socialAlreadyUsed && (
                      <Button size="sm" variant="outline" onClick={() => markComplete(day, true)} className="h-7 px-3 text-xs gap-1 border-primary text-primary">
                        <Users className="w-3 h-3" /> With someone (+2)
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => setMarking(null)} className="h-7 px-2 text-xs text-muted-foreground ml-auto">
                      Cancel
                    </Button>
                  </div>
                )}
              </div>
            );
          });
        })()}
      </div>
    </div>
  );
}
