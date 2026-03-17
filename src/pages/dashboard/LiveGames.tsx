import { useEffect, useState, useCallback, useRef } from "react";
import { gamesApi } from "@/lib/api";
import GameCard from "@/components/GameCard";
import { Zap, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Client, IMessage } from "@stomp/stompjs";
import SockJS from "sockjs-client";

const WS_BASE = "http://localhost:8080/ws";

export default function LiveGames() {
  const [games, setGames]           = useState<any[]>([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const clientRef = useRef<Client | null>(null);

  // ── WebSocket setup ───────────────────────────────────────────
  useEffect(() => {
    const token = localStorage.getItem("auth_token");

    const client = new Client({
      webSocketFactory: () => new SockJS(WS_BASE),
      connectHeaders: token ? { Authorization: `Bearer ${token}` } : {},
      reconnectDelay: 5000,
      onConnect: () => {
        setWsConnected(true);

        // Live score patches — every 30s from scheduler
        client.subscribe("/topic/live-scores", (msg: IMessage) => {
          try {
            const updates: any[] = JSON.parse(msg.body);
            if (!Array.isArray(updates)) return;

            setGames((prev) => {
              const map = new Map(prev.map((g) => [g.externalFixtureId, g]));

              updates.forEach((u) => {
                const existing = map.get(u.fixtureId);
                if (!existing) return;

                const newStatus =
                  u.status === "IN_PLAY" || u.status === "PAUSED" ? "LIVE"
                  : u.status === "FINISHED" ? "FINISHED"
                  : existing.status;

                map.set(u.fixtureId, {
                  ...existing,
                  homeScore:      u.homeScore,
                  awayScore:      u.awayScore,
                  status:         newStatus,
                  elapsedMinutes: u.elapsed,
                  matchPeriod:    u.matchPeriod,
                });
              });

              // Keep only LIVE games on this page
              return Array.from(map.values()).filter((g) => g.status === "LIVE");
            });

            setLastUpdated(new Date());
          } catch {
            // ignore malformed frames
          }
        });
      },
      onDisconnect: () => setWsConnected(false),
      onStompError: () => setWsConnected(false),
    });

    client.activate();
    clientRef.current = client;

    return () => {
      client.deactivate();
    };
  }, []);

  // ── Initial load + immediate refresh ─────────────────────────
  useEffect(() => {
    gamesApi.live()
      .then((res) => {
        setGames(res.data || []);
        setLastUpdated(new Date());
      })
      .catch(() => toast.error("Failed to load live games"))
      .finally(() => setLoading(false));

    // Trigger immediate backend fetch so we don't wait 30s for scheduler
    gamesApi.liveRefresh().catch(() => {});
  }, []);

  // ── Manual refresh ────────────────────────────────────────────
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await gamesApi.liveRefresh();
      setGames(res.data || []);
      setLastUpdated(new Date());
    } catch {
      toast.error("Failed to refresh live scores");
    } finally {
      setRefreshing(false);
    }
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="h-3 w-3 rounded-full bg-live animate-pulse-live" />
          <h1 className="text-2xl font-display font-bold text-foreground">Live Games</h1>
          <span className="text-sm text-muted-foreground">({games.length})</span>
          {/* WebSocket connection indicator */}
          <span
            title={wsConnected ? "Real-time updates active" : "Connecting..."}
            className={`h-2 w-2 rounded-full transition-colors ${
              wsConnected ? "bg-green-500" : "bg-yellow-400 animate-pulse"
            }`}
          />
        </div>
        <div className="flex items-center gap-3">
          {lastUpdated && (
            <span className="text-xs text-muted-foreground">
              Updated{" "}
              {lastUpdated.toLocaleTimeString([], {
                hour:   "2-digit",
                minute: "2-digit",
                second: "2-digit",
              })}
            </span>
          )}
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="bg-card rounded-xl p-5 border border-border animate-pulse h-40"
            />
          ))}
        </div>
      ) : games.length > 0 ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {games.map((g) => (
            <GameCard key={g.id} game={g} />
          ))}
        </div>
      ) : (
        <div className="bg-card rounded-xl p-16 border border-border text-center">
          <Zap className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">No live games at the moment</p>
          <p className="text-xs text-muted-foreground mt-1">
            Check back when matches kick off
          </p>
        </div>
      )}
    </div>
  );
}