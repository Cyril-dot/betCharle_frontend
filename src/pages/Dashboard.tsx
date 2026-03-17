import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { gamesApi, paymentApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Trophy, Clock, Zap, Crown, LogOut, User, ChevronRight } from "lucide-react";
import GameCard from "@/components/GameCard";
import { toast } from "sonner";

export default function Dashboard() {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [todayGames, setTodayGames] = useState<any[]>([]);
  const [liveGames, setLiveGames] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    loadData();
  }, [isAuthenticated]);

  const loadData = async () => {
    try {
      const [today, live] = await Promise.all([
        gamesApi.today(),
        gamesApi.live(),
      ]);
      setTodayGames(today.data || []);
      setLiveGames(live.data || []);
    } catch (err: any) {
      toast.error("Failed to load games");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Top Nav */}
      <nav className="sticky top-0 z-50 glass">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/dashboard" className="flex items-center gap-2">
            <Trophy className="h-6 w-6 text-primary" />
            <span className="text-lg font-display font-bold text-gradient-gold">BetCharle</span>
          </Link>
          <div className="flex items-center gap-2">
            <Button variant="gold-outline" size="sm" asChild>
              <Link to="/vip">
                <Crown className="h-4 w-4" />
                VIP
              </Link>
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/profile">
                <User className="h-4 w-4" />
              </Link>
            </Button>
            <Button variant="ghost" size="sm" onClick={() => { logout(); navigate("/"); }}>
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </nav>

      <main className="container mx-auto px-4 py-8 space-y-10">
        {/* Welcome */}
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">
            Welcome, <span className="text-gradient-gold">{user?.fullName?.split(" ")[0]}</span>
          </h1>
          <p className="text-muted-foreground text-sm mt-1">Here are today's top predictions</p>
        </div>

        {/* Quick Links */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { icon: Zap, label: "Live Games", to: "/games/live", color: "text-live" },
            { icon: Clock, label: "Upcoming", to: "/games/upcoming", color: "text-primary" },
            { icon: Crown, label: "VIP Tips", to: "/vip", color: "text-primary" },
            { icon: Trophy, label: "Betting Slips", to: "/slips", color: "text-success" },
          ].map((item) => (
            <Link
              key={item.label}
              to={item.to}
              className="bg-card rounded-xl p-4 border border-border hover:border-primary/30 transition-colors group"
            >
              <item.icon className={`h-5 w-5 ${item.color} mb-2`} />
              <span className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">{item.label}</span>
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
              <Link to="/games/live" className="text-sm text-primary flex items-center gap-1 hover:underline">
                View all <ChevronRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {liveGames.slice(0, 3).map((game) => (
                <GameCard key={game.id} game={game} />
              ))}
            </div>
          </section>
        )}

        {/* Today's Games */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-display font-semibold text-foreground">Today's Predictions</h2>
            <Link to="/games/today" className="text-sm text-primary flex items-center gap-1 hover:underline">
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
              {todayGames.slice(0, 6).map((game) => (
                <GameCard key={game.id} game={game} />
              ))}
            </div>
          ) : (
            <div className="bg-card rounded-xl p-10 border border-border text-center">
              <p className="text-muted-foreground">No predictions available yet. Check back soon!</p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
