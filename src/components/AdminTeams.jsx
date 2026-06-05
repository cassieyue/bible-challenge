import { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Trash2, Loader2, Users } from "lucide-react";
import { toast } from "sonner";

export default function AdminTeams({ challenge }) {
  const [teams, setTeams] = useState([]);
  const [users, setUsers] = useState([]); // profiles of challenge members
  const [loading, setLoading] = useState(true);
  const [newTeamName, setNewTeamName] = useState("");
  const [creating, setCreating] = useState(false);
  const [assigning, setAssigning] = useState(null);

  useEffect(() => {
    if (!challenge) return;
    async function load() {
      const [{ data: teamData }, { data: memberData }] = await Promise.all([
        supabase
          .from('teams')
          .select('*, team_members(user_id)')
          .eq('challenge_id', challenge.id),
        supabase
          .from('challenge_members')
          .select('user_id, profiles(id, full_name, email, team_id)')
          .eq('challenge_id', challenge.id),
      ]);
      setTeams(teamData || []);
      setUsers((memberData || []).map(m => m.profiles).filter(Boolean));
      setLoading(false);
    }
    load();
  }, [challenge]);

  async function createTeam() {
    if (!newTeamName.trim()) return;
    setCreating(true);
    const { data: team } = await supabase
      .from('teams')
      .insert({ challenge_id: challenge.id, name: newTeamName.trim() })
      .select('*, team_members(user_id)')
      .single();
    setTeams(prev => [...prev, team]);
    setNewTeamName("");
    setCreating(false);
    toast.success(`Team "${team.name}" created`);
  }

  async function deleteTeam(team) {
    await supabase.from('teams').delete().eq('id', team.id);
    // Clear team_id from profiles of members
    const memberIds = (team.team_members || []).map(m => m.user_id);
    if (memberIds.length) {
      await supabase.from('profiles').update({ team_id: null }).in('id', memberIds);
      setUsers(prev => prev.map(u => memberIds.includes(u.id) ? { ...u, team_id: null } : u));
    }
    setTeams(prev => prev.filter(t => t.id !== team.id));
    toast.success(`Team "${team.name}" deleted`);
  }

  async function assignUser(userId, teamId) {
    setAssigning(userId);
    const targetUser = users.find(u => u.id === userId);
    const oldTeamId = targetUser?.team_id;

    // Remove from old team
    if (oldTeamId) {
      await supabase.from('team_members').delete().eq('team_id', oldTeamId).eq('user_id', userId);
    }
    // Add to new team
    if (teamId) {
      await supabase.from('team_members').upsert({ team_id: teamId, user_id: userId });
    }
    // Update profile
    await supabase.from('profiles').update({ team_id: teamId || null }).eq('id', userId);

    // Refresh teams to update member counts
    const { data: updatedTeams } = await supabase
      .from('teams')
      .select('*, team_members(user_id)')
      .eq('challenge_id', challenge.id);
    setTeams(updatedTeams || []);
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, team_id: teamId || null } : u));
    setAssigning(null);
  }

  if (loading) return (
    <div className="flex items-center justify-center py-10">
      <Loader2 className="w-6 h-6 animate-spin text-primary" />
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="bg-card border border-border rounded-xl p-4 space-y-3">
        <h3 className="font-semibold text-sm">Create New Team</h3>
        <div className="flex gap-2">
          <Input
            placeholder="Team name..."
            value={newTeamName}
            onChange={e => setNewTeamName(e.target.value)}
            onKeyDown={e => e.key === "Enter" && createTeam()}
            className="rounded-lg"
          />
          <Button onClick={createTeam} disabled={creating || !newTeamName.trim()} size="sm" className="shrink-0">
            {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Create
          </Button>
        </div>
      </div>

      {teams.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-6">No teams yet.</p>
      ) : (
        <div className="space-y-4">
          {teams.map(team => {
            const memberIds = new Set((team.team_members || []).map(m => m.user_id));
            const members = users.filter(u => memberIds.has(u.id));
            return (
              <div key={team.id} className="bg-card border border-border rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-primary" />
                    <span className="font-semibold text-sm">{team.name}</span>
                    <span className="text-xs text-muted-foreground">({members.length} member{members.length !== 1 ? "s" : ""})</span>
                  </div>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:bg-destructive/10" onClick={() => deleteTeam(team)}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
                {members.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {members.map(u => (
                      <span key={u.id} className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                        {u.full_name || u.email}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-border">
          <h3 className="font-semibold text-sm">Assign Users to Teams</h3>
        </div>
        <div className="divide-y divide-border">
          {users.map(u => (
            <div key={u.id} className="flex items-center justify-between px-4 py-3">
              <div>
                <p className="text-sm font-medium">{u.full_name || u.email}</p>
                <p className="text-xs text-muted-foreground">{u.email}</p>
              </div>
              <div className="flex items-center gap-2">
                {assigning === u.id && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
                <select
                  value={u.team_id || ""}
                  onChange={e => assignUser(u.id, e.target.value)}
                  disabled={assigning === u.id}
                  className="text-sm border border-input rounded-lg px-2 py-1.5 bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                >
                  <option value="">No team</option>
                  {teams.map(t => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
