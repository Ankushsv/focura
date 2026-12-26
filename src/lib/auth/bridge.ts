/**
 * Memory Bridge for Desktop Browser-to-Electron OAuth Session Synchronization.
 * When Google OAuth completes in the system browser, the session is bridged
 * securely to the local Electron application client.
 */

interface BridgedSession {
  access_token: string;
  refresh_token: string;
  user: any;
  timestamp: number;
}

let latestBridgedSession: BridgedSession | null = null;

export const authBridge = {
  setSession(session: { access_token: string; refresh_token: string; user?: any }) {
    latestBridgedSession = {
      access_token: session.access_token,
      refresh_token: session.refresh_token,
      user: session.user || null,
      timestamp: Date.now(),
    };
  },

  consumeSession(): BridgedSession | null {
    if (!latestBridgedSession) return null;
    // Expire session after 3 minutes if unconsumed
    if (Date.now() - latestBridgedSession.timestamp > 180_000) {
      latestBridgedSession = null;
      return null;
    }
    const session = latestBridgedSession;
    latestBridgedSession = null; // Single consumption
    return session;
  },

  peekSession(): BridgedSession | null {
    if (!latestBridgedSession) return null;
    if (Date.now() - latestBridgedSession.timestamp > 180_000) {
      latestBridgedSession = null;
      return null;
    }
    return latestBridgedSession;
  },
};
