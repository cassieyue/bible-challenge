import { useState } from "react";
import { supabase } from "@/api/supabaseClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BookOpen, Loader2, Plus, X } from "lucide-react";
import { toast } from "sonner";

// mode="join" → shown when user has no challenge (full-screen)
// mode="switch" → shown as a modal/overlay from within the app
export default function JoinChallenge({ onJoined, onClose, mode = "join" }) {
  const [code, setCode] = useState("");
  const [joining, setJoining] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  async function handleJoin() {
    if (!code.trim()) return;
    setJoining(true);

    const { data: challenge, error } = await supabase
      .from('challenges')
      .select('id, invite_code')
      .eq('invite_code', code.trim().toLowerCase())
      .single();

    if (error || !challenge) {
      toast.error("Invalid invite code. Check the code and try again.");
      setJoining(false);
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    const { error: memberError } = await supabase.from('challenge_members').upsert({
      challenge_id: challenge.id,
      user_id: user.id,
    });

    if (memberError) {
      toast.error("Failed to join. Please try again.");
      setJoining(false);
      return;
    }

    toast.success("Joined! Welcome to the challenge.");
    if (onJoined) onJoined();
    else window.location.reload();
    setJoining(false);
  }

  async function handleCreate() {
    if (!newName.trim()) return;
    setCreating(true);

    const { data: { user } } = await supabase.auth.getUser();

    // Insert the challenge
    const { error: insertError } = await supabase
      .from('challenges')
      .insert({
        name: newName.trim(),
        created_by: user.id,
        admin_password: adminPassword.trim() || "JesusIsLord",
      });

    if (insertError) {
      toast.error("Failed to create challenge: " + insertError.message);
      setCreating(false);
      return;
    }

    // Fetch it back (creator can read their own challenge after the RLS fix)
    const { data: challenge, error: fetchError } = await supabase
      .from('challenges')
      .select('*')
      .eq('created_by', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (fetchError || !challenge) {
      toast.error("Challenge created but could not retrieve it. Please refresh and use your invite code.");
      setCreating(false);
      return;
    }

    // Add creator as a member
    await supabase.from('challenge_members').insert({
      challenge_id: challenge.id,
      user_id: user.id,
    });

    toast.success(`Challenge created! Invite code: ${challenge.invite_code}`);
    if (onJoined) onJoined();
    else window.location.reload();
    setCreating(false);
  }

  const inner = (
    <div className="w-full max-w-sm space-y-6">
      {mode === "switch" && (
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-xl font-bold text-foreground">Switch Group</h2>
          {onClose && (
            <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      )}

      {mode === "join" && (
        <div className="text-center">
          <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <BookOpen className="w-7 h-7 text-primary" />
          </div>
          <h1 className="font-heading text-2xl font-bold text-foreground">Join a Challenge</h1>
          <p className="text-sm text-muted-foreground mt-1">Enter an invite code to get started</p>
        </div>
      )}

      <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
        <div className="space-y-2">
          <Label htmlFor="code">Invite Code / Group PIN</Label>
          <Input
            id="code"
            value={code}
            onChange={e => setCode(e.target.value)}
            placeholder="e.g. abc12345"
            className="rounded-xl font-mono"
            onKeyDown={e => e.key === 'Enter' && handleJoin()}
          />
        </div>
        <Button onClick={handleJoin} disabled={joining || !code.trim()} className="w-full h-11 rounded-xl">
          {joining ? <Loader2 className="w-4 h-4 animate-spin" /> : "Join Challenge"}
        </Button>
      </div>

      <div className="text-center">
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="text-sm text-primary hover:underline"
        >
          {showCreate ? "Cancel" : "Create a new challenge instead"}
        </button>
      </div>

      {showCreate && (
        <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
          <p className="text-sm text-muted-foreground">A unique group PIN will be generated automatically — share it with your group so they can join.</p>
          <div className="space-y-2">
            <Label htmlFor="challengeName">Challenge Name</Label>
            <Input
              id="challengeName"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              placeholder="e.g. Boston YP 2026"
              className="rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="adminPassword">Admin Password</Label>
            <Input
              id="adminPassword"
              type="password"
              value={adminPassword}
              onChange={e => setAdminPassword(e.target.value)}
              placeholder="Choose a password for admins"
              className="rounded-xl"
              onKeyDown={e => e.key === 'Enter' && handleCreate()}
            />
            <p className="text-xs text-muted-foreground">Share this with people you want to have admin access.</p>
          </div>
          <Button onClick={handleCreate} disabled={creating || !newName.trim() || !adminPassword.trim()} className="w-full h-11 rounded-xl">
            {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Plus className="w-4 h-4 mr-2" />Create Challenge</>}
          </Button>
        </div>
      )}
    </div>
  );

  if (mode === "switch") {
    return (
      <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
        <div onClick={e => e.stopPropagation()} className="bg-background rounded-2xl p-6 w-full max-w-sm shadow-xl">
          {inner}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      {inner}
    </div>
  );
}
