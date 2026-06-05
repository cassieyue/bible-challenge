import { useState } from "react";
import { supabase } from "@/api/supabaseClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BookOpen, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";

// Shown when a user is authenticated but not yet in any challenge.
// They can join via invite code or create a new one.
export default function JoinChallenge({ onJoined }) {
  const [code, setCode] = useState("");
  const [joining, setJoining] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  async function handleJoin() {
    if (!code.trim()) return;
    setJoining(true);

    const { data: challenge, error } = await supabase
      .from('challenges')
      .select('id')
      .eq('invite_code', code.trim().toLowerCase())
      .single();

    if (error || !challenge) {
      toast.error("Invalid invite code. Check the code and try again.");
      setJoining(false);
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    await supabase.from('challenge_members').upsert({
      challenge_id: challenge.id,
      user_id: user.id,
    });

    toast.success("Joined! Welcome to the challenge.");
    window.location.reload();
    setJoining(false);
  }

  async function handleCreate() {
    if (!newName.trim()) return;
    setCreating(true);

    const { data: { user } } = await supabase.auth.getUser();
    const { data: challenge, error } = await supabase
      .from('challenges')
      .insert({ name: newName.trim(), created_by: user.id })
      .select()
      .single();

    if (error) {
      toast.error("Failed to create challenge.");
      setCreating(false);
      return;
    }

    await supabase.from('challenge_members').insert({
      challenge_id: challenge.id,
      user_id: user.id,
    });

    toast.success(`Challenge created! Invite code: ${challenge.invite_code}`);
    window.location.reload();
    setCreating(false);
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <BookOpen className="w-7 h-7 text-primary" />
          </div>
          <h1 className="font-heading text-2xl font-bold text-foreground">Join a Challenge</h1>
          <p className="text-sm text-muted-foreground mt-1">Enter an invite code to get started</p>
        </div>

        <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="code">Invite Code</Label>
            <Input
              id="code"
              value={code}
              onChange={e => setCode(e.target.value)}
              placeholder="e.g. abc12345"
              className="rounded-xl"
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
            <Button onClick={handleCreate} disabled={creating || !newName.trim()} className="w-full h-11 rounded-xl">
              {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Plus className="w-4 h-4 mr-2" />Create Challenge</>}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
