import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { vipApi, paymentApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Crown, Check, ArrowLeft, ArrowRight, FileText,
  Copy, CheckCircle2, Clock, X, TrendingUp, Percent,
} from "lucide-react";
import { format } from "date-fns";

// ─── Types ────────────────────────────────────────────────────────

type VerifyStage = "idle" | "verifying" | "done";

interface PriceOption {
  currency: string;
  price:    number;
  label:    string;
  selected: boolean; // ← backend marks the IP-detected option as selected
}

interface VipPriceData {
  baseCurrency:  string;
  basePrice:     number;
  userCurrency:  string;   // ← auto-detected from IP
  userPrice:     number;   // ← converted price for this user
  exchangeRate:  number;
  description?:  string;
  options:       PriceOption[];
}

interface Game {
  id: string;
  homeTeam: string;
  awayTeam: string;
  league?: string;
  country?: string;
  homeLogo?: string;
  awayLogo?: string;
  leagueLogo?: string;
  kickoffTime?: string;
  homeScore?: number;
  awayScore?: number;
  status?: string;
  matchPeriod?: string;
  elapsedMinutes?: number;
  homeWinOdds?: number;
  drawOdds?: number;
  awayWinOdds?: number;
  over15Odds?: number;
  over25Odds?: number;
  over35Odds?: number;
  under25Odds?: number;
  oddsBookmaker?: string;
  vipOnly?: boolean;
  featured?: boolean;
}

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

// ─── Config ───────────────────────────────────────────────────────

const slipStatusConfig: Record<string, { label: string; className: string }> = {
  ACTIVE:  { label: "Active",  className: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20" },
  WON:     { label: "Won ✓",   className: "bg-blue-500/10 text-blue-700 border-blue-500/20" },
  LOST:    { label: "Lost",    className: "bg-red-500/10 text-red-700 border-red-500/20" },
  EXPIRED: { label: "Expired", className: "bg-muted text-muted-foreground border-border" },
  VOID:    { label: "Void",    className: "bg-muted text-muted-foreground border-border" },
};

const gameStatusConfig: Record<string, { label: string; className: string; pulse?: boolean }> = {
  LIVE:     { label: "Live",     className: "bg-red-500/10 text-red-700 border-red-400/30", pulse: true },
  UPCOMING: { label: "Upcoming", className: "bg-slate-100 text-slate-600 border-slate-200" },
  FINISHED: { label: "FT",       className: "bg-muted text-muted-foreground border-border" },
};

const PREDICTION_LABELS: Record<string, string> = {
  HOME_WIN:  "Home Win",  AWAY_WIN:  "Away Win",
  DRAW:      "Draw",      BTTS:      "BTTS",
  OVER_0_5:  "Over 0.5",  OVER_1_5:  "Over 1.5",
  OVER_2_5:  "Over 2.5",  OVER_3_5:  "Over 3.5",
  UNDER_1_5: "Under 1.5", UNDER_2_5: "Under 2.5",
};

const SLIP_ODDS_FIELDS: { key: keyof Slip; label: string }[] = [
  { key: "homeWinOdds", label: "1"    },
  { key: "drawOdds",    label: "X"    },
  { key: "awayWinOdds", label: "2"    },
  { key: "over15Odds",  label: "O1.5" },
  { key: "over25Odds",  label: "O2.5" },
  { key: "over35Odds",  label: "O3.5" },
  { key: "under25Odds", label: "U2.5" },
];

const GAME_ODDS_FIELDS: { key: keyof Game; label: string }[] = [
  { key: "homeWinOdds", label: "1"    },
  { key: "drawOdds",    label: "X"    },
  { key: "awayWinOdds", label: "2"    },
  { key: "over15Odds",  label: "O1.5" },
  { key: "over25Odds",  label: "O2.5" },
  { key: "over35Odds",  label: "O3.5" },
  { key: "under25Odds", label: "U2.5" },
];

// Currency symbol map
const CURRENCY_SYMBOL: Record<string, string> = {
  GHS: "₵",
  NGN: "₦",
  USD: "$",
};

function currencySymbol(currency: string): string {
  return CURRENCY_SYMBOL[currency] ?? currency + " ";
}

// ─── Helpers ──────────────────────────────────────────────────────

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

// ─── TeamLogo ─────────────────────────────────────────────────────

function TeamLogo({ src, alt, className = "w-9 h-9" }: { src?: string; alt: string; className?: string }) {
  const initials = alt.split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return src ? (
    <img src={src} alt={alt} className={`${className} object-contain`}
      onError={(e) => {
        (e.currentTarget as HTMLImageElement).style.display = "none";
        const sib = e.currentTarget.nextElementSibling as HTMLElement | null;
        if (sib) sib.style.display = "flex";
      }}
    />
  ) : (
    <div className={`${className} rounded-full bg-secondary flex items-center justify-center text-xs font-bold text-muted-foreground`}>
      {initials}
    </div>
  );
}

// ─── OddsRow ──────────────────────────────────────────────────────

function OddsRow({ fields }: { fields: { label: string; value: number }[] }) {
  if (!fields.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {fields.map(({ label, value }) => (
        <div key={label} className="flex flex-col items-center bg-background rounded-lg px-2.5 py-1.5 min-w-[42px] border border-border">
          <span className="text-[10px] text-muted-foreground font-medium">{label}</span>
          <span className="text-sm font-bold text-foreground tabular-nums">{value.toFixed(2)}</span>
        </div>
      ))}
    </div>
  );
}

// ─── GamePredictionCard ───────────────────────────────────────────

function GamePredictionCard({ game }: { game: Game }) {
  const isLive     = game.status === "LIVE";
  const isFinished = game.status === "FINISHED";
  const hasScore   = game.homeScore != null && game.awayScore != null;
  const gameSt     = gameStatusConfig[game.status ?? ""];

  const oddsFields = GAME_ODDS_FIELDS
    .filter(({ key }) => game[key] != null)
    .map(({ key, label }) => ({ label, value: game[key] as number }));

  return (
    <div className="bg-secondary/40 rounded-xl p-3 space-y-3 border border-border">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          {game.leagueLogo && (
            <img src={game.leagueLogo} alt="" className="w-4 h-4 object-contain shrink-0"
              onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} />
          )}
          {(game.league || game.country) && (
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest truncate">
              {game.league}{game.country ? ` · ${game.country}` : ""}
            </p>
          )}
        </div>
        {gameSt && (
          <Badge variant="outline" className={`text-[10px] font-medium shrink-0 ${gameSt.className}`}>
            {gameSt.pulse && <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse mr-1 inline-block" />}
            {gameSt.label}
          </Badge>
        )}
      </div>
      <div className="flex items-center gap-2">
        <div className="flex flex-col items-center gap-1 flex-1 min-w-0">
          <TeamLogo src={game.homeLogo} alt={game.homeTeam} className="w-10 h-10" />
          <span className="text-xs font-semibold text-foreground text-center line-clamp-2 leading-tight">{game.homeTeam}</span>
        </div>
        <div className="flex flex-col items-center shrink-0 gap-0.5 min-w-[68px]">
          {isLive && (
            <span className="flex items-center gap-1 text-[10px] font-bold text-red-600 uppercase">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse inline-block" />
              {game.elapsedMinutes ? `${game.elapsedMinutes}'` : "Live"}
            </span>
          )}
          {hasScore ? (
            <span className="text-2xl font-black text-foreground tabular-nums tracking-tight">
              {game.homeScore} – {game.awayScore}
            </span>
          ) : (
            <>
              <span className="text-base font-bold text-muted-foreground">vs</span>
              {game.kickoffTime && (
                <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                  <Clock className="w-3 h-3" />
                  {format(new Date(game.kickoffTime), "HH:mm")}
                </span>
              )}
            </>
          )}
          {isFinished && <span className="text-[10px] text-muted-foreground font-medium uppercase">FT</span>}
          {game.matchPeriod && !isFinished && !isLive && (
            <span className="text-[10px] text-muted-foreground">{game.matchPeriod}</span>
          )}
        </div>
        <div className="flex flex-col items-center gap-1 flex-1 min-w-0">
          <TeamLogo src={game.awayLogo} alt={game.awayTeam} className="w-10 h-10" />
          <span className="text-xs font-semibold text-foreground text-center line-clamp-2 leading-tight">{game.awayTeam}</span>
        </div>
      </div>
      {oddsFields.length > 0 && (
        <div className="space-y-1.5 pt-2 border-t border-border">
          <div className="flex items-center gap-1.5">
            <TrendingUp className="h-3 w-3 text-muted-foreground" />
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">
              Odds{game.oddsBookmaker ? ` · ${game.oddsBookmaker}` : ""}
            </p>
          </div>
          <OddsRow fields={oddsFields} />
        </div>
      )}
    </div>
  );
}

// ─── MatchSection ─────────────────────────────────────────────────

function MatchSection({ slip }: { slip: Slip }) {
  if (!slip.homeTeam && !slip.awayTeam) return null;
  const isLive      = slip.gameStatus === "LIVE";
  const isFinished  = slip.gameStatus === "FINISHED";
  const hasScore    = slip.homeScore != null && slip.awayScore != null;
  const visibleOdds = SLIP_ODDS_FIELDS
    .filter(({ key }) => slip[key] != null)
    .map(({ key, label }) => ({ label, value: slip[key] as number }));

  return (
    <div className="bg-secondary/50 rounded-xl p-3 space-y-3">
      {slip.league && (
        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest truncate">{slip.league}</p>
      )}
      <div className="flex items-center gap-2">
        <div className="flex flex-col items-center gap-1 flex-1 min-w-0">
          <TeamLogo src={slip.homeLogo} alt={slip.homeTeam ?? "Home"} />
          <span className="text-xs font-semibold text-foreground text-center line-clamp-2 leading-tight">{slip.homeTeam}</span>
        </div>
        <div className="flex flex-col items-center shrink-0 gap-0.5 min-w-[68px]">
          {isLive && (
            <span className="flex items-center gap-1 text-[10px] font-bold text-red-600 uppercase">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse inline-block" />
              Live
            </span>
          )}
          {hasScore ? (
            <span className="text-2xl font-black text-foreground tabular-nums tracking-tight">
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
          {isFinished && <span className="text-[10px] text-muted-foreground font-medium uppercase">FT</span>}
        </div>
        <div className="flex flex-col items-center gap-1 flex-1 min-w-0">
          <TeamLogo src={slip.awayLogo} alt={slip.awayTeam ?? "Away"} />
          <span className="text-xs font-semibold text-foreground text-center line-clamp-2 leading-tight">{slip.awayTeam}</span>
        </div>
      </div>
      {visibleOdds.length > 0 && (
        <div className="pt-2 border-t border-border space-y-1.5">
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1">
            <TrendingUp className="h-3 w-3" /> Odds
          </p>
          <OddsRow fields={visibleOdds} />
        </div>
      )}
    </div>
  );
}

// ─── Slip Detail Modal ────────────────────────────────────────────

function SlipDetailModal({ slip, linkedGame, onClose, copiedId, onCopy }: {
  slip: Slip;
  linkedGame?: Game;
  onClose: () => void;
  copiedId: string | null;
  onCopy: (code: string, id: string) => void;
}) {
  const slipSt      = slipStatusConfig[slip.status];
  const gameSt      = gameStatusConfig[slip.gameStatus ?? ""];
  const cleanDesc   = cleanDescription(slip.description);
  const hasCode     = Boolean(slip.bookingCode && slip.bookingCode !== "N/A");
  const predictions = parsePredictions(slip.description);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-card rounded-t-2xl sm:rounded-2xl border border-border w-full sm:max-w-md max-h-[92vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-4 border-b border-border bg-gradient-to-r from-amber-500/5 to-transparent sticky top-0 bg-card z-10">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-amber-500/10 flex items-center justify-center">
              <Crown className="h-3.5 w-3.5 text-amber-600" />
            </div>
            <span className="font-semibold text-foreground text-sm">Slip Details</span>
          </div>
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-full" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="p-4 flex flex-col gap-4">
          {slip.imageUrl && (
            <img src={slip.imageUrl} alt="Slip" className="w-full h-44 object-cover rounded-xl" />
          )}
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              {slip.bookmaker && <Badge variant="outline" className="text-xs font-semibold">{slip.bookmaker}</Badge>}
              {slipSt && <Badge variant="outline" className={`text-xs font-medium ${slipSt.className}`}>{slipSt.label}</Badge>}
              {gameSt && (
                <Badge variant="outline" className={`text-xs font-medium ${gameSt.className}`}>
                  {gameSt.pulse && <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse mr-1 inline-block" />}
                  {gameSt.label}
                </Badge>
              )}
            </div>
            <Badge variant="outline" className="text-xs font-semibold bg-amber-500/10 text-amber-700 border-amber-400/30">
              <Crown className="h-3 w-3 mr-1" /> VIP
            </Badge>
          </div>
          <MatchSection slip={slip} />
          {linkedGame && (
            <div className="space-y-2">
              <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-1.5">
                <Percent className="h-3.5 w-3.5 text-primary" />
                VIP Prediction & Analysis
              </p>
              <GamePredictionCard game={linkedGame} />
            </div>
          )}
          {predictions.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              <span className="text-[11px] text-muted-foreground font-medium self-center">Pick</span>
              {predictions.map((k) => (
                <span key={k} className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                  {PREDICTION_LABELS[k]}
                </span>
              ))}
            </div>
          )}
          {cleanDesc && cleanDesc.trim().length > 0 && (
            <div className="bg-secondary/30 rounded-xl p-3 border border-border">
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1.5">Analysis</p>
              <p className="text-sm text-foreground leading-relaxed">{cleanDesc}</p>
            </div>
          )}
          {(slip.totalOdds != null || slip.validUntil) && (
            <div className="flex items-end justify-between">
              {slip.totalOdds != null && (
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wide font-semibold mb-0.5">Total Odds</p>
                  <p className="text-3xl font-black text-primary leading-none tabular-nums">{slip.totalOdds.toFixed(2)}</p>
                </div>
              )}
              {slip.validUntil && (
                <div className="text-right">
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wide font-semibold mb-0.5">Valid Until</p>
                  <p className="text-xs font-medium text-foreground">{format(new Date(slip.validUntil), "MMM dd, HH:mm")}</p>
                </div>
              )}
            </div>
          )}
          {hasCode && (
            <div className="flex items-center gap-2 bg-primary/5 border border-primary/20 rounded-xl px-4 py-3">
              <div className="flex-1 min-w-0">
                <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-semibold mb-0.5">Booking Code</p>
                <code className="text-xl font-mono text-primary font-black tracking-[0.2em]">{slip.bookingCode}</code>
              </div>
              <Button variant="ghost" size="sm" onClick={() => onCopy(slip.bookingCode, slip.id)} className="h-9 w-9 p-0 shrink-0 rounded-lg">
                {copiedId === slip.id ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Slip Card ────────────────────────────────────────────────────

function SlipCard({ slip, onOpen, copiedId, onCopy }: {
  slip: Slip;
  onOpen: (slip: Slip) => void;
  copiedId: string | null;
  onCopy: (code: string, id: string) => void;
}) {
  const slipSt      = slipStatusConfig[slip.status];
  const gameSt      = gameStatusConfig[slip.gameStatus ?? ""];
  const hasCode     = Boolean(slip.bookingCode && slip.bookingCode !== "N/A");
  const predictions = parsePredictions(slip.description);
  const hasMatch    = slip.homeTeam || slip.awayTeam;
  const hasScore    = slip.homeScore != null && slip.awayScore != null;

  return (
    <div
      className="group bg-card rounded-2xl border border-border overflow-hidden hover:border-amber-400/40 hover:shadow-lg hover:shadow-amber-500/5 transition-all duration-200 flex flex-col cursor-pointer active:scale-[0.99]"
      onClick={() => onOpen(slip)}
    >
      {slip.imageUrl && (
        <div className="relative overflow-hidden h-36">
          <img src={slip.imageUrl} alt="Slip" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
          <Badge className="absolute top-2 right-2 bg-amber-500/90 text-white border-0 text-[10px] font-bold">
            <Crown className="h-2.5 w-2.5 mr-1" /> VIP
          </Badge>
        </div>
      )}
      <div className="p-4 flex flex-col gap-3 flex-1">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            {slip.bookmaker && <Badge variant="outline" className="text-xs font-semibold">{slip.bookmaker}</Badge>}
            {slipSt && <Badge variant="outline" className={`text-xs font-medium ${slipSt.className}`}>{slipSt.label}</Badge>}
            {gameSt && (
              <Badge variant="outline" className={`text-xs font-medium ${gameSt.className}`}>
                {gameSt.pulse && <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse mr-1 inline-block" />}
                {gameSt.label}
              </Badge>
            )}
          </div>
          {!slip.imageUrl && (
            <Badge variant="outline" className="text-xs font-semibold bg-amber-500/10 text-amber-700 border-amber-400/30">
              <Crown className="h-3 w-3 mr-1" /> VIP
            </Badge>
          )}
        </div>
        {hasMatch && (
          <div className="bg-secondary/50 rounded-xl px-3 py-2.5 flex items-center gap-2">
            <div className="flex items-center gap-1.5 flex-1 min-w-0">
              {slip.homeLogo && <img src={slip.homeLogo} alt="" className="w-5 h-5 object-contain shrink-0" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} />}
              <span className="text-xs font-semibold text-foreground truncate">{slip.homeTeam}</span>
            </div>
            <div className="shrink-0 text-center px-1 min-w-[48px]">
              {hasScore ? (
                <span className="text-sm font-black text-foreground tabular-nums">{slip.homeScore} – {slip.awayScore}</span>
              ) : slip.kickoffTime ? (
                <span className="text-xs text-muted-foreground font-medium">{format(new Date(slip.kickoffTime), "HH:mm")}</span>
              ) : (
                <span className="text-xs text-muted-foreground font-bold">vs</span>
              )}
            </div>
            <div className="flex items-center gap-1.5 flex-1 min-w-0 justify-end">
              <span className="text-xs font-semibold text-foreground truncate text-right">{slip.awayTeam}</span>
              {slip.awayLogo && <img src={slip.awayLogo} alt="" className="w-5 h-5 object-contain shrink-0" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} />}
            </div>
          </div>
        )}
        {predictions.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {predictions.map((k) => (
              <span key={k} className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                {PREDICTION_LABELS[k]}
              </span>
            ))}
          </div>
        )}
        {(slip.totalOdds != null || slip.validUntil) && (
          <div className="flex items-end justify-between mt-auto pt-1">
            {slip.totalOdds != null && (
              <div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wide font-semibold mb-0.5">Total Odds</p>
                <p className="text-2xl font-black text-primary leading-none tabular-nums">{slip.totalOdds.toFixed(2)}</p>
              </div>
            )}
            {slip.validUntil && (
              <div className="text-right">
                <p className="text-[10px] text-muted-foreground uppercase tracking-wide font-semibold mb-0.5">Valid Until</p>
                <p className="text-xs font-medium text-foreground">{format(new Date(slip.validUntil), "MMM dd, HH:mm")}</p>
              </div>
            )}
          </div>
        )}
        {hasCode && (
          <div className="flex items-center gap-2 bg-primary/5 border border-primary/20 rounded-xl px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
            <div className="flex-1 min-w-0">
              <p className="text-[9px] text-muted-foreground uppercase tracking-widest mb-0.5">Code</p>
              <code className="text-sm font-mono text-primary font-black tracking-[0.15em] truncate block">{slip.bookingCode}</code>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onCopy(slip.bookingCode, slip.id)} className="h-8 w-8 p-0 shrink-0 rounded-lg">
              {copiedId === slip.id ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
        )}
        <p className="text-[11px] text-muted-foreground text-right group-hover:text-primary transition-colors">
          Tap for full details →
        </p>
      </div>
    </div>
  );
}

// ─── PaymentRedirect ──────────────────────────────────────────────
// Uses a real <a href> auto-click via requestAnimationFrame.
// Never blocked by any mobile browser — guaranteed navigation.

function PaymentRedirect({ url }: { url: string }) {
  const linkRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      linkRef.current?.click();
    });
    return () => cancelAnimationFrame(id);
  }, [url]);

  return (
    <div className="fixed inset-0 z-50 bg-background flex flex-col items-center justify-center gap-5 px-6">
      <div className="w-14 h-14 rounded-full border-4 border-primary border-t-transparent animate-spin" />
      <p className="text-base font-semibold text-foreground text-center">
        Redirecting to Paystack…
      </p>
      <p className="text-sm text-muted-foreground text-center">
        If you are not redirected automatically,{" "}
        <a ref={linkRef} href={url} className="text-primary underline font-semibold">
          tap here
        </a>
        .
      </p>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────

export default function VipPage() {
  const { isAuthenticated } = useAuth();
  const navigate            = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [vipStatus, setVipStatus]               = useState<any>(null);
  const [vipPrice, setVipPrice]                 = useState<VipPriceData | null>(null);

  // selectedCurrency starts null — set automatically once backend responds
  // with the IP-detected currency via the `selected: true` option or `userCurrency`
  const [selectedCurrency, setSelectedCurrency] = useState<string | null>(null);

  const [slips, setSlips]               = useState<Slip[]>([]);
  const [games, setGames]               = useState<Game[]>([]);
  const [loading, setLoading]           = useState(true);
  const [paying, setPaying]             = useState(false);
  const [paymentUrl, setPaymentUrl]     = useState<string | null>(null);
  const [verifyStage, setVerifyStage]   = useState<VerifyStage>("idle");
  const [selectedSlip, setSelectedSlip] = useState<Slip | null>(null);
  const [copiedId, setCopiedId]         = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) { navigate("/login"); return; }
    const reference = searchParams.get("reference") || searchParams.get("trxref");
    if (reference) {
      setSearchParams({}, { replace: true });
      handleVerify(reference);
    } else {
      loadData();
    }
  }, [isAuthenticated]);

  const handleVerify = async (reference: string) => {
    setVerifyStage("verifying");
    try {
      const res = await paymentApi.verify(reference);
      if (res.data?.vipActivated) {
        toast.success("🎉 VIP activated! Welcome to the VIP Zone.");
      } else {
        toast.error(res.data?.message || "Payment did not complete.");
      }
    } catch {
      toast.error("Could not verify payment. Contact support if amount was deducted.");
    } finally {
      setVerifyStage("done");
      await loadData();
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [status, price] = await Promise.all([
        paymentApi.vipStatus().catch(() => null),
        // No currency override on initial load — backend auto-detects from IP
        paymentApi.vipPrice().catch(() => null),
      ]);

      setVipStatus(status?.data);

      if (price?.data) {
        const priceData = price.data as VipPriceData;
        setVipPrice(priceData);

        // Auto-select the currency the backend detected for this user's IP
        // Backend marks it with `selected: true` in the options array
        // Also available directly as `userCurrency`
        const autoSelected =
          priceData.options?.find((o) => o.selected)?.currency
          ?? priceData.userCurrency
          ?? "GHS";

        setSelectedCurrency(autoSelected);
      }

      if (status?.data?.isVip) {
        const [slipsRes, gamesRes] = await Promise.all([
          vipApi.slips().catch(() => ({ data: [] })),
          vipApi.today().catch(() => ({ data: [] })),
        ]);
        setSlips(Array.isArray(slipsRes?.data) ? slipsRes.data : []);
        setGames(Array.isArray(gamesRes?.data) ? gamesRes.data : []);
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  };

  // ── handleCurrencyChange ──────────────────────────────────────
  // Called when user manually switches currency in the UI.
  // Re-fetches prices with the override so the backend recalculates
  // exchange rate relative to the new target currency.
  const handleCurrencyChange = async (currency: string) => {
    setSelectedCurrency(currency);
    try {
      const res = await paymentApi.vipPrice(currency);
      if (res?.data) setVipPrice(res.data as VipPriceData);
    } catch {
      // Keep existing price data if refetch fails — not critical
    }
  };

  // ── handleSubscribe ───────────────────────────────────────────
  // Currency is auto-detected on the backend from IP.
  // We only send the override if the user manually changed it.
  // Uses <PaymentRedirect> (real <a> click) — never blocked on mobile.
  const handleSubscribe = async () => {
    if (!selectedCurrency) {
      toast.error("Please select a currency to continue.");
      return;
    }
    setPaying(true);
    try {
      // Pass the selected currency as override so backend charges
      // exactly what the user sees on screen
      const res = await paymentApi.initiate(selectedCurrency);
      const url = res?.data?.authorizationUrl;
      if (url) {
        setPaymentUrl(url);
      } else {
        toast.error("No payment URL returned. Please try again.");
        setPaying(false);
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Payment initiation failed. Please try again.";
      toast.error(msg);
      setPaying(false);
    }
  };

  const copyCode = (code: string, id: string) => {
    if (!code || code === "N/A") return;
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    toast.success("Booking code copied!");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const linkedGame     = selectedSlip ? games.find((g) => g.id === selectedSlip.gameId) : undefined;
  const selectedOption = vipPrice?.options?.find((o) => o.currency === selectedCurrency);
  const isVip          = vipStatus?.isVip;

  // ── Redirect overlay ─────────────────────────────────────────
  if (paymentUrl) return <PaymentRedirect url={paymentUrl} />;

  if (verifyStage === "verifying") {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-5">
        <div className="w-14 h-14 rounded-full border-4 border-primary border-t-transparent animate-spin" />
        <p className="text-base font-semibold text-foreground">Verifying your payment…</p>
        <p className="text-sm text-muted-foreground">Please wait, do not close this page.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Crown className="h-8 w-8 text-primary animate-pulse" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {selectedSlip && (
        <SlipDetailModal
          slip={selectedSlip}
          linkedGame={linkedGame}
          onClose={() => setSelectedSlip(null)}
          copiedId={copiedId}
          onCopy={copyCode}
        />
      )}

      <nav className="sticky top-0 z-40 glass border-b border-border">
        <div className="container mx-auto px-4 h-16 flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <Crown className="h-5 w-5 text-amber-500" />
            <span className="text-lg font-display font-bold text-gradient-gold">VIP Zone</span>
          </div>
          {isVip && (
            <Badge className="ml-auto bg-emerald-500/10 text-emerald-700 border-emerald-400/20 text-xs font-semibold">
              Active
            </Badge>
          )}
        </div>
      </nav>

      <main className="container mx-auto px-4 py-8 max-w-3xl">
        {!isVip ? (
          <div className="max-w-lg mx-auto text-center py-12">
            <div className="h-20 w-20 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-6">
              <Crown className="h-10 w-10 text-primary" />
            </div>
            <h1 className="text-3xl font-display font-bold text-foreground mb-3">Unlock VIP Access</h1>
            <p className="text-muted-foreground mb-8 text-sm leading-relaxed">
              Get exclusive predictions, premium betting slips, and expert analysis reserved for VIP members
            </p>

            {/* Features list */}
            <div className="bg-card rounded-xl p-6 border border-primary/20 mb-6 text-left space-y-3">
              {[
                "VIP-only match predictions",
                "Premium betting slips with booking codes",
                "Priority match analysis & insights",
                "Exclusive bookmaker codes",
                "Early access to top tips",
              ].map((f) => (
                <div key={f} className="flex items-center gap-3">
                  <Check className="h-4 w-4 text-primary flex-shrink-0" />
                  <span className="text-sm text-foreground">{f}</span>
                </div>
              ))}
            </div>

            {/* Currency selector — options come from backend, pre-selected by IP */}
            {vipPrice?.options && vipPrice.options.length > 0 && (
              <div className="mb-6 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-foreground">Choose your currency</p>
                  {/* Show the auto-detected hint */}
                  {vipPrice.userCurrency && (
                    <p className="text-[11px] text-muted-foreground">
                      Auto-detected: {vipPrice.userCurrency}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {vipPrice.options.map((option) => (
                    <button
                      key={option.currency}
                      onClick={() => handleCurrencyChange(option.currency)}
                      className={`relative rounded-xl border-2 p-3 text-left transition-all duration-150 ${
                        selectedCurrency === option.currency
                          ? "border-primary bg-primary/5"
                          : "border-border bg-card hover:border-primary/40"
                      }`}
                    >
                      {selectedCurrency === option.currency && (
                        <span className="absolute top-2 right-2 h-4 w-4 rounded-full bg-primary flex items-center justify-center">
                          <Check className="h-2.5 w-2.5 text-primary-foreground" />
                        </span>
                      )}
                      <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">
                        {option.currency}
                      </p>
                      <p className="text-lg font-black text-foreground tabular-nums leading-tight">
                        {currencySymbol(option.currency)}
                        {option.price.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">/24 hrs</p>
                    </button>
                  ))}
                </div>

                {/* Live exchange rate note */}
                {vipPrice.exchangeRate && selectedCurrency && selectedCurrency !== vipPrice.baseCurrency && (
                  <p className="text-[11px] text-muted-foreground text-center">
                    Live rate: 1 {vipPrice.baseCurrency} ={" "}
                    {currencySymbol(selectedCurrency)}
                    {vipPrice.exchangeRate.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 4,
                    })}{" "}
                    {selectedCurrency}
                  </p>
                )}
              </div>
            )}

            {/* Pay button */}
            <Button
              variant="gold"
              size="xl"
              className="w-full shadow-gold"
              onClick={handleSubscribe}
              disabled={paying || !selectedOption}
            >
              {paying ? (
                <>
                  <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin mr-2 inline-block" />
                  Loading…
                </>
              ) : (
                <>
                  Pay{" "}
                  {selectedOption
                    ? `${currencySymbol(selectedOption.currency)}${selectedOption.price.toLocaleString(
                        undefined,
                        { minimumFractionDigits: 2, maximumFractionDigits: 2 }
                      )} ${selectedOption.currency}`
                    : ""}
                  <ArrowRight className="h-5 w-5 ml-1" />
                </>
              )}
            </Button>

            <p className="text-xs text-muted-foreground text-center mt-3">
              Secured by Paystack · You will be redirected to complete payment
            </p>
          </div>

        ) : (
          // ── VIP Member View ─────────────────────────────────────
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-amber-500/10 via-card to-card rounded-2xl p-5 border border-amber-400/20 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-amber-500/10 border border-amber-400/20 flex items-center justify-center">
                  <Crown className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <p className="font-semibold text-foreground text-sm">VIP Membership</p>
                  <p className="text-xs text-muted-foreground">
                    {vipStatus?.hoursRemaining > 0
                      ? `${vipStatus.hoursRemaining}h remaining`
                      : vipStatus?.expiresAt
                        ? `Expires: ${new Date(vipStatus.expiresAt).toLocaleDateString()}`
                        : "Active"}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-2xl font-black text-primary tabular-nums">{slips.length}</p>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Slips</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              <h2 className="text-xl font-display font-bold text-foreground">VIP Betting Slips</h2>
              <span className="text-sm text-muted-foreground bg-secondary px-2.5 py-0.5 rounded-full font-medium">
                {slips.length}
              </span>
            </div>

            {slips.length > 0 ? (
              <div className="grid md:grid-cols-2 gap-4">
                {slips.map((slip) => (
                  <SlipCard
                    key={slip.id}
                    slip={slip}
                    onOpen={setSelectedSlip}
                    copiedId={copiedId}
                    onCopy={copyCode}
                  />
                ))}
              </div>
            ) : (
              <div className="bg-card rounded-2xl p-12 border border-border text-center">
                <div className="w-14 h-14 rounded-2xl bg-secondary flex items-center justify-center mx-auto mb-3">
                  <FileText className="h-7 w-7 text-muted-foreground" />
                </div>
                <p className="font-semibold text-foreground mb-1">No VIP slips yet</p>
                <p className="text-sm text-muted-foreground">New premium slips are posted daily — check back soon</p>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}