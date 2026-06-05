import { useState } from "react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDay, addMonths, subMonths, isFuture } from "date-fns";
import { ChevronLeft, ChevronRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function ReadingCalendar({ logs }) {
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const startDow = getDay(monthStart);

  const logsMap = {};
  (logs || []).forEach(log => { logsMap[log.date] = log; });

  return (
    <div className="bg-card rounded-2xl border border-border p-5">
      <div className="flex items-center justify-between mb-5">
        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}>
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <h3 className="font-heading text-lg font-semibold">{format(currentMonth, "MMMM yyyy")}</h3>
        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}>
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-1">
        {WEEKDAYS.map(d => (
          <div key={d} className="text-[10px] font-medium text-muted-foreground text-center py-1">{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: startDow }).map((_, i) => <div key={`empty-${i}`} />)}
        {days.map(day => {
          const dateStr = format(day, "yyyy-MM-dd");
          const log = logsMap[dateStr];
          const future = isFuture(day);
          const isSunday = getDay(day) === 0;

          return (
            <div
              key={dateStr}
              className={`aspect-square rounded-lg flex flex-col items-center justify-center text-xs relative ${
                log
                  ? "bg-primary/10 text-primary font-semibold"
                  : future
                  ? "text-muted-foreground/30"
                  : isSunday
                  ? "text-muted-foreground/50 bg-muted/50"
                  : "text-muted-foreground"
              }`}
            >
              <span className="text-[11px]">{format(day, "d")}</span>
              {log && <Check className="w-3 h-3 text-primary absolute bottom-0.5" />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
