import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  MONTH_NAMES_FR,
  checkRangeOrSlotConflict,
  getAvailableSlotsForDay,
  getDayAvailability,
  isMultiDayRangeAvailable,
  parseDateKey,
  toDateKey,
  type BusyInterval,
  type CalendarSettingsDoc,
  type ServiceDurationRule,
} from "../../lib/calendarEngine";

interface InteractiveCalendarProps {
  mode: "slot" | "fixed-range" | "flexible-range" | "single-date";
  variant?: "green" | "plum" | "emerald";
  settings: CalendarSettingsDoc;
  busyIntervals: BusyInterval[];
  serviceRule: ServiceDurationRule;
  selectedDate?: string | null;
  selectedStartDate?: string | null;
  selectedEndDate?: string | null;
  fixedDaysCount?: number;
  requireFullDay?: boolean;
  onSelectDate?: (dateKey: string) => void;
  onSelectRange?: (startDate: string, endDate: string) => void;
}

const WEEKDAY_HEADERS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

function buildMonthCells(year: number, month: number): Array<string | null> {
  const firstDay = new Date(year, month, 1, 12, 0, 0);
  // Convertir Dimanche (0) -> index 6, Lundi (1) -> index 0
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: Array<string | null> = [];
  for (let i = 0; i < startOffset; i++) {
    cells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(toDateKey(new Date(year, month, d, 12, 0, 0)));
  }
  return cells;
}

export function InteractiveCalendar({
  mode,
  variant = "green",
  settings,
  busyIntervals,
  serviceRule,
  selectedDate,
  selectedStartDate,
  selectedEndDate,
  fixedDaysCount = 7,
  requireFullDay = false,
  onSelectDate,
  onSelectRange,
}: InteractiveCalendarProps) {
  const resolvedStartDate = selectedStartDate ?? selectedDate ?? null;

  const todayKey = useMemo(() => toDateKey(new Date()), []);
  const initialDate = resolvedStartDate
    ? parseDateKey(resolvedStartDate)
    : new Date();

  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  const cells = useMemo(
    () => buildMonthCells(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const emitSelection = (start: string, end: string) => {
    if (typeof onSelectRange === "function") {
      onSelectRange(start, end);
    }
    if (typeof onSelectDate === "function") {
      onSelectDate(start);
    }
  };

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const dayStates = useMemo(() => {
    const map = new Map<
      string,
      {
        selectable: boolean;
        isOpenedExceptionally: boolean;
        hasPartialBusy: boolean;
        reason?: string;
        endDateIfClicked: string;
      }
    >();

    for (const key of cells) {
      if (!key) continue;
      const dayAvail = getDayAvailability(key, settings, busyIntervals, todayKey);

      if (mode === "slot" || mode === "single-date") {
        const slots = getAvailableSlotsForDay(
          key,
          serviceRule,
          settings,
          busyIntervals,
          todayKey
        );
        map.set(key, {
          selectable: slots.length > 0,
          isOpenedExceptionally: dayAvail.isOpenedExceptionally,
          hasPartialBusy: dayAvail.blockedRanges.length > 0,
          reason:
            slots.length === 0
              ? dayAvail.reasonClosed || "Complet"
              : undefined,
          endDateIfClicked: key,
        });
      } else if (mode === "fixed-range") {
        const check = isMultiDayRangeAvailable(
          key,
          fixedDaysCount,
          serviceRule.allowSpanClosedDays !== false,
          settings,
          busyIntervals,
          todayKey
        );
        map.set(key, {
          selectable: check.available,
          isOpenedExceptionally: dayAvail.isOpenedExceptionally,
          hasPartialBusy: dayAvail.blockedRanges.length > 0,
          reason: check.conflictReason,
          endDateIfClicked: check.endDateKey,
        });
      } else {
        // Mode "flexible-range" (Devis Entreprise)
        // Si le format exige une journée entière ou plusieurs jours, aucun créneau ne doit déjà être occupé ce jour-là
        const hasPartialConflict = dayAvail.blockedRanges.length > 0;
        const hasCapacity = requireFullDay
          ? dayAvail.isOpen && !dayAvail.isBlockedAllDay && !hasPartialConflict
          : dayAvail.isOpen &&
            !dayAvail.isBlockedAllDay &&
            getAvailableSlotsForDay(
              key,
              {
                key: "b2b-probe",
                label: "Devis",
                mode: "slot",
                clientDurationMinutes: 120,
                prepBeforeMinutes: 0,
                bufferAfterMinutes: 0,
              },
              settings,
              busyIntervals,
              todayKey
            ).length > 0;

        map.set(key, {
          selectable: hasCapacity,
          isOpenedExceptionally: dayAvail.isOpenedExceptionally,
          hasPartialBusy: hasPartialConflict,
          reason: !hasCapacity
            ? dayAvail.reasonClosed ||
              (hasPartialConflict ? "Déjà partiellement réservé" : "Indisponible")
            : undefined,
          endDateIfClicked: key,
        });
      }
    }

    return map;
  }, [
    cells,
    mode,
    settings,
    busyIntervals,
    serviceRule,
    todayKey,
    fixedDaysCount,
    requireFullDay,
  ]);

  const handleDayClick = (dateKey: string) => {
    const st = dayStates.get(dateKey);
    if (!st || !st.selectable) return;

    if (mode === "slot" || mode === "single-date") {
      emitSelection(dateKey, dateKey);
      return;
    }

    if (mode === "fixed-range") {
      emitSelection(dateKey, st.endDateIfClicked);
      return;
    }

    // Mode "flexible-range" (Devis B2B : clic 1 = début, clic 2 >= début = plage de jours consécutifs si aucun jour bloqué entre les deux)
    if (
      !resolvedStartDate ||
      (resolvedStartDate &&
        selectedEndDate &&
        resolvedStartDate !== selectedEndDate) ||
      dateKey < resolvedStartDate
    ) {
      emitSelection(dateKey, dateKey);
      return;
    }

    if (dateKey === resolvedStartDate) {
      emitSelection(dateKey, dateKey);
      return;
    }

    // Vérifier strictement qu'aucun jour entre resolvedStartDate et dateKey n'a de réservation (journée entière, multi-jours OU créneau partiel)
    const rangeConflict = checkRangeOrSlotConflict(
      {
        startDate: resolvedStartDate,
        endDate: dateKey,
        allDay: true,
      },
      settings,
      busyIntervals,
      todayKey
    );

    if (rangeConflict.hasConflict) {
      emitSelection(dateKey, dateKey);
    } else {
      emitSelection(resolvedStartDate, dateKey);
    }
  };

  const isPlum = variant === "plum";
  const activeBg = isPlum ? "bg-[#463256]" : "bg-[#124837]";
  const rangeBg = isPlum
    ? "bg-[#f6f2f9] text-[#463256] border-[#463256]/35"
    : "bg-[#f5ebd6] text-[#124837] border-[#bfa36f]";

  const effectiveEnd = selectedEndDate || resolvedStartDate;

  return (
    <div className="bg-white border border-[#dfd9ca] rounded-2xl p-4 sm:p-5 shadow-xs">
      {/* Navigation Mois */}
      <div className="flex items-center justify-between gap-2 pb-3.5 mb-3 border-b border-[#dfd9ca]">
        <button
          type="button"
          onClick={goPrevMonth}
          aria-label="Mois précédent"
          className="w-8.5 h-8.5 rounded-full border border-[#dfd9ca] bg-[#fbf9f4] hover:border-[#b89961] inline-flex items-center justify-center text-[#141f1b] cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <strong
          className={`font-heading text-base sm:text-lg font-bold ${
            isPlum ? "text-[#452e57]" : "text-[#0f4a38]"
          }`}
        >
          {MONTH_NAMES_FR[viewMonth]} {viewYear}
        </strong>

        <button
          type="button"
          onClick={goNextMonth}
          aria-label="Mois suivant"
          className="w-8.5 h-8.5 rounded-full border border-[#dfd9ca] bg-[#fbf9f4] hover:border-[#b89961] inline-flex items-center justify-center text-[#141f1b] cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Jours de la semaine */}
      <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
        {WEEKDAY_HEADERS.map((wd) => (
          <span
            key={wd}
            className="text-[11px] font-bold uppercase tracking-wider text-[#52605b] py-1"
          >
            {wd}
          </span>
        ))}
      </div>

      {/* Grille des jours */}
      <div className="grid grid-cols-7 gap-1">
        {cells.map((dateKey, idx) => {
          if (!dateKey) {
            return <div key={`empty-${idx}`} className="h-10" />;
          }

          const dayNum = Number(dateKey.slice(8, 10));
          const st = dayStates.get(dateKey);
          const selectable = Boolean(st?.selectable);
          const isStart = resolvedStartDate === dateKey;
          const isEnd = effectiveEnd === dateKey;
          const isInRange =
            Boolean(resolvedStartDate && effectiveEnd) &&
            dateKey >= resolvedStartDate! &&
            dateKey <= effectiveEnd!;
          const isToday = dateKey === todayKey;

          return (
            <button
              key={dateKey}
              type="button"
              disabled={!selectable}
              title={
                selectable
                  ? st?.isOpenedExceptionally
                    ? "Ouverture exceptionnelle"
                    : "Disponible"
                  : st?.reason || "Indisponible"
              }
              onClick={() => handleDayClick(dateKey)}
              className={`relative h-11 rounded-xl text-sm font-semibold transition-all flex items-center justify-center border ${
                isStart || isEnd
                  ? `${activeBg} text-white border-transparent shadow-xs cursor-pointer`
                  : isInRange
                  ? `${rangeBg} cursor-pointer`
                  : selectable
                  ? "bg-[#faf8f3] hover:bg-[#efe9dc] text-[#18221e] border-transparent hover:border-[#bfa36f] cursor-pointer"
                  : "bg-gray-100/70 text-[#9aa39f] border-transparent line-through cursor-not-allowed opacity-55"
              }`}
            >
              <span>{dayNum}</span>
              {isToday && !isStart && !isEnd && (
                <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#96763f]" />
              )}
              {st?.isOpenedExceptionally && selectable && !isStart && !isEnd && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#96763f] absolute top-1.5 right-1.5" />
              )}
            </button>
          );
        })}
      </div>

      {/* Légende claire */}
      <div className="mt-3.5 pt-3 border-t border-[#dfd9ca]/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#52605b]">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#fbf9f4] border border-[#b89961]" />
            Disponible
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                isPlum ? "bg-[#452e57]" : "bg-[#0f4a38]"
              }`}
            />
            Sélectionné
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-gray-200" />
            Indisponible / Réservé
          </span>
        </div>

        {mode === "flexible-range" && (
          <span className="text-[#452e57] font-semibold">
            Astuce : cliquez 2 dates pour plusieurs jours consécutifs
          </span>
        )}
      </div>
    </div>
  );
}