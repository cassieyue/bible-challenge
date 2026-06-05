import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";

export default function MissedDaysList({ missedDays, onBackfill }) {
  if (!missedDays || missedDays.length === 0) return null;

  return (
    <div className="bg-card rounded-2xl border border-border overflow-hidden">
      <div className="px-5 py-4 border-b border-border flex items-center gap-2">
        <AlertCircle className="w-4 h-4 text-muted-foreground" />
        <h3 className="text-sm font-semibold text-foreground">Missed Days This Week</h3>
        <span className="text-xs text-muted-foreground ml-auto">{missedDays.length} day{missedDays.length !== 1 ? "s" : ""} — make up by Sat 11:59pm</span>
      </div>
      <div className="divide-y divide-border max-h-60 overflow-y-auto">
        {missedDays.map((day) => (
          <div key={day.date} className="px-5 py-3 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-foreground">{day.book} {day.chapter}</p>
              <p className="text-xs text-muted-foreground">
                {format(new Date(day.date + 'T00:00:00'), "MMM d, yyyy")}
              </p>
            </div>
            <Button variant="outline" size="sm" className="rounded-lg text-xs h-8" onClick={() => onBackfill(day)}>
              Backfill (+1 pt)
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
