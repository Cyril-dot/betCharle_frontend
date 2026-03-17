import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { vipApi, paymentApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Crown, Check, ArrowLeft, ArrowRight, FileText,
  Copy, CheckCircle2, Clock, X,
} from "lucide-react";
import { format } from "date-fns";

// ─── Types ────────────────────────────────────────────────────────

type VerifyStage = "idle" | "verifying" | "done";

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

const ODDS_FIELDS: { key: keyof Slip; label: string }[] = [
  { key: "homeWinOdds", label: "1"    },
  { key: "drawOdds",    label: "X"    },
  { key: "awayWinOdds", label: "2"    },
  { key: "over15Odds",  label: "O1.5" },
  { key: "over25Odds",  label: "O2.5" },
  { key: "over35Odds",  label: "O3.5" },
  { key: "under25Odds", label: "U2.5" },
];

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

// ─── MatchSection (card — NO odds) ───────────────────────────────

function MatchSection({ slip }: { slip: Slip }) {
  if (!slip.homeTeam && !slip.awayTeam) return null;
  const isLive     = slip.gameStatus === "LIVE";
  const isFinished = slip.gameStatus === "FINISHED";
  const hasScore   = slip.homeScore != null && slip.awayScore != null;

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
    </div>
  );
}

// ─── MatchSectionModal (modal — WITH admin-set odds) ──────────────

function MatchSectionModal({ slip }: { slip: Slip }) {
  if (!slip.homeTeam && !slip.awayTeam) return null;
  const isLive      = slip.gameStatus === "LIVE";
  const isFinished  = slip.gameStatus === "FINISHED";
  const hasScore    = slip.homeScore != null && slip.awayScore != null;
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

// ─── PredictionPills ──────────────────────────────────────────────

function PredictionPills({ raw }: { raw: string }) {
  const keys = parsePredictions(raw);
  if (!keys.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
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

// ─── Slip Detail Modal ────────────────────────────────────────────

function SlipDetailModal({ slip, onClose, copiedId, onCopy }: {
  slip: Slip;
  onClose: () => void;
  copiedId: string | null;
  onCopy: (code: string, id: string) => void;
}) {
  const slipSt    = slipStatusConfig[slip.status];
  const gameSt    = gameStatusConfig[slip.gameStatus ?? ""];
  const typeSt    = typeConfig[slip.type] ?? typeConfig.VIP;
  const cleanDesc = cleanDescription(slip.description);
  const hasCode   = Boolean(slip.bookingCode && slip.bookingCode !== "N/A");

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
        <div className="flex items-center justify-between p-4 border-b border-border sticky top-0 bg-card z-10">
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
              {slip.bookmaker && (
                <Badge variant="outline" className="text-xs font-semibold">{slip.bookmaker}</Badge>
              )}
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
          <MatchSectionModal slip={slip} />
          <PredictionPills raw={slip.description} />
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
                  <p className="text-3xl font-black text-primary leading-none tabular-nums">
                    {slip.totalOdds.toFixed(2)}
                  </p>
                </div>
              )}
              {slip.validUntil && (
                <div className="text-right">
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wide font-semibold mb-0.5">Valid Until</p>
                  <p className="text-xs font-medium text-foreground">
                    {format(new Date(slip.validUntil), "MMM dd, HH:mm")}
                  </p>
                </div>
              )}
            </div>
          )}
          {hasCode && (
            <div className="flex items-center gap-2 bg-primary/5 border border-primary/20 rounded-xl px-4 py-3">
              <div className="flex-1 min-w-0">
                <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-semibold mb-0.5">Booking Code</p>
                <code className="text-xl font-mono text-primary font-black tracking-[0.2em]">
                  {slip.bookingCode}
                </code>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onCopy(slip.bookingCode, slip.id)}
                className="h-9 w-9 p-0 shrink-0 rounded-lg"
              >
                {copiedId === slip.id
                  ? <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  : <Copy className="h-4 w-4" />}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── PaymentRedirect — shown while waiting for Paystack URL ──────
// This is a full-screen overlay rendered INSIDE the React tree.
// It owns an <a> tag that auto-clicks itself, which is the most
// reliable way to trigger navigation on every mobile browser.

function PaymentRedirect({ url }: { url: string }) {
  const linkRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    // Give the DOM one frame to paint, then click the real <a> tag.
    // An <a href> click is NEVER blocked by any mobile browser —
    // it is the original user-gesture-linked navigation primitive.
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
        <a
          ref={linkRef}
          href={url}
          className="text-primary underline font-semibold"
        >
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

  const [vipStatus, setVipStatus]         = useState<any>(null);
  const [vipPrice, setVipPrice]           = useState<any>(null);
  const [slips, setSlips]                 = useState<Slip[]>([]);
  const [loading, setLoading]             = useState(true);
  const [paying, setPaying]               = useState(false);
  const [paymentUrl, setPaymentUrl]       = useState<string | null>(null); // ← NEW
  const [verifyStage, setVerifyStage]     = useState<VerifyStage>("idle");
  const [selectedSlip, setSelectedSlip]   = useState<Slip | null>(null);
  const [copiedId, setCopiedId]           = useState<string | null>(null);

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
        paymentApi.vipPrice().catch(() => null),
      ]);
      setVipStatus(status?.data);
      setVipPrice(price?.data);

      if (status?.data?.isVip) {
        const slipsRes = await vipApi.slips().catch(() => ({ data: [] }));
        setSlips(Array.isArray(slipsRes?.data) ? slipsRes.data : []);
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  };

  // ── FIXED: handleSubscribe ──────────────────────────────────────
  // Instead of imperatively calling window.location, we store the
  // Paystack URL in state and render a <PaymentRedirect> component.
  // That component renders a real <a href> and auto-clicks it via
  // requestAnimationFrame — this is NEVER blocked on any mobile
  // browser because an <a> click is always a trusted navigation.
  const handleSubscribe = async () => {
    setPaying(true);
    try {
      const res = await paymentApi.initiate();
      const url = res?.data?.authorizationUrl;
      if (url) {
        setPaymentUrl(url); // triggers <PaymentRedirect> render + auto-click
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
  // ───────────────────────────────────────────────────────────────

  const copyCode = (code: string, id: string) => {
    if (!code || code === "N/A") return;
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    toast.success("Booking code copied!");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const isVip = vipStatus?.isVip;

  // Show full-screen redirect overlay as soon as we have the URL
  if (paymentUrl) {
    return <PaymentRedirect url={paymentUrl} />;
  }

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
            {vipPrice && (
              <p className="text-3xl font-display font-bold text-foreground mb-5">
                {vipPrice.currency} {vipPrice.price?.toLocaleString()}
                <span className="text-sm text-muted-foreground font-normal ml-1">/month</span>
              </p>
            )}
            <Button
              variant="gold"
              size="xl"
              className="w-full shadow-gold"
              onClick={handleSubscribe}
              disabled={paying}
            >
              {paying ? (
                <>
                  <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin mr-2 inline-block" />
                  Loading…
                </>
              ) : (
                <>Subscribe Now <ArrowRight className="h-5 w-5 ml-1" /></>
              )}
            </Button>
            <p className="text-xs text-muted-foreground text-center mt-3">
              Secured by Paystack · You will be redirected to complete payment
            </p>
          </div>

        ) : (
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

            <div className="flex items-center gap-3">
              <FileText className="h-6 w-6 text-primary" />
              <h2 className="text-2xl font-display font-bold text-foreground">VIP Betting Slips</h2>
              <span className="text-sm text-muted-foreground">({slips.length})</span>
            </div>

            {slips.length > 0 ? (
              <div className="grid md:grid-cols-2 gap-4">
                {slips.map((slip) => {
                  const slipSt    = slipStatusConfig[slip.status];
                  const gameSt    = gameStatusConfig[slip.gameStatus ?? ""];
                  const typeSt    = typeConfig[slip.type] ?? typeConfig.VIP;
                  const cleanDesc = cleanDescription(slip.description);
                  const hasCode   = Boolean(slip.bookingCode && slip.bookingCode !== "N/A");

                  return (
                    <div
                      key={slip.id}
                      className="bg-card rounded-xl border border-border overflow-hidden hover:border-amber-400/40 hover:shadow-lg hover:shadow-amber-500/5 transition-all duration-200 flex flex-col cursor-pointer active:scale-[0.99]"
                      onClick={() => setSelectedSlip(slip)}
                    >
                      {slip.imageUrl && (
                        <img src={slip.imageUrl} alt="Slip" className="w-full h-36 object-cover" />
                      )}

                      <div className="p-4 flex flex-col gap-3 flex-1">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {slip.bookmaker && (
                              <Badge variant="outline" className="text-xs font-semibold">
                                {slip.bookmaker}
                              </Badge>
                            )}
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

                        <MatchSection slip={slip} />
                        <PredictionPills raw={slip.description} />

                        {cleanDesc && cleanDesc.trim().length > 0 && (
                          <p className="text-sm text-muted-foreground leading-relaxed">
                            {cleanDesc}
                          </p>
                        )}

                        {(slip.totalOdds != null || slip.validUntil) && (
                          <div className="flex items-end justify-between pt-1 mt-auto">
                            {slip.totalOdds != null && (
                              <div>
                                <p className="text-[10px] text-muted-foreground uppercase tracking-wide font-semibold mb-0.5">
                                  Total odds
                                </p>
                                <p className="text-2xl font-black text-primary leading-none tabular-nums">
                                  {slip.totalOdds.toFixed(2)}
                                </p>
                              </div>
                            )}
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
                        )}

                        {hasCode && (
                          <div
                            className="flex items-center gap-2 bg-secondary rounded-lg px-3 py-2.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <code className="flex-1 text-sm font-mono text-primary font-bold tracking-widest truncate">
                              {slip.bookingCode}
                            </code>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => copyCode(slip.bookingCode, slip.id)}
                              className="h-8 w-8 p-0 shrink-0"
                              title="Copy booking code"
                            >
                              {copiedId === slip.id
                                ? <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                                : <Copy className="h-4 w-4" />}
                            </Button>
                          </div>
                        )}

                        <p className="text-[11px] text-muted-foreground text-right hover:text-primary transition-colors">
                          Tap for full details →
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-card rounded-xl p-16 border border-border text-center">
                <FileText className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground font-medium">No VIP slips yet</p>
                <p className="text-xs text-muted-foreground mt-1">New premium slips are posted daily — check back soon</p>
              </div>
            )}

          </div>
        )}
      </main>
    </div>
  );
}