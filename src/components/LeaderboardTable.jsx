import { Trophy } from "lucide-react";
import StreakDisplay from "./StreakDisplay";
import { motion } from "framer-motion";

function getRankDisplay(rank) {
  if (rank === 1) return <div className="w-7 h-7 rounded-full bg-accent/20 flex items-center justify-center"><Trophy className="w-4 h-4 text-accent" /></div>;
  if (rank === 2) return <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center text-xs font-bold text-muted-foreground">2</div>;
  if (rank === 3) return <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center text-xs font-bold text-muted-foreground">3</div>;
  return <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium text-muted-foreground">{rank}</div>;
}

function computeRanks(entries) {
  const ranks = [];
  let rank = 1;
  for (let i = 0; i < entries.length; i++) {
    if (i > 0 && entries[i].points < entries[i - 1].points) rank = i + 1;
    ranks.push(rank);
  }
  return ranks;
}

export default function LeaderboardTable({ entries, currentUserId }) {
  if (!entries || entries.length === 0) {
    return (
      <div className="bg-card rounded-2xl border border-border p-8 text-center">
        <Trophy className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
        <p className="text-muted-foreground">No reading activity yet. Be the first!</p>
      </div>
    );
  }

  const ranks = computeRanks(entries);

  return (
    <div className="bg-card rounded-2xl border border-border overflow-hidden">
      <div className="divide-y divide-border">
        {entries.map((entry, i) => (
          <motion.div
            key={entry.userId}
            initial={{ x: -10, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: i * 0.03, duration: 0.3 }}
            className={`flex items-center gap-3 px-5 py-3.5 ${entry.userId === currentUserId ? "bg-primary/5" : ""}`}
          >
            {getRankDisplay(ranks[i])}
            <div className="flex-1 min-w-0">
              <p className={`text-sm font-semibold truncate ${entry.userId === currentUserId ? "text-primary" : "text-foreground"}`}>
                {entry.name}
                {entry.userId === currentUserId && (
                  <span className="text-xs font-normal text-muted-foreground ml-1.5">(you)</span>
                )}
              </p>
            </div>
            <StreakDisplay streak={entry.streak} size="small" />
            <div className="text-right">
              <p className="text-sm font-bold text-foreground">{entry.points}</p>
              <p className="text-[10px] text-muted-foreground">pts</p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
