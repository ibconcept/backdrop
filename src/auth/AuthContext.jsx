import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";
import { roles } from "../lib/supabase";

const AuthContext = createContext(null);

function isRole(value) {
  return roles.some((role) => role.id === value);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    if (!supabase) return undefined;
    let active = true;

    async function syncProfile(session) {
      if (!session?.user) {
        if (active) {
          setUser(null);
          setProfile(null);
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      setAuthError("");
      try {
        const signedInUser = session.user;
        const { data: current, error: readError } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", signedInUser.id)
          .maybeSingle();
        if (readError) throw readError;

        const pending = sessionStorage.getItem("backdrop.pendingRole");
        let nextProfile = current;
        if (pending) {
          let selection;
          try {
            selection = JSON.parse(pending);
          } catch {
            sessionStorage.removeItem("backdrop.pendingRole");
            throw new Error("Could not restore the selected account role. Please sign in again.");
          }
          if (!isRole(selection.role) || !selection.name?.trim()) {
            sessionStorage.removeItem("backdrop.pendingRole");
            throw new Error("The selected account role or name is invalid.");
          }
          if (current) {
            if (current.role !== selection.role) {
              sessionStorage.removeItem("backdrop.pendingRole");
              throw new Error("This social account is already registered with a different role.");
            }
            if (current.display_name && current.display_name.trim().toLocaleLowerCase() !== selection.name.trim().toLocaleLowerCase()) {
              sessionStorage.removeItem("backdrop.pendingRole");
              throw new Error("The name does not match this account. Use the profile name.");
            }
            if (!current.display_name) {
              const { error } = await supabase.from("profiles").update({
                display_name: selection.name.trim(),
              }).eq("id", signedInUser.id);
              if (error) throw error;
            }
          } else {
            const { error } = await supabase.from("profiles").upsert({
              id: signedInUser.id,
              role: selection.role,
              display_name: selection.name.trim(),
            });
            if (error) throw error;
          }
          sessionStorage.removeItem("backdrop.pendingRole");
          nextProfile = current;
        } else if (!current) {
          const metadata = signedInUser.user_metadata || {};
          const role = isRole(metadata.role) ? metadata.role : "corporate";
          const { error } = await supabase.from("profiles").upsert({
            id: signedInUser.id,
            role,
            display_name: metadata.display_name || metadata.full_name || signedInUser.email || "",
          });
          if (error) throw error;
        }

        if (!nextProfile || pending) {
          const { data, error } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", signedInUser.id)
            .single();
          if (error) throw error;
          nextProfile = data;
        }

        if (active) {
          setUser(signedInUser);
          setProfile(nextProfile);
          setLoading(false);
        }
      } catch (error) {
        if (active) {
          setAuthError(error.message || "Unable to load your account.");
          setUser(session.user);
          setProfile(null);
          setLoading(false);
        }
      }
    }

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        setAuthError(error.message);
        setLoading(false);
        return;
      }
      return syncProfile(data.session);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      window.setTimeout(() => {
        void syncProfile(session);
      }, 0);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo(() => ({
    user,
    profile,
    loading,
    authError,
    supabaseReady: Boolean(supabase),
    refreshProfile: async () => {
      if (!supabase || !user) return;
      const { data, error } = await supabase.from("profiles").select("*").eq("id", user.id).single();
      if (error) throw error;
      setProfile(data);
    },
    signOut: async () => {
      if (!supabase) throw new Error("Authentication is not configured.");
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    },
  }), [user, profile, loading, authError]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider.");
  return context;
}
