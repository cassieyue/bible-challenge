import { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import { useChallenge } from "@/hooks/useChallenge";
import { PLAN_START_DATE, BIBLE_BOOKS, getChapterForDate } from "@/lib/readingPlanData";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Settings, Save, BookOpen, Loader2, RotateCcw, Lock } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import AdminPasswordGate from "@/components/AdminPasswordGate";
import { format } from "date-fns";

export default function ScheduleSettings() {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const { challenge, loading: challengeLoading } = useChallenge();
  const sessionKey = challenge ? `admin_unlocked_${challenge.id}` : null;
  const [unlocked, setUnlocked] = useState(false);

  const [startDate, setStartDate] = useState(PLAN_START_DATE);
  const [startBookIndex, setStartBookIndex] = useState(0);
  const [planName, setPlanName] = useState("Daily Bible Reading");
  const [newAdminPassword, setNewAdminPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (!challenge) return;
    setStartDate(challenge.start_date || PLAN_START_DATE);
    setStartBookIndex(challenge.start_book_index ?? 0);
    setPlanName(challenge.plan_name || "Daily Bible Reading");
  }, [challenge]);

  async function handleSave() {
    if (!challenge) return;
    setSaving(true);
    const { error } = await supabase
      .from('challenges')
      .update({ start_date: startDate, start_book_index: startBookIndex, plan_name: planName })
      .eq('id', challenge.id);

    if (error) toast.error("Failed to save.");
    else toast.success("Schedule updated! All users will see the new plan.");
    setSaving(false);
  }

  async function handleSavePassword() {
    if (!challenge || !newAdminPassword.trim()) return;
    setSavingPassword(true);
    const { error } = await supabase
      .from('challenges')
      .update({ admin_password: newAdminPassword.trim() })
      .eq('id', challenge.id);

    if (error) toast.error("Failed to update password.");
    else {
      toast.success("Admin password updated.");
      setNewAdminPassword("");
    }
    setSavingPassword(false);
  }

  async function handleReset() {
    if (!challenge) return;
    setResetting(true);
    const { error } = await supabase
      .from('reading_logs')
      .delete()
      .eq('challenge_id', challenge.id);

    if (error) toast.error("Failed to reset.");
    else toast.success("All reading logs cleared. Everyone is back to 0 points.");
    setResetting(false);
  }

  if (challengeLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!unlocked) {
    return <AdminPasswordGate onUnlock={() => setUnlocked(true)} challenge={challenge} sessionKey={sessionKey} />;
  }

  const day1Chapter = getChapterForDate(new Date(startDate + 'T00:00:00'), startDate, startBookIndex);
  const todayChapter = getChapterForDate(new Date(), startDate, startBookIndex);

  return (
    <div className="space-y-6 max-w-lg">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-bold text-foreground flex items-center gap-2">
          <Settings className="w-7 h-7 text-primary" />
          Schedule Settings
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Configure the reading plan for all group members.
        </p>
      </div>

      <div className="bg-card rounded-2xl border border-border p-6 space-y-5">
        <div className="space-y-2">
          <Label htmlFor="planName">Plan Name</Label>
          <Input
            id="planName"
            value={planName}
            onChange={e => setPlanName(e.target.value)}
            placeholder="e.g. Boston YP Bible Reading 2026"
            className="rounded-xl"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="startDate">Plan Start Date</Label>
          <Input
            id="startDate"
            type="date"
            value={startDate}
            onChange={e => setStartDate(e.target.value)}
            className="rounded-xl"
          />
          <p className="text-xs text-muted-foreground">
            The calendar date when Day 1 of the plan begins.
          </p>
        </div>

        <div className="space-y-2">
          <Label>Starting Book</Label>
          <Select
            value={String(startBookIndex)}
            onValueChange={val => setStartBookIndex(Number(val))}
          >
            <SelectTrigger className="rounded-xl">
              <SelectValue placeholder="Select starting book" />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              {BIBLE_BOOKS.map((b, i) => (
                <SelectItem key={i} value={String(i)}>
                  {i + 1}. {b.book} <span className="text-muted-foreground">({b.chapters} ch)</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {startDate && (
          <div className="bg-muted rounded-xl p-4 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Preview</p>
            <div className="flex items-center gap-2 text-sm">
              <BookOpen className="w-4 h-4 text-primary shrink-0" />
              <span>Day 1 ({format(new Date(startDate + 'T00:00:00'), "MMM d, yyyy")}): <strong>{day1Chapter ? `${day1Chapter.book} ${day1Chapter.chapter}` : "—"}</strong></span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <BookOpen className="w-4 h-4 text-primary shrink-0" />
              <span>Today ({format(new Date(), "MMM d, yyyy")}): <strong>{todayChapter ? `${todayChapter.book} ${todayChapter.chapter}` : "Not yet started"}</strong></span>
            </div>
          </div>
        )}

        <Button
          onClick={handleSave}
          disabled={saving || !startDate}
          className="w-full h-11 rounded-xl font-semibold bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4 mr-2" />Save Schedule</>}
        </Button>

        <div className="border-t border-border pt-5 space-y-3">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-muted-foreground" />
            <p className="text-sm font-semibold text-foreground">Admin Password</p>
          </div>
          <p className="text-xs text-muted-foreground">Change the password you share with designated admins in your group.</p>
          <div className="flex gap-2">
            <Input
              type="password"
              placeholder="New admin password"
              value={newAdminPassword}
              onChange={e => setNewAdminPassword(e.target.value)}
              className="rounded-xl flex-1"
            />
            <Button
              onClick={handleSavePassword}
              disabled={savingPassword || !newAdminPassword.trim()}
              className="rounded-xl shrink-0"
            >
              {savingPassword ? <Loader2 className="w-4 h-4 animate-spin" /> : "Update"}
            </Button>
          </div>
        </div>

        <div className="border-t border-border pt-5">
          <p className="text-sm font-semibold text-foreground mb-1">Danger Zone</p>
          <p className="text-xs text-muted-foreground mb-3">Permanently deletes all reading logs and resets everyone's points, streaks, and history to zero.</p>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" className="w-full h-11 rounded-xl" disabled={resetting}>
                {resetting ? <Loader2 className="w-4 h-4 animate-spin" /> : <><RotateCcw className="w-4 h-4 mr-2" />Reset Everyone to 0</>}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Reset all progress?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will permanently delete every reading log for all users. Points, streaks, and history will be wiped. This cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleReset} className="bg-destructive hover:bg-destructive/90">
                  Yes, reset everything
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </div>
  );
}
