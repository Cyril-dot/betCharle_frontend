import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { adminApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Trophy, Users, TrendingUp, Crown, BarChart3, LogOut, Gamepad2, Ticket } from "lucide-react";
import { toast } from "sonner";

export default function AdminDashboard() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAdmin) { navigate("/admin/login"); return; }
    loadStats();
  }, [isAdmin]);

  const loadStats = async () => {
    try {
      const res = await adminApi.getStats();
      setStats(res.data);
    } catch (err: any) {
      toast.error("Failed to load stats");
    } finally { setLoading(false); }
  };

  const statCards = stats ? [
    { label: "Total Users", value: stats.totalUsers, icon: Users, color: "text-primary" },
    { label: "Active VIP", value: stats.activeVipUsers, icon: Crown, color: "text-primary" },
    { label: "Total Predictions", value: stats.totalPredictions, icon: Gamepad2, color: "text-foreground" },
    { label: "Win Rate", value: `${stats.winRate?.toFixed(1)}%`, icon: TrendingUp, color: "text-success" },
    { label: "Games Posted", value: stats.totalGamesPosted, icon: BarChart3, color: "text-foreground" },
    { label: "Free Slips", value: stats.activeFreeSlips, icon: Ticket, color: "text-foreground" },
    { label: "VIP Slips", value: stats.activeVipSlips, icon: Ticket, color: "text-primary" },
    { label: "Won", value: stats.wonPredictions, icon: Trophy, color: "text-success" },
  ] : [];

  return (
    <div className="min-h-screen bg-background">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 h-full w-64 bg-card border-r border-border flex flex-col z-40">
        <div className="p-6 border-b border-border">
          <div className="flex items-center gap-2">
            <Trophy className="h-6 w-6 text-primary" />
            <span className="text-lg font-display font-bold text-gradient-gold">Admin</span>
          </div>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {[
            { label: "Dashboard", icon: BarChart3, active: true },
            { label: "Games", icon: Gamepad2 },
            { label: "Users", icon: Users },
            { label: "Betting Slips", icon: Ticket },
            { label: "VIP Settings", icon: Crown },
          ].map((item) => (
            <button
              key={item.label}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                item.active ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground hover:bg-secondary"
              }`}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-border">
          <div className="flex items-center gap-3 mb-3">
            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
              <span className="text-xs font-bold text-primary">{user?.fullName?.[0]}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{user?.fullName}</p>
              <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" className="w-full justify-start" onClick={() => { logout(); navigate("/"); }}>
            <LogOut className="h-4 w-4 mr-2" />
            Sign out
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="ml-64 p-8">
        <div className="mb-8">
          <h1 className="text-2xl font-display font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-1">Overview of platform performance</p>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="bg-card rounded-xl p-5 border border-border animate-pulse h-24" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {statCards.map((stat) => (
              <div key={stat.label} className="bg-card rounded-xl p-5 border border-border hover:border-primary/20 transition-colors">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-muted-foreground">{stat.label}</span>
                  <stat.icon className={`h-4 w-4 ${stat.color}`} />
                </div>
                <p className="text-2xl font-display font-bold text-foreground">{stat.value ?? "—"}</p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
