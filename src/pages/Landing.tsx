import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  BarChart3, ShieldCheck, Radio, ChevronRight,
  CheckCircle2, Trophy, Crown, Target,
} from "lucide-react";
import { motion } from "framer-motion";
import { AnimatePresence } from "framer-motion";
import { PromoPopup, usePromoPopup } from "@/components/usePromoPopup";

// ─── Animation variants ───────────────────────────────────────────
const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 32 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] as const },
});

const fadeIn = (delay = 0) => ({
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  transition: { duration: 0.7, delay },
});

// ─── Data ─────────────────────────────────────────────────────────
const features = [
  {
    icon: BarChart3,
    color: "#e8a020",
    title: "AI-Powered Analytics",
    desc: "Advanced algorithms analyze team form, head-to-head stats, and market movements for every prediction.",
  },
  {
    icon: ShieldCheck,
    color: "#22c55e",
    title: "Proven Track Record",
    desc: "Consistent 92%+ win rates verified by transparent, publicly available result tracking.",
  },
  {
    icon: Radio,
    color: "#ef4444",
    title: "Real-Time Updates",
    desc: "Live odds, in-play predictions, and instant notifications as the action unfolds on the pitch.",
  },
];

const steps = [
  { n: "01", title: "Create Your Account",  desc: "Sign up in seconds and get instant access to free daily predictions" },
  { n: "02", title: "Browse Predictions",   desc: "Explore today's matches, live games, featured tips, and expert analysis" },
  { n: "03", title: "Follow the Tips",      desc: "Use our AI-backed predictions and betting slips to place smart bets" },
  { n: "04", title: "Go VIP for More",      desc: "Unlock exclusive VIP predictions, premium slips, and priority analysis" },
];

const liveCoverage = [
  "Premier League, La Liga, Serie A & more",
  "Real-time score updates & elapsed time",
  "In-play odds from top bookmakers",
  "Instant push notifications for key events",
];

const vipPerks = [
  "VIP-Only Predictions",
  "Premium Betting Slips",
  "Priority Analysis",
  "Exclusive Bookmaker Codes",
  "24/7 Expert Support",
  "Early Access to Tips",
];

// ─── Component ────────────────────────────────────────────────────
export default function LandingPage() {
  const { activePopup, close } = usePromoPopup();

  return (
    <div className="min-h-screen bg-[#0d1117] text-white overflow-x-hidden">

      {/* ── Promo Popup ─────────────────────────────────────────── */}
      <AnimatePresence>
        {activePopup && <PromoPopup type={activePopup} onClose={close} />}
      </AnimatePresence>

      {/* ── Navbar ──────────────────────────────────────────────── */}
      <nav className="fixed top-0 w-full z-50 bg-[#0d1117]/80 backdrop-blur-md border-b border-white/5">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <Trophy className="h-7 w-7 text-[#e8a020]" />
            <span className="text-xl font-bold"
              style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.08em", color: "#e8a020" }}>
              BetCharle
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" asChild className="text-white/70 hover:text-white">
              <Link to="/login">Sign In</Link>
            </Button>
            <Button asChild size="sm"
              style={{ background: "#e8a020", color: "#000", fontWeight: 700 }}
              className="hover:opacity-90 transition-opacity">
              <Link to="/register">Get Started</Link>
            </Button>
          </div>
        </div>
      </nav>

      {/* ── Hero ────────────────────────────────────────────────── */}
      <section className="relative min-h-screen flex items-center pt-16 overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=1600&q=80')`,
            filter: "brightness(0.25)",
          }}
        />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_60%_at_50%_40%,rgba(232,160,32,0.12),transparent_70%)]" />
        <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-[#0d1117] to-transparent" />

        <div className="container mx-auto px-4 relative z-10 py-24">
          <div className="max-w-3xl">
            <motion.div {...fadeUp(0)}>
              <div className="inline-flex items-center gap-2 mb-6 px-4 py-1.5 rounded-full border border-[#e8a020]/40 bg-[#e8a020]/10 text-sm text-[#e8a020] font-semibold">
                <Target className="h-3.5 w-3.5 fill-[#e8a020]" />
                92% Win Rate This Month
              </div>
            </motion.div>

            <motion.h1 {...fadeUp(0.1)} className="font-bold leading-tight mb-6"
              style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: "clamp(3rem, 8vw, 6rem)", letterSpacing: "0.02em" }}>
              Predict Smarter, <span style={{ color: "#e8a020" }}>Win Bigger</span>
            </motion.h1>

            <motion.p {...fadeUp(0.2)} className="text-lg text-white/70 max-w-xl mb-10 leading-relaxed">
              AI-powered match analysis combined with expert insights. Access today's best predictions,
              live games, and exclusive VIP betting slips.
            </motion.p>

            <motion.div {...fadeUp(0.3)} className="flex flex-col sm:flex-row gap-4">
              <Button asChild size="lg"
                style={{ background: "#e8a020", color: "#000", fontWeight: 700, fontSize: "1rem", padding: "0 2rem", height: "52px" }}
                className="hover:opacity-90 transition-opacity rounded-lg">
                <Link to="/register">Start Winning Today <ChevronRight className="h-5 w-5 ml-1" /></Link>
              </Button>
              <Button asChild size="lg" variant="outline"
                style={{ borderColor: "#e8a020", color: "#e8a020", fontWeight: 700, fontSize: "1rem", height: "52px", background: "transparent" }}
                className="hover:bg-[#e8a020]/10 transition-colors rounded-lg">
                <Link to="/login">View Free Tips</Link>
              </Button>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── Features ────────────────────────────────────────────── */}
      <section className="py-24 px-4 bg-[#0d1117]">
        <div className="container mx-auto">
          <motion.div {...fadeUp(0)} className="text-center mb-16">
            <p className="text-[#e8a020] font-bold text-sm uppercase tracking-widest mb-3">Why Choose Us</p>
            <h2 className="font-bold mb-4"
              style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: "clamp(2rem, 5vw, 3.5rem)", letterSpacing: "0.02em" }}>
              Everything You Need to <span style={{ color: "#e8a020" }}>Win</span>
            </h2>
            <p className="text-white/60 max-w-lg mx-auto">
              Professional-grade predictions backed by AI analytics and years of experience
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <motion.div key={i} {...fadeUp(i * 0.12)}
                className="relative rounded-xl p-6 border border-white/8 group hover:border-[#e8a020]/30 transition-colors duration-300 overflow-hidden"
                style={{ background: "linear-gradient(135deg,#161b24,#111620)" }}>
                <div className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-10 group-hover:opacity-20 transition-opacity"
                  style={{ background: f.color, filter: "blur(40px)", transform: "translate(30%,-30%)" }} />
                <div className="h-12 w-12 rounded-lg flex items-center justify-center mb-5"
                  style={{ background: `${f.color}20` }}>
                  <f.icon className="h-6 w-6" style={{ color: f.color }} />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">{f.title}</h3>
                <p className="text-white/55 text-sm leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How It Works ────────────────────────────────────────── */}
      <section className="py-24 px-4" style={{ background: "#0a0f16" }}>
        <div className="container mx-auto">
          <motion.div {...fadeUp(0)} className="text-center mb-16">
            <p className="text-[#e8a020] font-bold text-sm uppercase tracking-widest mb-3">Simple Process</p>
            <h2 className="font-bold"
              style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: "clamp(2rem, 5vw, 3.5rem)", letterSpacing: "0.02em" }}>
              How It <span style={{ color: "#e8a020" }}>Works</span>
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              {steps.map((s, i) => (
                <motion.div key={i} {...fadeUp(i * 0.1)} className="flex items-start gap-5">
                  <div className="h-12 w-12 rounded-lg flex items-center justify-center font-bold text-sm shrink-0"
                    style={{
                      background: i === 1 ? "#e8a020" : "#1a2030",
                      color: i === 1 ? "#000" : "#e8a020",
                      fontFamily: "'Bebas Neue', sans-serif",
                      fontSize: "1.1rem",
                      letterSpacing: "0.05em",
                    }}>
                    {s.n}
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-base mb-1">{s.title}</h3>
                    <p className="text-white/55 text-sm leading-relaxed">{s.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            <motion.div {...fadeIn(0.3)} className="relative">
              <div className="rounded-2xl overflow-hidden border border-white/10" style={{ background: "#111822" }}>
                <div className="p-4 border-b border-white/8 flex items-center gap-3">
                  <div className="flex gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-red-500/70" />
                    <div className="w-3 h-3 rounded-full bg-yellow-500/70" />
                    <div className="w-3 h-3 rounded-full bg-green-500/70" />
                  </div>
                  <span className="text-white/40 text-xs">BetCharle Dashboard</span>
                </div>
                <div className="p-5">
                  <div className="flex items-end gap-2 h-32 mb-4">
                    {[55, 70, 45, 85, 60, 90, 75, 95, 65, 88].map((h, i) => (
                      <div key={i} className="flex-1 rounded-t-sm transition-all"
                        style={{
                          height: `${h}%`,
                          background: i === 9 ? "#e8a020" : i % 3 === 0 ? "#22c55e60" : "#1e3a2f",
                        }} />
                    ))}
                  </div>
                  <div className="flex items-center gap-3 rounded-xl p-3 border border-white/8" style={{ background: "#0d1520" }}>
                    <div className="h-9 w-9 rounded-full flex items-center justify-center shrink-0" style={{ background: "#22c55e20" }}>
                      <CheckCircle2 className="h-4 w-4 text-green-400" />
                    </div>
                    <div>
                      <p className="text-xs text-white/50">Today's Win Rate</p>
                      <p className="text-lg font-bold text-green-400">94.2%</p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="absolute -inset-4 rounded-3xl opacity-20 -z-10"
                style={{ background: "radial-gradient(circle,#e8a020,transparent 70%)", filter: "blur(30px)" }} />
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── Live Coverage ────────────────────────────────────────── */}
      <section className="py-24 px-4 bg-[#0d1117]">
        <div className="container mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <motion.div {...fadeIn(0)} className="relative rounded-2xl overflow-hidden aspect-[4/3]">
              <img src="https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&q=80"
                alt="Football" className="w-full h-full object-cover" style={{ filter: "brightness(0.75)" }} />
              <div className="absolute inset-0 bg-gradient-to-tr from-[#0d1117]/60 to-transparent" />
            </motion.div>

            <motion.div {...fadeUp(0.1)}>
              <p className="text-[#e8a020] font-bold text-sm uppercase tracking-widest mb-3">Live Coverage</p>
              <h2 className="font-bold mb-5"
                style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: "clamp(2rem, 4vw, 3rem)", letterSpacing: "0.02em", lineHeight: 1.1 }}>
                Never Miss a <span style={{ color: "#e8a020" }}>Live Game</span>
              </h2>
              <p className="text-white/60 mb-8 leading-relaxed">
                Track every match in real-time with live scores, in-play odds updates, and instant
                predictions. Our platform covers leagues worldwide.
              </p>
              <ul className="space-y-4">
                {liveCoverage.map((item, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-[#e8a020] shrink-0" />
                    <span className="text-white/80 text-sm">{item}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── VIP Section ──────────────────────────────────────────── */}
      <section className="py-24 px-4" style={{ background: "#0a0f16" }}>
        <div className="container mx-auto">
          <div className="rounded-2xl p-8 md:p-12 border border-[#e8a020]/20 relative overflow-hidden"
            style={{ background: "linear-gradient(135deg,#111822,#0d1420)" }}>
            <div className="absolute top-0 right-0 w-80 h-80 rounded-full opacity-10"
              style={{ background: "#e8a020", filter: "blur(80px)", transform: "translate(30%,-30%)" }} />

            <div className="grid md:grid-cols-2 gap-10 items-center relative z-10">
              <div>
                <div className="inline-flex items-center gap-2 mb-5 px-3 py-1.5 rounded-full border border-[#e8a020]/40 bg-[#e8a020]/10 text-sm text-[#e8a020] font-semibold">
                  <Crown className="h-3.5 w-3.5" />
                  VIP Membership
                </div>
                <h2 className="font-bold mb-5"
                  style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: "clamp(2.2rem, 4vw, 3.2rem)", letterSpacing: "0.02em", lineHeight: 1.1 }}>
                  Go <span style={{ color: "#e8a020" }}>VIP</span> for<br />Exclusive Access
                </h2>
                <p className="text-white/60 mb-8 leading-relaxed">
                  Unlock VIP-only predictions, premium betting slips with booking codes,
                  and priority access to our highest-confidence tips.
                </p>
                <div className="grid grid-cols-2 gap-3 mb-8">
                  {vipPerks.map((p, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#e8a020] shrink-0" />
                      <span className="text-white/75 text-sm">{p}</span>
                    </div>
                  ))}
                </div>
                <Button asChild size="lg"
                  style={{ background: "#e8a020", color: "#000", fontWeight: 700, fontSize: "1rem", height: "52px", padding: "0 2rem" }}
                  className="hover:opacity-90 transition-opacity rounded-lg">
                  <Link to="/register">Upgrade to VIP <ChevronRight className="h-5 w-5 ml-1" /></Link>
                </Button>
              </div>

              <div className="flex justify-center">
                <div className="relative">
                  <div className="absolute inset-0 rounded-full opacity-40"
                    style={{ background: "radial-gradient(circle,#e8a020,transparent 70%)", filter: "blur(30px)" }} />
                  <Crown className="w-48 h-48 text-[#e8a020] relative z-10" strokeWidth={1} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────────────────── */}
      <footer className="border-t border-white/8 py-8 px-4 bg-[#0d1117]">
        <div className="container mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-[#e8a020]" />
            <span className="font-bold"
              style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.08em", color: "#e8a020" }}>
              BetCharle
            </span>
          </div>
          <p className="text-sm text-white/40">© 2026 BetCharle. For entertainment purposes only. Bet responsibly.</p>
          <div className="flex items-center gap-5 text-sm text-white/40">
            <Link to="/login" className="hover:text-white/70 transition-colors">Sign In</Link>
            <Link to="/register" className="hover:text-white/70 transition-colors">Register</Link>
          </div>
        </div>
      </footer>

      <style>{`@import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&display=swap');`}</style>
    </div>
  );
}