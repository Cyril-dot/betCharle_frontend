import { useEffect, useState, useRef } from "react";
import { X, Send, Wifi } from "lucide-react";
import { motion } from "framer-motion";

// ─── Types ────────────────────────────────────────────────────────
type PopupType = "telegram" | "data";

// ─── Popup content ────────────────────────────────────────────────
const POPUPS: Record<PopupType, {
  icon: React.ReactNode;
  badge: string;
  accentColor: string;
  title: string;
  subtitle: string;
  body: string;
  cta: string;
  ctaTextColor: string;
  href: string;
}> = {
  telegram: {
    icon: <Send className="h-8 w-8" style={{ color: "#e8a020" }} />,
    badge: "Official Channel",
    accentColor: "#e8a020",
    title: "Join Our Telegram!",
    subtitle: "Get tips before anyone else",
    body: "Join thousands of members on our official Telegram channel and receive free daily predictions, VIP previews, and live match alerts straight to your phone.",
    cta: "Join Now — It's Free",
    ctaTextColor: "#000",
    href: "https://t.me/accurate128",
  },
  data: {
    icon: <Wifi className="h-8 w-8" style={{ color: "#e8a020" }} />,
    badge: "Exclusive Deal 🔥",
    accentColor: "#e8a020",
    title: "Cheap Data Bundles!",
    subtitle: "All networks · Best prices",
    body: "Get affordable data bundles on all networks. 1GB for just GH₵5.50! MTN, Airtel, Telecel and more. Fast, reliable, and instant delivery.",
    cta: "Buy Data Now →",
    ctaTextColor: "#000",
    href: "https://datarack.store/",
  },
};

// ─── PromoPopup UI ────────────────────────────────────────────────
export function PromoPopup({ type, onClose }: { type: PopupType; onClose: () => void }) {
  const p = POPUPS[type];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.82)", backdropFilter: "blur(6px)" }}
      onClick={onClose}
    >
      <motion.div
        className="relative w-full max-w-sm rounded-2xl overflow-hidden"
        style={{
          background: "linear-gradient(135deg,#111822 0%,#0d1117 100%)",
          border: "1px solid rgba(232,160,32,0.25)",
          boxShadow: "0 0 80px 0 rgba(232,160,32,0.18)",
        }}
        initial={{ opacity: 0, scale: 0.85, y: 40 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Gold glow top-right */}
        <div
          className="absolute top-0 right-0 w-56 h-56 rounded-full pointer-events-none"
          style={{
            background: "#e8a020",
            filter: "blur(70px)",
            opacity: 0.15,
            transform: "translate(35%,-35%)",
          }}
        />

        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-20 h-8 w-8 rounded-full flex items-center justify-center"
          style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.1)" }}
        >
          <X className="h-4 w-4" style={{ color: "rgba(255,255,255,0.6)" }} />
        </button>

        <div className="p-6 pt-7 relative z-10 flex flex-col gap-4">

          {/* Icon + badge row */}
          <div className="flex items-center gap-3">
            <div
              className="h-14 w-14 rounded-xl flex items-center justify-center shrink-0"
              style={{
                background: "rgba(232,160,32,0.12)",
                border: "1.5px solid rgba(232,160,32,0.35)",
              }}
            >
              {p.icon}
            </div>
            <div>
              <span
                className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full"
                style={{
                  background: "rgba(232,160,32,0.15)",
                  color: "#e8a020",
                  border: "1px solid rgba(232,160,32,0.35)",
                }}
              >
                {p.badge}
              </span>
              <p className="text-xs mt-1" style={{ color: "rgba(255,255,255,0.45)" }}>
                {p.subtitle}
              </p>
            </div>
          </div>

          {/* Title */}
          <h2
            className="font-bold text-white"
            style={{
              fontFamily: "'Bebas Neue', sans-serif",
              fontSize: "2rem",
              letterSpacing: "0.04em",
              lineHeight: 1.1,
            }}
          >
            {p.title}
          </h2>

          {/* Divider */}
          <div style={{ height: "1px", background: "rgba(232,160,32,0.18)" }} />

          {/* Body */}
          <p className="text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.6)" }}>
            {p.body}
          </p>

          {/* CTA button */}
          <a
            href={p.href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="block w-full text-center font-bold text-sm py-3.5 rounded-xl transition-opacity hover:opacity-90 active:opacity-80"
            style={{
              background: "#e8a020",
              color: p.ctaTextColor,
              fontFamily: "'Bebas Neue', sans-serif",
              fontSize: "1rem",
              letterSpacing: "0.06em",
            }}
          >
            {p.cta}
          </a>

          <button
            onClick={onClose}
            className="text-xs text-center transition-colors"
            style={{ color: "rgba(255,255,255,0.25)" }}
          >
            Maybe later
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// ─── usePromoPopup ────────────────────────────────────────────────
// Flow:
//   mount → 1.5s → show telegram
//   user closes telegram → 2s pause → show data
//   user closes data → wait 30 min → show telegram again
//   ...repeats forever
export function usePromoPopup() {
  const [activePopup, setActivePopup] = useState<PopupType | null>(null);
  const sequenceRef  = useRef<PopupType[]>(["telegram", "data"]);
  const stepRef      = useRef(0);
  const timerRef     = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Show next popup in sequence
  const showNext = () => {
    const type = sequenceRef.current[stepRef.current % sequenceRef.current.length];
    stepRef.current += 1;
    setActivePopup(type);
  };

  // Called on mount — kicks off the first popup after 1.5s
  useEffect(() => {
    timerRef.current = setTimeout(showNext, 1500);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  // Close handler — decides what to do next based on which popup just closed
  const close = () => {
    const justClosed = sequenceRef.current[(stepRef.current - 1) % sequenceRef.current.length];
    setActivePopup(null);

    if (timerRef.current) clearTimeout(timerRef.current);

    if (justClosed === "telegram") {
      // Telegram closed → show data popup after 2s
      timerRef.current = setTimeout(showNext, 2000);
    } else {
      // Data closed (last in sequence) → restart after 30 min
      timerRef.current = setTimeout(() => {
        stepRef.current = 0; // reset so it starts from telegram again
        showNext();
      }, 30 * 60 * 1000);
    }
  };

  return { activePopup, close };
}