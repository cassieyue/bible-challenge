import { BookOpen, Check, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

export default function TodayReading({ chapter, isCompleted, onMarkComplete, log }) {
  if (!chapter) {
    return (
      <div className="bg-card rounded-2xl border border-border p-8 text-center">
        <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
        <h3 className="font-heading text-lg font-semibold text-muted-foreground">
          No reading assigned for today
        </h3>
        <p className="text-sm text-muted-foreground mt-1">
          The reading plan may not have started yet or has been completed.
        </p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4 }}
      className={`relative overflow-hidden rounded-2xl border ${
        isCompleted ? "bg-primary/5 border-primary/20" : "bg-card border-border"
      }`}
    >
      <div className={`h-1 ${isCompleted ? "bg-primary" : "bg-accent"}`} />
      <div className="p-6 sm:p-8">
        <div className="flex items-start justify-between mb-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-2">
              Today's Reading
            </p>
            <h2 className="font-heading text-3xl sm:text-4xl font-bold text-foreground">
              {chapter.book} {chapter.chapter}
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Day {chapter.dayNumber} of the reading plan
            </p>
          </div>
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
            isCompleted ? "bg-primary" : "bg-muted"
          }`}>
            {isCompleted ? (
              <Check className="w-6 h-6 text-primary-foreground" />
            ) : (
              <BookOpen className="w-6 h-6 text-muted-foreground" />
            )}
          </div>
        </div>

        {isCompleted ? (
          <div className="flex items-center gap-2 text-sm text-primary font-medium">
            <Check className="w-4 h-4" />
            <span>
              Completed — {log?.read_with_someone ? "Read with someone" : "Read alone"} — {log?.points_awarded} point{log?.points_awarded !== 1 ? "s" : ""}
            </span>
          </div>
        ) : (
          <Button
            onClick={onMarkComplete}
            size="lg"
            className="w-full sm:w-auto mt-2 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-xl h-12 px-8 shadow-lg shadow-primary/20"
          >
            Mark as Complete
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        )}
      </div>
    </motion.div>
  );
}
