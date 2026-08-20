"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  BookOpen,
  Dumbbell,
  Code2,
  GraduationCap,
  Microscope,
  FlaskConical,
  Atom,
  Dna,
  Sunrise,
  Sun,
  CloudSun,
  Sunset,
  Moon,
  Flame,
  Plus,
  X,
  Check,
  Quote as QuoteIcon,
  Frown,
  Meh,
  Smile,
  Laugh,
  Angry,
  BarChart3,
  Sparkles,
  Settings,
  Shield,
  Medal,
  Gem,
  Crown,
  Trophy,
  CalendarClock,
  Trash2,
  LayoutDashboard,
  CalendarDays,
  Download,
  Upload,
} from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
} from "recharts";

// ---------- persistence shim ----------
// The original code targets a sandbox `window.storage` async API. In a normal
// browser that global doesn't exist, so we provide a localStorage-backed
// implementation with the same shape (get/set returning promises). This keeps
// all existing state-management effects intact and makes progress persist.
if (typeof window !== "undefined" && !(window as any).storage) {
  (window as any).storage = {
    async get(key: string) {
      try {
        const value = window.localStorage.getItem(key);
        return value == null ? null : { value };
      } catch {
        return null;
      }
    },
    async set(key: string, value: string) {
      try {
        window.localStorage.setItem(key, value);
        return true;
      } catch {
        return false;
      }
    },
  };
}

// ---------- constants ----------

const STORAGE_KEY = "quiet-progress-state-v3";

const CYAN = "#22D3EE";
const EMERALD = "#34D399";
const PURPLE = "#A78BFA";

const THEMES = {
  slate: { id: "slate", name: "Slate Night", bg: "#0F172A", card: "#1E293B", border: "#334155", text: "#F1F5F9", subtext: "#94A3B8", swatch: ["#0F172A", "#1E293B", "#22D3EE"] },
  midnight: { id: "midnight", name: "Midnight Violet", bg: "#130B25", card: "#1E1338", border: "#3A2A5C", text: "#F5F3FF", subtext: "#A79FC7", swatch: ["#130B25", "#1E1338", "#A78BFA"] },
  forest: { id: "forest", name: "Deep Forest", bg: "#0A1F17", card: "#123328", border: "#1F4B3A", text: "#ECFDF5", subtext: "#8FB3A3", swatch: ["#0A1F17", "#123328", "#34D399"] },
  crimson: { id: "crimson", name: "Crimson Wine", bg: "#1D0E14", card: "#2C1520", border: "#4A2338", text: "#FDF2F8", subtext: "#B98FA0", swatch: ["#1D0E14", "#2C1520", "#F472B6"] },
  ocean: { id: "ocean", name: "Deep Ocean", bg: "#071A2C", card: "#0F2942", border: "#1E3A5C", text: "#EFF6FF", subtext: "#8CA9C4", swatch: ["#071A2C", "#0F2942", "#38BDF8"] },
  light: { id: "light", name: "Daylight", bg: "#F8FAFC", card: "#FFFFFF", border: "#E2E8F0", text: "#0F172A", subtext: "#64748B", swatch: ["#F8FAFC", "#FFFFFF", "#0891B2"] },
};
const THEME_ORDER = ["slate", "midnight", "forest", "crimson", "ocean", "light"];
const DEFAULT_THEME = "slate";

const PRAYERS = [
  { id: "Fajr", icon: Sunrise, color: CYAN },
  { id: "Dhuhr", icon: Sun, color: CYAN },
  { id: "Asr", icon: CloudSun, color: CYAN },
  { id: "Maghrib", icon: Sunset, color: CYAN },
  { id: "Isha", icon: Moon, color: CYAN },
];

const DEFAULT_HABITS = [
  { id: "reading", name: "Reading", icon: "BookOpen", color: CYAN },
  { id: "exercise", name: "Exercise", icon: "Dumbbell", color: EMERALD },
  { id: "revision", name: "Revision", icon: "GraduationCap", color: PURPLE },
];

const HABIT_ICONS = { BookOpen, Dumbbell, Code2, GraduationCap, Microscope };
const HABIT_ICON_CYCLE = ["BookOpen", "Dumbbell", "Microscope", "GraduationCap"];
const HABIT_COLOR_CYCLE = [CYAN, EMERALD, PURPLE];

const SUBJECTS = [
  { id: "chemistry", name: "Chemistry", icon: FlaskConical, color: CYAN },
  { id: "physics", name: "Physics", icon: Atom, color: PURPLE },
  { id: "biology", name: "Biology", icon: Dna, color: EMERALD },
];

const POINTS_PER_ITEM = 10;

const RANKS = [
  { name: "Bronze", threshold: 0, color: "#C2793D", icon: Shield },
  { name: "Silver", threshold: 150, color: "#9CA3AF", icon: Shield },
  { name: "Gold", threshold: 350, color: "#EAB308", icon: Medal },
  { name: "Platinum", threshold: 600, color: "#22D3EE", icon: Gem },
  { name: "Diamond", threshold: 900, color: "#60A5FA", icon: Gem },
  { name: "Heroic", threshold: 1300, color: "#E11D48", icon: Crown },
  { name: "Grandmaster", threshold: 1800, color: "#F5A623", icon: Trophy },
];

function getRankInfo(points) {
  let idx = 0;
  for (let i = 0; i < RANKS.length; i++) {
    if (points >= RANKS[i].threshold) idx = i;
  }
  const current = RANKS[idx];
  const next = RANKS[idx + 1] || null;
  const progressPct = next
    ? Math.round(((points - current.threshold) / (next.threshold - current.threshold)) * 100)
    : 100;
  return { current, next, progressPct, index: idx };
}

const MOODS = [
  { value: 1, label: "Rough", icon: Angry, color: "#F87171" },
  { value: 2, label: "Low", icon: Frown, color: "#FB923C" },
  { value: 3, label: "Okay", icon: Meh, color: "#FACC15" },
  { value: 4, label: "Good", icon: Smile, color: "#34D399" },
  { value: 5, label: "Great", icon: Laugh, color: "#22D3EE" },
];

const QUOTES = [
  "Small, quiet steps compound into large, loud results.",
  "Consistency is a form of self-respect.",
  "You don't need a perfect day. You need an honest one.",
  "Discipline is choosing between what you want now and what you want most.",
  "Progress hides in the days that felt uneventful.",
  "Show up for yourself the way you'd show up for someone you love.",
  "The habit doesn't care how you feel. Do it anyway.",
  "Every checkbox is a vote for who you're becoming.",
  "Stillness on the outside, momentum on the inside.",
  "What you repeat, you become.",
];

const WORDS = [
  { word: "Eloquent", meaning: "Fluent and persuasive in speaking or writing.", example: "Her eloquent speech won over the whole room." },
  { word: "Meticulous", meaning: "Showing great attention to detail.", example: "He's meticulous about keeping his notes organized." },
  { word: "Resilient", meaning: "Able to recover quickly from difficulties.", example: "She stayed resilient even after a tough week." },
  { word: "Candid", meaning: "Truthful and straightforward.", example: "I appreciate how candid you were about the problem." },
  { word: "Pragmatic", meaning: "Dealing with things in a sensible, realistic way.", example: "Let's take a pragmatic approach and just start." },
  { word: "Empathy", meaning: "The ability to understand and share someone else's feelings.", example: "Good doctors treat patients with empathy." },
  { word: "Ambivalent", meaning: "Having mixed feelings about something.", example: "I'm ambivalent about moving to a new city." },
  { word: "Articulate", meaning: "Able to express thoughts clearly and effectively.", example: "She's remarkably articulate for her age." },
  { word: "Diligent", meaning: "Showing steady care and effort in your work.", example: "His diligent studying paid off on the exam." },
  { word: "Serendipity", meaning: "Finding something good by a lucky chance.", example: "Meeting my best friend was pure serendipity." },
  { word: "Tenacity", meaning: "Persistence and determination.", example: "It took real tenacity to finish that project." },
  { word: "Nuance", meaning: "A subtle difference in meaning or tone.", example: "A good translator catches every nuance." },
  { word: "Candor", meaning: "Openness and honesty in speech.", example: "He spoke with surprising candor about his mistakes." },
  { word: "Prudent", meaning: "Careful and sensible about future consequences.", example: "Saving a little each month is a prudent habit." },
  { word: "Astute", meaning: "Having sharp judgment and good sense.", example: "That was an astute observation." },
];

const DAY_ACCENTS = ["#8B5CF6", "#3B82F6", "#22D3EE", "#34D399", "#84CC16", "#F59E0B", "#F97316"]; // Sun..Sat
const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// ---------- helpers ----------

function formatDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function dayOfYear(d) {
  const start = new Date(d.getFullYear(), 0, 0);
  const diff = d - start;
  return Math.floor(diff / 86400000);
}

function lastNDates(n) {
  const out = [];
  const cursor = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(cursor);
    d.setDate(cursor.getDate() - i);
    out.push(formatDate(d));
  }
  return out;
}

function currentWeekDates() {
  const now = new Date();
  const sunday = new Date(now);
  sunday.setDate(now.getDate() - now.getDay());
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(sunday);
    d.setDate(sunday.getDate() + i);
    return formatDate(d);
  });
}

function weekdayLabel(dateStr) {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString(undefined, { weekday: "short" }).slice(0, 2);
}

function calcStreak(habitId, completions) {
  let streak = 0;
  const cursor = new Date();
  const todayKey = formatDate(cursor);
  if (!completions[todayKey]?.[habitId]) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (true) {
    const k = formatDate(cursor);
    if (completions[k]?.[habitId]) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

function calcTotalPoints(completions, prayerCompletions, subjectCompletions) {
  let count = 0;
  for (const date in completions) count += Object.values(completions[date]).filter(Boolean).length;
  for (const date in prayerCompletions) count += Object.values(prayerCompletions[date]).filter(Boolean).length;
  for (const date in subjectCompletions) count += Object.values(subjectCompletions[date]).filter(Boolean).length;
  return count * POINTS_PER_ITEM;
}

function daysUntil(dateStr, todayKey) {
  const d1 = new Date(dateStr + "T00:00:00");
  const d2 = new Date(todayKey + "T00:00:00");
  return Math.round((d1 - d2) / 86400000);
}

// ---------- small UI atoms ----------

function GlowCheckbox({ checked, onClick, color, borderColor, size = 22 }) {
  return (
    <button
      onClick={onClick}
      className="relative flex items-center justify-center rounded-md border transition-all duration-200 shrink-0"
      style={{
        width: size,
        height: size,
        borderColor: checked ? color : borderColor,
        background: checked ? `${color}22` : "transparent",
        boxShadow: checked ? `0 0 10px ${color}66` : "none",
      }}
      aria-pressed={checked}
    >
      {checked && <Check size={size * 0.7} strokeWidth={3} color={color} />}
    </button>
  );
}

function SectionLabel({ children, subtext }) {
  return (
    <p className="text-[11px] uppercase tracking-[0.18em] font-semibold mb-3" style={{ color: subtext }}>
      {children}
    </p>
  );
}

function MiniRing({ pct, color, theme, size = 84 }) {
  const r = (size - 10) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - pct / 100);
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={theme.border} strokeWidth="7" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 0.5s ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-sm font-bold" style={{ color: theme.text }}>
          {pct}%
        </span>
      </div>
    </div>
  );
}

// original glowing winged phoenix crest, inspired by — not copied from — Free Fire's Heroic badge.
// Crimson diamond shield, white phoenix with spread wings, and an arc of five gold stars.
function HeroicIcon({ size = 40 }) {
  const uid = "heroic";
  // five stars arranged in a shallow arc along the lower shield
  const stars = [
    { x: 28, y: 74, r: 4.4 },
    { x: 39.5, y: 79, r: 4.8 },
    { x: 50, y: 81, r: 5.2 },
    { x: 60.5, y: 79, r: 4.8 },
    { x: 72, y: 74, r: 4.4 },
  ];
  const starPath = (cx, cy, r) => {
    let d = "";
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r : r * 0.45;
      const a = (Math.PI / 5) * i - Math.PI / 2;
      d += `${i === 0 ? "M" : "L"}${(cx + rad * Math.cos(a)).toFixed(2)} ${(cy + rad * Math.sin(a)).toFixed(2)} `;
    }
    return d + "Z";
  };
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className="rank-glow-heroic" aria-hidden="true">
      <defs>
        <radialGradient id={`${uid}Field`} cx="50%" cy="42%" r="70%">
          <stop offset="0%" stopColor="#F0426B" />
          <stop offset="45%" stopColor="#C81E37" />
          <stop offset="100%" stopColor="#5E0A1B" />
        </radialGradient>
        <linearGradient id={`${uid}Bevel`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FF7A93" />
          <stop offset="100%" stopColor="#7A0E22" />
        </linearGradient>
        <linearGradient id={`${uid}Wing`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="70%" stopColor="#FFE3EA" />
          <stop offset="100%" stopColor="#F7A8BC" />
        </linearGradient>
        <linearGradient id={`${uid}Star`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFF1B8" />
          <stop offset="50%" stopColor="#F6C445" />
          <stop offset="100%" stopColor="#B7791F" />
        </linearGradient>
      </defs>

      {/* pulsing outer aura */}
      <circle className="rank-aura" cx="50" cy="46" r="30" fill="#EF4444" opacity="0.5" />

      {/* diamond shield */}
      <path
        d="M50 4 L92 34 L74 88 L50 96 L26 88 L8 34 Z"
        fill={`url(#${uid}Bevel)`}
      />
      <path
        d="M50 10 L86 36 L70 84 L50 91 L30 84 L14 36 Z"
        fill={`url(#${uid}Field)`}
        stroke="#FF8FA3"
        strokeWidth="1"
        strokeOpacity="0.6"
      />

      {/* radiating light streaks behind the phoenix */}
      <g stroke="#FFC9D4" strokeWidth="1.1" opacity="0.55" strokeLinecap="round">
        <line x1="50" y1="34" x2="50" y2="12" />
        <line x1="38" y1="36" x2="24" y2="20" />
        <line x1="62" y1="36" x2="76" y2="20" />
        <line x1="32" y1="44" x2="15" y2="40" />
        <line x1="68" y1="44" x2="85" y2="40" />
      </g>

      {/* phoenix: spread wings, head up, forked tail */}
      <g fill={`url(#${uid}Wing)`} stroke="#E9506E" strokeWidth="0.6" strokeLinejoin="round">
        {/* left wing */}
        <path d="M49 40 L30 26 L34 34 L20 30 L28 40 L18 40 L30 48 L22 50 L40 54 L49 50 Z" />
        {/* right wing (mirror) */}
        <path d="M51 40 L70 26 L66 34 L80 30 L72 40 L82 40 L70 48 L78 50 L60 54 L51 50 Z" />
        {/* head + crest */}
        <path d="M50 20 L46 30 L50 34 L54 30 Z" />
        {/* body */}
        <path d="M45 40 L50 36 L55 40 L54 58 L50 66 L46 58 Z" />
        {/* forked tail */}
        <path d="M46 58 L42 72 L48 64 L50 74 L52 64 L58 72 L54 58 L50 62 Z" />
      </g>

      {/* five gold stars */}
      <g stroke="#7A4B10" strokeWidth="0.5" strokeLinejoin="round">
        {stars.map((s, i) => (
          <path key={i} d={starPath(s.x, s.y, s.r)} fill={`url(#${uid}Star)`} />
        ))}
      </g>

      {/* twinkles */}
      <g fill="#FFFFFF">
        <circle cx="30" cy="30" r="1.4" opacity="0.9">
          <animate attributeName="opacity" values="0.2;1;0.2" dur="1.8s" repeatCount="indefinite" />
        </circle>
        <circle cx="72" cy="34" r="1.2" opacity="0.7">
          <animate attributeName="opacity" values="1;0.2;1" dur="2.2s" repeatCount="indefinite" />
        </circle>
        <circle cx="60" cy="24" r="1" opacity="0.8">
          <animate attributeName="opacity" values="0.3;1;0.3" dur="1.5s" repeatCount="indefinite" />
        </circle>
      </g>
    </svg>
  );
}

// original glowing winged crest, inspired by — not copied from — Free Fire's Grandmaster icon.
// Layered gold/fire wings forming a downward crest with a white lotus crown at the center.
function GrandmasterIcon({ size = 40 }) {
  const uid = "gm";
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className="rank-glow-gm" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}Gold`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFE9A8" />
          <stop offset="40%" stopColor="#F5A623" />
          <stop offset="100%" stopColor="#8A4708" />
        </linearGradient>
        <linearGradient id={`${uid}Fire`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFC24B" />
          <stop offset="100%" stopColor="#E4620E" />
        </linearGradient>
        <radialGradient id={`${uid}Core`} cx="50%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#FFF6DE" />
          <stop offset="100%" stopColor="#F3D08A" />
        </radialGradient>
        <linearGradient id={`${uid}Lotus`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="70%" stopColor="#FFF4D6" />
          <stop offset="100%" stopColor="#F4CE86" />
        </linearGradient>
      </defs>

      {/* pulsing outer aura */}
      <circle className="rank-aura" cx="50" cy="50" r="30" fill="#F5A623" opacity="0.45" />

      {/* outer jagged wings (fire tone) */}
      <path
        d="M50 8
           L70 16 L64 30 L84 22 L74 42 L92 40 L78 60 L88 74 L70 68 L74 92 L50 80
           L26 92 L30 68 L12 74 L22 60 L8 40 L26 42 L16 22 L36 30 L30 16 Z"
        fill={`url(#${uid}Fire)`}
        stroke="#7A3E05"
        strokeWidth="1"
        strokeLinejoin="round"
      />

      {/* inner gold crest */}
      <path
        d="M50 16
           L66 24 L62 38 L78 46 L66 60 L74 80 L50 70
           L26 80 L34 60 L22 46 L38 38 L34 24 Z"
        fill={`url(#${uid}Gold)`}
        stroke="#B8710B"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />

      {/* glowing inner core */}
      <path d="M50 26 L60 40 L50 66 L40 40 Z" fill={`url(#${uid}Core)`} opacity="0.9" />

      {/* white lotus crown: sharp upward petals */}
      <g fill={`url(#${uid}Lotus)`} stroke="#D9A94E" strokeWidth="0.5" strokeLinejoin="round">
        <path d="M50 22 L56 46 L50 62 L44 46 Z" />
        <path d="M50 30 L64 44 L55 52 L50 42 Z" />
        <path d="M50 30 L36 44 L45 52 L50 42 Z" />
        <path d="M50 34 L70 40 L60 50 L52 40 Z" opacity="0.9" />
        <path d="M50 34 L30 40 L40 50 L48 40 Z" opacity="0.9" />
      </g>

      {/* sparkles */}
      <g fill="#FFFFFF">
        <circle cx="34" cy="34" r="1.5" opacity="0.9">
          <animate attributeName="opacity" values="0.2;1;0.2" dur="1.7s" repeatCount="indefinite" />
        </circle>
        <circle cx="68" cy="38" r="1.3" opacity="0.7">
          <animate attributeName="opacity" values="1;0.2;1" dur="2.1s" repeatCount="indefinite" />
        </circle>
        <circle cx="58" cy="70" r="1.1" opacity="0.8">
          <animate attributeName="opacity" values="0.3;1;0.3" dur="1.4s" repeatCount="indefinite" />
        </circle>
        <circle cx="40" cy="66" r="1" opacity="0.6">
          <animate attributeName="opacity" values="1;0.3;1" dur="1.9s" repeatCount="indefinite" />
        </circle>
      </g>
    </svg>
  );
}

// ---------- rank detail modal ----------

function RankModal({ theme, rankInfo, totalPoints, onClose }) {
  const ranksToGo = RANKS.length - 1 - rankInfo.index;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.6)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl border p-6 max-h-[85vh] overflow-y-auto"
        style={{ background: theme.card, borderColor: theme.border }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <SectionLabel subtext={theme.subtext}>Your Rank</SectionLabel>
          <button onClick={onClose} style={{ color: theme.subtext }} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="flex flex-col items-center text-center mb-6">
          {rankInfo.current.name === "Grandmaster" ? (
            <GrandmasterIcon size={72} />
          ) : rankInfo.current.name === "Heroic" ? (
            <HeroicIcon size={72} />
          ) : (
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center"
              style={{ background: `${rankInfo.current.color}22` }}
            >
              <rankInfo.current.icon size={32} color={rankInfo.current.color} />
            </div>
          )}
          <p className="text-2xl font-bold mt-3" style={{ color: theme.text }}>
            {rankInfo.current.name}
          </p>
          <p className="text-xs tabular-nums" style={{ color: theme.subtext }}>
            {totalPoints} pts total
          </p>

          {rankInfo.next ? (
            <>
              <div className="w-full h-1.5 rounded-full overflow-hidden mt-4" style={{ background: theme.border }}>
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${rankInfo.progressPct}%`, background: rankInfo.current.color, boxShadow: `0 0 8px ${rankInfo.current.color}99` }}
                />
              </div>
              <p className="text-xs mt-2" style={{ color: theme.subtext }}>
                {rankInfo.next.threshold - totalPoints} pts to {rankInfo.next.name}
              </p>
              <p className="text-xs font-semibold mt-1" style={{ color: PURPLE }}>
                {ranksToGo} rank{ranksToGo === 1 ? "" : "s"} to go until Grandmaster
              </p>
            </>
          ) : (
            <p className="text-xs font-semibold mt-3" style={{ color: RANKS[RANKS.length - 1].color }}>
              You've reached the top rank.
            </p>
          )}
        </div>

        <div className="space-y-2">
          {RANKS.slice()
            .reverse()
            .map((r) => {
              const actualIndex = RANKS.indexOf(r);
              const achieved = actualIndex <= rankInfo.index;
              const isCurrent = actualIndex === rankInfo.index;
              const Icon = r.icon;
              return (
                <div
                  key={r.name}
                  className="flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-opacity"
                  style={{
                    borderColor: isCurrent ? r.color : theme.border,
                    background: isCurrent ? `${r.color}1A` : "transparent",
                    opacity: achieved ? 1 : 0.4,
                  }}
                >
                  {r.name === "Grandmaster" ? <GrandmasterIcon size={30} /> : r.name === "Heroic" ? <HeroicIcon size={30} /> : <Icon size={20} color={r.color} />}
                  <div className="flex-1">
                    <p className="text-sm font-semibold" style={{ color: theme.text }}>
                      {r.name}
                    </p>
                    <p className="text-[10px] tabular-nums" style={{ color: theme.subtext }}>
                      {r.threshold}+ pts
                    </p>
                  </div>
                  {isCurrent && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: r.color, color: "#0F172A" }}>
                      YOU
                    </span>
                  )}
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}

// ---------- main component ----------

export default function QuietProgressDashboard() {
  const [loaded, setLoaded] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [themeId, setThemeId] = useState(DEFAULT_THEME);
  const [showSettings, setShowSettings] = useState(false);
  const [showRankModal, setShowRankModal] = useState(false);
  const [activeTab, setActiveTab] = useState("dashboard"); // 'dashboard' | 'weekly'
  const [habits, setHabits] = useState(DEFAULT_HABITS);
  const [completions, setCompletions] = useState({});
  const [prayerCompletions, setPrayerCompletions] = useState({});
  const [moodEntries, setMoodEntries] = useState({});
  const [subjectCompletions, setSubjectCompletions] = useState({});
  const [vitals, setVitals] = useState({}); // {date: {energy, focus, motivation}}
  const [exams, setExams] = useState([]);
  const [showAddHabit, setShowAddHabit] = useState(false);
  const [newHabitName, setNewHabitName] = useState("");
  const [showAddExam, setShowAddExam] = useState(false);
  const [newExamName, setNewExamName] = useState("");
  const [newExamDate, setNewExamDate] = useState("");
  const [justRankedUp, setJustRankedUp] = useState(false);
  const prevRankRef = useRef(null);
  const saveTimer = useRef(null);
  const touchStartX = useRef(null);

  const theme = THEMES[themeId] || THEMES[DEFAULT_THEME];
  const today = new Date();
  const todayKey = formatDate(today);

  // load once
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const result = await window.storage.get(STORAGE_KEY, false);
        if (!cancelled && result?.value) {
          const parsed = JSON.parse(result.value);
          if (parsed.habits) setHabits(parsed.habits);
          if (parsed.completions) setCompletions(parsed.completions);
          if (parsed.prayerCompletions) setPrayerCompletions(parsed.prayerCompletions);
          if (parsed.moodEntries) setMoodEntries(parsed.moodEntries);
          if (parsed.subjectCompletions) setSubjectCompletions(parsed.subjectCompletions);
          if (parsed.vitals) setVitals(parsed.vitals);
          if (parsed.exams) setExams(parsed.exams);
          if (parsed.themeId && THEMES[parsed.themeId]) setThemeId(parsed.themeId);
        }
      } catch (e) {
        // no saved state yet
      } finally {
        if (!cancelled) setLoaded(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // debounced save
  useEffect(() => {
    if (!loaded) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try {
        const payload = JSON.stringify({
          habits, completions, prayerCompletions, moodEntries,
          subjectCompletions, vitals, exams, themeId,
        });
        const result = await window.storage.set(STORAGE_KEY, payload, false);
        setSaveError(!result);
      } catch (e) {
        setSaveError(true);
      }
    }, 400);
    return () => clearTimeout(saveTimer.current);
  }, [habits, completions, prayerCompletions, moodEntries, subjectCompletions, vitals, exams, themeId, loaded]);

  const togglePrayer = useCallback((id, dateStr = todayKey) => {
    setPrayerCompletions((prev) => ({ ...prev, [dateStr]: { ...prev[dateStr], [id]: !prev[dateStr]?.[id] } }));
  }, [todayKey]);

  const toggleHabit = useCallback((id, dateStr = todayKey) => {
    setCompletions((prev) => ({ ...prev, [dateStr]: { ...prev[dateStr], [id]: !prev[dateStr]?.[id] } }));
  }, [todayKey]);

  const toggleSubject = useCallback((id, dateStr = todayKey) => {
    setSubjectCompletions((prev) => ({ ...prev, [dateStr]: { ...prev[dateStr], [id]: !prev[dateStr]?.[id] } }));
  }, [todayKey]);

  const setMood = useCallback((value) => {
    setMoodEntries((prev) => ({ ...prev, [todayKey]: prev[todayKey] === value ? undefined : value }));
  }, [todayKey]);

  const setVital = useCallback((dateStr, key, value) => {
    setVitals((prev) => ({ ...prev, [dateStr]: { ...prev[dateStr], [key]: value } }));
  }, []);

  const addHabit = () => {
    const name = newHabitName.trim();
    if (!name) return;
    const idx = habits.length;
    const id = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now()}`;
    setHabits((prev) => [...prev, { id, name, icon: HABIT_ICON_CYCLE[idx % HABIT_ICON_CYCLE.length], color: HABIT_COLOR_CYCLE[idx % HABIT_COLOR_CYCLE.length] }]);
    setNewHabitName("");
    setShowAddHabit(false);
  };

  const removeHabit = (id) => setHabits((prev) => prev.filter((h) => h.id !== id));

  const addExam = () => {
    const name = newExamName.trim();
    if (!name || !newExamDate) return;
    setExams((prev) => [...prev, { id: `${Date.now()}`, name, date: newExamDate }]);
    setNewExamName("");
    setNewExamDate("");
    setShowAddExam(false);
  };

  const removeExam = (id) => setExams((prev) => prev.filter((e) => e.id !== id));

  // ---- backup: export / import all data as a .json file ----
  const fileInputRef = useRef(null);
  const [backupMsg, setBackupMsg] = useState(null); // { type: 'ok' | 'error', text }

  const exportBackup = () => {
    try {
      const payload = {
        // versioned envelope so future imports can be validated/migrated
        app: "quiet-progress-dashboard",
        storageKey: STORAGE_KEY,
        version: 3,
        exportedAt: new Date().toISOString(),
        data: { habits, completions, prayerCompletions, moodEntries, subjectCompletions, vitals, exams, themeId },
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `quiet-progress-backup-${todayKey}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setBackupMsg({ type: "ok", text: "Backup downloaded." });
    } catch (err) {
      setBackupMsg({ type: "error", text: "Couldn't create the backup file." });
    }
  };

  const importBackup = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        // accept either the versioned envelope { data: {...} } or a raw state object
        const d = parsed && typeof parsed === "object" && parsed.data ? parsed.data : parsed;
        if (!d || typeof d !== "object") throw new Error("bad shape");

        if (d.habits) setHabits(d.habits);
        if (d.completions) setCompletions(d.completions);
        if (d.prayerCompletions) setPrayerCompletions(d.prayerCompletions);
        if (d.moodEntries) setMoodEntries(d.moodEntries);
        if (d.subjectCompletions) setSubjectCompletions(d.subjectCompletions);
        if (d.vitals) setVitals(d.vitals);
        if (d.exams) setExams(d.exams);
        if (d.themeId && THEMES[d.themeId]) setThemeId(d.themeId);

        // the debounced save effect will persist the restored data to localStorage
        setBackupMsg({ type: "ok", text: "Progress restored from backup." });
      } catch (err) {
        setBackupMsg({ type: "error", text: "That file isn't a valid backup." });
      }
    };
    reader.onerror = () => setBackupMsg({ type: "error", text: "Couldn't read that file." });
    reader.readAsText(file);
  };

  const todayPrayers = prayerCompletions[todayKey] || {};
  const todayHabits = completions[todayKey] || {};
  const todaySubjects = subjectCompletions[todayKey] || {};

  const prayersDone = PRAYERS.filter((p) => todayPrayers[p.id]).length;
  const habitsDone = habits.filter((h) => todayHabits[h.id]).length;
  const subjectsDone = SUBJECTS.filter((s) => todaySubjects[s.id]).length;
  const totalItems = PRAYERS.length + habits.length + SUBJECTS.length;
  const totalDone = prayersDone + habitsDone + subjectsDone;
  const overallPct = totalItems === 0 ? 0 : Math.round((totalDone / totalItems) * 100);

  const donutData = [
    { name: "Done", value: totalDone },
    { name: "Remaining", value: Math.max(totalItems - totalDone, 0) },
  ];

  const weekDates = lastNDates(7);
  const barData = weekDates.map((dateStr) => {
    const dayCompletions = completions[dateStr] || {};
    const daySubjects = subjectCompletions[dateStr] || {};
    const completed = habits.filter((h) => dayCompletions[h.id]).length + SUBJECTS.filter((s) => daySubjects[s.id]).length;
    return { day: weekdayLabel(dateStr), completed, target: habits.length + SUBJECTS.length, isToday: dateStr === todayKey };
  });

  const totalPoints = calcTotalPoints(completions, prayerCompletions, subjectCompletions);
  const rankInfo = getRankInfo(totalPoints);

  useEffect(() => {
    if (!loaded) return;
    if (prevRankRef.current !== null && rankInfo.index > prevRankRef.current) {
      setJustRankedUp(true);
      const t = setTimeout(() => setJustRankedUp(false), 2400);
      return () => clearTimeout(t);
    }
    prevRankRef.current = rankInfo.index;
  }, [rankInfo.index, loaded]);

  const moodDates = lastNDates(14);
  const moodChartData = moodDates.map((dateStr) => ({ day: weekdayLabel(dateStr), mood: moodEntries[dateStr] ?? null }));
  const todayMood = moodEntries[todayKey];

  const wordOfDay = WORDS[dayOfYear(today) % WORDS.length];

  const trendDates = lastNDates(14);
  const totalPossiblePerDay = PRAYERS.length + habits.length + SUBJECTS.length;
  const progressTrendData = trendDates.map((dateStr) => {
    const dayPrayers = prayerCompletions[dateStr] || {};
    const dayHabits = completions[dateStr] || {};
    const daySubjects = subjectCompletions[dateStr] || {};
    const done = PRAYERS.filter((p) => dayPrayers[p.id]).length + habits.filter((h) => dayHabits[h.id]).length + SUBJECTS.filter((s) => daySubjects[s.id]).length;
    return { day: weekdayLabel(dateStr), pct: totalPossiblePerDay === 0 ? 0 : Math.round((done / totalPossiblePerDay) * 100) };
  });

  const analysisData = [
    {
      name: "Prayers",
      pct: Math.round((weekDates.reduce((sum, d) => sum + Object.values(prayerCompletions[d] || {}).filter(Boolean).length, 0) / (PRAYERS.length * 7)) * 100),
      color: CYAN,
    },
    ...habits.map((h) => ({ name: h.name, pct: Math.round((weekDates.filter((d) => completions[d]?.[h.id]).length / 7) * 100), color: h.color })),
    ...SUBJECTS.map((s) => ({ name: s.name, pct: Math.round((weekDates.filter((d) => subjectCompletions[d]?.[s.id]).length / 7) * 100), color: s.color })),
  ].sort((a, b) => b.pct - a.pct);

  const upcomingExams = exams
    .map((e) => ({ ...e, daysLeft: daysUntil(e.date, todayKey) }))
    .filter((e) => e.daysLeft >= 0)
    .sort((a, b) => a.daysLeft - b.daysLeft);

  const quote = QUOTES[dayOfYear(today) % QUOTES.length];
  const dateDisplay = today.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });

  const ringCircumference = 2 * Math.PI * 54;
  const ringOffset = ringCircumference * (1 - overallPct / 100);
  const RankIcon = rankInfo.current.icon;

  // ---- week grid tab data ----
  const weekGridDates = currentWeekDates();
  const ALL_TASKS = [
    ...PRAYERS.map((p) => ({ id: p.id, name: p.id, kind: "prayer", color: CYAN, Icon: p.icon })),
    ...habits.map((h) => ({ id: h.id, name: h.name, kind: "habit", color: h.color, Icon: HABIT_ICONS[h.icon] || BookOpen })),
    ...SUBJECTS.map((s) => ({ id: s.id, name: s.name, kind: "subject", color: s.color, Icon: s.icon })),
  ];
  const isTaskChecked = (task, dateStr) => {
    if (task.kind === "prayer") return !!prayerCompletions[dateStr]?.[task.id];
    if (task.kind === "habit") return !!completions[dateStr]?.[task.id];
    return !!subjectCompletions[dateStr]?.[task.id];
  };
  const toggleTask = (task, dateStr) => {
    if (task.kind === "prayer") togglePrayer(task.id, dateStr);
    else if (task.kind === "habit") toggleHabit(task.id, dateStr);
    else toggleSubject(task.id, dateStr);
  };

  const weeklyBarData = weekGridDates.map((d, i) => {
    const completedCount = ALL_TASKS.filter((t) => isTaskChecked(t, d)).length;
    return { day: WEEKDAY_NAMES[i].slice(0, 3), completed: completedCount, target: ALL_TASKS.length };
  });
  const weeklyCompletedTotal = weeklyBarData.reduce((s, d) => s + d.completed, 0);
  const weeklyPossibleTotal = ALL_TASKS.length * 7;
  const weeklyPct = weeklyPossibleTotal === 0 ? 0 : Math.round((weeklyCompletedTotal / weeklyPossibleTotal) * 100);
  const weeklyRingC = 2 * Math.PI * 62;
  const weeklyRingOffset = weeklyRingC * (1 - weeklyPct / 100);

  const vitalsChartData = weekGridDates.map((d, i) => ({
    day: WEEKDAY_NAMES[i].slice(0, 3),
    Energy: vitals[d]?.energy ?? null,
    Focus: vitals[d]?.focus ?? null,
    Motivation: vitals[d]?.motivation ?? null,
  }));

  const onTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e) => {
    if (touchStartX.current == null) return;
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(delta) > 60) {
      setActiveTab((t) => (delta < 0 ? "weekly" : "dashboard"));
    }
    touchStartX.current = null;
  };

  return (
    <div className="min-h-screen w-full font-sans" style={{ background: theme.bg, color: theme.text }}>
      <div className="max-w-6xl mx-auto px-5 py-8 md:px-8 md:py-10">
        {/* ---------- tab switcher ---------- */}
        <div className="flex items-center gap-2 mb-5">
          <button
            onClick={() => setActiveTab("dashboard")}
            className="flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold border transition-colors"
            style={{
              borderColor: activeTab === "dashboard" ? PURPLE : theme.border,
              background: activeTab === "dashboard" ? `${PURPLE}22` : "transparent",
              color: activeTab === "dashboard" ? theme.text : theme.subtext,
            }}
          >
            <LayoutDashboard size={14} /> Dashboard
          </button>
          <button
            onClick={() => setActiveTab("weekly")}
            className="flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold border transition-colors"
            style={{
              borderColor: activeTab === "weekly" ? PURPLE : theme.border,
              background: activeTab === "weekly" ? `${PURPLE}22` : "transparent",
              color: activeTab === "weekly" ? theme.text : theme.subtext,
            }}
          >
            <CalendarDays size={14} /> Week Grid
          </button>
          <span className="text-[10px] ml-1 hidden sm:inline" style={{ color: theme.subtext }}>
            (swipe on mobile)
          </span>
        </div>

        <div onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        {activeTab === "dashboard" && (
        <>
        {/* ---------- header ---------- */}
        <header className="rounded-2xl border p-6 md:p-8 mb-6 relative overflow-hidden" style={{ background: theme.card, borderColor: theme.border }}>
          <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl opacity-20" style={{ background: PURPLE }} />

          <div className="absolute top-5 right-5 z-20">
            <button
              onClick={() => setShowSettings((s) => !s)}
              className="w-9 h-9 rounded-full flex items-center justify-center border transition-colors"
              style={{ borderColor: theme.border, background: `${theme.bg}88`, color: theme.subtext }}
              aria-label="Settings"
            >
              <Settings size={16} />
            </button>

            {showSettings && (
              <div className="absolute right-0 mt-2 w-64 rounded-xl border p-4 shadow-2xl max-h-[75vh] overflow-y-auto" style={{ background: theme.bg, borderColor: theme.border }}>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: theme.subtext }}>Theme</span>
                  <button onClick={() => setShowSettings(false)} style={{ color: theme.subtext }}><X size={14} /></button>
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {THEME_ORDER.map((tid) => {
                    const t = THEMES[tid];
                    const active = tid === themeId;
                    return (
                      <button
                        key={tid}
                        onClick={() => setThemeId(tid)}
                        className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 border transition-colors"
                        style={{ borderColor: active ? PURPLE : theme.border, background: active ? `${PURPLE}1A` : "transparent" }}
                      >
                        <span className="flex shrink-0 -space-x-1">
                          {t.swatch.map((c, i) => (
                            <span key={i} className="w-4 h-4 rounded-full border" style={{ background: c, borderColor: theme.bg }} />
                          ))}
                        </span>
                        <span className="text-xs font-medium" style={{ color: theme.text }}>{t.name}</span>
                      </button>
                    );
                  })}
                </div>

                {/* ---- backup / restore ---- */}
                <div className="mt-4 pt-4 border-t" style={{ borderColor: theme.border }}>
                  <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: theme.subtext }}>Backup</span>
                  <p className="text-[11px] leading-relaxed mt-1 mb-3" style={{ color: theme.subtext }}>
                    Move your progress between devices by exporting a file and importing it on the other device.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={exportBackup}
                      className="flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 border text-xs font-semibold transition-colors"
                      style={{ borderColor: theme.border, color: theme.text, background: `${theme.card}` }}
                    >
                      <Download size={13} /> Export
                    </button>
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 border text-xs font-semibold transition-colors"
                      style={{ borderColor: theme.border, color: theme.text, background: `${theme.card}` }}
                    >
                      <Upload size={13} /> Import
                    </button>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={(e) => {
                      importBackup(e.target.files?.[0]);
                      e.target.value = ""; // allow re-importing the same file
                    }}
                  />
                  {backupMsg && (
                    <p
                      className="text-[11px] mt-2.5 leading-relaxed"
                      style={{ color: backupMsg.type === "error" ? "#F87171" : EMERALD }}
                    >
                      {backupMsg.text}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-6 pr-8">
            <div>
              <SectionLabel subtext={theme.subtext}>{dateDisplay}</SectionLabel>
              <h1 className="text-3xl md:text-4xl font-bold tracking-tight" style={{ color: theme.text }}>Quiet Progress Dashboard</h1>
              <div className="mt-4 flex items-start gap-2 max-w-md">
                <QuoteIcon size={16} className="mt-1 shrink-0" style={{ color: PURPLE }} />
                <p className="text-sm italic leading-relaxed" style={{ color: theme.subtext }}>{quote}</p>
              </div>
            </div>

            <div className="flex items-center gap-5 shrink-0 self-center">
              <button onClick={() => setShowRankModal(true)} className="hidden sm:flex flex-col items-end gap-2 w-36 text-left">
                <div
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border transition-all duration-500"
                  style={{
                    borderColor: justRankedUp ? rankInfo.current.color : theme.border,
                    background: justRankedUp ? `${rankInfo.current.color}22` : `${theme.bg}55`,
                    boxShadow: justRankedUp ? `0 0 16px ${rankInfo.current.color}99` : "none",
                  }}
                >
                  {rankInfo.current.name === "Grandmaster" ? <GrandmasterIcon size={16} /> : rankInfo.current.name === "Heroic" ? <HeroicIcon size={16} /> : <RankIcon size={13} color={rankInfo.current.color} />}
                  <span className="text-xs font-bold" style={{ color: theme.text }}>{rankInfo.current.name}</span>
                </div>
                <div className="w-full h-1 rounded-full overflow-hidden" style={{ background: theme.border }}>
                  <div className="h-full rounded-full transition-all duration-500" style={{ width: `${rankInfo.progressPct}%`, background: rankInfo.current.color, boxShadow: `0 0 6px ${rankInfo.current.color}99` }} />
                </div>
                <span className="text-[10px]" style={{ color: theme.subtext }}>{rankInfo.next ? `Next: ${rankInfo.next.name}` : "Max rank"}</span>
              </button>

              <div className="relative w-32 h-32">
                <svg viewBox="0 0 120 120" className="w-32 h-32 -rotate-90" style={{ filter: overallPct > 0 ? "drop-shadow(0 0 8px rgba(34,211,238,0.45))" : "none" }}>
                  <circle cx="60" cy="60" r="54" fill="none" stroke={theme.border} strokeWidth="8" />
                  <circle cx="60" cy="60" r="54" fill="none" stroke="url(#ringGradient)" strokeWidth="8" strokeLinecap="round" strokeDasharray={ringCircumference} strokeDashoffset={ringOffset} style={{ transition: "stroke-dashoffset 0.6s ease" }} />
                  <defs>
                    <linearGradient id="ringGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor={CYAN} />
                      <stop offset="50%" stopColor={EMERALD} />
                      <stop offset="100%" stopColor={PURPLE} />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold tabular-nums" style={{ color: theme.text }}>{overallPct}%</span>
                  <span className="text-[10px] uppercase tracking-wider" style={{ color: theme.subtext }}>today</span>
                </div>
              </div>
            </div>
          </div>

          {justRankedUp && (
            <div className="relative mt-4 text-center text-xs font-semibold tracking-wide py-2 rounded-lg border animate-pulse" style={{ borderColor: `${rankInfo.current.color}55`, background: `${rankInfo.current.color}1A`, color: rankInfo.current.color }}>
              Ranked up — you're now {rankInfo.current.name}.
            </div>
          )}
        </header>

        {/* ---------- 14-day progress trend ---------- */}
        <div className="rounded-2xl border p-6 mb-6" style={{ background: theme.card, borderColor: theme.border }}>
          <div className="flex items-center justify-between mb-1">
            <SectionLabel subtext={theme.subtext}>14-Day Progress</SectionLabel>
            <span className="text-xs" style={{ color: theme.subtext }}>Fills in automatically as you check things off.</span>
          </div>
          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={progressTrendData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id="progressGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={EMERALD} stopOpacity={0.5} />
                    <stop offset="100%" stopColor={EMERALD} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke={theme.border} strokeDasharray="3 3" />
                <XAxis dataKey="day" tick={{ fill: theme.subtext, fontSize: 11 }} axisLine={{ stroke: theme.border }} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: theme.subtext, fontSize: 11 }} axisLine={false} tickLine={false} width={32} tickFormatter={(v) => `${v}%`} />
                <Tooltip cursor={{ stroke: theme.border }} contentStyle={{ background: theme.bg, border: `1px solid ${theme.border}`, borderRadius: 8, fontSize: 12 }} labelStyle={{ color: theme.text }} formatter={(value) => [`${value}%`, "Completion"]} />
                <Area type="monotone" dataKey="pct" stroke={EMERALD} strokeWidth={2.5} fill="url(#progressGradient)" dot={{ r: 2.5, fill: EMERALD, strokeWidth: 0 }} activeDot={{ r: 4 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* ---------- exam countdown ---------- */}
        <div className="rounded-2xl border p-6 mb-6" style={{ background: theme.card, borderColor: theme.border }}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CalendarClock size={13} style={{ color: theme.subtext }} />
              <SectionLabel subtext={theme.subtext}>Exam Countdown</SectionLabel>
            </div>
            <button onClick={() => setShowAddExam((s) => !s)} className="flex items-center gap-1 text-xs font-semibold transition-colors" style={{ color: theme.subtext }}>
              <Plus size={14} /> Add exam
            </button>
          </div>

          {showAddExam && (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 mb-4">
              <input autoFocus value={newExamName} onChange={(e) => setNewExamName(e.target.value)} placeholder="Exam name…" className="flex-1 rounded-lg border px-3 py-2 text-sm bg-transparent outline-none" style={{ borderColor: theme.border, color: theme.text }} />
              <input type="date" value={newExamDate} onChange={(e) => setNewExamDate(e.target.value)} className="rounded-lg border px-3 py-2 text-sm bg-transparent outline-none" style={{ borderColor: theme.border, color: theme.text }} />
              <button onClick={addExam} className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-900 shrink-0" style={{ background: EMERALD }}>Add</button>
            </div>
          )}

          {upcomingExams.length === 0 ? (
            <p className="text-sm text-center py-4" style={{ color: theme.subtext }}>No exams on the calendar — add one to start the countdown.</p>
          ) : (
            <div className="space-y-2">
              {upcomingExams.map((e) => {
                const urgent = e.daysLeft <= 3;
                const soon = e.daysLeft <= 7 && !urgent;
                const color = urgent ? "#F87171" : soon ? "#FBBF24" : EMERALD;
                return (
                  <div key={e.id} className={`group flex items-center gap-4 rounded-xl border px-4 py-3 ${urgent ? "animate-pulse" : ""}`} style={{ borderColor: `${color}55`, background: `${color}0F` }}>
                    <div className="flex flex-col items-center justify-center rounded-lg w-14 h-14 shrink-0 font-bold" style={{ background: `${color}22`, color }}>
                      <span className="text-lg leading-none tabular-nums">{e.daysLeft}</span>
                      <span className="text-[9px] uppercase tracking-wide">{e.daysLeft === 1 ? "day" : "days"}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate" style={{ color: theme.text }}>{e.name}</p>
                      <p className="text-xs" style={{ color: theme.subtext }}>{new Date(e.date + "T00:00:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</p>
                    </div>
                    <button onClick={() => removeExam(e.id)} className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0" style={{ color: theme.subtext }} aria-label={`Remove ${e.name}`}>
                      <Trash2 size={15} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ---------- prayers + habits ---------- */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 mb-6">
          <div className="lg:col-span-2 rounded-2xl border p-6" style={{ background: theme.card, borderColor: theme.border }}>
            <div className="flex items-center justify-between mb-1">
              <SectionLabel subtext={theme.subtext}>Five Daily Prayers</SectionLabel>
              <span className="text-xs font-semibold tabular-nums" style={{ color: CYAN }}>{prayersDone}/5</span>
            </div>
            <div className="w-full h-1.5 rounded-full overflow-hidden mb-5" style={{ background: theme.border }}>
              <div className="h-full rounded-full transition-all duration-500" style={{ width: `${(prayersDone / 5) * 100}%`, background: `linear-gradient(90deg,${CYAN},${EMERALD})`, boxShadow: `0 0 8px ${CYAN}99` }} />
            </div>
            <div className="space-y-2">
              {PRAYERS.map((p) => {
                const Icon = p.icon;
                const checked = !!todayPrayers[p.id];
                return (
                  <div key={p.id} onClick={() => togglePrayer(p.id)} className="flex items-center gap-3 rounded-lg px-3 py-2.5 border cursor-pointer transition-colors" style={{ borderColor: checked ? `${CYAN}44` : theme.border, background: checked ? `${CYAN}0F` : "transparent" }}>
                    <Icon size={17} className="shrink-0" style={{ color: CYAN }} />
                    <span className="flex-1 text-sm font-medium" style={{ color: checked ? theme.text : theme.subtext }}>{p.id}</span>
                    <GlowCheckbox checked={checked} color={CYAN} borderColor={theme.border} onClick={(e) => { e.stopPropagation(); togglePrayer(p.id); }} />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-3 rounded-2xl border p-6" style={{ background: theme.card, borderColor: theme.border }}>
            <div className="flex items-center justify-between mb-4">
              <SectionLabel subtext={theme.subtext}>Habit Tracker</SectionLabel>
              <button onClick={() => setShowAddHabit((s) => !s)} className="flex items-center gap-1 text-xs font-semibold transition-colors" style={{ color: theme.subtext }}>
                <Plus size={14} /> Add habit
              </button>
            </div>
            {showAddHabit && (
              <div className="flex items-center gap-2 mb-4">
                <input autoFocus value={newHabitName} onChange={(e) => setNewHabitName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addHabit()} placeholder="Habit name…" className="flex-1 rounded-lg border px-3 py-2 text-sm bg-transparent outline-none" style={{ borderColor: theme.border, color: theme.text }} />
                <button onClick={addHabit} className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-900" style={{ background: EMERALD }}>Add</button>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {habits.map((h) => {
                const Icon = HABIT_ICONS[h.icon] || BookOpen;
                const checked = !!todayHabits[h.id];
                const streak = calcStreak(h.id, completions);
                return (
                  <div key={h.id} className="group relative rounded-xl border p-4 transition-colors" style={{ borderColor: checked ? `${h.color}55` : theme.border, background: checked ? `${h.color}0F` : `${theme.bg}55` }}>
                    <button onClick={() => removeHabit(h.id)} className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity" style={{ color: theme.subtext }} aria-label={`Remove ${h.name}`}>
                      <X size={14} />
                    </button>
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: `${h.color}22` }}>
                        <Icon size={16} color={h.color} />
                      </div>
                      <span className="text-sm font-semibold truncate" style={{ color: theme.text }}>{h.name}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1 text-xs" style={{ color: theme.subtext }}>
                        <Flame size={13} color={streak > 0 ? "#FB923C" : theme.border} />
                        <span className="tabular-nums">{streak} day{streak === 1 ? "" : "s"}</span>
                      </div>
                      <GlowCheckbox checked={checked} color={h.color} borderColor={theme.border} onClick={() => toggleHabit(h.id)} />
                    </div>
                  </div>
                );
              })}
              {habits.length === 0 && <p className="text-sm col-span-2 text-center py-6" style={{ color: theme.subtext }}>No habits yet — add one above.</p>}
            </div>
          </div>
        </div>

        {/* ---------- study subjects + word of the day ---------- */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 mb-6">
          <div className="lg:col-span-3 rounded-2xl border p-6" style={{ background: theme.card, borderColor: theme.border }}>
            <div className="flex items-center justify-between mb-4">
              <SectionLabel subtext={theme.subtext}>Study Subjects</SectionLabel>
              <span className="text-xs font-semibold tabular-nums" style={{ color: PURPLE }}>{subjectsDone}/{SUBJECTS.length}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {SUBJECTS.map((s) => {
                const Icon = s.icon;
                const checked = !!todaySubjects[s.id];
                const streak = calcStreak(s.id, subjectCompletions);
                return (
                  <div key={s.id} className="rounded-xl border p-4 transition-colors" style={{ borderColor: checked ? `${s.color}55` : theme.border, background: checked ? `${s.color}0F` : `${theme.bg}55` }}>
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: `${s.color}22` }}>
                        <Icon size={16} color={s.color} />
                      </div>
                      <span className="text-sm font-semibold truncate" style={{ color: theme.text }}>{s.name}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1 text-xs" style={{ color: theme.subtext }}>
                        <Flame size={13} color={streak > 0 ? "#FB923C" : theme.border} />
                        <span className="tabular-nums">{streak} day{streak === 1 ? "" : "s"}</span>
                      </div>
                      <GlowCheckbox checked={checked} color={s.color} borderColor={theme.border} onClick={() => toggleSubject(s.id)} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-2 rounded-2xl border p-6 flex flex-col justify-center" style={{ background: theme.card, borderColor: theme.border }}>
            <div className="flex items-center gap-2 mb-2">
              <Sparkles size={13} color={EMERALD} />
              <SectionLabel subtext={theme.subtext}>Word of the Day</SectionLabel>
            </div>
            <p className="text-xl font-bold mb-1" style={{ color: theme.text }}>{wordOfDay.word}</p>
            <p className="text-sm leading-relaxed mb-2" style={{ color: theme.subtext }}>{wordOfDay.meaning}</p>
            <p className="text-xs italic leading-relaxed" style={{ color: theme.subtext }}>"{wordOfDay.example}"</p>
          </div>
        </div>

        {/* ---------- mental state + analysis ---------- */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 mb-6">
          <div className="lg:col-span-3 rounded-2xl border p-6" style={{ background: theme.card, borderColor: theme.border }}>
            <SectionLabel subtext={theme.subtext}>Mental State</SectionLabel>
            <div className="flex items-center gap-2 mb-4">
              {MOODS.map((m) => {
                const Icon = m.icon;
                const active = todayMood === m.value;
                return (
                  <button key={m.value} onClick={() => setMood(m.value)} className="flex-1 flex flex-col items-center gap-1.5 rounded-xl border py-3 transition-all" style={{ borderColor: active ? m.color : theme.border, background: active ? `${m.color}1F` : `${theme.bg}55`, boxShadow: active ? `0 0 12px ${m.color}55` : "none" }}>
                    <Icon size={20} color={active ? m.color : theme.subtext} />
                    <span className="text-[10px] font-medium" style={{ color: active ? m.color : theme.subtext }}>{m.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="h-32">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={moodChartData} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
                  <defs>
                    <linearGradient id="moodGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={PURPLE} stopOpacity={0.45} />
                      <stop offset="100%" stopColor={PURPLE} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="day" tick={{ fill: theme.subtext, fontSize: 10 }} axisLine={{ stroke: theme.border }} tickLine={false} />
                  <YAxis domain={[1, 5]} hide />
                  <Tooltip cursor={{ stroke: theme.border }} contentStyle={{ background: theme.bg, border: `1px solid ${theme.border}`, borderRadius: 8, fontSize: 12 }} labelStyle={{ color: theme.text }} formatter={(value) => (value == null ? "No entry" : MOODS.find((m) => m.value === value)?.label)} />
                  <Area type="monotone" dataKey="mood" stroke={PURPLE} strokeWidth={2} fill="url(#moodGradient)" connectNulls dot={{ r: 2, fill: PURPLE, strokeWidth: 0 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-2 rounded-2xl border p-6" style={{ background: theme.card, borderColor: theme.border }}>
            <div className="flex items-center gap-2 mb-4">
              <BarChart3 size={13} style={{ color: theme.subtext }} />
              <SectionLabel subtext={theme.subtext}>Analysis — 7 Day Rate</SectionLabel>
            </div>
            <div className="space-y-3">
              {analysisData.map((row) => (
                <div key={row.name}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium truncate" style={{ color: theme.text }}>{row.name}</span>
                    <span className="text-xs font-semibold tabular-nums" style={{ color: row.color }}>{row.pct}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: theme.border }}>
                    <div className="h-full rounded-full transition-all duration-500" style={{ width: `${row.pct}%`, background: row.color, boxShadow: `0 0 6px ${row.color}77` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ---------- analytics ---------- */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-2 rounded-2xl border p-6" style={{ background: theme.card, borderColor: theme.border }}>
            <SectionLabel subtext={theme.subtext}>Today's Completion Rate</SectionLabel>
            <div className="h-56 relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={donutData} dataKey="value" innerRadius={65} outerRadius={90} startAngle={90} endAngle={-270} stroke="none">
                    <Cell fill={CYAN} />
                    <Cell fill={theme.border} />
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-3xl font-bold tabular-nums" style={{ color: theme.text }}>{overallPct}%</span>
                <span className="text-xs mt-1" style={{ color: theme.subtext }}>{totalDone}/{totalItems} items</span>
              </div>
            </div>
            <div className="flex items-center justify-center gap-6 mt-2">
              <div className="flex items-center gap-2 text-xs" style={{ color: theme.subtext }}><span className="w-2.5 h-2.5 rounded-full" style={{ background: CYAN }} />Completed</div>
              <div className="flex items-center gap-2 text-xs" style={{ color: theme.subtext }}><span className="w-2.5 h-2.5 rounded-full" style={{ background: theme.border }} />Remaining</div>
            </div>
          </div>

          <div className="lg:col-span-3 rounded-2xl border p-6" style={{ background: theme.card, borderColor: theme.border }}>
            <SectionLabel subtext={theme.subtext}>Weekly Habits — Completed vs Target</SectionLabel>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} barCategoryGap="30%">
                  <CartesianGrid vertical={false} stroke={theme.border} strokeDasharray="3 3" />
                  <XAxis dataKey="day" tick={{ fill: theme.subtext, fontSize: 12 }} axisLine={{ stroke: theme.border }} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fill: theme.subtext, fontSize: 12 }} axisLine={false} tickLine={false} width={24} />
                  <Tooltip cursor={{ fill: `${theme.border}33` }} contentStyle={{ background: theme.bg, border: `1px solid ${theme.border}`, borderRadius: 8, fontSize: 12 }} labelStyle={{ color: theme.text }} />
                  <Bar dataKey="target" fill={theme.border} radius={[4, 4, 0, 0]} name="Target" />
                  <Bar dataKey="completed" radius={[4, 4, 0, 0]} name="Completed">
                    {barData.map((entry, i) => (<Cell key={i} fill={entry.isToday ? PURPLE : EMERALD} />))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <p className="text-center text-[11px] mt-8" style={{ color: theme.subtext }}>
          {saveError ? "Couldn't save your progress just now — it'll still work for this session." : "Your progress saves automatically."}
        </p>
        </>
        )}

        {activeTab === "weekly" && (
        <>
        {/* ---------- week grid header ---------- */}
        <div className="rounded-2xl border p-6 mb-6" style={{ background: theme.card, borderColor: theme.border }}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold" style={{ color: theme.text }}>Task Tracker</h2>
              <div className="mt-2 inline-block rounded-lg px-3 py-1.5 text-xs font-semibold" style={{ background: `${EMERALD}22`, color: EMERALD }}>
                Week of {new Date(weekGridDates[0] + "T00:00:00").toLocaleDateString(undefined, { month: "2-digit", day: "2-digit", year: "numeric" })}
              </div>
            </div>
            <button onClick={() => setShowRankModal(true)} className="flex items-center gap-2 rounded-full border px-3 py-1.5" style={{ borderColor: theme.border, background: `${theme.bg}55` }}>
              {rankInfo.current.name === "Grandmaster" ? <GrandmasterIcon size={18} /> : rankInfo.current.name === "Heroic" ? <HeroicIcon size={18} /> : <RankIcon size={14} color={rankInfo.current.color} />}
              <span className="text-xs font-bold" style={{ color: theme.text }}>{rankInfo.current.name}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mt-6">
            {/* overall progress */}
            <div className="md:col-span-2 flex items-center gap-6">
              <div className="relative w-32 h-32 shrink-0">
                <svg viewBox="0 0 140 140" className="w-32 h-32 -rotate-90">
                  <circle cx="70" cy="70" r="62" fill="none" stroke={theme.border} strokeWidth="9" />
                  <circle cx="70" cy="70" r="62" fill="none" stroke={EMERALD} strokeWidth="9" strokeLinecap="round" strokeDasharray={weeklyRingC} strokeDashoffset={weeklyRingOffset} style={{ transition: "stroke-dashoffset 0.6s ease" }} />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold" style={{ color: theme.text }}>{weeklyPct}%</span>
                  <span className="text-[10px]" style={{ color: theme.subtext }}>{weeklyCompletedTotal}/{weeklyPossibleTotal} Completed</span>
                </div>
              </div>
              <div className="flex-1 h-28">
                <SectionLabel subtext={theme.subtext}>Overall Progress</SectionLabel>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyBarData} barCategoryGap="25%">
                    <XAxis dataKey="day" tick={{ fill: theme.subtext, fontSize: 10 }} axisLine={{ stroke: theme.border }} tickLine={false} />
                    <YAxis hide domain={[0, ALL_TASKS.length]} />
                    <Tooltip contentStyle={{ background: theme.bg, border: `1px solid ${theme.border}`, borderRadius: 8, fontSize: 11 }} labelStyle={{ color: theme.text }} />
                    <Bar dataKey="target" fill={theme.border} radius={[3, 3, 0, 0]} />
                    <Bar dataKey="completed" fill={EMERALD} radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* mindset tracker */}
            <div className="md:col-span-3">
              <div className="flex items-center justify-between">
                <SectionLabel subtext={theme.subtext}>Mindset Tracker</SectionLabel>
                <div className="flex items-center gap-3 text-[10px] mb-3">
                  <span className="flex items-center gap-1" style={{ color: "#EC4899" }}><span className="w-2 h-2 rounded-full" style={{ background: "#EC4899" }} />Energy</span>
                  <span className="flex items-center gap-1" style={{ color: "#2DD4BF" }}><span className="w-2 h-2 rounded-full" style={{ background: "#2DD4BF" }} />Focus</span>
                  <span className="flex items-center gap-1" style={{ color: "#38BDF8" }}><span className="w-2 h-2 rounded-full" style={{ background: "#38BDF8" }} />Motivation</span>
                </div>
              </div>
              <div className="h-28">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={vitalsChartData}>
                    <XAxis dataKey="day" tick={{ fill: theme.subtext, fontSize: 10 }} axisLine={{ stroke: theme.border }} tickLine={false} />
                    <YAxis hide domain={[0, 10]} />
                    <Tooltip contentStyle={{ background: theme.bg, border: `1px solid ${theme.border}`, borderRadius: 8, fontSize: 11 }} labelStyle={{ color: theme.text }} />
                    <Line type="monotone" dataKey="Energy" stroke="#EC4899" strokeWidth={2} dot={false} connectNulls />
                    <Line type="monotone" dataKey="Focus" stroke="#2DD4BF" strokeWidth={2} dot={false} connectNulls />
                    <Line type="monotone" dataKey="Motivation" stroke="#38BDF8" strokeWidth={2} dot={false} connectNulls />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        {/* ---------- 7 day columns ---------- */}
        <div className="flex gap-4 overflow-x-auto pb-3" style={{ scrollSnapType: "x proximity" }}>
          {weekGridDates.map((d, i) => {
            const accent = DAY_ACCENTS[i];
            const completedCount = ALL_TASKS.filter((t) => isTaskChecked(t, d)).length;
            const dayPct = ALL_TASKS.length === 0 ? 0 : Math.round((completedCount / ALL_TASKS.length) * 100);
            const dObj = new Date(d + "T00:00:00");
            const isToday = d === todayKey;
            return (
              <div
                key={d}
                className="rounded-2xl border p-4 flex flex-col shrink-0"
                style={{ background: theme.card, borderColor: isToday ? accent : theme.border, width: 210, scrollSnapAlign: "start" }}
              >
                <p className="text-sm font-bold text-center" style={{ color: theme.text }}>{WEEKDAY_NAMES[i]}</p>
                <p className="text-[10px] text-center mb-3" style={{ color: theme.subtext }}>
                  {dObj.toLocaleDateString(undefined, { day: "2-digit", month: "2-digit", year: "numeric" })}
                </p>
                <div className="flex justify-center mb-3">
                  <MiniRing pct={dayPct} color={accent} theme={theme} />
                </div>
                <p className="text-[10px] font-semibold uppercase tracking-wide mb-2" style={{ color: theme.subtext }}>Tasks</p>
                <div className="space-y-1 flex-1 max-h-48 overflow-y-auto pr-1">
                  {ALL_TASKS.map((t) => {
                    const checked = isTaskChecked(t, d);
                    const TaskIcon = t.Icon;
                    return (
                      <div
                        key={t.id}
                        onClick={() => toggleTask(t, d)}
                        className="flex items-center gap-2 rounded-lg px-2 py-1.5 cursor-pointer transition-colors"
                        style={{ background: checked ? `${accent}22` : `${theme.bg}55` }}
                      >
                        <GlowCheckbox checked={checked} color={accent} borderColor={theme.border} size={15} onClick={(e) => { e.stopPropagation(); toggleTask(t, d); }} />
                        <span className="text-[11px] truncate flex-1" style={{ color: checked ? theme.text : theme.subtext }}>{t.name}</span>
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-between text-[10px] mt-2 pt-2 border-t" style={{ borderColor: theme.border, color: theme.subtext }}>
                  <span>✓ {completedCount}</span>
                  <span>{ALL_TASKS.length - completedCount} left</span>
                </div>
                <div className="mt-3 pt-3 border-t space-y-1.5" style={{ borderColor: theme.border }}>
                  <p className="text-[10px] font-semibold uppercase tracking-wide" style={{ color: theme.subtext }}>Mindset Check-in</p>
                  {[["energy", "Energy", "#EC4899"], ["focus", "Focus", "#2DD4BF"], ["motivation", "Motivation", "#38BDF8"]].map(([key, label, color]) => {
                    const val = vitals[d]?.[key] ?? 5;
                    return (
                      <div key={key} className="flex items-center justify-between text-[10px]">
                        <span style={{ color }}>{label}</span>
                        <div className="flex items-center gap-1.5">
                          <button onClick={() => setVital(d, key, Math.max(1, val - 1))} className="w-4 h-4 flex items-center justify-center rounded" style={{ color: theme.subtext, background: `${theme.bg}88` }}>−</button>
                          <span className="w-4 text-center font-semibold tabular-nums" style={{ color: theme.text }}>{val}</span>
                          <button onClick={() => setVital(d, key, Math.min(10, val + 1))} className="w-4 h-4 flex items-center justify-center rounded" style={{ color: theme.subtext, background: `${theme.bg}88` }}>+</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
        </>
        )}
        </div>
      </div>

      {showRankModal && <RankModal theme={theme} rankInfo={rankInfo} totalPoints={totalPoints} onClose={() => setShowRankModal(false)} />}
    </div>
  );
}
