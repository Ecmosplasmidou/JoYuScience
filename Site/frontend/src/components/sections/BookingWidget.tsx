import { useState } from "react";
import { Link } from "react-router-dom";
import { Calendar } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

interface BookingWidgetProps {
  variant?: "green" | "plum";
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  ctaLabel?: string;
  showTimeSlots?: boolean;
}

const DAYS = [
  { label: "Lun", num: 12 },
  { label: "Mar", num: 13 },
  { label: "Mer", num: 14 },
  { label: "Jeu", num: 15 },
  { label: "Ven", num: 16 },
  { label: "Sam", num: 17 },
  { label: "Dim", num: 18 },
];

const SLOTS = ["09:00", "11:00", "14:00"];

export function BookingWidget({
  variant = "green",
  title = "Réservez votre expérience",
  subtitle,
  eyebrow,
  ctaLabel = "Réserver →",
  showTimeSlots = true,
}: BookingWidgetProps) {
  const [selectedDay, setSelectedDay] = useState(15);
  const [selectedSlot, setSelectedSlot] = useState("11:00");
  const { user } = useAuth();

  const targetUrl = `/reservation?day=${selectedDay}&slot=${selectedSlot}`;
  const destination = user
    ? targetUrl
    : `/connexion?redirect=${encodeURIComponent(targetUrl)}`;

  const bgGradient =
    variant === "plum"
      ? "from-[#452e57] to-[#2d1c3b] shadow-[0_18px_44px_rgba(69,46,87,0.28)]"
      : "from-[#0f4a38] to-[#0a3528] shadow-[0_18px_44px_rgba(15,74,56,0.24)]";

  return (
    <div
      className={`bg-gradient-to-br ${bgGradient} border-2 border-[#b89961] rounded-[26px] p-6 md:px-9 md:py-7 text-white grid grid-cols-1 lg:grid-cols-[1.25fr_1.15fr_auto_auto] items-center gap-6`}
    >
      <div className="flex flex-col sm:flex-row items-center text-center sm:text-left gap-4">
        <span className="w-13 h-13 rounded-2xl bg-[#e5cf9e]/20 border border-[#b89961] text-[#e5cf9e] inline-flex items-center justify-center shrink-0">
          <Calendar className="w-6 h-6" />
        </span>
        <div>
          {eyebrow && (
            <span className="block text-xs uppercase tracking-[0.14em] text-[#e5cf9e] font-bold mb-1">
              {eyebrow}
            </span>
          )}
          <h3 className="font-heading text-xl md:text-2xl font-semibold text-white">{title}</h3>
          {subtitle && (
            <p className="text-xs md:text-sm text-white/90 mt-1 max-w-[290px]">{subtitle}</p>
          )}
        </div>
      </div>

      {/* Calendrier interactif semaine */}
      <div className="text-center">
        <div className="flex items-center justify-between max-w-[230px] mx-auto mb-2.5 text-sm font-semibold">
          <span className="cursor-pointer opacity-75 hover:opacity-100">&lsaquo;</span>
          <strong>Avril 2027</strong>
          <span className="cursor-pointer opacity-75 hover:opacity-100">&rsaquo;</span>
        </div>
        <div className="grid grid-cols-7 gap-1 text-xs">
          {DAYS.map((d) => {
            const active = selectedDay === d.num;
            return (
              <button
                key={d.num}
                type="button"
                onClick={() => setSelectedDay(d.num)}
                className="flex flex-col items-center gap-1 p-1 cursor-pointer"
              >
                <span className="text-white/80 text-[11px] font-semibold">{d.label}</span>
                <b
                  className={`w-7 h-7 rounded-full inline-flex items-center justify-center font-bold transition-colors ${
                    active ? "bg-[#e5cf9e] text-[#141f1b]" : "text-white hover:bg-white/15"
                  }`}
                >
                  {d.num}
                </b>
              </button>
            );
          })}
        </div>
      </div>

      {/* Créneaux horaires */}
      {showTimeSlots && (
        <div className="flex flex-row lg:flex-col justify-center gap-2">
          {SLOTS.map((slot) => (
            <button
              key={slot}
              type="button"
              onClick={() => setSelectedSlot(slot)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                selectedSlot === slot
                  ? "bg-[#e5cf9e] border-[#e5cf9e] text-[#141f1b]"
                  : "border-white/35 text-white hover:bg-white/15"
              }`}
            >
              {slot}
            </button>
          ))}
        </div>
      )}

      <div className="text-center lg:text-right">
        <Link
          to={destination}
          className="w-full sm:w-auto inline-flex items-center justify-center bg-[#e5cf9e] hover:bg-white text-[#141f1b] font-bold text-sm px-7 py-3.5 rounded-full shadow-lg transition-all"
        >
          {ctaLabel}
        </Link>
      </div>
    </div>
  );
}