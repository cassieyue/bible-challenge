import { format, subDays, getDay, isSameDay, startOfWeek, endOfWeek } from 'date-fns';

export function calculateWeekStreak(logs) {
  if (!logs || logs.length === 0) return 0;

  const allLogs = logs.filter(l => !l.is_backfill).map(l => ({ ...l, dateObj: new Date(l.date + 'T00:00:00') }));

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const weekStart = startOfWeek(today, { weekStartsOn: 0 });

  let streak = 0;
  let current = new Date(today);

  while (current >= weekStart) {
    const hasLog = allLogs.some(l => isSameDay(l.dateObj, current));
    if (hasLog) {
      streak++;
    } else if (isSameDay(current, today)) {
      // Haven't read today yet — not a miss
    } else {
      break;
    }
    current = subDays(current, 1);
  }

  return streak;
}

export function calculateTotalStreak(logs) {
  if (!logs || logs.length === 0) return 0;

  const allLogs = logs.filter(l => !l.is_backfill).map(l => ({ ...l, dateObj: new Date(l.date + 'T00:00:00') }));

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const hasToday = allLogs.some(l => isSameDay(l.dateObj, today));
  const startCheck = hasToday ? today : subDays(today, 1);

  const hasStart = allLogs.some(l => isSameDay(l.dateObj, startCheck));
  if (!hasStart) return 0;

  let streak = 0;
  let current = new Date(startCheck);

  while (true) {
    const hasLog = allLogs.some(l => isSameDay(l.dateObj, current));
    if (hasLog) {
      streak++;
      current = subDays(current, 1);
    } else {
      break;
    }
  }

  return streak;
}

export function getCurrentWeekStartStr() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return format(startOfWeek(today, { weekStartsOn: 0 }), 'yyyy-MM-dd');
}

export function getCurrentWeekEndStr() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return format(endOfWeek(today, { weekStartsOn: 0 }), 'yyyy-MM-dd');
}

export function isSaturday() {
  const today = getReadingDate();
  return getDay(today) === 6;
}

export function hasUsedSocialBonusThisWeek(logs) {
  const weekStartStr = getCurrentWeekStartStr();
  return logs.some(l => l.date >= weekStartStr && l.read_with_someone === true);
}

export function qualifiesForSaturdayMultiplier(logs) {
  if (!isSaturday()) return false;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const weekStart = startOfWeek(today, { weekStartsOn: 0 });

  const onTimeLogs = logs.filter(l => !l.is_backfill);
  const onTimeDates = new Set(onTimeLogs.map(l => l.date));

  let check = new Date(weekStart);
  for (let i = 0; i < 7; i++) {
    const dateStr = format(check, 'yyyy-MM-dd');
    if (!onTimeDates.has(dateStr)) return false;
    check = new Date(check.getTime() + 86400000);
  }
  return true;
}

export function calculateSaturdayBonusPoints(logsIncludingToday) {
  const weekStartStr = getCurrentWeekStartStr();
  return logsIncludingToday
    .filter(l => l.date >= weekStartStr)
    .reduce((sum, l) => sum + (l.points_awarded || 0), 0);
}

export function getMultiplier(weekStreak) {
  if (isSaturday() && weekStreak >= 7) return 2;
  return 1;
}

export function calculatePoints(readWithSomeone, isBackfill, weekStreak, alreadyUsedSocialBonus = false) {
  if (isBackfill) return 1;
  if (readWithSomeone && !alreadyUsedSocialBonus) return 2;
  return 1;
}

export function toDateString(date) {
  return format(date, 'yyyy-MM-dd');
}

export function getReadingDate() {
  const now = new Date();
  const estOffset = -5 * 60;
  const estMs = now.getTime() + estOffset * 60 * 1000;
  const estDate = new Date(estMs);
  return new Date(estDate.getUTCFullYear(), estDate.getUTCMonth(), estDate.getUTCDate());
}

export function getWeekStart(date) {
  return startOfWeek(date, { weekStartsOn: 0 });
}

export function calculateStreak(logs) {
  return calculateTotalStreak(logs);
}

export function hasActiveStreak(logs) {
  return calculateTotalStreak(logs) > 0;
}
