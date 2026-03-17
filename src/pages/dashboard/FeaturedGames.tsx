import { useEffect, useState } from "react";
import { gamesApi } from "@/lib/api";
import GameCard from "@/components/GameCard";
import { Star } from "lucide-react";
import { toast } from "sonner";

export default function FeaturedGames() {
  const [games, setGames] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    gamesApi.featured()
      .then((res) => setGames(res.data || []))
      .catch(() => toast.error("Failed to load featured games"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Star className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-display font-bold text-foreground">Featured Tips</h1>
        <span className="text-sm text-muted-foreground">({games.length})</span>
      </div>

      {loading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="bg-card rounded-xl p-5 border border-border animate-pulse h-40" />
          ))}
        </div>
      ) : games.length > 0 ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {games.map((g) => <GameCard key={g.id} game={g} />)}
        </div>
      ) : (
        <div className="bg-card rounded-xl p-16 border border-border text-center">
          <Star className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">No featured tips available right now</p>
        </div>
      )}
    </div>
  );
}
