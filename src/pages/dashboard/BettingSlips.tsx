import { useEffect, useState } from "react";
import { gamesApi } from "@/lib/api";
import { FileText, Copy, CheckCircle2, Clock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

interface Slip {
  id: string;
  bookmaker: string;
  bookingCode: string;
  description: string;
  totalOdds: number;
  imageUrl?: string;
  type: string;
  status: string;
  published: boolean;
  validUntil: string;
  createdAt: string;
  updatedAt: string;
  gameId?: string;
  homeTeam?: string;
  awayTeam?: string;
  league?: string;
  homeLogo?: string;
  awayLogo?: string;
  kickoffTime?: string;
  gameStatus?: string;
  homeScore?: number;
  awayScore?: number;
  homeWinOdds?: number;
  drawOdds?: number;
  awayWinOdds?: number;
  over15Odds?: number;
  over25Odds?: number;
  over35Odds?: number;
  under25Odds?: number;
}

const slipStatusConfig: Record<string, { label: string; className: string }> = {
  ACTIVE:  { label: "Active",  className: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20" },
  WON:     { label: "Won",     className: "bg-blue-500/10 text-blue-700 border-blue-500/20" },
  LOST:    { label: "Lost",    className: "bg-red-500/10 text-red-700 border-red-500/20" },
  EXPIRED: { label: "Expired", className: "bg-muted text-muted-foreground border-border" },
  VOID:    { label: "Void",    className: "bg-muted text-muted-foreground border-border" },
};

const gameStatusConfig: Record<string, { label: string; className: string; pulse?: boolean }> = {
  LIVE:     { label: "Live",     className: "bg-red-500/10 text-red-700 border-red-400/30", pulse: true },
  UPCOMING: { label: "Upcoming", className: "bg-slate-100 text-slate-600 border-slate-200" },
  FINISHED: { label: "Finished", className: "bg-muted text-muted-foreground border-border" },
};

const typeConfig: Record<string, { label: string; className: string }> = {
  VIP:  { label: "VIP",  className: "bg-amber-500/10 text-amber-700 border-amber-400/30" },
  FREE: { label: "Free", className: "bg-sky-500/10 text-sky-700 border-sky-400/30" },
};

const PREDICTION_LABELS: Record<string, string> = {
  HOME_WIN:  "Home win",
  AWAY_WIN:  "Away win",
  DRAW:      "Draw",
  BTTS:      "Both teams score",
  OVER_0_5:  "Over 0.5",
  OVER_1_5:  "Over 1.5",
  OVER_2_5:  "Over 2.5",
  OVER_3_5:  "Over 3.5",
  UNDER_1_5: "Under 1.5",
  UNDER_2_5: "Under 2.5",
};

function parsePredictions(raw: string): string[] {
  if (!raw) return [];
  const upper = raw.toUpperCase();
  return Object.keys(PREDICTION_LABELS).filter((k) => upper.includes(k));
}

function cleanDescription(raw: string): string {
  if (!raw) return "";
  return raw
    .replace(/\b(HOME_WIN|AWAY_WIN|DRAW|BTTS|OVER_\d_\d|UNDER_\d_\d)\b[,\s]*/gi, "")
    .replace(/\|\s*Conf(idence)?:\s*\w+/gi, "")
    .replace(/\|\s*/g, "")
    .replace(/^\s*[|,]\s*/, "")
    .trim();
}

const ODDS_FIELDS: { key: keyof Slip; label: string }[] = [
  { key: "homeWinOdds",  label: "1"    },
  { key: "drawOdds",     label: "X"    },
  { key: "awayWinOdds",  label: "2"    },
  { key: "over15Odds",   label: "O1.5" },
  { key: "over25Odds",   label: "O2.5" },
  { key: "over35Odds",   label: "O3.5" },
  { key: "under25Odds",  label: "U2.5" },
];

function TeamLogo({ src, alt }: { src?: string; alt: string }) {
  const initials = alt.split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  if (src) {
    return (
      <img
        src={src}
        alt={alt}
        className="w-9 h-9 object-contain"
        onError={(e) => {
          (e.currentTarget as HTMLImageElement).style.display = "none";
          const sib = e.currentTarget.nextElementSibling as HTMLElement | null;
          if (sib) sib.style.display = "flex";
        }}
      />
    );
  }
  return (
    <div className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center text-xs font-bold text-muted-foreground">
      {initials}
    </div>
  );
}

function MatchSection({ slip }: { slip: Slip }) {
  if (!slip.homeTeam && !slip.awayTeam) return null;
  const isLive     = slip.gameStatus === "LIVE";
  const isFinished = slip.gameStatus === "FINISHED";
  const hasScore   = slip.homeScore != null && slip.awayScore != null;
  const visibleOdds = ODDS_FIELDS.filter(({ key }) => slip[key] != null);

  return (
    <div className="bg-secondary/50 rounded-lg p-3 space-y-3">
      {slip.league && (
        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
          {slip.league}
        </p>
      )}

      <div className="flex items-center gap-2">
        <div className="flex flex-col items-center gap-1 flex-1 min-w-0">
          <TeamLogo src={slip.homeLogo} alt={slip.homeTeam ?? "Home"} />
          <span className="text-xs font-semibold text-foreground text-center line-clamp-2 leading-tight">
            {slip.homeTeam}
          </span>
        </div>

        <div className="flex flex-col items-center shrink-0 gap-0.5 min-w-[64px]">
          {isLive && (
            <span className="flex items-center gap-1 text-[10px] font-bold text-red-600 uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse inline-block" />
              Live
            </span>
          )}
          {hasScore ? (
            <span className="text-xl font-black text-foreground tabular-nums tracking-tight">
              {slip.homeScore} – {slip.awayScore}
            </span>
          ) : (
            <>
              <span className="text-base font-bold text-muted-foreground">vs</span>
              {slip.kickoffTime && (
                <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                  <Clock className="w-3 h-3" />
                  {format(new Date(slip.kickoffTime), "HH:mm")}
                </span>
              )}
            </>
          )}
          {isFinished && (
            <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wide">
              FT
            </span>
          )}
        </div>

        <div className="flex flex-col items-center gap-1 flex-1 min-w-0">
          <TeamLogo src={slip.awayLogo} alt={slip.awayTeam ?? "Away"} />
          <span className="text-xs font-semibold text-foreground text-center line-clamp-2 leading-tight">
            {slip.awayTeam}
          </span>
        </div>
      </div>

      {visibleOdds.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-border">
          {visibleOdds.map(({ key, label }) => (
            <div
              key={key}
              className="flex flex-col items-center bg-background rounded-md px-2.5 py-1.5 min-w-[42px] border border-border"
            >
              <span className="text-[10px] text-muted-foreground font-medium">{label}</span>
              <span className="text-sm font-bold text-foreground tabular-nums">
                {(slip[key] as number).toFixed(2)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function PredictionPills({ raw }: { raw: string }) {
  const keys = parsePredictions(raw);
  if (!keys.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      <span className="text-[11px] text-muted-foreground font-medium self-center">Prediction</span>
      {keys.map((k) => (
        <span
          key={k}
          className="inline-flex items-center text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20"
        >
          {PREDICTION_LABELS[k]}
        </span>
      ))}
    </div>
  );
}

export default function BettingSlips() {
  const [slips, setSlips]       = useState<Slip[]>([]);
  const [loading, setLoading]   = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    gamesApi
      .freeSlips()
      .then((res) => setSlips(res.data || []))
      .catch(() => toast.error("Failed to load betting slips"))
      .finally(() => setLoading(false));
  }, []);

  const copyCode = (code: string, id: string) => {
    if (!code || code === "N/A") return;
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    toast.success("Booking code copied!");
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <FileText className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-display font-bold text-foreground">Betting Slips</h1>
        {!loading && (
          <span className="text-sm text-muted-foreground">({slips.length})</span>
        )}
      </div>

      {loading ? (
        <div className="grid md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-card rounded-xl p-5 border border-border animate-pulse h-72" />
          ))}
        </div>
      ) : slips.length > 0 ? (
        <div className="grid md:grid-cols-2 gap-4">
          {slips.map((slip) => {
            const slipSt    = slipStatusConfig[slip.status];
            const gameSt    = gameStatusConfig[slip.gameStatus ?? ""];
            const typeSt    = typeConfig[slip.type] ?? typeConfig.FREE;
            const cleanDesc = cleanDescription(slip.description);
            const hasCode   = slip.bookingCode && slip.bookingCode !== "N/A";

            return (
              <div
                key={slip.id}
                className="bg-card rounded-xl border border-border overflow-hidden hover:border-primary/30 transition-colors duration-200 flex flex-col"
              >
                {slip.imageUrl && (
                  <img src={slip.imageUrl} alt="Slip" className="w-full h-36 object-cover" />
                )}

                <div className="p-4 flex flex-col gap-3 flex-1">

                  {/* Badges */}
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Badge variant="outline" className="text-xs font-semibold">
                        {slip.bookmaker}
                      </Badge>
                      {slipSt && (
                        <Badge variant="outline" className={`text-xs font-medium ${slipSt.className}`}>
                          {slipSt.label}
                        </Badge>
                      )}
                      {gameSt && (
                        <Badge variant="outline" className={`text-xs font-medium ${gameSt.className}`}>
                          {gameSt.pulse && (
                            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse mr-1 inline-block" />
                          )}
                          {gameSt.label}
                        </Badge>
                      )}
                    </div>
                    <Badge variant="outline" className={`text-xs font-semibold ${typeSt.className}`}>
                      {typeSt.label}
                    </Badge>
                  </div>

                  {/* Match */}
                  <MatchSection slip={slip} />

                  {/* Predictions */}
                  <PredictionPills raw={slip.description} />

                  {/* Clean description */}
                  {cleanDesc && (
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {cleanDesc}
                    </p>
                  )}

                  {/* Odds + valid until */}
                  <div className="flex items-end justify-between pt-1 mt-auto">
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wide font-semibold mb-0.5">
                        Total odds
                      </p>
                      <p className="text-2xl font-black text-primary leading-none tabular-nums">
                        {slip.totalOdds?.toFixed(2) ?? "—"}
                      </p>
                    </div>
                    {slip.validUntil && (
                      <div className="text-right">
                        <p className="text-[10px] text-muted-foreground uppercase tracking-wide font-semibold mb-0.5">
                          Valid until
                        </p>
                        <p className="text-xs font-medium text-foreground">
                          {format(new Date(slip.validUntil), "MMM dd, HH:mm")}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Booking code */}
                  {hasCode ? (
                    <div className="flex items-center gap-2 bg-secondary rounded-lg px-3 py-2.5">
                      <code className="flex-1 text-sm font-mono text-primary font-bold tracking-widest">
                        {slip.bookingCode}
                      </code>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyCode(slip.bookingCode, slip.id)}
                        className="h-8 w-8 p-0 shrink-0"
                        title="Copy booking code"
                      >
                        {copiedId === slip.id ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center bg-secondary/40 rounded-lg px-3 py-2 border border-dashed border-border">
                      <span className="text-xs text-muted-foreground italic">No booking code</span>
                    </div>
                  )}

                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-card rounded-xl p-16 border border-border text-center">
          <FileText className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground font-medium">No betting slips available</p>
          <p className="text-xs text-muted-foreground mt-1">New slips are posted daily</p>
        </div>
      )}
    </div>
  );
}