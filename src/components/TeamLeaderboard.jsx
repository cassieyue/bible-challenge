import { useMemo } from "react";
import { Users } from "lucide-react";

const MEDALS = ["🥇", "🥈", "🥉"];

export default function TeamLeaderboard({ allLogs, teams, tab }) {
  const entries = useMemo(() => {
    if (!teams.length) return [];

    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setHours(0, 0, 0, 0);
    weekStart.setDate(now.getDate() - now.getDay());

    return teams.map(team => {
      // team_members is a join array from Supabase: [{ user_id }, ...]
      const memberIds = new Set(
        (team.team_members || []).map(m => m.user_id)
      );
      const teamLogs = allLogs.filter(l => memberIds.has(l.user_id));

      const allTimePoints = teamLogs.reduce((sum, l) => sum + (l.points_awarded || 0), 0);
      const weekPoints = teamLogs
        .filter(l => new Date(l.date + 'T00:00:00') >= weekStart)
        .reduce((sum, l) => sum + (l.points_awarded || 0), 0);

      const totalPoints = tab === "weekly" ? weekPoints : allTimePoints;
      const avg = memberIds.size > 0 ? +(totalPoints / memberIds.size).toFixed(1) : 0;

      return {
        id: team.id,
        name: team.name,
        memberCount: memberIds.size,
        points: avg,
      };
    }).sort((a, b) => b.points - a.points);
  }, [allLogs, teams, tab]);

  if (!teams.length) {
    return (
      <div className="bg-card border border-border rounded-2xl p-8 text-center text-muted-foreground text-sm">
        No teams have been created yet. Ask an admin to set up teams.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {entries.map((team, i) => (
        <div key={team.id} className="bg-card border border-border rounded-2xl px-5 py-4 flex items-center gap-4">
          <span className="text-2xl w-8 text-center">{MEDALS[i] || `${i + 1}`}</span>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-primary shrink-0" />
              <p className="font-semibold text-foreground text-sm">{team.name}</p>
              <span className="text-xs text-muted-foreground">({team.memberCount} member{team.memberCount !== 1 ? "s" : ""})</span>
            </div>
          </div>
          <div className="text-right shrink-0">
            <p className="text-lg font-bold font-heading text-foreground">{team.points}</p>
            <p className="text-xs text-muted-foreground">pts/person</p>
          </div>
        </div>
      ))}
    </div>
  );
}
