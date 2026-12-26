import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { authBridge } from "@/lib/auth/bridge";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next");
  const targetPath = nextParam && nextParam.startsWith("/app") ? nextParam : "/app";

  if (code) {
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error && data?.session) {
        // Bridge session so Electron desktop app can automatically consume it
        authBridge.setSession({
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token,
          user: data.session.user,
        });

        // Confirmation page for the external browser
        const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Focura - Successfully Authenticated</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>
    body { background: #09090b; color: #fff; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; padding: 16px; box-sizing: border-box; }
    .card { background: #141720; border: 1px solid rgba(255,255,255,0.1); border-radius: 20px; padding: 40px 32px; text-align: center; max-width: 420px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.7); }
    h2 { font-size: 20px; font-weight: 700; margin: 0 0 10px; color: #fff; }
    p { font-size: 13px; color: #a1a1aa; line-height: 1.6; margin: 0 0 24px; }
    .badge { display: inline-flex; align-items: center; justify-content: center; width: 56px; height: 56px; border-radius: 50%; background: rgba(168,85,247,0.15); border: 1px solid rgba(168,85,247,0.3); color: #c084fc; font-size: 28px; margin-bottom: 20px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">🚀</div>
    <h2>Authenticated with Focura!</h2>
    <p>Your Google session is now synchronized with the Focura desktop app. You can safely close this browser tab and return to Focura.</p>
  </div>
</body>
</html>`;

        return new NextResponse(html, {
          headers: { "Content-Type": "text/html" },
        });
      }
      console.warn("exchangeCodeForSession warning:", error?.message);
    } catch (err) {
      console.warn("Supabase auth exchange exception:", err);
    }
  }

  // Fallback for direct browser or client token hash
  return NextResponse.redirect(`${origin}/login?error=Authentication%20failed`);
}
