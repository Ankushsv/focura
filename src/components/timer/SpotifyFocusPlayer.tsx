"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import {
  IconBrandSpotify,
  IconCheck,
  IconPlayerPlay,
  IconPlayerPause,
  IconLink,
  IconSparkles,
  IconVolume,
  IconX,
  IconMinus,
  IconPlus,
  IconTrash,
  IconExternalLink,
  IconClipboard,
} from "@tabler/icons-react";

interface SpotifyFocusPlayerProps {
  running: boolean;
  stage: string;
  isBreakMode: boolean;
  compact?: boolean;
  onMinimize?: () => void;
}

export interface CustomSpotifyItem {
  id: string;
  name: string;
  uri: string;
}

const SPOTIFY_STORAGE_KEY = "focura.spotify.uri";
const SPOTIFY_CUSTOM_LIBRARY_KEY = "focura.spotify.custom_library";

export const PRESET_PLAYLISTS = [
  {
    name: "🧠 Deep Focus & Alpha Waves",
    uri: "spotify:playlist:37i9dQZF1DXdLEN7aqioXM",
    tag: "Instrumental",
  },
  {
    name: "🎧 ADHD Lo-Fi Beats",
    uri: "spotify:playlist:37i9dQZF1DX8Uebhn9wzrS",
    tag: "Calm Lo-Fi",
  },
  {
    name: "🎹 Peaceful Piano Flow",
    uri: "spotify:playlist:37i9dQZF1DX4sWSpwq3LiO",
    tag: "Minimal Piano",
  },
  {
    name: "🌌 Synthwave Coding Fuel",
    uri: "spotify:playlist:37i9dQZF1DWZeKCadgRdKQ",
    tag: "Cyberpunk / Fast",
  },
];

export function convertToSpotifyUri(input: string): string {
  const trimmed = input.trim();
  if (trimmed.startsWith("spotify:")) return trimmed;

  const match = trimmed.match(
    /open\.spotify\.com\/(playlist|track|album|artist|show|episode)\/([a-zA-Z0-9]+)/
  );
  if (match) {
    const [, type, id] = match;
    return `spotify:${type}:${id}`;
  }
  return trimmed;
}

export function convertUriToWebUrl(uri: string): string {
  const parts = uri.split(":");
  if (parts.length === 3 && parts[0] === "spotify") {
    return `https://open.spotify.com/${parts[1]}/${parts[2]}`;
  }
  return "https://open.spotify.com";
}

declare global {
  interface Window {
    onSpotifyIframeApiReady?: (IFrameAPI: any) => void;
    SpotifyIFrameAPI?: any;
  }
}

export default function SpotifyFocusPlayer({
  running,
  stage,
  isBreakMode,
  compact = false,
  onMinimize,
}: SpotifyFocusPlayerProps) {
  const [spotifyUri, setSpotifyUri] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(SPOTIFY_STORAGE_KEY);
      if (saved) return saved;
    }
    return PRESET_PLAYLISTS[0].uri;
  });

  // Personal library of custom playlists
  const [customLibrary, setCustomLibrary] = useState<CustomSpotifyItem[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem(SPOTIFY_CUSTOM_LIBRARY_KEY);
        if (raw) return JSON.parse(raw);
      } catch {}
    }
    return [];
  });

  const [activeTab, setActiveTab] = useState<"curated" | "my-library">(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem(SPOTIFY_CUSTOM_LIBRARY_KEY);
        if (raw && JSON.parse(raw).length > 0) return "my-library";
      } catch {}
    }
    return "curated";
  });

  // Adding new custom playlist form
  const [showAddModal, setShowAddModal] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [newPlaylistUrl, setNewPlaylistUrl] = useState("");

  const [inputUrl, setInputUrl] = useState("");
  const [showInput, setShowInput] = useState(false);
  const [isPlayerReady, setIsPlayerReady] = useState(false);
  const [playbackState, setPlaybackState] = useState<{ isPaused: boolean } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<any>(null);
  const iframeApiRef = useRef<any>(null);
  const wasPausedBySystem = useRef(false);

  // Initialize Spotify IFrame API script
  useEffect(() => {
    if (typeof window === "undefined") return;

    const setupApi = (IFrameAPI: any) => {
      iframeApiRef.current = IFrameAPI;
      if (!containerRef.current) return;

      containerRef.current.innerHTML = "";
      const element = document.createElement("div");
      containerRef.current.appendChild(element);

      const options = {
        uri: spotifyUri,
        width: "100%",
        height: "80",
      };

      IFrameAPI.createController(element, options, (EmbedController: any) => {
        controllerRef.current = EmbedController;
        setIsPlayerReady(true);

        EmbedController.on("playback_update", (e: any) => {
          if (e && e.data) {
            setPlaybackState({ isPaused: e.data.isPaused });
          }
        });
      });
    };

    if (window.SpotifyIFrameAPI) {
      setupApi(window.SpotifyIFrameAPI);
    } else {
      window.onSpotifyIframeApiReady = (IFrameAPI) => {
        window.SpotifyIFrameAPI = IFrameAPI;
        setupApi(IFrameAPI);
      };

      if (!document.getElementById("spotify-embed-sdk")) {
        const script = document.createElement("script");
        script.id = "spotify-embed-sdk";
        script.src = "https://open.spotify.com/embed/iframe-api/v1";
        script.async = true;
        document.body.appendChild(script);
      }
    }

    return () => {
      if (controllerRef.current) {
        try {
          controllerRef.current.destroy?.();
        } catch {}
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Switch URI when user selects a preset or pastes link
  const changeUri = useCallback((newUri: string) => {
    const validUri = convertToSpotifyUri(newUri);
    setSpotifyUri(validUri);
    if (typeof window !== "undefined") {
      localStorage.setItem(SPOTIFY_STORAGE_KEY, validUri);
    }

    if (controllerRef.current) {
      controllerRef.current.loadUri(validUri);
    }
  }, []);

  // Strict Play / Stop Synchronization
  useEffect(() => {
    const controller = controllerRef.current;
    if (!controller || !isPlayerReady) return;

    const shouldPlay = running && stage === "session" && !isBreakMode;

    if (shouldPlay) {
      wasPausedBySystem.current = false;
      try {
        controller.play();
      } catch (err) {
        console.warn("Spotify autoplay blocked or pending user interaction:", err);
      }
    } else {
      try {
        controller.pause();
        wasPausedBySystem.current = true;
      } catch (err) {
        console.warn("Spotify pause failed:", err);
      }
    }
  }, [running, stage, isBreakMode, isPlayerReady]);

  const handleCustomLinkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputUrl.trim()) return;
    changeUri(inputUrl);
    setInputUrl("");
    setShowInput(false);
  };

  const handleAddCustomPlaylist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlaylistUrl.trim()) return;
    const validUri = convertToSpotifyUri(newPlaylistUrl);
    const newItem: CustomSpotifyItem = {
      id: "sp_" + Date.now(),
      name: newPlaylistName.trim() || "My Spotify Playlist",
      uri: validUri,
    };
    const updated = [newItem, ...customLibrary];
    setCustomLibrary(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem(SPOTIFY_CUSTOM_LIBRARY_KEY, JSON.stringify(updated));
    }
    changeUri(validUri);
    setNewPlaylistName("");
    setNewPlaylistUrl("");
    setShowAddModal(false);
    setActiveTab("my-library");
  };

  const handleDeleteCustomItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = customLibrary.filter((item) => item.id !== id);
    setCustomLibrary(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem(SPOTIFY_CUSTOM_LIBRARY_KEY, JSON.stringify(updated));
    }
  };

  const handlePasteClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) setNewPlaylistUrl(text);
    } catch {}
  };

  return (
    <div
      className={`w-full rounded-xl border border-[#2F372B] bg-[#1F241C] shadow-lg ${
        compact ? "p-2.5 space-y-2" : "p-3 space-y-2.5"
      }`}
    >
      {/* Header bar */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[#98A869]/15 text-[#1db954] border border-[#98A869]/30 shrink-0">
            <IconBrandSpotify size={13} />
          </span>
          <span className="text-[11px] font-semibold font-sans text-[#ECEFE8] truncate">
            Spotify Sync
          </span>
          <span className="text-[9px] font-mono text-[#98A869] bg-[#98A869]/12 px-1.5 py-0.5 rounded-full border border-[#98A869]/25 shrink-0">
            {running && stage === "session" && !isBreakMode ? "Playing" : "Paused"}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowAddModal((p) => !p)}
            className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#98A869]/15 hover:bg-[#98A869]/25 border border-[#98A869]/30 text-[10px] font-mono text-[#98A869] transition shadow-sm font-semibold"
            title="Add your personal Spotify playlist to Focura"
          >
            <IconPlus size={11} />
            <span>Add My Playlist</span>
          </button>

          <button
            type="button"
            onClick={() => setShowInput((p) => !p)}
            className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#282F24] hover:bg-[#2D3628] border border-[#2F372B] text-[10px] font-mono text-[#B4BDB0] hover:text-[#ECEFE8] transition"
          >
            <IconLink size={11} />
            <span>{showInput ? "Close" : "Direct Link"}</span>
          </button>

          {onMinimize && (
            <button
              type="button"
              onClick={onMinimize}
              title="Minimize to floating draggable icon"
              className="p-1 rounded text-[#848F7F] hover:text-[#ECEFE8] hover:bg-[#282F24] transition"
            >
              <IconMinus size={12} />
            </button>
          )}
        </div>
      </div>

      {/* Add Custom Playlist Dialog */}
      {showAddModal && (
        <form
          onSubmit={handleAddCustomPlaylist}
          className="p-2.5 rounded-lg border border-[#3E4839] bg-[#282F24] space-y-2 animate-fade-in shadow-xl"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#ECEFE8] flex items-center gap-1">
              <IconBrandSpotify size={13} className="text-[#1db954]" />
              Save Your Personal Playlist to Focura
            </span>
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="text-[#848F7F] hover:text-[#ECEFE8]"
            >
              <IconX size={12} />
            </button>
          </div>

          <div className="space-y-1.5">
            <input
              type="text"
              value={newPlaylistName}
              onChange={(e) => setNewPlaylistName(e.target.value)}
              placeholder="Playlist Name (e.g. My Heavy Coding Beats)..."
              className="w-full rounded-md border border-[#2F372B] bg-[#161A14] px-2.5 py-1 text-xs text-[#ECEFE8] placeholder:text-[#848F7F] focus:border-[#A794C8] focus:outline-none"
            />
            <div className="flex gap-1.5">
              <input
                type="text"
                value={newPlaylistUrl}
                onChange={(e) => setNewPlaylistUrl(e.target.value)}
                placeholder="Spotify URL (https://open.spotify.com/playlist/...)..."
                required
                className="flex-1 rounded-md border border-[#2F372B] bg-[#161A14] px-2.5 py-1 text-xs text-[#ECEFE8] placeholder:text-[#848F7F] focus:border-[#A794C8] focus:outline-none"
              />
              <button
                type="button"
                onClick={handlePasteClipboard}
                title="Paste from clipboard"
                className="px-2 py-1 rounded-md bg-[#1F241C] hover:bg-[#2D3628] text-[#B4BDB0] hover:text-[#ECEFE8] text-[10px] font-mono flex items-center gap-1 border border-[#2F372B]"
              >
                <IconClipboard size={11} />
                <span>Paste</span>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => window.open("https://open.spotify.com/collection/playlists", "_blank")}
              className="text-[10px] text-[#98A869] hover:underline flex items-center gap-1 font-mono"
            >
              <span>Open Spotify Web Library</span>
              <IconExternalLink size={10} />
            </button>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-2.5 py-1 rounded-md bg-[#1F241C] border border-[#2F372B] text-[#848F7F] hover:text-[#ECEFE8] text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3 py-1 rounded-md bg-[#98A869] hover:opacity-90 text-[#161A14] font-semibold text-xs shadow-sm"
              >
                Save to My Playlists
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Quick Direct Link Form */}
      {showInput && (
        <form onSubmit={handleCustomLinkSubmit} className="flex gap-2 animate-fade-in">
          <input
            type="text"
            value={inputUrl}
            onChange={(e) => setInputUrl(e.target.value)}
            placeholder="Paste Spotify URL or URI..."
            className="flex-1 rounded-lg border border-[#2F372B] bg-[#282F24] px-2.5 py-1 text-xs font-sans text-[#ECEFE8] placeholder:text-[#848F7F] focus:border-[#A794C8] focus:outline-none transition"
          />
          <button
            type="submit"
            className="rounded-lg bg-[#98A869] hover:opacity-90 px-2.5 py-1 text-xs font-semibold text-[#161A14] transition shadow-sm"
          >
            Load
          </button>
        </form>
      )}

      {/* Playlist Navigation Tabs */}
      <div className="flex items-center justify-between border-b border-[#2F372B] pb-1.5">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("curated")}
            className={`text-[10px] font-sans font-medium transition pb-0.5 border-b-2 flex items-center gap-1 ${
              activeTab === "curated"
                ? "border-[#98A869] text-[#ECEFE8] font-semibold"
                : "border-transparent text-[#848F7F] hover:text-[#B4BDB0]"
            }`}
          >
            <span>Curated Focus</span>
            <span className="text-[9px] font-mono text-[#848F7F] tabular-nums">({PRESET_PLAYLISTS.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("my-library")}
            className={`text-[10px] font-sans font-medium transition pb-0.5 border-b-2 flex items-center gap-1 ${
              activeTab === "my-library"
                ? "border-[#98A869] text-[#ECEFE8] font-semibold"
                : "border-transparent text-[#848F7F] hover:text-[#B4BDB0]"
            }`}
          >
            <span>My Playlists</span>
            <span className="text-[9px] font-mono text-[#848F7F] tabular-nums">({customLibrary.length})</span>
          </button>
        </div>

        {activeTab === "my-library" && (
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="text-[9px] font-mono text-[#98A869] hover:underline flex items-center gap-0.5"
          >
            <IconPlus size={9} />
            <span>Add More</span>
          </button>
        )}
      </div>

      {/* Tab 1: Curated Presets Pills */}
      {activeTab === "curated" && (
        <div className={`flex gap-1.5 ${compact ? "overflow-x-auto pb-0.5 scrollbar-none" : "flex-wrap"}`}>
          {PRESET_PLAYLISTS.map((p) => {
            const isSelected = spotifyUri === p.uri;
            return (
              <button
                key={p.uri}
                type="button"
                onClick={() => changeUri(p.uri)}
                className={`rounded-md px-2 py-0.5 text-[10px] font-sans font-medium transition border flex items-center gap-1 shrink-0 ${
                  isSelected
                    ? "bg-[#2D3628] border-[#98A869]/50 text-[#ECEFE8] shadow-sm"
                    : "bg-[#282F24] border-[#2F372B] text-[#B4BDB0] hover:bg-[#2D3628] hover:text-[#ECEFE8]"
                }`}
              >
                <span>{p.name}</span>
                {isSelected && <IconCheck size={11} className="text-[#98A869]" />}
              </button>
            );
          })}
        </div>
      )}

      {/* Tab 2: User's Personal Custom Playlists */}
      {activeTab === "my-library" && (
        <div className="space-y-1">
          {customLibrary.length === 0 ? (
            <div className="p-3 text-center rounded-lg border border-dashed border-[#3E4839] bg-[#161A14]">
              <p className="text-[11px] text-[#B4BDB0] mb-1.5">No personal playlists saved yet.</p>
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="px-2.5 py-1 rounded-md bg-[#98A869]/15 hover:bg-[#98A869]/25 text-[#98A869] text-[10px] font-mono font-semibold border border-[#98A869]/35"
              >
                + Add Your Spotify Playlist
              </button>
            </div>
          ) : (
            <div className={`flex gap-1.5 ${compact ? "overflow-x-auto pb-0.5 scrollbar-none" : "flex-wrap"}`}>
              {customLibrary.map((item) => {
                const isSelected = spotifyUri === item.uri;
                return (
                  <div
                    key={item.id}
                    onClick={() => changeUri(item.uri)}
                    className={`group cursor-pointer rounded-md px-2 py-0.5 text-[10px] font-sans font-medium transition border flex items-center gap-1.5 shrink-0 ${
                      isSelected
                        ? "bg-[#2D3628] border-[#98A869]/50 text-[#ECEFE8] shadow-sm"
                        : "bg-[#282F24] border-[#2F372B] text-[#B4BDB0] hover:bg-[#2D3628] hover:text-[#ECEFE8]"
                    }`}
                  >
                    <span>{item.name}</span>
                    {isSelected && <IconCheck size={11} className="text-[#98A869]" />}
                    <button
                      type="button"
                      onClick={(e) => handleDeleteCustomItem(item.id, e)}
                      title="Delete from My Playlists"
                      className="opacity-0 group-hover:opacity-100 text-[#848F7F] hover:text-[#D4846A] transition ml-0.5"
                    >
                      <IconTrash size={10} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Spotify Embed Player Container */}
      <div className="rounded-lg overflow-hidden border border-[#2F372B] bg-[#161A14] min-h-[80px] relative">
        <div ref={containerRef} className="w-full h-[80px]" />
        {!isPlayerReady && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#1F241C] text-[#848F7F] text-xs font-mono">
            Connecting Spotify Embed Player...
          </div>
        )}
      </div>

      {/* Sound Volume & Embed Preview Notice */}
      <div className="space-y-1">
        {/* Honest Embed Preview limitation + Direct Full App Launch */}
        <div className="flex items-center justify-between gap-2 text-[10px] font-sans text-[#B4BDB0] bg-[#282F24] border border-[#2F372B] rounded-lg px-2.5 py-1.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="h-1.5 w-1.5 rounded-full bg-[#C8AE7D] shrink-0" />
            <span className="truncate" title="Browsers block third-party cookies in Spotify Embed iframes, forcing 30s previews even when logged in.">
              Embed plays <strong className="text-[#ECEFE8] font-medium">30s previews</strong> (browser blocks iframe cookies).
            </span>
          </div>
          <button
            type="button"
            onClick={() => window.open(convertUriToWebUrl(spotifyUri), "_blank")}
            className="text-[#98A869] hover:opacity-80 font-mono text-[9px] font-semibold hover:underline shrink-0 flex items-center gap-1"
            title="Open this playlist in Spotify Web or Desktop App for full unlimited playback"
          >
            <span>Open Full in Spotify</span>
            <IconExternalLink size={10} />
          </button>
        </div>

        {/* Volume Guidance */}
        <div className="flex items-center gap-1.5 text-[9px] font-mono text-[#848F7F] bg-[#161A14] border border-[#2F372B] rounded-lg px-2.5 py-1">
          <IconVolume size={11} className="text-[#848F7F] shrink-0" />
          <span>
            Spotify player volume is controlled via your device or Spotify app (browser iframe security prevents external volume overrides).
          </span>
        </div>
      </div>
    </div>
  );
}
