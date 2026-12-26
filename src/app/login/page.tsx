"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  IconArrowLeft,
  IconShieldLock,
  IconCheck,
  IconAlertCircle,
  IconRefresh,
  IconCpu,
  IconKey,
  IconExternalLink,
} from "@tabler/icons-react";

export default function LoginPage() {
  const router = useRouter();
  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [waitingForBrowserAuth, setWaitingForBrowserAuth] = useState(false);
  const [showTokenInput, setShowTokenInput] = useState(false);
  const [manualToken, setManualToken] = useState("");

  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-redirect if already authenticated
  useEffect(() => {
    async function checkUser() {
      try {
        const { createClient } = await import("@/lib/supabase/client");
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          router.push("/app");
        }
      } catch (err) {
        console.warn("Auth check failed:", err);
      } finally {
        setCheckingAuth(false);
      }
    }
    checkUser();

    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, [router]);

  // Start polling the session bridge when browser OAuth or verification link is clicked
  const startSessionPolling = () => {
    if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);

    setWaitingForBrowserAuth(true);

    let attempts = 0;
    const maxAttempts = 180; // 3 minutes (every 1s)

    pollIntervalRef.current = setInterval(async () => {
      attempts++;
      if (attempts > maxAttempts) {
        if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
        setWaitingForBrowserAuth(false);
        setAuthError("Authentication timed out. If Supabase redirected to Netlify, paste your token below.");
        return;
      }

      try {
        const res = await fetch("/api/auth/session-bridge");
        const json = await res.json();
        if (json?.session) {
          if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
          setWaitingForBrowserAuth(false);

          const { createClient } = await import("@/lib/supabase/client");
          const supabase = createClient();
          await supabase.auth.setSession({
            access_token: json.session.access_token,
            refresh_token: json.session.refresh_token,
          });

          router.push("/app");
        }
      } catch {
        // network polling error, retry silently
      }
    }, 1000);
  };

  const cancelBrowserAuth = () => {
    if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    setWaitingForBrowserAuth(false);
    setLoading(false);
  };

  const handleManualTokenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualToken.trim()) return;
    setLoading(true);
    setAuthError(null);

    try {
      let accessToken = manualToken.trim();
      let refreshToken = "";

      // Handle JSON payload pasted from Netlify localStorage
      try {
        const parsed = JSON.parse(manualToken);
        if (parsed.access_token) {
          accessToken = parsed.access_token;
          refreshToken = parsed.refresh_token || "";
        }
      } catch {}

      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const { data, error } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken || accessToken,
      });

      if (error) {
        setAuthError(error.message);
      } else if (data?.user || data?.session) {
        router.push("/app");
      } else {
        router.push("/app");
      }
    } catch (err: any) {
      setAuthError(err?.message || "Failed to apply session token.");
    } finally {
      setLoading(false);
    }
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setAuthError(null);
    setAuthSuccess(null);

    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();

      if (mode === "login") {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          setAuthError(error.message);
        } else if (data?.session) {
          await supabase.auth.setSession(data.session);
          router.push("/app");
        } else {
          router.push("/app");
        }
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?source=electron`,
          },
        });
        if (error) {
          setAuthError(error.message);
        } else if (data.session) {
          await supabase.auth.setSession(data.session);
          router.push("/app");
        } else {
          setAuthSuccess(
            "Confirmation email dispatched! Once you click the link in your email, Focura Desktop will automatically sync."
          );
          startSessionPolling();
        }
      }
    } catch (err: any) {
      setAuthError(err.message || "An unexpected authentication error occurred.");
    } finally {
      if (!waitingForBrowserAuth) {
        setLoading(false);
      }
    }
  }

  async function signInWithGoogle() {
    setLoading(true);
    setAuthError(null);
    setAuthSuccess(null);

    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?source=electron`,
          skipBrowserRedirect: true,
        },
      });

      if (error) {
        setAuthError(error.message);
        setLoading(false);
        return;
      }

      if (data?.url) {
        const electron = (window as unknown as {
          electronAPI?: { openExternal?: (url: string) => void };
        }).electronAPI;

        if (electron?.openExternal) {
          electron.openExternal(data.url);
        } else {
          window.open(data.url, "_blank");
        }

        startSessionPolling();
      }
    } catch (err: any) {
      setAuthError(err.message || "Google OAuth initialization failed.");
      setLoading(false);
    }
  }

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#161A14] text-[#ECEFE8] flex items-center justify-center select-none">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 rounded-xl bg-[#A794C8] text-[#161A14] flex items-center justify-center font-display font-semibold text-sm mx-auto">
            F
          </div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-[#848F7F]">
            Connecting Focura Desktop...
          </p>
        </div>
      </div>
    );
  }

  return (
    <main className="relative min-h-screen bg-[#161A14] text-[#ECEFE8] select-none flex flex-col justify-between p-4 sm:p-6 lg:p-8 overflow-hidden">
      {/* Top Header */}
      <header className="relative z-10 flex items-center justify-between max-w-4xl w-full mx-auto">
        <Link href="/app" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-[8px] bg-[#A794C8] flex items-center justify-center font-display font-semibold text-base text-[#161A14] group-hover:bg-[#B8A6D9] transition-colors">
            F
          </div>
          <span className="font-display font-semibold text-base tracking-tight text-[#ECEFE8]">
            Focura
          </span>
        </Link>

        {/* Offline Bypass Shortcut */}
        <Link
          href="/app"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-[#3E4839] bg-[#282F24] hover:border-[#8E7AA6] text-xs font-mono text-[#B4BDB0] hover:text-[#ECEFE8] transition-colors"
        >
          <IconCpu size={13} className="text-[#A794C8]" />
          <span>Launch Offline Mode</span>
        </Link>
      </header>

      {/* Centered Auth Card */}
      <div className="relative z-10 max-w-md w-full mx-auto my-auto py-8">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="rounded-[12px] border border-[#2F372B] bg-[#1F241C] p-6 sm:p-8 space-y-5"
        >
          {/* Header Title */}
          <div className="space-y-1.5 text-center">
            <div className="w-10 h-10 rounded-[10px] bg-[#282F24] border border-[#3E4839] text-[#A794C8] flex items-center justify-center mx-auto mb-2">
              <IconShieldLock size={20} />
            </div>
            <h1 className="text-2xl font-display font-semibold text-[#ECEFE8] tracking-tight">
              {mode === "login" ? "Sign in to Focura" : "Create your workspace"}
            </h1>
            <p className="text-xs text-[#B4BDB0] max-w-xs mx-auto">
              {mode === "login"
                ? "Synchronize your tasks, streaks, and focus sessions across devices."
                : "Bind your progress and focus history to your cloud profile."}
            </p>
          </div>

          {/* Browser OAuth Sync Status Banner */}
          {waitingForBrowserAuth && (
            <div className="rounded-xl border border-[#A794C8]/30 bg-[#282F24] p-4 text-center space-y-3">
              <div className="flex items-center justify-center gap-2 text-[#D6C7EB] font-display text-xs font-semibold">
                <IconRefresh size={16} className="animate-spin text-[#A794C8]" />
                <span>Waiting for Browser Sign-In...</span>
              </div>
              <p className="text-[11px] text-[#B4BDB0] leading-relaxed">
                Google sign-in opened in your browser. As soon as you approve, this app will automatically sync.
              </p>

              {/* Netlify Redirect Explanation */}
              <div className="text-left bg-[#161A14] p-3 rounded-lg border border-[#2F372B] text-[10px] space-y-1.5 font-mono text-[#B4BDB0]">
                <p className="text-[#C8AE7D] font-semibold">Note: If Supabase redirected you to Netlify</p>
                <p className="text-[#B4BDB0]">
                  Supabase falls back to Netlify because <code className="text-[#98A869]">http://localhost:3000/**</code> is not in your Supabase Redirect URLs yet.
                </p>
                <div className="pt-1 text-[10px]">
                  <p className="text-[#D6C7EB] font-semibold">Quick Fix:</p>
                  <p>In Supabase &rarr; Auth &rarr; URL Configuration &rarr; Add <code className="text-[#98A869]">http://localhost:3000/**</code></p>
                </div>
              </div>

              <div className="flex items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setShowTokenInput((p) => !p)}
                  className="text-[11px] font-mono text-[#98A869] underline hover:text-[#ECEFE8]"
                >
                  {showTokenInput ? "Hide Token Input" : "Paste Netlify Token / JSON"}
                </button>
                <span className="text-[#848F7F]">&bull;</span>
                <button
                  type="button"
                  onClick={cancelBrowserAuth}
                  className="text-[11px] font-mono text-[#D6C7EB] underline hover:text-[#ECEFE8]"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Manual Token Import Section */}
          {showTokenInput && (
            <form onSubmit={handleManualTokenSubmit} className="space-y-2 bg-[#282F24] p-3 rounded-xl border border-[#2F372B]">
              <span className="text-[10px] font-mono text-[#98A869] block">
                Paste access_token or full Netlify localStorage JSON:
              </span>
              <textarea
                rows={2}
                placeholder="eyJhbGciOiJIUzI1NiIs..."
                value={manualToken}
                onChange={(e) => setManualToken(e.target.value)}
                className="w-full rounded-lg border border-[#3E4839] bg-[#161A14] p-2 text-[10px] font-mono text-[#ECEFE8] placeholder-[#848F7F] focus:border-[#A794C8] focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !manualToken.trim()}
                className="w-full py-1.5 rounded-lg bg-[#A794C8] hover:bg-[#B8A6D9] text-[#161A14] font-mono text-[11px] font-semibold transition disabled:opacity-50"
              >
                Apply Session &amp; Enter Desktop App
              </button>
            </form>
          )}

          {!configured ? (
            <div className="text-xs text-[#C8AE7D] p-3.5 border border-[#C8AE7D]/25 bg-[#C8AE7D]/10 rounded-xl space-y-1">
              <p className="font-semibold">Supabase configuration keys missing.</p>
              <p className="text-[11px] text-[#B4BDB0]">
                Populate <code>.env.local</code> with your Supabase URL &amp; Anon Key to enable cloud authentication.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Google OAuth Option */}
              <button
                type="button"
                onClick={signInWithGoogle}
                disabled={loading || waitingForBrowserAuth}
                className="flex items-center justify-center gap-3 w-full py-2.5 rounded-xl border border-[#3E4839] bg-[#282F24] hover:bg-[#2D3628] active:scale-[0.99] transition text-xs font-semibold text-[#ECEFE8] disabled:opacity-50"
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>{waitingForBrowserAuth ? "Signing In with Google..." : "Continue with Google (Browser)"}</span>
              </button>

              {/* Visual Divider */}
              <div className="relative flex items-center justify-center py-1">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-[#2F372B]" />
                </div>
                <span className="relative z-10 px-3 bg-[#1F241C] text-[10px] font-mono uppercase tracking-widest text-[#848F7F]">
                  Or Email
                </span>
              </div>

              {/* Credentials Form */}
              <form onSubmit={submit} className="space-y-3.5">
                <div>
                  <label className="block text-[11px] font-mono text-[#B4BDB0] mb-1 ml-0.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="you@domain.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={loading || waitingForBrowserAuth}
                    className="w-full rounded-xl border border-[#2F372B] bg-[#282F24] px-3.5 py-2.5 text-xs text-[#ECEFE8] placeholder-[#848F7F] focus:outline-none focus:border-[#A794C8] transition font-sans"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono text-[#B4BDB0] mb-1 ml-0.5">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading || waitingForBrowserAuth}
                    className="w-full rounded-xl border border-[#2F372B] bg-[#282F24] px-3.5 py-2.5 text-xs text-[#ECEFE8] placeholder-[#848F7F] focus:outline-none focus:border-[#A794C8] transition font-sans"
                  />
                </div>

                {authError && (
                  <div className="text-xs text-[#D4846A] bg-[#D4846A]/10 border border-[#D4846A]/25 rounded-xl p-2.5 flex items-start gap-2">
                    <IconAlertCircle size={15} className="shrink-0 mt-0.5 text-[#D4846A]" />
                    <span className="leading-snug">{authError}</span>
                  </div>
                )}

                {authSuccess && (
                  <div className="text-xs text-[#98A869] bg-[#98A869]/10 border border-[#98A869]/25 rounded-xl p-2.5 flex items-start gap-2">
                    <IconCheck size={15} className="shrink-0 mt-0.5 text-[#98A869]" />
                    <span className="leading-snug">{authSuccess}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || waitingForBrowserAuth}
                  className="w-full py-2.5 rounded-[8px] bg-[#A794C8] hover:bg-[#B8A6D9] text-[#161A14] font-sans font-semibold text-[13px] transition-colors disabled:opacity-50"
                >
                  {loading
                    ? "Authenticating..."
                    : mode === "login"
                    ? "Sign In"
                    : "Create Account"}
                </button>
              </form>

              {/* Mode Toggle & Offline Bypass */}
              <div className="pt-2 flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMode(mode === "login" ? "signup" : "login");
                    setAuthError(null);
                    setAuthSuccess(null);
                  }}
                  disabled={loading || waitingForBrowserAuth}
                  className="text-xs text-[#B4BDB0] hover:text-[#ECEFE8] transition-colors"
                >
                  {mode === "login" ? (
                    <span>
                      Don&apos;t have an account?{" "}
                      <span className="text-[#D6C7EB] font-semibold underline">Sign up</span>
                    </span>
                  ) : (
                    <span>
                      Already registered?{" "}
                      <span className="text-[#D6C7EB] font-semibold underline">Sign in</span>
                    </span>
                  )}
                </button>

                <div className="pt-2 border-t border-[#2F372B] w-full text-center flex items-center justify-center gap-4">
                  <button
                    type="button"
                    onClick={() => setShowTokenInput((p) => !p)}
                    className="text-[11px] font-mono text-[#848F7F] hover:text-[#ECEFE8] transition flex items-center gap-1"
                  >
                    <IconKey size={12} />
                    <span>Sync Token</span>
                  </button>

                  <span className="text-[#3E4839]">&bull;</span>

                  <Link
                    href="/app"
                    className="text-[11px] font-mono text-[#98A869] hover:text-[#ECEFE8] hover:underline"
                  >
                    Continue Offline &rarr;
                  </Link>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </div>

      {/* Footer */}
      <footer className="relative z-10 text-center py-2">
        <p className="font-mono text-[10px] text-[#848F7F] tracking-wider uppercase">
          Focura &bull; ADHD Neuroadaptive Desktop Application
        </p>
      </footer>
    </main>
  );
}
