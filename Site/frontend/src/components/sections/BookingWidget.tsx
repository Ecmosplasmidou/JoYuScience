import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import {
  DEFAULT_SERVICE_RULES,
  MONTH_NAMES_FR,
  WEEKDAY_SHORT_FR,
  addDaysToKey,
  getAvailableSlotsForDay,
  parseDateKey,
  toDateKey,
  useCalendarAvailability,
  type WeekdayIndex,
} from "../../lib/calendarEngine";

interface BookingWidgetProps {
  variant?: "green" | "plum";
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  ctaLabel?: string;
  showTimeSlots?: boolean;
}

function getMondayKey(fromDate: Date): string {
  const d = new Date(
    fromDate.getFullYear(),
    fromDate.getMonth(),
    fromDate.getDate(),
    12,
    0,
    0
  );
  const diff = (d.getDay() + 6) % 7; // Lundi = 0
  d.setDate(d.getDate() - diff);
  return toDateKey(d);
}

export function BookingWidget({
  variant = "green",
  title = "Réservez votre expérience",
  subtitle,
  eyebrow,
  ctaLabel = "Réserver →",
  showTimeSlots = true,
}: BookingWidgetProps) {
  const { user } = useAuth();
  const { settings, busyIntervals } = useCalendarAvailability();

  const todayKey = useMemo(() => toDateKey(new Date()), []);
  const [weekStartKey, setWeekStartKey] = useState<string>(() =>
    getMondayKey(new Date())
  );
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);
  const [selectedTime, setSelectedTime] = useState<string>("");

  const rule = settings.serviceRules?.coaching || DEFAULT_SERVICE_RULES.coaching;

  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const dateKey = addDaysToKey(weekStartKey, i);
      const dt = parseDateKey(dateKey);
      const slots = getAvailableSlotsForDay(
        dateKey,
        rule,
        settings,
        busyIntervals,
        todayKey
      );
      return {
        dateKey,
        dayNum: dt.getDate(),
        label: WEEKDAY_SHORT_FR[dt.getDay() as WeekdayIndex],
        slots,
        available: slots.length > 0,
      };
    });
  }, [weekStartKey, rule, settings, busyIntervals, todayKey]);

  // Sélectionner automatiquement le premier jour disponible à partir d'aujourd'hui
  useEffect(() => {
    const currentInWeek = weekDays.find(
      (d) => d.dateKey === selectedDateKey && d.available
    );
    if (currentInWeek) {
      if (
        !selectedTime ||
        !currentInWeek.slots.some((s) => s.clientStartTime === selectedTime)
      ) {
        setSelectedTime(currentInWeek.slots[0]?.clientStartTime || "");
      }
      return;
    }

    const firstAvailInWeek = weekDays.find((d) => d.available);
    if (firstAvailInWeek) {
      setSelectedDateKey(firstAvailInWeek.dateKey);
      setSelectedTime(firstAvailInWeek.slots[0]?.clientStartTime || "");
    } else {
      setSelectedTime("");
    }
  }, [weekDays, selectedDateKey, selectedTime]);

  // Si la semaine courante entière n'a plus aucune dispo (ex: vendredi soir), avancer d'une semaine au premier montage
  const [autoAdvanced, setAutoAdvanced] = useState(false);
  useEffect(() => {
    if (autoAdvanced) return;
    if (weekDays.every((d) => !d.available)) {
      setAutoAdvanced(true);
      setWeekStartKey((prev) => addDaysToKey(prev, 7));
    } else {
      setAutoAdvanced(true);
    }
  }, [weekDays, autoAdvanced]);

  const activeDay = weekDays.find((d) => d.dateKey === selectedDateKey);
  const previewSlots = (activeDay?.slots || []).slice(0, 3);

  const headerDate = parseDateKey(addDaysToKey(weekStartKey, 3));
  const monthYearLabel = `${
    MONTH_NAMES_FR[headerDate.getMonth()]
  } ${headerDate.getFullYear()}`;

  const canGoPrevWeek = weekStartKey > getMondayKey(new Date());

  const params = new URLSearchParams();
  if (selectedDateKey) params.set("date", selectedDateKey);
  if (selectedTime) params.set("time", selectedTime);
  const targetUrl = `/reservation${
    params.toString() ? `?${params.toString()}` : ""
  }`;
  const destination = user
    ? targetUrl
    : `/connexion?redirect=${encodeURIComponent(targetUrl)}`;

  const bgGradient =
    variant === "plum"
      ? "from-[#463256] to-[#332340] shadow-[0_14px_38px_rgba(70,50,86,0.2)]"
      : "from-[#124837] to-[#0b3326] shadow-[0_14px_38px_rgba(18,72,55,0.18)]";

  return (
    <div
      className={`bg-gradient-to-br ${bgGradient} border border-[#bfa36f]/60 rounded-[26px] p-6 md:px-10 md:py-8 text-white grid grid-cols-1 lg:grid-cols-[1.25fr_1.2fr_auto_auto] items-center gap-6`}
    >
      <div className="text-center sm:text-left">
        {eyebrow && (
          <span className="block text-xs uppercase tracking-[0.16em] text-[#ead9b5] font-semibold mb-1.5">
            {eyebrow}
          </span>
        )}
        <h3 className="font-heading text-2xl font-medium text-white">
          {title}
        </h3>
        {subtitle && (
          <p className="text-sm sm:text-[15px] text-white/85 mt-1.5 max-w-[320px] mx-auto sm:mx-0 leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>

      {/* Calendrier interactif semaine réelle */}
      <div className="text-center">
        <div className="flex items-center justify-between max-w-[240px] mx-auto mb-2.5 text-sm font-semibold">
          <button
            type="button"
            disabled={!canGoPrevWeek}
            onClick={() => setWeekStartKey((prev) => addDaysToKey(prev, -7))}
            aria-label="Semaine précédente"
            className="p-1 rounded-full opacity-80 hover:opacity-100 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <strong>{monthYearLabel}</strong>
          <button
            type="button"
            onClick={() => setWeekStartKey((prev) => addDaysToKey(prev, 7))}
            aria-label="Semaine suivante"
            className="p-1 rounded-full opacity-80 hover:opacity-100 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-xs">
          {weekDays.map((d) => {
            const active = selectedDateKey === d.dateKey && d.available;
            return (
              <button
                key={d.dateKey}
                type="button"
                disabled={!d.available}
                onClick={() => {
                  setSelectedDateKey(d.dateKey);
                  setSelectedTime(d.slots[0]?.clientStartTime || "");
                }}
                className={`flex flex-col items-center gap-1 p-1 ${
                  d.available
                    ? "cursor-pointer"
                    : "opacity-35 cursor-not-allowed"
                }`}
              >
                <span className="text-white/80 text-[11px] font-semibold">
                  {d.label}
                </span>
                <b
                  className={`w-7 h-7 rounded-full inline-flex items-center justify-center font-bold transition-colors ${
                    active
                      ? "bg-[#e5cf9e] text-[#141f1b]"
                      : d.available
                      ? "text-white hover:bg-white/15"
                      : "text-white/60 line-through"
                  }`}
                >
                  {d.dayNum}
                </b>
              </button>
            );
          })}
        </div>
      </div>

      {/* Créneaux horaires disponibles en direct */}
      {showTimeSlots && (
        <div className="flex flex-row flex-wrap lg:flex-col justify-center gap-2 min-w-[96px]">
          {previewSlots.length > 0 ? (
            previewSlots.map((slot) => (
              <button
                key={slot.clientStartTime}
                type="button"
                onClick={() => setSelectedTime(slot.clientStartTime)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                  selectedTime === slot.clientStartTime
                    ? "bg-[#e5cf9e] border-[#e5cf9e] text-[#141f1b]"
                    : "border-white/35 text-white hover:bg-white/15"
                }`}
              >
                {slot.clientStartTime}
              </button>
            ))
          ) : (
            <span className="text-xs text-white/75 italic px-2">
              Choisir un jour ouvert
            </span>
          )}
        </div>
      )}

      <div className="text-center lg:text-right">
        <Link
          to={destination}
          className="w-full sm:w-auto inline-flex items-center justify-center bg-[#ead9b5] hover:bg-white text-[#18221e] font-semibold text-[15px] px-7 py-3.5 rounded-full transition-colors"
        >
          {ctaLabel}
        </Link>
      </div>
    </div>
  );
}
