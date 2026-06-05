import { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import { useChallenge } from "@/hooks/useChallenge";
import AdminPasswordGate from "@/components/AdminPasswordGate";
import AdminUserHistory from "@/components/AdminUserHistory";
import { Input } from "@/components/ui/input";
import { Users, Search, ClipboardList, Loader2, ChevronRight, Clock, User, UsersRound } from "lucide-react";
import AdminTeams from "@/components/AdminTeams";
import { format } from "date-fns";

export default function AdminUserManagement() {
  const { challenge } = useChallenge();
  const sessionKey = challenge ? `admin_unlocked_${challenge.id}` : null;
  const [unlocked, setUnlocked] = useState(false);
  const [adminUser, setAdminUser] = useState(null);
  const [adminProfile, setAdminProfile] = useState(null);
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [search, setSearch] = useState("");
  const [adminLogs, setAdminLogs] = useState([]);
  const [tab, setTab] = useState("users");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!unlocked || !challenge) return;
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      setAdminUser(user);

      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
      setAdminProfile(profileData);

      const [{ data: logs }, { data: allReadingLogs }] = await Promise.all([
        supabase
          .from('admin_logs')
          .select('*')
          .eq('challenge_id', challenge.id)
          .order('created_at', { ascending: false })
          .limit(100),
        supabase
          .from('reading_logs')
          .select('user_id, user_name')
          .eq('challenge_id', challenge.id),
      ]);

      setAdminLogs(logs || []);

      // Derive unique users from reading logs
      const userMap = new Map();
      for (const log of (allReadingLogs || [])) {
        if (log.user_id && !userMap.has(log.user_id)) {
          userMap.set(log.user_id, { id: log.user_id, full_name: log.user_name, email: "" });
        }
      }
      setUsers(Array.from(userMap.values()));
      setLoading(false);
    }
    load();
  }, [unlocked, challenge]);

  if (!unlocked) return <AdminPasswordGate onUnlock={() => setUnlocked(true)} challenge={challenge} sessionKey={sessionKey} />;

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
    </div>
  );

  const filteredUsers = users.filter(u =>
    u.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-bold text-foreground flex items-center gap-2">
          <Users className="w-7 h-7 text-primary" />
          User Reading Management
        </h1>
        <p className="text-sm text-muted-foreground mt-1">View and edit any user's reading history.</p>
      </div>

      <div className="flex gap-2 border-b border-border">
        {[{ id: "users", label: "Users", icon: User }, { id: "teams", label: "Teams", icon: UsersRound }, { id: "log", label: "Activity Log", icon: ClipboardList }].map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${tab === t.id ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
          >
            <t.icon className="w-4 h-4" />{t.label}
          </button>
        ))}
      </div>

      {tab === "users" && (
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by name..."
              value={search}
              onChange={e => { setSearch(e.target.value); setSelectedUser(null); }}
              className="pl-9 rounded-xl"
            />
          </div>

          {!selectedUser ? (
            <div className="space-y-2">
              {filteredUsers.map(u => (
                <button
                  key={u.id}
                  onClick={() => setSelectedUser(u)}
                  className="w-full flex items-center justify-between bg-card border border-border rounded-xl px-4 py-3 hover:border-primary/50 hover:bg-primary/5 transition-colors text-left"
                >
                  <div>
                    <p className="font-medium text-sm">{u.full_name}</p>
                    <p className="text-xs text-muted-foreground">{u.email}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </button>
              ))}
              {filteredUsers.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-6">No users found.</p>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <button onClick={() => setSelectedUser(null)} className="text-sm text-primary hover:underline flex items-center gap-1">
                ← Back to all users
              </button>
              <div className="bg-card border border-border rounded-xl p-4">
                <p className="font-semibold text-base">{selectedUser.full_name}</p>
                <p className="text-xs text-muted-foreground">{selectedUser.email}</p>
              </div>
              <AdminUserHistory
                user={selectedUser}
                challenge={challenge}
                adminUser={adminUser}
                adminProfile={adminProfile}
              />
            </div>
          )}
        </div>
      )}

      {tab === "teams" && <AdminTeams challenge={challenge} />}

      {tab === "log" && (
        <div className="space-y-2">
          {adminLogs.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-6">No admin edits recorded yet.</p>
          )}
          {adminLogs.map(log => (
            <div key={log.id} className="bg-card border border-border rounded-xl px-4 py-3 space-y-1">
              <div className="flex items-center justify-between">
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${log.action === "mark_complete" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"}`}>
                  {log.action === "mark_complete" ? "Marked Complete" : "Removed Log"}
                </span>
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {format(new Date(log.created_at), "MMM d, h:mm a")}
                </span>
              </div>
              <p className="text-sm"><span className="font-medium">{log.admin_name}</span> edited <span className="font-medium">{log.target_user_name}</span></p>
              <p className="text-xs text-muted-foreground">
                Date: {log.date_changed}{log.book ? ` · ${log.book} ${log.chapter}` : ""}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
