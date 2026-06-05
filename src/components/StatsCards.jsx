import { Trophy, Flame, BookOpen, Star, CalendarDays } from "lucide-react";
import { motion } from "framer-motion";

export default function StatsCards({ totalPoints, weeklyPoints, totalStreak, weekStreak, daysCompleted }) {
  const topCards = [
    { label: "Total Points", value: totalPoints, icon: Trophy, color: "text-primary" },
    { label: "Points This Week", value: weeklyPoints, icon: Star, color: "text-chart-2" },
  ];

  const bottomCards = [
    { label: "Total Streak", value: `${totalStreak} day${totalStreak !== 1 ? "s" : ""}`, icon: Flame, color: "text-destructive" },
    { label: "Week Streak", value: `${weekStreak} day${weekStreak !== 1 ? "s" : ""}`, icon: CalendarDays, color: "text-accent" },
    { label: "Days Read", value: daysCompleted, icon: BookOpen, color: "text-chart-3" },
  ];

  const CardCell = ({ label, value, icon: Icon, color }, i) => (
    <motion.div
      key={label}
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: i * 0.05, duration: 0.3 }}
      className="bg-card rounded-xl border border-border p-4"
    >
      <Icon className={`w-5 h-5 ${color} mb-2`} />
      <p className="text-2xl font-bold font-heading text-foreground">{value}</p>
      <p className="text-xs text-muted-foreground font-medium mt-0.5">{label}</p>
    </motion.div>
  );

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        {topCards.map((card, i) => CardCell(card, i))}
      </div>
      <div className="grid grid-cols-3 gap-3">
        {bottomCards.map((card, i) => CardCell(card, i + 2))}
      </div>
    </div>
  );
}
