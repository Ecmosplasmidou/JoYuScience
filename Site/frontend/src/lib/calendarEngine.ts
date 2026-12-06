import { useEffect, useMemo, useState } from "react";
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./firebase";

export type WeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Dimanche ... 6 = Samedi

export interface DaySchedule {
  enabled: boolean;
  start: string; // "09:00"
  end: string; // "16:00"
}

export interface CalendarOverride {
  id: string;
  type: "open" | "block";
  startDate: string; // "YYYY-MM-DD"
  endDate: string; // "YYYY-MM-DD"
  allDay: boolean;
  startTime?: string; // ex "09:00" (pour ouverture partielle ou blocage partiel)
  endTime?: string; // ex "16:00"
  label?: string;
}

export type ServiceBookingMode = "slot" | "multiday" | "quote";

export interface ServiceDurationRule {
  key: string;
  label: string;
  mode: ServiceBookingMode;
  clientDurationMinutes: number; // Durée réelle affichée au client (ex: 90 min pour Breathwork)
  prepBeforeMinutes: number; // Temps de préparation avant (ex: 30 min)
  bufferAfterMinutes: number; // Temps de pause / rangement après (ex: 30 min)
  defaultDaysCount?: number; // Pour retraites / séminaires multi-jours (ex: 7)
  allowSpanClosedDays?: boolean; // Ex: retraite de 7 jours qui traverse un week-end
}

export interface BusyInterval {
  id: string;
  startDate: string; // "YYYY-MM-DD"
  endDate: string; // "YYYY-MM-DD"
  allDay: boolean;
  blockedStartTime?: string; // "09:00"
  blockedEndTime?: string; // "11:30"
  clientStartTime?: string; // "09:30"
  clientEndTime?: string; // "11:00"
  status: "pending" | "accepted" | "confirmed" | "rejected" | "quote_sent";
  source: "particulier" | "entreprise" | "admin";
  title?: string;
}

export interface CalendarSettingsDoc {
  weeklySchedule: Record<WeekdayIndex, DaySchedule>;
  slotStepMinutes: number;
  includePrepInsideWorkHours: boolean;
  blockWholeDayOnBooking?: boolean; // Par défaut true : 1 réservation bloque toute la journée (modifiable par le superadmin)
  overrides: CalendarOverride[];
  serviceRules: Record<string, ServiceDurationRule>;
  syncedBusyIntervals?: BusyInterval[];
}

export const WEEKDAY_NAMES_FR: Record<WeekdayIndex, string> = {
  1: "Lundi",
  2: "Mardi",
  3: "Mercredi",
  4: "Jeudi",
  5: "Vendredi",
  6: "Samedi",
  0: "Dimanche",
};

export const WEEKDAY_SHORT_FR: Record<WeekdayIndex, string> = {
  1: "Lun",
  2: "Mar",
  3: "Mer",
  4: "Jeu",
  5: "Ven",
  6: "Sam",
  0: "Dim",
};

export const MONTH_NAMES_FR = [
  "Janvier",
  "Février",
  "Mars",
  "Avril",
  "Mai",
  "Juin",
  "Juillet",
  "Août",
  "Septembre",
  "Octobre",
  "Novembre",
  "Décembre",
];

export const DEFAULT_WEEKLY_SCHEDULE: Record<WeekdayIndex, DaySchedule> = {
  1: { enabled: true, start: "09:00", end: "16:00" },
  2: { enabled: true, start: "09:00", end: "16:00" },
  3: { enabled: true, start: "09:00", end: "16:00" },
  4: { enabled: true, start: "09:00", end: "16:00" },
  5: { enabled: true, start: "09:00", end: "16:00" },
  6: { enabled: false, start: "09:00", end: "16:00" },
  0: { enabled: false, start: "09:00", end: "16:00" },
};

export const DEFAULT_SERVICE_RULES: Record<string, ServiceDurationRule> = {
  breathwork: {
    key: "breathwork",
    label: "Breathwork / Respiration (Individuel)",
    mode: "slot",
    clientDurationMinutes: 90, // 1 h 30 client
    prepBeforeMinutes: 30, // 30 min avant
    bufferAfterMinutes: 30, // 30 min après -> 2 h 30 bloquées
  },
  "breathwork-collectif": {
    key: "breathwork-collectif",
    label: "Breathwork / Atelier collectif",
    mode: "slot",
    clientDurationMinutes: 120, // 2 h client
    prepBeforeMinutes: 30,
    bufferAfterMinutes: 30, // 3 h bloquées
  },
  coaching: {
    key: "coaching",
    label: "Coaching individuel & Séance découverte",
    mode: "slot",
    clientDurationMinutes: 60, // 1 h client
    prepBeforeMinutes: 0,
    bufferAfterMinutes: 30, // 30 min pause après -> 1 h 30 bloquée
  },
  "joy-food-individuel": {
    key: "joy-food-individuel",
    label: "Joy Food® & Détox (Séance individuelle)",
    mode: "slot",
    clientDurationMinutes: 60, // 1 h client
    prepBeforeMinutes: 0,
    bufferAfterMinutes: 30,
  },
  "joy-food-atelier": {
    key: "joy-food-atelier",
    label: "Atelier Joy Food® & Détox",
    mode: "slot",
    clientDurationMinutes: 120, // 2 h client
    prepBeforeMinutes: 30,
    bufferAfterMinutes: 30,
  },
  "atelier-particulier": {
    key: "atelier-particulier",
    label: "Ateliers collectifs Particuliers",
    mode: "slot",
    clientDurationMinutes: 120,
    prepBeforeMinutes: 30,
    bufferAfterMinutes: 30,
  },
  retraite: {
    key: "retraite",
    label: "Retraites JoYu Premium (Multi-jours)",
    mode: "multiday",
    clientDurationMinutes: 420,
    prepBeforeMinutes: 0,
    bufferAfterMinutes: 0,
    defaultDaysCount: 7,
    allowSpanClosedDays: true,
  },
  "formation-entreprise": {
    key: "formation-entreprise",
    label: "Formations professionnelles (Sur devis)",
    mode: "quote",
    clientDurationMinutes: 420, // Demi-journée, journée ou plusieurs jours
    prepBeforeMinutes: 30,
    bufferAfterMinutes: 30,
    defaultDaysCount: 1,
  },
  "team-building": {
    key: "team-building",
    label: "Team Building (Sur devis + organisation/déplacement)",
    mode: "quote",
    clientDurationMinutes: 420,
    prepBeforeMinutes: 60, // Organisation & déplacement avant
    bufferAfterMinutes: 60, // Déplacement après
    defaultDaysCount: 1,
  },
  "seminaire-entreprise": {
    key: "seminaire-entreprise",
    label: "Séminaires, Conférences & Coaching Entreprise (Sur devis)",
    mode: "quote",
    clientDurationMinutes: 420,
    prepBeforeMinutes: 30,
    bufferAfterMinutes: 30,
    defaultDaysCount: 1,
  },
};

export const DEFAULT_CALENDAR_SETTINGS: CalendarSettingsDoc = {
  weeklySchedule: DEFAULT_WEEKLY_SCHEDULE,
  slotStepMinutes: 30,
  includePrepInsideWorkHours: true,
  blockWholeDayOnBooking: true,
  overrides: [],
  serviceRules: DEFAULT_SERVICE_RULES,
  syncedBusyIntervals: [],
};

// Formatage et manipulation de dates locales "YYYY-MM-DD" sans décalage UTC
export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDaysToKey(dateKey: string, deltaDays: number): string {
  const dt = parseDateKey(dateKey);
  dt.setDate(dt.getDate() + deltaDays);
  return toDateKey(dt);
}

export function formatDateFrShort(dateKey: string): string {
  const dt = parseDateKey(dateKey);
  const wd = WEEKDAY_SHORT_FR[dt.getDay() as WeekdayIndex];
  const day = String(dt.getDate()).padStart(2, "0");
  const month = MONTH_NAMES_FR[dt.getMonth()].slice(0, 4);
  return `${wd}. ${day} ${month}`;
}

export function formatDateFrLong(dateKey: string): string {
  const dt = parseDateKey(dateKey);
  const wd = WEEKDAY_NAMES_FR[dt.getDay() as WeekdayIndex];
  return `${wd} ${dt.getDate()} ${MONTH_NAMES_FR[dt.getMonth()]} ${dt.getFullYear()}`;
}

export function timeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(":").map(Number);
  return (Number.isNaN(h) ? 0 : h) * 60 + (Number.isNaN(m) ? 0 : m);
}

export function minutesToTime(totalMin: number): string {
  const clamped = Math.max(0, Math.min(24 * 60, Math.round(totalMin)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function formatMinutesHuman(minutes: number): string {
  if (minutes <= 0) return "0 min";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} h`;
  return `${h} h ${String(m).padStart(2, "0")}`;
}

// Calcul des jours fériés français (+ 20 décembre La Réunion) pour une année donnée
function computeEasterDate(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day, 12, 0, 0);
}

const holidayCache = new Map<number, Map<string, string>>();

export function getPublicHolidaysForYear(year: number): Map<string, string> {
  if (holidayCache.has(year)) return holidayCache.get(year)!;

  const map = new Map<string, string>();
  map.set(`${year}-01-01`, "Jour de l’An");
  map.set(`${year}-05-01`, "Fête du Travail");
  map.set(`${year}-05-08`, "Victoire 1945");
  map.set(`${year}-07-14`, "Fête Nationale");
  map.set(`${year}-08-15`, "Assomption");
  map.set(`${year}-11-01`, "Toussaint");
  map.set(`${year}-11-11`, "Armistice");
  map.set(`${year}-12-20`, "Fête de la Liberté (La Réunion)");
  map.set(`${year}-12-25`, "Noël");

  const easter = computeEasterDate(year);
  const addFromEaster = (days: number, label: string) => {
    const dt = new Date(easter.getTime());
    dt.setDate(dt.getDate() + days);
    map.set(toDateKey(dt), label);
  };
  addFromEaster(1, "Lundi de Pâques");
  addFromEaster(39, "Ascension");
  addFromEaster(50, "Lundi de Pentecôte");

  holidayCache.set(year, map);
  return map;
}

export function getHolidayName(dateKey: string): string | null {
  const year = Number(dateKey.slice(0, 4));
  if (Number.isNaN(year)) return null;
  return getPublicHolidaysForYear(year).get(dateKey) ?? null;
}

// Détermination automatique de la règle de durée selon le produit
export function resolveServiceRuleForOffer(
  offer: {
    id?: string;
    title?: string;
    tag?: string;
    universe?: string;
    categories?: string[];
    sectionNumber?: string;
    duration?: string;
  } | null | undefined,
  settings: CalendarSettingsDoc = DEFAULT_CALENDAR_SETTINGS
): ServiceDurationRule {
  const rules = { ...DEFAULT_SERVICE_RULES, ...(settings.serviceRules || {}) };
  if (!offer) return rules.coaching;

  // Si une règle personnalisée porte exactement l'id du produit
  if (offer.id && rules[offer.id]) {
    return rules[offer.id];
  }

  const idLow = (offer.id || "").toLowerCase();
  const hay = `${offer.id || ""} ${offer.title || ""} ${offer.tag || ""} ${offer.duration || ""}`.toLowerCase();
  const cats = offer.categories || [];
  const isB2B =
    offer.universe === "entreprises" || cats.includes("entreprises");

  if (isB2B) {
    if (idLow.includes("team-building") || hay.includes("team building")) {
      return rules["team-building"] || DEFAULT_SERVICE_RULES["team-building"];
    }
    if (
      idLow.includes("seminaire") ||
      hay.includes("séminaire") ||
      hay.includes("conférence") ||
      hay.includes("conference")
    ) {
      return (
        rules["seminaire-entreprise"] ||
        DEFAULT_SERVICE_RULES["seminaire-entreprise"]
      );
    }
    return (
      rules["formation-entreprise"] ||
      DEFAULT_SERVICE_RULES["formation-entreprise"]
    );
  }

  if (cats.includes("retraites") || hay.includes("retraite") || hay.includes("7 jours")) {
    return rules.retraite || DEFAULT_SERVICE_RULES.retraite;
  }

  if (idLow.includes("breathwork-collectif") || (hay.includes("breathwork") && hay.includes("collectif"))) {
    return rules["breathwork-collectif"] || DEFAULT_SERVICE_RULES["breathwork-collectif"];
  }

  if (idLow.includes("breathwork") || hay.includes("breathwork") || hay.includes("respiration") || offer.sectionNumber === "05") {
    return rules.breathwork || DEFAULT_SERVICE_RULES.breathwork;
  }

  if (idLow.includes("atelier-joy-food") || (hay.includes("joy food") && hay.includes("atelier"))) {
    return rules["joy-food-atelier"] || DEFAULT_SERVICE_RULES["joy-food-atelier"];
  }

  if (
    idLow.includes("nutritionnel") ||
    hay.includes("joy food") ||
    offer.sectionNumber === "06"
  ) {
    return rules["joy-food-individuel"] || DEFAULT_SERVICE_RULES["joy-food-individuel"];
  }

  if (cats.includes("ateliers") || hay.includes("atelier")) {
    return rules["atelier-particulier"] || DEFAULT_SERVICE_RULES["atelier-particulier"];
  }

  return rules.coaching || DEFAULT_SERVICE_RULES.coaching;
}

export interface DayAvailabilitySummary {
  dateKey: string;
  isPast: boolean;
  isWeekend: boolean;
  holidayName: string | null;
  isOpenedExceptionally: boolean;
  isBlockedAllDay: boolean;
  isOpen: boolean;
  openStartMinutes: number;
  openEndMinutes: number;
  blockedRanges: Array<{ start: number; end: number; reason?: string }>;
  reasonClosed?: string;
}

export interface AvailableTimeSlot {
  clientStartTime: string; // "09:30"
  clientEndTime: string; // "11:00"
  blockedStartTime: string; // "09:00"
  blockedEndTime: string; // "11:30"
  label: string; // "09h30 – 11h00"
  fullLabel: string; // "Jeu. 10 Déc. • 09h30 – 11h00"
  iso: string;
}

const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidDateKey(value: unknown): value is string {
  return typeof value === "string" && DATE_KEY_REGEX.test(value.trim());
}

function normalizeBusyInterval(raw: BusyInterval): BusyInterval | null {
  if (!isValidDateKey(raw.startDate)) return null;
  const startDate = raw.startDate.trim();
  const endDate =
    isValidDateKey(raw.endDate) && raw.endDate.trim() >= startDate
      ? raw.endDate.trim()
      : startDate;
  const allDay = Boolean(raw.allDay || startDate !== endDate);

  return {
    ...raw,
    startDate,
    endDate,
    allDay,
    blockedStartTime: allDay ? undefined : raw.blockedStartTime,
    blockedEndTime: allDay ? undefined : raw.blockedEndTime,
  };
}

function isDateBetween(target: string, start: string, end: string): boolean {
  if (!isValidDateKey(target) || !isValidDateKey(start)) return false;
  const safeEnd = isValidDateKey(end) && end >= start ? end : start;
  return target >= start && target <= safeEnd;
}

export function doDateRangesOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  const safeEndA = isValidDateKey(endA) && endA >= startA ? endA : startA;
  const safeEndB = isValidDateKey(endB) && endB >= startB ? endB : startB;
  return startA <= safeEndB && safeEndA >= startB;
}

// Convertit les réservations Firestore en intervalles occupés actifs
export function extractActiveBusyIntervals(
  bookingsDocs: Array<Record<string, any>>,
  settings: CalendarSettingsDoc
): BusyInterval[] {
  const byId = new Map<string, BusyInterval>();

  for (const synced of settings.syncedBusyIntervals || []) {
    if (synced.status === "rejected") continue;
    // Pour les demandes B2B sur devis, elles ne bloquent le calendrier qu'une fois acceptées par l'admin
    if (
      synced.source === "entreprise" &&
      synced.status !== "accepted" &&
      synced.status !== "confirmed"
    ) {
      continue;
    }
    const normalized = normalizeBusyInterval(synced);
    if (normalized) {
      byId.set(normalized.id, normalized);
    }
  }

  for (const b of bookingsDocs) {
    const status = String(b.status || "confirmed");
    if (status === "rejected" || status === "cancelled") {
      byId.delete(String(b.id));
      continue;
    }

    const isB2B =
      b.paymentMethod === "devis_b2b" ||
      b.bookingType === "entreprise" ||
      Boolean(b.siret) ||
      Boolean(b.companyName && status === "quote_sent");

    // Un devis B2B en attente ("pending" / "quote_sent") ne verrouille le calendrier qu'après acceptation admin ("accepted" / "confirmed")
    if (isB2B && status !== "accepted" && status !== "confirmed") {
      byId.delete(String(b.id));
      continue;
    }

    let startDate = isValidDateKey(b.dateKey)
      ? b.dateKey.trim()
      : isValidDateKey(b.startDate)
      ? b.startDate.trim()
      : "";
    if (!startDate && b.dateISO) {
      const parsed = new Date(String(b.dateISO));
      if (!Number.isNaN(parsed.getTime())) {
        startDate = toDateKey(parsed);
      }
    }
    if (!startDate) continue;

    const rule = resolveServiceRuleForOffer(
      {
        id: b.offerId,
        title: b.offerTitle,
        categories: Array.isArray(b.categories) ? b.categories : undefined,
      },
      settings
    );

    let endDate = isValidDateKey(b.endDateKey)
      ? b.endDateKey.trim()
      : isValidDateKey(b.endDate)
      ? b.endDate.trim()
      : "";

    if (!endDate || endDate < startDate) {
      // Si la réservation est multi-jours (ex: retraite 7 jours) mais que endDateKey manquait, reconstruire la fin réelle
      if (b.isMultiDay || rule.mode === "multiday") {
        const spanDays = Math.max(1, rule.defaultDaysCount || 7);
        endDate = addDaysToKey(startDate, spanDays - 1);
      } else {
        endDate = startDate;
      }
    }

    const allDay = Boolean(
      b.isMultiDay || b.allDay || startDate !== endDate || rule.mode === "multiday"
    );

    let blockedStart = String(b.blockedStartTime || b.clientStartTime || "");
    let blockedEnd = String(b.blockedEndTime || b.clientEndTime || "");

    if (!allDay && (!blockedStart || !blockedEnd)) {
      // Déduire à partir de dateISO ou slotLabel si ancienne réservation
      let startMin = 9 * 60;
      const timeMatch = String(b.slotLabel || "").match(/(\d{1,2})[h:](\d{2})/);
      if (timeMatch) {
        startMin = Number(timeMatch[1]) * 60 + Number(timeMatch[2]);
      } else if (b.dateISO) {
        const dt = new Date(String(b.dateISO));
        if (!Number.isNaN(dt.getTime())) {
          startMin = dt.getHours() * 60 + dt.getMinutes();
        }
      }
      blockedStart = minutesToTime(startMin - rule.prepBeforeMinutes);
      blockedEnd = minutesToTime(
        startMin + rule.clientDurationMinutes + rule.bufferAfterMinutes
      );
    }

    const normalized = normalizeBusyInterval({
      id: String(b.id),
      startDate,
      endDate,
      allDay,
      blockedStartTime: allDay ? undefined : blockedStart,
      blockedEndTime: allDay ? undefined : blockedEnd,
      clientStartTime: b.clientStartTime ? String(b.clientStartTime) : undefined,
      clientEndTime: b.clientEndTime ? String(b.clientEndTime) : undefined,
      status: status as BusyInterval["status"],
      source: isB2B ? "entreprise" : "particulier",
      title: String(b.offerTitle || "Rendez-vous"),
    });

    if (normalized) {
      byId.set(normalized.id, normalized);
    }
  }

  return Array.from(byId.values());
}

export function getDayAvailability(
  dateKey: string,
  settings: CalendarSettingsDoc,
  busyIntervals: BusyInterval[],
  todayKey: string = toDateKey(new Date())
): DayAvailabilitySummary {
  const dt = parseDateKey(dateKey);
  const weekday = dt.getDay() as WeekdayIndex;
  const isPast = dateKey < todayKey;
  const isWeekend = weekday === 0 || weekday === 6;
  const holidayName = getHolidayName(dateKey);

  const dayOverrides = (settings.overrides || []).filter((ov) =>
    isDateBetween(dateKey, ov.startDate, ov.endDate)
  );

  const openOverrides = dayOverrides.filter((ov) => ov.type === "open");
  const blockOverrides = dayOverrides.filter((ov) => ov.type === "block");

  const isOpenedExceptionally = openOverrides.length > 0;
  const fullDayBlockOverride = blockOverrides.find((ov) => ov.allDay);

  // Par défaut (blockWholeDayOnBooking !== false), dès qu'un créneau ou RDV existe sur un jour, toute la journée devient indisponible
  const blockWholeDay = settings.blockWholeDayOnBooking !== false;
  const fullDayBusy = blockWholeDay
    ? busyIntervals.find((bi) => isDateBetween(dateKey, bi.startDate, bi.endDate))
    : busyIntervals.find(
        (bi) => bi.allDay && isDateBetween(dateKey, bi.startDate, bi.endDate)
      );

  const baseSched =
    settings.weeklySchedule?.[weekday] ?? DEFAULT_WEEKLY_SCHEDULE[weekday];

  let openStartMinutes = timeToMinutes(baseSched.start || "09:00");
  let openEndMinutes = timeToMinutes(baseSched.end || "16:00");
  let isOpen = baseSched.enabled;
  let reasonClosed: string | undefined;

  if (holidayName && !isOpenedExceptionally) {
    isOpen = false;
    reasonClosed = `Jour férié (${holidayName})`;
  } else if (!baseSched.enabled && !isOpenedExceptionally) {
    isOpen = false;
    reasonClosed = isWeekend ? "Week-end (fermé)" : "Journée fermée";
  }

  if (isOpenedExceptionally) {
    isOpen = true;
    reasonClosed = undefined;
    const lastOpen = openOverrides[openOverrides.length - 1];
    openStartMinutes = timeToMinutes(lastOpen.startTime || "09:00");
    openEndMinutes = timeToMinutes(lastOpen.endTime || "16:00");
  }

  const isBlockedAllDay = Boolean(fullDayBlockOverride || fullDayBusy);
  if (fullDayBlockOverride) {
    isOpen = false;
    reasonClosed = fullDayBlockOverride.label || "Indisponible";
  } else if (fullDayBusy) {
    isOpen = false;
    reasonClosed = "Journée réservée";
  }

  if (isPast) {
    isOpen = false;
    reasonClosed = "Date passée";
  }

  const blockedRanges: Array<{ start: number; end: number; reason?: string }> =
    [];

  for (const bo of blockOverrides) {
    if (!bo.allDay && bo.startTime && bo.endTime) {
      blockedRanges.push({
        start: timeToMinutes(bo.startTime),
        end: timeToMinutes(bo.endTime),
        reason: bo.label || "Créneau bloqué",
      });
    }
  }

  for (const bi of busyIntervals) {
    if (
      !bi.allDay &&
      isDateBetween(dateKey, bi.startDate, bi.endDate) &&
      bi.blockedStartTime &&
      bi.blockedEndTime
    ) {
      blockedRanges.push({
        start: timeToMinutes(bi.blockedStartTime),
        end: timeToMinutes(bi.blockedEndTime),
        reason: "Réservé",
      });
    }
  }

  return {
    dateKey,
    isPast,
    isWeekend,
    holidayName,
    isOpenedExceptionally,
    isBlockedAllDay,
    isOpen,
    openStartMinutes,
    openEndMinutes,
    blockedRanges,
    reasonClosed,
  };
}

export function getAvailableSlotsForDay(
  dateKey: string,
  rule: ServiceDurationRule,
  settings: CalendarSettingsDoc,
  busyIntervals: BusyInterval[],
  todayKey: string = toDateKey(new Date())
): AvailableTimeSlot[] {
  const dayInfo = getDayAvailability(dateKey, settings, busyIntervals, todayKey);
  if (!dayInfo.isOpen) return [];

  const step = Math.max(15, settings.slotStepMinutes || 30);
  const slots: AvailableTimeSlot[] = [];
  const now = new Date();
  const isToday = dateKey === toDateKey(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes() + 30;

  const prep = Math.max(0, rule.prepBeforeMinutes);
  const session = Math.max(15, rule.clientDurationMinutes);
  const after = Math.max(0, rule.bufferAfterMinutes);
  const includePrepInHours = settings.includePrepInsideWorkHours !== false;

  const firstClientStart = includePrepInHours
    ? dayInfo.openStartMinutes + prep
    : dayInfo.openStartMinutes;

  // Aligner sur un multiple du pas (ex: 30 min)
  const alignedStart = Math.ceil(firstClientStart / step) * step;

  for (
    let clientStart = alignedStart;
    clientStart + session <= dayInfo.openEndMinutes;
    clientStart += step
  ) {
    const clientEnd = clientStart + session;
    const blockedStart = clientStart - prep;
    const blockedEnd = clientEnd + after;

    if (includePrepInHours && blockedStart < dayInfo.openStartMinutes) {
      continue;
    }
    if (blockedEnd > dayInfo.openEndMinutes) {
      continue;
    }
    if (isToday && clientStart < nowMinutes) {
      continue;
    }

    const overlaps = dayInfo.blockedRanges.some(
      (br) => blockedStart < br.end && blockedEnd > br.start
    );
    if (overlaps) continue;

    const cStartStr = minutesToTime(clientStart);
    const cEndStr = minutesToTime(clientEnd);
    const bStartStr = minutesToTime(Math.max(0, blockedStart));
    const bEndStr = minutesToTime(blockedEnd);

    const niceStart = cStartStr.replace(":", "h");
    const niceEnd = cEndStr.replace(":", "h");
    const dt = parseDateKey(dateKey);
    const [hh, mm] = cStartStr.split(":").map(Number);
    const slotDate = new Date(
      dt.getFullYear(),
      dt.getMonth(),
      dt.getDate(),
      hh,
      mm,
      0
    );

    slots.push({
      clientStartTime: cStartStr,
      clientEndTime: cEndStr,
      blockedStartTime: bStartStr,
      blockedEndTime: bEndStr,
      label: `${niceStart} – ${niceEnd}`,
      fullLabel: `${formatDateFrShort(dateKey)} • ${niceStart} – ${niceEnd}`,
      iso: slotDate.toISOString(),
    });
  }

  return slots;
}

// Vérifie si une plage multi-jours (ex: retraite 7 jours ou séminaire) est disponible à partir de startDate
export function isMultiDayRangeAvailable(
  startDateKey: string,
  daysCount: number,
  allowSpanClosedDays: boolean,
  settings: CalendarSettingsDoc,
  busyIntervals: BusyInterval[],
  todayKey: string = toDateKey(new Date())
): { available: boolean; endDateKey: string; conflictReason?: string } {
  const count = Math.max(1, daysCount);
  const endDateKey = addDaysToKey(startDateKey, count - 1);

  if (startDateKey < todayKey) {
    return {
      available: false,
      endDateKey,
      conflictReason: "Date passée",
    };
  }

  for (let i = 0; i < count; i++) {
    const curKey = addDaysToKey(startDateKey, i);
    const dayInfo = getDayAvailability(curKey, settings, busyIntervals, todayKey);

    // Le premier jour doit être un jour ouvert (ou ouvert exceptionnellement)
    if (i === 0 && !dayInfo.isOpen) {
      return {
        available: false,
        endDateKey,
        conflictReason: dayInfo.reasonClosed || "Jour de départ indisponible",
      };
    }

    // Aucun jour de la période ne doit avoir de blocage admin ni de RDV déjà pris/accepté
    if (dayInfo.isBlockedAllDay || dayInfo.blockedRanges.length > 0) {
      return {
        available: false,
        endDateKey,
        conflictReason: `Conflit le ${formatDateFrShort(curKey)}`,
      };
    }

    if (!allowSpanClosedDays && !dayInfo.isOpen) {
      return {
        available: false,
        endDateKey,
        conflictReason: `${formatDateFrShort(curKey)} fermé`,
      };
    }
  }

  // Double vérification directe sur les intervalles occupés (empêche tout chevauchement multi-jours)
  const overlappingInterval = busyIntervals.find((bi) =>
    doDateRangesOverlap(startDateKey, endDateKey, bi.startDate, bi.endDate)
  );
  if (overlappingInterval) {
    return {
      available: false,
      endDateKey,
      conflictReason: `Conflit avec une réservation (${formatDateFrShort(
        overlappingInterval.startDate
      )})`,
    };
  }

  return { available: true, endDateKey };
}

// Vérifie strictement si un créneau horaire ou une plage multi-jours entre en conflit avec l'agenda
export function checkRangeOrSlotConflict(
  candidate: {
    startDate: string;
    endDate?: string;
    allDay?: boolean;
    blockedStartTime?: string;
    blockedEndTime?: string;
  },
  settings: CalendarSettingsDoc,
  busyIntervals: BusyInterval[],
  todayKey: string = toDateKey(new Date())
): { hasConflict: boolean; conflictDate?: string; reason?: string } {
  if (!isValidDateKey(candidate.startDate)) {
    return { hasConflict: true, reason: "Date invalide" };
  }

  const startDate = candidate.startDate;
  const endDate =
    isValidDateKey(candidate.endDate) && candidate.endDate >= startDate
      ? candidate.endDate
      : startDate;
  const isAllDayOrMulti = Boolean(candidate.allDay || startDate !== endDate);

  let cursor = startDate;
  let safety = 0;
  while (cursor <= endDate && safety < 90) {
    const dayInfo = getDayAvailability(cursor, settings, busyIntervals, todayKey);

    if (dayInfo.isBlockedAllDay) {
      return {
        hasConflict: true,
        conflictDate: cursor,
        reason: dayInfo.reasonClosed || `Journée du ${formatDateFrShort(cursor)} déjà réservée`,
      };
    }

    if (isAllDayOrMulti) {
      if (dayInfo.blockedRanges.length > 0) {
        return {
          hasConflict: true,
          conflictDate: cursor,
          reason: `Un rendez-vous existe déjà le ${formatDateFrShort(cursor)}`,
        };
      }
    } else if (candidate.blockedStartTime && candidate.blockedEndTime) {
      const candStart = timeToMinutes(candidate.blockedStartTime);
      const candEnd = timeToMinutes(candidate.blockedEndTime);
      const overlaps = dayInfo.blockedRanges.some(
        (br) => candStart < br.end && candEnd > br.start
      );
      if (overlaps) {
        return {
          hasConflict: true,
          conflictDate: cursor,
          reason: `Créneau déjà réservé le ${formatDateFrShort(cursor)}`,
        };
      }
    }

    cursor = addDaysToKey(cursor, 1);
    safety++;
  }

  // Vérification directe par intersection de plages de dates
  if (isAllDayOrMulti) {
    const overlap = busyIntervals.find((bi) =>
      doDateRangesOverlap(startDate, endDate, bi.startDate, bi.endDate)
    );
    if (overlap) {
      return {
        hasConflict: true,
        conflictDate: overlap.startDate,
        reason: `Chevauchement avec une réservation existante (${formatDateFrShort(
          overlap.startDate
        )})`,
      };
    }
  }

  return { hasConflict: false };
}

// Synchronise un intervalle occupé public (sans données personnelles) dans settings/calendar
// Lit toujours l'état le plus récent depuis Firestore pour ne jamais écraser les réservations existantes
export async function syncPublicBusyInterval(
  interval: BusyInterval
): Promise<void> {
  const normalized = normalizeBusyInterval(interval);
  if (!normalized) return;

  try {
    const ref = doc(db, "settings", "calendar");
    const snap = await getDoc(ref);
    const existingData = snap.exists()
      ? (snap.data() as Partial<CalendarSettingsDoc>)
      : null;

    const currentList = Array.isArray(existingData?.syncedBusyIntervals)
      ? existingData.syncedBusyIntervals
      : cachedSettings?.syncedBusyIntervals ?? [];

    const filtered = currentList.filter((item) => item.id !== normalized.id);
    const nextList =
      normalized.status === "rejected" ? filtered : [...filtered, normalized];

    await setDoc(
      ref,
      {
        syncedBusyIntervals: nextList,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    if (cachedSettings) {
      cachedSettings = {
        ...cachedSettings,
        syncedBusyIntervals: nextList,
      };
    }
  } catch {
    // Ignorer silencieusement si les règles Firestore restreignent l'écriture client sur settings
  }
}

export async function saveCalendarSettings(
  next: Partial<CalendarSettingsDoc>
): Promise<void> {
  const ref = doc(db, "settings", "calendar");
  await setDoc(
    ref,
    {
      ...next,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

let cachedSettings: CalendarSettingsDoc | null = null;
let cachedBookings: Array<Record<string, any>> | null = null;

export function useCalendarAvailability() {
  const [settings, setSettings] = useState<CalendarSettingsDoc>(
    () => cachedSettings ?? DEFAULT_CALENDAR_SETTINGS
  );
  const [bookingsDocs, setBookingsDocs] = useState<Array<Record<string, any>>>(
    () => cachedBookings ?? []
  );
  const [loadingCalendar, setLoadingCalendar] = useState<boolean>(
    () => cachedSettings === null
  );

  useEffect(() => {
    const unsubSettings = onSnapshot(
      doc(db, "settings", "calendar"),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<CalendarSettingsDoc>;
          const merged: CalendarSettingsDoc = {
            weeklySchedule: {
              ...DEFAULT_WEEKLY_SCHEDULE,
              ...(data.weeklySchedule || {}),
            },
            slotStepMinutes:
              typeof data.slotStepMinutes === "number"
                ? data.slotStepMinutes
                : 30,
            includePrepInsideWorkHours:
              typeof data.includePrepInsideWorkHours === "boolean"
                ? data.includePrepInsideWorkHours
                : true,
            blockWholeDayOnBooking:
              typeof data.blockWholeDayOnBooking === "boolean"
                ? data.blockWholeDayOnBooking
                : true,
            overrides: Array.isArray(data.overrides) ? data.overrides : [],
            serviceRules: {
              ...DEFAULT_SERVICE_RULES,
              ...(data.serviceRules || {}),
            },
            syncedBusyIntervals: Array.isArray(data.syncedBusyIntervals)
              ? data.syncedBusyIntervals
              : [],
          };
          cachedSettings = merged;
          setSettings(merged);
        } else {
          cachedSettings = DEFAULT_CALENDAR_SETTINGS;
          setSettings(DEFAULT_CALENDAR_SETTINGS);
        }
        setLoadingCalendar(false);
      },
      () => {
        cachedSettings = DEFAULT_CALENDAR_SETTINGS;
        setSettings(DEFAULT_CALENDAR_SETTINGS);
        setLoadingCalendar(false);
      }
    );

    const unsubBookings = onSnapshot(
      collection(db, "bookings"),
      (snap) => {
        const docs = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Record<string, any>),
        }));
        cachedBookings = docs;
        setBookingsDocs(docs);
      },
      () => {
        // En cas d'accès invité restreint sur bookings, syncedBusyIntervals prend le relais
      }
    );

    return () => {
      unsubSettings();
      unsubBookings();
    };
  }, []);

  const busyIntervals = useMemo(
    () => extractActiveBusyIntervals(bookingsDocs, settings),
    [bookingsDocs, settings]
  );

  return {
    settings,
    busyIntervals,
    bookingsDocs,
    loadingCalendar,
  };
}
