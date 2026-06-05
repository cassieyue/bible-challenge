import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Lock } from "lucide-react";

export default function AdminPasswordGate({ onUnlock, challenge, sessionKey }) {
  const [input, setInput] = useState("");
  const [error, setError] = useState(false);

  function handleSubmit(e) {
    e.preventDefault();
    const correctPassword = challenge?.admin_password || "JesusIsLord";
    if (input === correctPassword) {
      if (sessionKey) sessionStorage.setItem(sessionKey, "1");
      onUnlock();
    } else {
      setError(true);
      setInput("");
    }
  }

  return (
    <div className="flex flex-col items-center justify-center py-20 gap-6 max-w-sm mx-auto">
      <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
        <Lock className="w-7 h-7 text-primary" />
      </div>
      <div className="text-center">
        <h2 className="font-heading text-xl font-semibold">Admin Password Required</h2>
        <p className="text-muted-foreground text-sm mt-1">Enter the admin password set by your group creator.</p>
      </div>
      <form onSubmit={handleSubmit} className="w-full space-y-3">
        <Input
          type="password"
          placeholder="Enter password"
          value={input}
          onChange={e => { setInput(e.target.value); setError(false); }}
          className={`rounded-xl ${error ? "border-destructive" : ""}`}
          autoFocus
        />
        {error && <p className="text-sm text-destructive">Incorrect password.</p>}
        <Button type="submit" className="w-full h-11 rounded-xl font-semibold" disabled={!input}>
          Unlock
        </Button>
      </form>
    </div>
  );
}
