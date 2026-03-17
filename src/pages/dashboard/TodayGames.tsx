import { useEffect, useState, useCallback, useRef } from "react";
import { gamesApi } from "@/lib/api";
import GameCard from "@/components/GameCard";
import { Calendar, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Client, IMessage } from "@stomp/stompjs";
import SockJS from "sockjs-client";

const WS_BASE = "http://localhost:8080/ws";

export default function TodayGames() {
  const [games, setGames]             = useState<any[]>([]);
  const [loading, setLoading]         = useState(true);
  const [refreshing, setRefreshing]   = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const clientRef                     = useRef<Client | null>(null);

  // ── Load games ────────────────────────────────────────────────
  const loadGames = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await gamesApi.today();
      setGames(res.data || []);
      setLastUpdated(new Date());
    } catch {
      toast.error("Failed to load today's games");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { loadGames(); }, []);

  // ── WebSocket ─────────────────────────────────────────────────
  useEffect(() => {
    const token = localStorage.getItem("auth_token");

    const client = new Client({
      webSocketFactory: () => new SockJS(WS_BASE),
      connectHeaders: token ? { Authorization: `Bearer ${token}` } : {},
      reconnectDelay: 5000,
      onConnect: () => {
        setWsConnected(true);

        // Full game list refresh (after fixture fetch every 30 min)
        client.subscribe("/topic/games-update", (msg: IMessage) => {
          try {
            const updates = JSON.parse(msg.body);
            if (Array.isArray(updates) && updates.length > 0) {
              setGames(updates);
              setLastUpdated(new Date());
            }
          } catch {}
        });

        // Inline score patches (every 30s from live scheduler)
        client.subscribe("/topic/live-scores", (msg: IMessage) => {
          try {
            const updates: any[] = JSON.parse(msg.body);
            if (!Array.isArray(updates)) return;

            setGames((prev) =>
              prev.map((game) => {
                const u = updates.find(
                  (u) => u.fixtureId === game.externalFixtureId
                );
                if (!u) return game;
                return {
                  ...game,
                  homeScore:      u.homeScore,
                  awayScore:      u.awayScore,
                  status:
                    u.status === "IN_PLAY" || u.status === "PAUSED" ? "LIVE"
                    : u.status === "FINISHED" ? "FINISHED"
                    : game.status,
                  elapsedMinutes: u.elapsed,
                  matchPeriod:    u.matchPeriod,
                };
              })
            );
            setLastUpdated(new Date());
          } catch {}
        });
      },
      onDisconnect: () => setWsConnected(false),
      onStompError:  () => setWsConnected(false),
    });

    client.activate();
    clientRef.current = client;
    return () => { client.deactivate(); };
  }, []);

  // ── Manual refresh ────────────────────────────────────────────
  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    loadGames(true);
  }, [loadGames]);

  // ── Group by status ───────────────────────────────────────────
  const liveGames     = games.filter((g) => g.status === "LIVE");
  const upcomingGames = games.filter((g) => g.status === "UPCOMING");
  const finishedGames = games.filter((g) => g.status === "FINISHED");

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Calendar className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-display font-bold text-foreground">
            Today's Games
          </h1>
          <span className="text-sm text-muted-foreground">({games.length})</span>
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
                hour: "2-digit", minute: "2-digit", second: "2-digit",
              })}
            </span>
          )}
          <button
            onClick={handleRefresh}
            disabled={refreshing || loading}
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
            <div key={i} className="bg-card rounded-xl p-5 border border-border animate-pulse h-40" />
          ))}
        </div>
      ) : games.length === 0 ? (
        <div className="bg-card rounded-xl p-16 border border-border text-center">
          <Calendar className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">No games scheduled for today</p>
        </div>
      ) : (
        <div className="space-y-8">

          {/* LIVE */}
          {liveGames.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-4">
                <span className="h-2 w-2 rounded-full bg-live animate-pulse-live" />
                <h2 className="text-sm font-semibold text-live uppercase tracking-wide">
                  Live Now ({liveGames.length})
                </h2>
              </div>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {liveGames.map((g) => <GameCard key={g.id} game={g} />)}
              </div>
            </section>
          )}

          {/* UPCOMING */}
          {upcomingGames.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-4">
                Upcoming ({upcomingGames.length})
              </h2>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {upcomingGames.map((g) => <GameCard key={g.id} game={g} />)}
              </div>
            </section>
          )}

          {/* FINISHED */}
          {finishedGames.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-4">
                Finished ({finishedGames.length})
              </h2>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {finishedGames.map((g) => <GameCard key={g.id} game={g} />)}
              </div>
            </section>
          )}

        </div>
      )}
    </div>
  );
}