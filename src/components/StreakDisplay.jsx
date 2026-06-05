import { Flame } from "lucide-react";
import { motion } from "framer-motion";

export default function StreakDisplay({ streak, size = "default" }) {
  const isActive = streak > 0;

  if (size === "small") {
    return (
      <div className="flex items-center gap-1">
        <Flame className={`w-3.5 h-3.5 ${isActive ? "text-accent fill-accent" : "text-muted-foreground"}`} />
        <span className={`text-xs font-semibold ${isActive ? "text-accent" : "text-muted-foreground"}`}>
          {streak}
        </span>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={`inline-flex items-center gap-2 px-4 py-2 rounded-full ${
        isActive ? "bg-accent/15 border border-accent/30" : "bg-muted border border-border"
      }`}
    >
      <Flame className={`w-5 h-5 ${isActive ? "text-accent fill-accent" : "text-muted-foreground"}`} />
      <span className={`text-sm font-semibold ${isActive ? "text-accent" : "text-muted-foreground"}`}>
        {streak} day{streak !== 1 ? "s" : ""}
      </span>
    </motion.div>
  );
}
