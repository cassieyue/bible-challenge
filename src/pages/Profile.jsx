import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/api/supabaseClient";
import { useChallenge } from "@/hooks/useChallenge";
import { calculateTotalStreak, calculateWeekStreak } from "@/lib/streakUtils";
import { getTotalChapters } from "@/lib/readingPlanData";
import StatsCards from "@/components/StatsCards";
import ReadingCalendar from "@/components/ReadingCalendar";
import JoinChallenge from "@/pages/JoinChallenge";
import { Loader2, LogOut, BookOpen, Users, ArrowLeftRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { format, startOfWeek } from "date-fns";

export default function Profile() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [logs, setLogs] = useState([]);
  const [team, setTeam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showSwitch, setShowSwitch] = useState(false);
  const { challenge } = useChallenge();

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
    async function loadData() {
      const { data: logsData } = await supabase
        .from('reading_logs')
        .select('*')
        .eq('user_id', user.id)
        .eq('challenge_id', challenge.id)
        .order('date', { ascending: false });
      setLogs(logsData || []);

      if (profile?.team_id) {
        const { data: teamData } = await supabase
          .from('teams')
          .select('*')
          .eq('id', profile.team_id)
          .single();
        setTeam(teamData);
      }
    }
    loadData();
  }, [user, challenge, profile]);

  const totalStreak = useMemo(() => calculateTotalStreak(logs), [logs]);
  const weekStreak = useMemo(() => calculateWeekStreak(logs), [logs]);
  const totalPoints = logs.reduce((sum, l) => sum + (l.points_awarded || 0), 0);
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 0 });
  const weekStartStr = format(weekStart, 'yyyy-MM-dd');
  const weeklyPoints = logs
    .filter(l => l.date >= weekStartStr)
    .reduce((sum, l) => sum + (l.points_awarded || 0), 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {showSwitch && (
        <JoinChallenge
          mode="switch"
          onClose={() => setShowSwitch(false)}
          onJoined={() => window.location.reload()}
        />
      )}
      <div className="bg-card rounded-2xl border border-border p-6 flex items-center gap-4">
        <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
          <span className="text-xl font-heading font-bold text-primary">
            {(profile?.full_name || "?")[0].toUpperCase()}
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="font-heading text-xl font-bold text-foreground truncate">
            {profile?.full_name || user?.email}
          </h1>
          <p className="text-sm text-muted-foreground">{user?.email}</p>
          {team && (
            <div className="flex items-center gap-2 mt-2">
              <Users className="w-4 h-4 text-primary" />
              <span className="text-sm text-muted-foreground">Team:</span>
              <span className="text-sm font-semibold text-foreground">{team.name}</span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="rounded-lg text-muted-foreground"
            title="Switch group"
            onClick={() => setShowSwitch(true)}
          >
            <ArrowLeftRight className="w-5 h-5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="rounded-lg text-muted-foreground"
            onClick={() => supabase.auth.signOut()}
          >
            <LogOut className="w-5 h-5" />
          </Button>
        </div>
      </div>

      <StatsCards
        totalPoints={totalPoints}
        weeklyPoints={weeklyPoints}
        totalStreak={totalStreak}
        weekStreak={weekStreak}
        daysCompleted={logs.length}
        totalDays={getTotalChapters()}
      />

      <ReadingCalendar logs={logs} />

      <div className="bg-card rounded-2xl border border-border overflow-hidden">
        <div className="px-5 py-4 border-b border-border">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <BookOpen className="w-4 h-4" />
            Reading History
          </h3>
        </div>
        {logs.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground text-sm">
            No readings completed yet.
          </div>
        ) : (
          <div className="divide-y divide-border max-h-96 overflow-y-auto">
            {logs.map(log => (
              <div key={log.id} className="px-5 py-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {log.book} {log.chapter}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(log.date + 'T00:00:00'), "MMM d, yyyy")}
                      {log.is_backfill && " · Backfill"}
                      {!log.is_backfill && log.read_with_someone && " · With someone"}
                      {!log.is_backfill && !log.read_with_someone && " · Alone"}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-primary">+{log.points_awarded}</span>
                </div>
                {log.reflection && (
                  <p className="text-xs text-muted-foreground mt-1.5 italic">
                    "{log.reflection}"
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
