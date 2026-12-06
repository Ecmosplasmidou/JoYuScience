import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Ban,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Trash2,
  Unlock,
  X,
} from "lucide-react";
import {
  DEFAULT_SERVICE_RULES,
  DEFAULT_WEEKLY_SCHEDULE,
  MONTH_NAMES_FR,
  WEEKDAY_NAMES_FR,
  formatDateFrLong,
  formatDateFrShort,
  formatMinutesHuman,
  getDayAvailability,
  getHolidayName,
  saveCalendarSettings,
  toDateKey,
  useCalendarAvailability,
  type CalendarOverride,
  type DaySchedule,
  type ServiceDurationRule,
  type WeekdayIndex,
} from "../../lib/calendarEngine";

interface AdminCalendarManagerProps {
  bookings: Array<Record<string, any>>;
  isSuperAdmin?: boolean;
  onBookingDecision: (
    booking: Record<string, any>,
    decision: "accepted" | "rejected",
    customDates?: { startDateKey: string; endDateKey: string; allDay: boolean }
  ) => Promise<void>;
}

const WEEKDAY_ORDER: WeekdayIndex[] = [1, 2, 3, 4, 5, 6, 0];
const WEEKDAY_HEADERS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

function buildMonthGrid(year: number, month: number): Array<string | null> {
  const first = new Date(year, month, 1, 12, 0, 0);
  const offset = (first.getDay() + 6) % 7;
  const count = new Date(year, month + 1, 0).getDate();
  const cells: Array<string | null> = [];
  for (let i = 0; i < offset; i++) cells.push(null);
  for (let d = 1; d <= count; d++) {
    cells.push(toDateKey(new Date(year, month, d, 12, 0, 0)));
  }
  return cells;
}

export function AdminCalendarManager({
  bookings,
  isSuperAdmin = false,
  onBookingDecision,
}: AdminCalendarManagerProps) {
  const { settings, busyIntervals } = useCalendarAvailability();
  const todayKey = useMemo(() => toDateKey(new Date()), []);

  const [viewYear, setViewYear] = useState(() => new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState(() => new Date().getMonth());
  const [selectedDayKey, setSelectedDayKey] = useState<string>(todayKey);

  // États locaux éditables pour Horaires habituels & Règles de durées
  const [weeklyDraft, setWeeklyDraft] = useState<Record<WeekdayIndex, DaySchedule>>(
    () => ({ ...DEFAULT_WEEKLY_SCHEDULE, ...(settings.weeklySchedule || {}) })
  );
  const [includePrepInHours, setIncludePrepInHours] = useState<boolean>(
    settings.includePrepInsideWorkHours !== false
  );
  const [blockWholeDayOnBooking, setBlockWholeDayOnBooking] = useState<boolean>(
    settings.blockWholeDayOnBooking !== false
  );
  const [rulesDraft, setRulesDraft] = useState<Record<string, ServiceDurationRule>>(
    () => ({ ...DEFAULT_SERVICE_RULES, ...(settings.serviceRules || {}) })
  );

  // Formulaire ajout d'ouverture exceptionnelle ou de blocage (1 ou plusieurs jours)
  const [ovType, setOvType] = useState<"block" | "open">("block");
  const [ovStartDate, setOvStartDate] = useState(todayKey);
  const [ovEndDate, setOvEndDate] = useState(todayKey);
  const [ovAllDay, setOvAllDay] = useState(true);
  const [ovStartTime, setOvStartTime] = useState("09:00");
  const [ovEndTime, setOvEndTime] = useState("16:00");
  const [ovLabel, setOvLabel] = useState("");

  const [feedback, setFeedback] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setWeeklyDraft({
      ...DEFAULT_WEEKLY_SCHEDULE,
      ...(settings.weeklySchedule || {}),
    });
    setIncludePrepInHours(settings.includePrepInsideWorkHours !== false);
    setBlockWholeDayOnBooking(settings.blockWholeDayOnBooking !== false);
    setRulesDraft({
      ...DEFAULT_SERVICE_RULES,
      ...(settings.serviceRules || {}),
    });
  }, [settings]);

  const showToast = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 3500);
  };

  const monthCells = useMemo(
    () => buildMonthGrid(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const bookingsByDay = useMemo(() => {
    const map = new Map<string, Array<Record<string, any>>>();
    for (const b of bookings) {
      let start = String(b.dateKey || "");
      if (!start && b.dateISO) {
        const dt = new Date(String(b.dateISO));
        if (!Number.isNaN(dt.getTime())) start = toDateKey(dt);
      }
      if (!start) continue;
      const end = String(b.endDateKey || start);

      for (const cell of monthCells) {
        if (!cell) continue;
        if (cell >= start && cell <= end) {
          const arr = map.get(cell) || [];
          arr.push(b);
          map.set(cell, arr);
        }
      }
      if (selectedDayKey >= start && selectedDayKey <= end && !map.has(selectedDayKey)) {
        map.set(selectedDayKey, [b]);
      }
    }
    return map;
  }, [bookings, monthCells, selectedDayKey]);

  const selectedDayInfo = useMemo(
    () => getDayAvailability(selectedDayKey, settings, busyIntervals, todayKey),
    [selectedDayKey, settings, busyIntervals, todayKey]
  );

  const selectedDayOverrides = useMemo(
    () =>
      (settings.overrides || []).filter(
        (ov) => selectedDayKey >= ov.startDate && selectedDayKey <= ov.endDate
      ),
    [settings.overrides, selectedDayKey]
  );

  const selectedDayBookings = useMemo(() => {
    return bookings.filter((b) => {
      let start = String(b.dateKey || "");
      if (!start && b.dateISO) {
        const dt = new Date(String(b.dateISO));
        if (!Number.isNaN(dt.getTime())) start = toDateKey(dt);
      }
      if (!start) return false;
      const end = String(b.endDateKey || start);
      return selectedDayKey >= start && selectedDayKey <= end;
    });
  }, [bookings, selectedDayKey]);

  // Actions rapides en 1 clic sur la journée sélectionnée
  const handleQuickOpenDay = async (dateKey: string) => {
    setSaving(true);
    try {
      const nextOv: CalendarOverride = {
        id: `ov-${Date.now()}`,
        type: "open",
        startDate: dateKey,
        endDate: dateKey,
        allDay: false,
        startTime: "09:00",
        endTime: "16:00",
        label: "Ouverture exceptionnelle",
      };
      const cleaned = (settings.overrides || []).filter(
        (o) => !(o.startDate === dateKey && o.endDate === dateKey)
      );
      await saveCalendarSettings({ overrides: [...cleaned, nextOv] });
      showToast(`Journée du ${formatDateFrShort(dateKey)} ouverte exceptionnellement (09h00 – 16h00).`);
    } finally {
      setSaving(false);
    }
  };

  const handleQuickBlockDay = async (dateKey: string) => {
    setSaving(true);
    try {
      const nextOv: CalendarOverride = {
        id: `ov-${Date.now()}`,
        type: "block",
        startDate: dateKey,
        endDate: dateKey,
        allDay: true,
        label: "Journée bloquée par l’administrateur",
      };
      await saveCalendarSettings({
        overrides: [...(settings.overrides || []), nextOv],
      });
      showToast(`Journée du ${formatDateFrShort(dateKey)} bloquée dans l’agenda.`);
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveOverride = async (overrideId: string) => {
    setSaving(true);
    try {
      const next = (settings.overrides || []).filter((o) => o.id !== overrideId);
      await saveCalendarSettings({ overrides: next });
      showToast("Exception supprimée du calendrier.");
    } finally {
      setSaving(false);
    }
  };

  const handleAddOverrideForm = async (e: FormEvent) => {
    e.preventDefault();
    if (!ovStartDate) return;
    const end = ovEndDate && ovEndDate >= ovStartDate ? ovEndDate : ovStartDate;

    // Poka-Yoke : empêcher un créneau horaire inversé (heure fin <= heure début)
    if ((ovType === "open" || !ovAllDay) && ovEndTime <= ovStartTime) {
      showToast("L’heure de fin doit être postérieure à l’heure de début.");
      return;
    }

    setSaving(true);
    try {
      const newOv: CalendarOverride = {
        id: `ov-${Date.now()}`,
        type: ovType,
        startDate: ovStartDate,
        endDate: end,
        allDay: ovType === "open" ? false : ovAllDay,
        startTime: ovType === "open" || !ovAllDay ? ovStartTime : undefined,
        endTime: ovType === "open" || !ovAllDay ? ovEndTime : undefined,
        label:
          ovLabel.trim() ||
          (ovType === "open"
            ? "Ouverture exceptionnelle (Week-end / Férié)"
            : "Indisponibilité / Blocage"),
      };
      await saveCalendarSettings({
        overrides: [...(settings.overrides || []), newOv],
      });
      setOvLabel("");
      showToast(
        ovType === "open"
          ? "Ouverture exceptionnelle enregistrée dans le calendrier."
          : "Période bloquée avec succès dans le calendrier."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveWeeklySchedule = async () => {
    setSaving(true);
    try {
      await saveCalendarSettings({
        weeklySchedule: weeklyDraft,
        includePrepInsideWorkHours: includePrepInHours,
        ...(isSuperAdmin ? { blockWholeDayOnBooking } : {}),
      });
      showToast("Vos horaires habituels ont bien été mis à jour.");
    } finally {
      setSaving(false);
    }
  };

  const handleRuleChange = (
    ruleKey: string,
    field: "clientDurationMinutes" | "prepBeforeMinutes" | "bufferAfterMinutes" | "defaultDaysCount",
    rawValue: string
  ) => {
    const val = Math.max(0, parseInt(rawValue, 10) || 0);
    setRulesDraft((prev) => ({
      ...prev,
      [ruleKey]: {
        ...prev[ruleKey],
        [field]: field === "defaultDaysCount" ? Math.max(1, val) : val,
      },
    }));
  };

  const handleSaveServiceRules = async () => {
    setSaving(true);
    try {
      await saveCalendarSettings({ serviceRules: rulesDraft });
      showToast("Les durées clients et temps de pause/préparation ont été enregistrés.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {feedback && (
        <div className="p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-300 text-emerald-900 text-xs sm:text-sm font-semibold flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* 1. CALENDRIER VISUEL + GESTION EN 1 CLIC DU JOUR SÉLECTIONNÉ */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.95fr] gap-6 items-start">
        <div className="bg-white border border-[#dfd9ca] rounded-2xl p-5 sm:p-6 shadow-xs">
          <div className="flex items-center justify-between gap-2 pb-4 mb-4 border-b border-[#dfd9ca]">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#9e7d43]">
                Vue mensuelle interactive
              </span>
              <h2 className="font-heading text-xl font-bold text-[#0f4a38]">
                {MONTH_NAMES_FR[viewMonth]} {viewYear}
              </h2>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (viewMonth === 0) {
                    setViewYear((y) => y - 1);
                    setViewMonth(11);
                  } else {
                    setViewMonth((m) => m - 1);
                  }
                }}
                className="w-9 h-9 rounded-full border border-[#dfd9ca] bg-[#fbf9f4] hover:border-[#0f4a38] inline-flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setViewYear(now.getFullYear());
                  setViewMonth(now.getMonth());
                  setSelectedDayKey(todayKey);
                }}
                className="px-3 py-1.5 rounded-full border border-[#dfd9ca] bg-[#fbf9f4] text-xs font-bold text-[#0f4a38] cursor-pointer"
              >
                Aujourd’hui
              </button>
              <button
                type="button"
                onClick={() => {
                  if (viewMonth === 11) {
                    setViewYear((y) => y + 1);
                    setViewMonth(0);
                  } else {
                    setViewMonth((m) => m + 1);
                  }
                }}
                className="w-9 h-9 rounded-full border border-[#dfd9ca] bg-[#fbf9f4] hover:border-[#0f4a38] inline-flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center mb-2">
            {WEEKDAY_HEADERS.map((wd) => (
              <span
                key={wd}
                className="text-[11px] font-bold uppercase tracking-wider text-[#52605b]"
              >
                {wd}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {monthCells.map((dateKey, idx) => {
              if (!dateKey) return <div key={`empty-${idx}`} className="h-14" />;

              const dayNum = Number(dateKey.slice(8, 10));
              const info = getDayAvailability(dateKey, settings, busyIntervals, todayKey);
              const dayBookings = (bookingsByDay.get(dateKey) || []).filter(
                (b) => b.status !== "rejected"
              );
              const pendingCount = dayBookings.filter(
                (b) => b.status === "pending" || b.status === "quote_sent"
              ).length;
              const acceptedCount = dayBookings.length - pendingCount;
              const isSelected = selectedDayKey === dateKey;
              const holiday = getHolidayName(dateKey);

              return (
                <button
                  key={dateKey}
                  type="button"
                  onClick={() => {
                    setSelectedDayKey(dateKey);
                    setOvStartDate(dateKey);
                    setOvEndDate(dateKey);
                  }}
                  title={holiday || info.reasonClosed || "Ouvrir le détail du jour"}
                  className={`relative h-14 rounded-xl p-1.5 border text-left flex flex-col justify-between transition-all cursor-pointer ${
                    isSelected
                      ? "ring-2 ring-[#0f4a38] border-[#0f4a38] bg-[#f7f4ec]"
                      : info.isBlockedAllDay
                      ? "bg-red-50/80 border-red-200 text-red-900"
                      : info.isOpenedExceptionally
                      ? "bg-[#fbf6ea] border-[#b89961] text-[#0f4a38]"
                      : info.isOpen
                      ? "bg-[#fbf9f4] hover:bg-white border-[#dfd9ca] text-[#141f1b]"
                      : "bg-gray-100/75 border-transparent text-[#7d8783]"
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-xs font-bold">{dayNum}</span>
                    {info.isOpenedExceptionally && (
                      <span className="w-2 h-2 rounded-full bg-[#96763f]" />
                    )}
                    {info.isBlockedAllDay && (
                      <Ban className="w-3 h-3 text-red-600" />
                    )}
                  </div>

                  <div className="flex items-center gap-1 flex-wrap">
                    {acceptedCount > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full bg-[#0f4a38] text-white text-[9px] font-bold">
                        {acceptedCount} RDV
                      </span>
                    )}
                    {pendingCount > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full bg-amber-500 text-white text-[9px] font-bold">
                        {pendingCount} att.
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-4 pt-3 border-t border-[#dfd9ca] flex flex-wrap gap-3 text-[11px] text-[#52605b]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-[#fbf9f4] border border-[#dfd9ca]" />
              Ouvert
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-[#fbf6ea] border border-[#b89961]" />
              Week-end / Férié ouvert
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-red-100 border border-red-300" />
              Bloqué / Réservé journée
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-gray-200" />
              Fermé (week-end / férié)
            </span>
          </div>
        </div>

        {/* DÉTAIL DU JOUR SÉLECTIONNÉ & ACTIONS EN 1 CLIC */}
        <div className="bg-white border border-[#dfd9ca] rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
          <div className="border-b border-[#dfd9ca] pb-3.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#9e7d43]">
              Journée sélectionnée
            </span>
            <h3 className="font-heading text-xl font-bold text-[#0f4a38]">
              {formatDateFrLong(selectedDayKey)}
            </h3>
            {selectedDayInfo.holidayName && (
              <span className="inline-block mt-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#fbf6ea] text-[#9e7d43] border border-[#b89961]">
                Jour férié : {selectedDayInfo.holidayName}
              </span>
            )}
            <p className="text-xs text-[#52605b] mt-1">
              {selectedDayInfo.isOpen
                ? `Ouvert de ${String(
                    Math.floor(selectedDayInfo.openStartMinutes / 60)
                  ).padStart(2, "0")}h${String(
                    selectedDayInfo.openStartMinutes % 60
                  ).padStart(2, "0")} à ${String(
                    Math.floor(selectedDayInfo.openEndMinutes / 60)
                  ).padStart(2, "0")}h${String(
                    selectedDayInfo.openEndMinutes % 60
                  ).padStart(2, "0")}`
                : `Fermé (${selectedDayInfo.reasonClosed || "Hors horaires"})`}
            </p>
          </div>

          {/* Boutons rapides 1 clic */}
          <div className="flex flex-wrap gap-2">
            {!selectedDayInfo.isOpen && !selectedDayInfo.isPast && (
              <button
                type="button"
                disabled={saving}
                onClick={() => handleQuickOpenDay(selectedDayKey)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0f4a38] hover:bg-[#093124] text-white text-xs font-bold cursor-pointer"
              >
                <Unlock className="w-3.5 h-3.5 text-[#e5cf9e]" />
                Ouvrir exceptionnellement ce jour (9h–16h)
              </button>
            )}

            {selectedDayInfo.isOpen && (
              <button
                type="button"
                disabled={saving}
                onClick={() => handleQuickBlockDay(selectedDayKey)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-red-50 hover:bg-red-100 text-red-800 border border-red-200 text-xs font-bold cursor-pointer"
              >
                <Ban className="w-3.5 h-3.5" />
                Bloquer toute cette journée
              </button>
            )}
          </div>

          {/* Exceptions actives sur ce jour */}
          {selectedDayOverrides.length > 0 && (
            <div className="space-y-2">
              <span className="block text-xs font-bold text-[#141f1b]">
                Exceptions actives sur cette date :
              </span>
              {selectedDayOverrides.map((ov) => (
                <div
                  key={ov.id}
                  className="flex items-center justify-between gap-2 bg-[#fbf9f4] border border-[#dfd9ca] rounded-xl p-3 text-xs"
                >
                  <div>
                    <strong
                      className={
                        ov.type === "open" ? "text-[#0f4a38]" : "text-red-700"
                      }
                    >
                      {ov.type === "open" ? "Ouverture" : "Blocage"} :{" "}
                      {ov.label}
                    </strong>
                    <span className="block text-[#52605b]">
                      {ov.startDate === ov.endDate
                        ? formatDateFrShort(ov.startDate)
                        : `Du ${formatDateFrShort(ov.startDate)} au ${formatDateFrShort(
                            ov.endDate
                          )}`}
                      {!ov.allDay && ov.startTime && ov.endTime
                        ? ` (${ov.startTime} – ${ov.endTime})`
                        : " (Journée entière)"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveOverride(ov.id)}
                    className="p-1.5 rounded-full text-[#52605b] hover:text-red-700 hover:bg-red-50 cursor-pointer"
                    title="Retirer cette exception"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Rendez-vous et demandes de devis sur cette date */}
          <div className="space-y-2.5">
            <span className="block text-xs font-bold text-[#141f1b]">
              Rendez-vous &amp; demandes sur cette date ({selectedDayBookings.length})
            </span>

            {selectedDayBookings.length === 0 ? (
              <p className="text-xs text-[#52605b] bg-[#fbf9f4] rounded-xl p-3.5">
                Aucun rendez-vous prévu sur cette journée.
              </p>
            ) : (
              <div className="space-y-2.5">
                {selectedDayBookings.map((b) => (
                  <div
                    key={b.id}
                    className="border border-[#dfd9ca] rounded-xl p-3.5 space-y-2 text-xs bg-[#fbf9f4]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <strong className="text-sm text-[#141f1b] block">
                          {b.offerTitle}
                        </strong>
                        <span className="text-[#52605b]">
                          {b.customerName} ({b.customerEmail})
                        </span>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                          b.status === "accepted" || b.status === "confirmed"
                            ? "bg-emerald-100 text-emerald-800"
                            : b.status === "rejected"
                            ? "bg-red-100 text-red-800"
                            : "bg-amber-100 text-amber-900"
                        }`}
                      >
                        {b.status === "accepted" || b.status === "confirmed"
                          ? "Accepté"
                          : b.status === "rejected"
                          ? "Refusé"
                          : "En attente"}
                      </span>
                    </div>

                    {/* Distinction durée client vs temps bloqué agenda */}
                    <div className="bg-white border border-[#dfd9ca] rounded-lg p-2.5 space-y-1">
                      {b.clientStartTime && b.clientEndTime ? (
                        <>
                          <div className="flex justify-between">
                            <span className="text-[#52605b]">Séance client :</span>
                            <strong className="text-[#0f4a38]">
                              {b.clientStartTime} – {b.clientEndTime}
                            </strong>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#52605b]">Bloqué dans votre agenda :</span>
                            <strong className="text-[#9e7d43]">
                              {b.blockedStartTime || b.clientStartTime} –{" "}
                              {b.blockedEndTime || b.clientEndTime}
                            </strong>
                          </div>
                        </>
                      ) : (
                        <div className="flex justify-between">
                          <span className="text-[#52605b]">Période :</span>
                          <strong className="text-[#0f4a38]">{b.slotLabel}</strong>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      {b.status !== "accepted" && b.status !== "confirmed" && (
                        <button
                          type="button"
                          onClick={() => onBookingDecision(b, "accepted")}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#0f4a38] text-white font-bold cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Accepter &amp; Bloquer
                        </button>
                      )}
                      {b.status !== "rejected" && (
                        <button
                          type="button"
                          onClick={() => onBookingDecision(b, "rejected")}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-red-200 text-red-700 font-bold cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          Refuser / Libérer
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2. BLOQUER UNE PÉRIODE OU OUVRIR UN WEEK-END / JOUR FÉRIÉ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <form
          onSubmit={handleAddOverrideForm}
          className="bg-white border border-[#dfd9ca] rounded-2xl p-6 shadow-xs space-y-4"
        >
          <div className="flex items-center gap-2.5 border-b border-[#dfd9ca] pb-3">
            <Calendar className="w-5 h-5 text-[#9e7d43]" />
            <div>
              <h3 className="font-heading text-lg font-bold text-[#0f4a38]">
                Bloquer des dates ou ouvrir un week-end / férié
              </h3>
              <p className="text-xs text-[#52605b]">
                Bloquez 1 jour, plusieurs jours ou ouvrez exceptionnellement un week-end.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setOvType("block")}
              className={`py-2.5 px-3 rounded-xl text-xs font-bold border cursor-pointer ${
                ovType === "block"
                  ? "bg-red-700 text-white border-red-700"
                  : "bg-[#fbf9f4] text-[#141f1b] border-[#dfd9ca]"
              }`}
            >
              Bloquer (Indisponibilité)
            </button>
            <button
              type="button"
              onClick={() => setOvType("open")}
              className={`py-2.5 px-3 rounded-xl text-xs font-bold border cursor-pointer ${
                ovType === "open"
                  ? "bg-[#0f4a38] text-white border-[#0f4a38]"
                  : "bg-[#fbf9f4] text-[#141f1b] border-[#dfd9ca]"
              }`}
            >
              Ouvrir (Week-end / Férié)
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">Du (date début) *</label>
              <input
                type="date"
                required
                value={ovStartDate}
                onChange={(e) => {
                  setOvStartDate(e.target.value);
                  if (ovEndDate < e.target.value) setOvEndDate(e.target.value);
                }}
                className="w-full px-3.5 py-2 border border-[#dfd9ca] rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Au (date fin) *</label>
              <input
                type="date"
                required
                min={ovStartDate}
                value={ovEndDate}
                onChange={(e) => setOvEndDate(e.target.value)}
                className="w-full px-3.5 py-2 border border-[#dfd9ca] rounded-xl text-sm"
              />
            </div>
          </div>

          {ovType === "block" && (
            <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={ovAllDay}
                onChange={(e) => setOvAllDay(e.target.checked)}
                className="accent-[#0f4a38]"
              />
              <span>Bloquer toute la journée (décocher pour bloquer seulement quelques heures)</span>
            </label>
          )}

          {(ovType === "open" || !ovAllDay) && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Heure début</label>
                <input
                  type="time"
                  value={ovStartTime}
                  onChange={(e) => setOvStartTime(e.target.value)}
                  className="w-full px-3.5 py-2 border border-[#dfd9ca] rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Heure fin</label>
                <input
                  type="time"
                  value={ovEndTime}
                  onChange={(e) => setOvEndTime(e.target.value)}
                  className="w-full px-3.5 py-2 border border-[#dfd9ca] rounded-xl text-sm"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold mb-1">
              Note / Motif (facultatif)
            </label>
            <input
              type="text"
              placeholder={
                ovType === "open"
                  ? "Ex. Ouverture Séminaire / Retraite week-end"
                  : "Ex. Congés, Déplacement entreprise..."
              }
              value={ovLabel}
              onChange={(e) => setOvLabel(e.target.value)}
              className="w-full px-3.5 py-2 border border-[#dfd9ca] rounded-xl text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-2 bg-[#0f4a38] hover:bg-[#093124] text-white font-bold text-xs sm:text-sm py-3 rounded-full border border-[#b89961] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Enregistrer dans mon calendrier
          </button>
        </form>

        {/* HORAIRES HABITUELS DE BASE */}
        <div className="bg-white border border-[#dfd9ca] rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5 border-b border-[#dfd9ca] pb-3">
            <Clock className="w-5 h-5 text-[#9e7d43]" />
            <div>
              <h3 className="font-heading text-lg font-bold text-[#0f4a38]">
                Horaires habituels de base
              </h3>
              <p className="text-xs text-[#52605b]">
                Base souple (Lun–Ven 09h00 – 16h00 par défaut), modifiable à tout moment.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {WEEKDAY_ORDER.map((wd) => {
              const row = weeklyDraft[wd] || DEFAULT_WEEKLY_SCHEDULE[wd];
              return (
                <div
                  key={wd}
                  className="flex flex-wrap items-center justify-between gap-2 py-2 px-3 rounded-xl bg-[#fbf9f4] border border-[#dfd9ca] text-xs"
                >
                  <label className="inline-flex items-center gap-2 font-bold min-w-[110px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={row.enabled}
                      onChange={(e) =>
                        setWeeklyDraft((prev) => ({
                          ...prev,
                          [wd]: { ...row, enabled: e.target.checked },
                        }))
                      }
                      className="accent-[#0f4a38]"
                    />
                    <span>{WEEKDAY_NAMES_FR[wd]}</span>
                  </label>

                  {row.enabled ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="time"
                        value={row.start}
                        onChange={(e) =>
                          setWeeklyDraft((prev) => ({
                            ...prev,
                            [wd]: { ...row, start: e.target.value },
                          }))
                        }
                        className="px-2.5 py-1 border border-[#dfd9ca] rounded-lg bg-white text-xs"
                      />
                      <span>à</span>
                      <input
                        type="time"
                        value={row.end}
                        onChange={(e) =>
                          setWeeklyDraft((prev) => ({
                            ...prev,
                            [wd]: { ...row, end: e.target.value },
                          }))
                        }
                        className="px-2.5 py-1 border border-[#dfd9ca] rounded-lg bg-white text-xs"
                      />
                    </div>
                  ) : (
                    <span className="text-[#52605b] italic">
                      Fermé (ouvrable exceptionnellement)
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <label className="flex items-start gap-2 text-xs text-[#2f3b37] pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={includePrepInHours}
              onChange={(e) => setIncludePrepInHours(e.target.checked)}
              className="accent-[#0f4a38] mt-0.5"
            />
            <span>
              Inclure le temps de préparation avant la séance à l’intérieur de mes horaires d’ouverture (ex. préparation 09h00–09h30 pour un premier Breathwork à 09h30).
            </span>
          </label>

          <label
            className={`flex items-start gap-2 text-xs p-3 rounded-xl border ${
              isSuperAdmin
                ? "bg-[#f7f4ec] border-[#b89961] text-[#141f1b] cursor-pointer"
                : "bg-gray-50 border-[#dfd9ca] text-[#52605b] opacity-80 cursor-not-allowed"
            }`}
          >
            <input
              type="checkbox"
              checked={blockWholeDayOnBooking}
              disabled={!isSuperAdmin}
              onChange={(e) => setBlockWholeDayOnBooking(e.target.checked)}
              className="accent-[#0f4a38] mt-0.5"
            />
            <span>
              <strong className="block text-[#0f4a38]">
                Bloquer toute la journée dès qu’un créneau est réservé (par défaut)
              </strong>
              <span>
                {isSuperAdmin
                  ? "Décochez cette option (Superadmin) si vous souhaitez autoriser plusieurs réservations sur une même journée."
                  : "Option réservée au Super Administrateur."}
              </span>
            </span>
          </label>

          <button
            type="button"
            disabled={saving}
            onClick={handleSaveWeeklySchedule}
            className="w-full bg-[#0f4a38] hover:bg-[#093124] text-white font-bold text-xs sm:text-sm py-3 rounded-full border border-[#b89961] cursor-pointer"
          >
            Enregistrer mes horaires habituels
          </button>
        </div>
      </div>

      {/* 3. DURÉES RÉELLES SÉANCES CLIENTS VS TEMPS BLOQUÉ AGENDA PAR PRESTATION */}
      <div className="bg-white border border-[#dfd9ca] rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#dfd9ca] pb-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#9e7d43]">
              Paramétrage précis par prestation
            </span>
            <h3 className="font-heading text-xl font-bold text-[#0f4a38]">
              Durée réelle client vs Temps total bloqué dans l’agenda
            </h3>
            <p className="text-xs text-[#52605b] mt-0.5">
              Le client ne voit que la durée réelle de sa séance, tandis que votre agenda bloque automatiquement la préparation avant + la séance + la pause après.
            </p>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleSaveServiceRules}
            className="bg-[#0f4a38] hover:bg-[#093124] text-white font-bold text-xs px-6 py-3 rounded-full border border-[#b89961] shrink-0 cursor-pointer"
          >
            Enregistrer les durées &amp; pauses
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#fbf9f4] border-b border-[#dfd9ca] font-bold text-[#0f4a38]">
              <tr>
                <th className="p-3">Prestation / Catégorie</th>
                <th className="p-3">Mode</th>
                <th className="p-3">Durée affichée client</th>
                <th className="p-3">Préparation avant</th>
                <th className="p-3">Pause / déplacement après</th>
                <th className="p-3">Total bloqué agenda</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#dfd9ca]">
              {Object.values(rulesDraft).map((rule) => {
                const totalMin =
                  rule.prepBeforeMinutes +
                  rule.clientDurationMinutes +
                  rule.bufferAfterMinutes;

                return (
                  <tr key={rule.key}>
                    <td className="p-3 font-bold text-[#141f1b]">{rule.label}</td>
                    <td className="p-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          rule.mode === "quote"
                            ? "bg-[#f3edf7] text-[#452e57]"
                            : rule.mode === "multiday"
                            ? "bg-[#fbf6ea] text-[#9e7d43]"
                            : "bg-[#f7f4ec] text-[#0f4a38]"
                        }`}
                      >
                        {rule.mode === "quote"
                          ? "Sur devis B2B"
                          : rule.mode === "multiday"
                          ? "Multi-jours"
                          : "Créneau horaire"}
                      </span>
                    </td>

                    {rule.mode === "multiday" ? (
                      <>
                        <td className="p-3" colSpan={3}>
                          <div className="inline-flex items-center gap-2">
                            <span>Nombre de jours consécutifs :</span>
                            <input
                              type="number"
                              min={1}
                              max={21}
                              value={rule.defaultDaysCount || 7}
                              onChange={(e) =>
                                handleRuleChange(
                                  rule.key,
                                  "defaultDaysCount",
                                  e.target.value
                                )
                              }
                              className="w-18 px-2.5 py-1.5 border border-[#dfd9ca] rounded-lg font-bold"
                            />
                            <span>jours</span>
                          </div>
                        </td>
                        <td className="p-3 font-bold text-[#0f4a38]">
                          {rule.defaultDaysCount || 7} jours bloqués
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="p-3">
                          <div className="inline-flex items-center gap-1.5">
                            <input
                              type="number"
                              min={15}
                              step={15}
                              value={rule.clientDurationMinutes}
                              onChange={(e) =>
                                handleRuleChange(
                                  rule.key,
                                  "clientDurationMinutes",
                                  e.target.value
                                )
                              }
                              className="w-18 px-2.5 py-1.5 border border-[#dfd9ca] rounded-lg font-bold"
                            />
                            <span>min ({formatMinutesHuman(rule.clientDurationMinutes)})</span>
                          </div>
                        </td>
                        <td className="p-3">
                          <div className="inline-flex items-center gap-1.5">
                            <input
                              type="number"
                              min={0}
                              step={15}
                              value={rule.prepBeforeMinutes}
                              onChange={(e) =>
                                handleRuleChange(
                                  rule.key,
                                  "prepBeforeMinutes",
                                  e.target.value
                                )
                              }
                              className="w-16 px-2.5 py-1.5 border border-[#dfd9ca] rounded-lg"
                            />
                            <span>min</span>
                          </div>
                        </td>
                        <td className="p-3">
                          <div className="inline-flex items-center gap-1.5">
                            <input
                              type="number"
                              min={0}
                              step={15}
                              value={rule.bufferAfterMinutes}
                              onChange={(e) =>
                                handleRuleChange(
                                  rule.key,
                                  "bufferAfterMinutes",
                                  e.target.value
                                )
                              }
                              className="w-16 px-2.5 py-1.5 border border-[#dfd9ca] rounded-lg"
                            />
                            <span>min</span>
                          </div>
                        </td>
                        <td className="p-3 font-bold text-[#9e7d43]">
                          {rule.mode === "quote"
                            ? "Modulable à la validation"
                            : `${formatMinutesHuman(totalMin)} bloquées`}
                        </td>
                      </>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
