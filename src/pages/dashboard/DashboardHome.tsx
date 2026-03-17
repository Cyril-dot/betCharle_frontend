import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { gamesApi } from "@/lib/api";
import { Zap, Crown, ChevronRight, TrendingUp, Target } from "lucide-react";
import GameCard from "@/components/GameCard";
import { toast } from "sonner";
import { AnimatePresence } from "framer-motion";
import { PromoPopup, usePromoPopup } from "@/components/usePromoPopup";

export default function DashboardHome() {
  const { user }                          = useAuth();
  const [todayGames, setTodayGames]       = useState<any[]>([]);
  const [liveGames, setLiveGames]         = useState<any[]>([]);
  const [featuredGames, setFeaturedGames] = useState<any[]>([]);
  const [loading, setLoading]             = useState(true);
  const { activePopup, close }            = usePromoPopup();

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [today, live, featured] = await Promise.all([
        gamesApi.today().catch(() => ({ data: [] })),
        gamesApi.live().catch(() => ({ data: [] })),
        gamesApi.featuredFree().catch(() => ({ data: [] })),
      ]);
      setTodayGames(today.data || []);
      setLiveGames(live.data || []);
      setFeaturedGames(featured.data || []);
    } catch {
      toast.error("Failed to load games");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">

      {/* Popup */}
      <AnimatePresence>
        {activePopup && <PromoPopup type={activePopup} onClose={close} />}
      </AnimatePresence>

      {/* Welcome */}
      <div>
        <h1 className="text-2xl md:text-3xl font-display font-bold text-foreground">
          Welcome back, <span className="text-gradient-gold">{user?.fullName?.split(" ")[0]}</span>
        </h1>
        <p className="text-muted-foreground text-sm mt-1">Here's what's happening in sports today</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { icon: Zap,        label: "Live Games",   value: liveGames.length,     color: "text-live",    bg: "bg-live/10",    to: "/dashboard/live"     },
          { icon: Target,     label: "Today's Tips", value: todayGames.length,    color: "text-primary", bg: "bg-primary/10", to: "/dashboard/today"    },
          { icon: TrendingUp, label: "Featured",     value: featuredGames.length, color: "text-success", bg: "bg-success/10", to: "/dashboard/featured" },
          { icon: Crown,      label: "VIP Zone",     value: "→",                  color: "text-primary", bg: "bg-primary/10", to: "/dashboard/vip"      },
        ].map((s) => (
          <Link key={s.label} to={s.to}
            className="bg-card rounded-xl p-5 border border-border hover:border-primary/30 transition-all group">
            <div className={`h-10 w-10 rounded-lg ${s.bg} flex items-center justify-center mb-3`}>
              <s.icon className={`h-5 w-5 ${s.color}`} />
            </div>
            <p className="text-2xl font-display font-bold text-foreground">{s.value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
          </Link>
        ))}
      </div>

      {/* Live Games */}
      {liveGames.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-live animate-pulse-live" />
              <h2 className="text-xl font-display font-semibold text-foreground">Live Now</h2>
            </div>
            <Link to="/dashboard/live" className="text-sm text-primary flex items-center gap-1 hover:underline">
              View all <ChevronRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {liveGames.slice(0, 3).map((game) => <GameCard key={game.id} game={game} />)}
          </div>
        </section>
      )}

      {/* Featured */}
      {featuredGames.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-display font-semibold text-foreground">⭐ Featured Tips</h2>
            <Link to="/dashboard/featured" className="text-sm text-primary flex items-center gap-1 hover:underline">
              View all <ChevronRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {featuredGames.slice(0, 3).map((game) => <GameCard key={game.id} game={game} />)}
          </div>
        </section>
      )}

      {/* Today's Games */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-display font-semibold text-foreground">Today's Predictions</h2>
          <Link to="/dashboard/today" className="text-sm text-primary flex items-center gap-1 hover:underline">
            View all <ChevronRight className="h-3 w-3" />
          </Link>
        </div>
        {loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-card rounded-xl p-5 border border-border animate-pulse h-40" />
            ))}
          </div>
        ) : todayGames.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {todayGames.slice(0, 6).map((game) => <GameCard key={game.id} game={game} />)}
          </div>
        ) : (
          <div className="bg-card rounded-xl p-10 border border-border text-center">
            <p className="text-muted-foreground">No predictions available yet. Check back soon!</p>
          </div>
        )}
      </section>

    </div>
  );
}