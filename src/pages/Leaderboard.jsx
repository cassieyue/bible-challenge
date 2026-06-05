import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/api/supabaseClient";
import { useChallenge } from "@/hooks/useChallenge";
import { calculateStreak, getWeekStart, toDateString } from "@/lib/streakUtils";
import LeaderboardTable from "@/components/LeaderboardTable";
import TeamLeaderboard from "@/components/TeamLeaderboard";
import { Loader2, Trophy } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { isAfter, isBefore, endOfWeek } from "date-fns";

export default function Leaderboard() {
  const [allLogs, setAllLogs] = useState([]);
  const [user, setUser] = useState(null);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("alltime");
  const [view, setView] = useState("individual");
  const { challenge, loading: challengeLoading } = useChallenge();

  useEffect(() => {
    async function load() {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      setUser(authUser);
    }
    load();
  }, []);

  useEffect(() => {
    if (!challenge) return;
    async function loadData() {
      const [{ data: logs }, { data: teamList }] = await Promise.all([
        supabase
          .from('reading_logs')
          .select('*')
          .eq('challenge_id', challenge.id)
          .order('date', { ascending: false })
          .limit(5000),
        supabase
          .from('teams')
          .select('*, team_members(user_id)')
          .eq('challenge_id', challenge.id),
      ]);
      setAllLogs(logs || []);
      setTeams(teamList || []);
      setLoading(false);
    }
    loadData();
  }, [challenge]);

  const entries = useMemo(() => {
    const now = new Date();
    const weekStart = getWeekStart(now);
    const weekEnd = endOfWeek(now, { weekStartsOn: 1 });

    const userMap = {};
    allLogs.forEach(log => {
      if (!userMap[log.user_id]) {
        userMap[log.user_id] = {
          userId: log.user_id,
          name: log.user_name,
          allLogs: [],
          weekPoints: 0,
          allTimePoints: 0,
        };
      }
      const entry = userMap[log.user_id];
      entry.allLogs.push(log);
      entry.allTimePoints += log.points_awarded || 0;

      const logDate = new Date(log.date + 'T00:00:00');
      if (!isBefore(logDate, weekStart) && !isAfter(logDate, weekEnd)) {
        entry.weekPoints += log.points_awarded || 0;
      }
    });

    return Object.values(userMap)
      .map(u => ({
        ...u,
        streak: calculateStreak(u.allLogs),
        points: tab === "weekly" ? u.weekPoints : u.allTimePoints,
      }))
      .sort((a, b) => b.points - a.points);
  }, [allLogs, tab]);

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
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-foreground flex items-center gap-2">
            <Trophy className="w-7 h-7 text-accent" />
            Leaderboard
          </h1>
          <p className="text-sm text-muted-foreground mt-1">See how everyone is doing</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <Tabs value={view} onValueChange={setView}>
          <TabsList className="rounded-xl bg-muted">
            <TabsTrigger value="individual" className="rounded-lg text-sm">Individual</TabsTrigger>
            <TabsTrigger value="teams" className="rounded-lg text-sm">Teams</TabsTrigger>
          </TabsList>
        </Tabs>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="rounded-xl bg-muted">
            <TabsTrigger value="alltime" className="rounded-lg text-sm">All Time</TabsTrigger>
            <TabsTrigger value="weekly" className="rounded-lg text-sm">This Week</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {view === "individual" ? (
        <LeaderboardTable entries={entries} currentUserId={user?.id} />
      ) : (
        <TeamLeaderboard allLogs={allLogs} teams={teams} tab={tab} />
      )}
    </div>
  );
}
