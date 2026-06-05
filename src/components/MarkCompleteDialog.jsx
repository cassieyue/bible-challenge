import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { UserRound, Users, Star, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { isSaturday } from "@/lib/streakUtils";

export default function MarkCompleteDialog({ open, onOpenChange, chapter, streak, isBackfill, socialBonusUsedThisWeek, onConfirm, isLoading }) {
  const [readWithSomeone, setReadWithSomeone] = useState(false);
  const [reflection, setReflection] = useState("");

  const socialAvailable = !isBackfill && !socialBonusUsedThisWeek;
  const effectiveReadWithSomeone = readWithSomeone && socialAvailable;
  const totalPoints = isBackfill ? 1 : effectiveReadWithSomeone ? 2 : 1;
  const todayIsSaturday = isSaturday();

  function handleConfirm() {
    onConfirm({ readWithSomeone: effectiveReadWithSomeone, reflection });
    setReadWithSomeone(false);
    setReflection("");
  }

  if (!chapter) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">
            {chapter.book} {chapter.chapter}
          </DialogTitle>
          <DialogDescription>
            {isBackfill ? "Making up a missed day (+1 pt)" : "How did you read today?"}
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-3 mt-2">
          <button
            onClick={() => setReadWithSomeone(false)}
            className={`p-4 rounded-xl border-2 transition-all duration-200 text-left ${
              !readWithSomeone ? "border-primary bg-primary/5" : "border-border hover:border-muted-foreground/30"
            }`}
          >
            <UserRound className={`w-6 h-6 mb-2 ${!readWithSomeone ? "text-primary" : "text-muted-foreground"}`} />
            <p className="font-semibold text-sm">Read Alone</p>
            <p className="text-xs text-muted-foreground mt-0.5">+1 point</p>
          </button>
          <button
            onClick={() => socialAvailable && setReadWithSomeone(true)}
            disabled={!socialAvailable}
            className={`p-4 rounded-xl border-2 transition-all duration-200 text-left ${
              !socialAvailable
                ? "border-border opacity-40 cursor-not-allowed bg-muted"
                : readWithSomeone
                ? "border-primary bg-primary/5"
                : "border-border hover:border-muted-foreground/30"
            }`}
          >
            <Users className={`w-6 h-6 mb-2 ${readWithSomeone && socialAvailable ? "text-primary" : "text-muted-foreground"}`} />
            <p className="font-semibold text-sm">With Someone</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {socialBonusUsedThisWeek ? "Used this week" : "+2 points (once/week)"}
            </p>
          </button>
        </div>

        {todayIsSaturday && !isBackfill && (
          <div className="flex items-center gap-2 bg-accent/10 border border-accent/30 rounded-xl px-4 py-2.5">
            <Star className="w-4 h-4 text-accent shrink-0" />
            <p className="text-xs text-foreground">
              <span className="font-semibold">Saturday!</span> Read every day this week and all your weekly points will be doubled.
            </p>
          </div>
        )}

        <motion.div
          key={totalPoints}
          initial={{ scale: 0.95 }}
          animate={{ scale: 1 }}
          className="bg-muted rounded-xl p-4 flex items-center justify-between"
        >
          <div>
            <p className="text-xs text-muted-foreground font-medium">Points earned now</p>
            <p className="text-2xl font-bold font-heading text-foreground">+{totalPoints}</p>
          </div>
          {todayIsSaturday && !isBackfill && (
            <p className="text-xs text-muted-foreground text-right max-w-[140px]">
              +bonus if full week streak completed
            </p>
          )}
        </motion.div>

        <div>
          <label className="text-sm font-medium text-muted-foreground mb-1.5 block">
            Reflection (optional)
          </label>
          <Textarea
            value={reflection}
            onChange={(e) => setReflection(e.target.value)}
            placeholder="What stood out to you in this chapter?"
            className="rounded-xl resize-none"
            rows={3}
          />
        </div>

        <Button
          onClick={handleConfirm}
          disabled={isLoading}
          className="w-full h-12 rounded-xl font-semibold text-base bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20"
        >
          {isLoading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            `Confirm — +${totalPoints} point${totalPoints !== 1 ? "s" : ""}`
          )}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
