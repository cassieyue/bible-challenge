import { useState, useEffect } from 'react';
import { supabase } from '@/api/supabaseClient';

// Returns the challenge the current user belongs to.
// For multi-challenge support this is where you'd let users switch between challenges.
export function useChallenge() {
  const [challenge, setChallengeState] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }

      const { data, error } = await supabase
        .from('challenge_members')
        .select('challenge_id, challenges(*)')
        .eq('user_id', user.id)
        .order('joined_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) console.error('useChallenge error:', error);
      setChallengeState(data?.challenges ?? null);
      setLoading(false);
    }
    load();
  }, []);

  return { challenge, loading };
}
