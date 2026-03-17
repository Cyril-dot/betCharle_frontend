import { format } from "date-fns";
import { Crown, Clock } from "lucide-react";

interface GameCardProps {
  game: {
    id: string;
    homeTeam: string;
    awayTeam: string;
    league: string;
    kickoffTime: string;
    homeScore?: number;
    awayScore?: number;
    status: string;
    homeWinOdds?: number;
    drawOdds?: number;
    awayWinOdds?: number;
    vipOnly: boolean;
    homeLogo?: string;
    awayLogo?: string;
    elapsedMinutes?: number;
  };
}

export default function GameCard({ game }: GameCardProps) {
  const isLive = game.status === "LIVE";
  const isFinished = game.status === "FINISHED";

  return (
    <div className="bg-card rounded-xl p-5 border border-border hover:border-primary/20 transition-all shadow-card group">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs text-muted-foreground truncate">{game.league}</span>
        <div className="flex items-center gap-1.5">
          {game.vipOnly && <Crown className="h-3.5 w-3.5 text-primary" />}
          {isLive ? (
            <span className="flex items-center gap-1 text-xs font-medium text-live">
              <span className="h-1.5 w-1.5 rounded-full bg-live animate-pulse-live" />
              {game.elapsedMinutes ? `${game.elapsedMinutes}'` : "LIVE"}
            </span>
          ) : isFinished ? (
            <span className="text-xs text-muted-foreground">FT</span>
          ) : (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              {game.kickoffTime ? format(new Date(game.kickoffTime), "HH:mm") : "--:--"}
            </span>
          )}
        </div>
      </div>

      {/* Teams */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {game.homeLogo && <img src={game.homeLogo} alt="" className="h-5 w-5 object-contain" />}
            <span className="text-sm font-medium text-foreground">{game.homeTeam}</span>
          </div>
          {(isLive || isFinished) && (
            <span className="text-sm font-bold text-foreground">{game.homeScore ?? "-"}</span>
          )}
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {game.awayLogo && <img src={game.awayLogo} alt="" className="h-5 w-5 object-contain" />}
            <span className="text-sm font-medium text-foreground">{game.awayTeam}</span>
          </div>
          {(isLive || isFinished) && (
            <span className="text-sm font-bold text-foreground">{game.awayScore ?? "-"}</span>
          )}
        </div>
      </div>

      {/* Odds */}
      {game.homeWinOdds && (
        <div className="flex gap-2 mt-4">
          {[
            { label: "1", value: game.homeWinOdds },
            { label: "X", value: game.drawOdds },
            { label: "2", value: game.awayWinOdds },
          ].map((odd) => (
            <div key={odd.label} className="flex-1 bg-secondary rounded-lg py-1.5 text-center">
              <span className="text-[10px] text-muted-foreground block">{odd.label}</span>
              <span className="text-xs font-semibold text-foreground">{odd.value?.toFixed(2) || "-"}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
