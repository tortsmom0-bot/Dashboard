"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3, BookHeart, BookMarked, CalendarDays, CalendarCheck, Grid2x2, Home, ListChecks, Settings, Target, Timer, Wallet,
} from "lucide-react";

const ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/#plan", label: "Daily Planner", icon: CalendarCheck },
  { href: "/#areas", label: "Life Areas", icon: Grid2x2 },
  { href: "/#goals", label: "Goals", icon: Target },
  { href: "/#habits", label: "Habit Tracker", icon: ListChecks },
  { href: "/#calendar", label: "Calendar", icon: CalendarDays },
  { href: "/#finance", label: "Finance", icon: Wallet },
  { href: "/#notes", label: "Notes & Resources", icon: BookMarked },
  { href: "/journal", label: "Journal", icon: BookHeart },
  { href: "/review", label: "Weekly Review", icon: BarChart3 },
  { href: "/focus", label: "Focus Timer", icon: Timer },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Nav({ compact = false }: { compact?: boolean }) {
  const path = usePathname();
  if (compact) {
    return (
      <nav className="scroll-fade -mx-4 flex gap-1 overflow-x-auto px-4 pb-1 pr-10" aria-label="Sections">
        {ITEMS.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className="flex shrink-0 items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs text-stone-600">
            <Icon className="h-3.5 w-3.5" /> {label}
          </Link>
        ))}
      </nav>
    );
  }
  return (
    <nav className="card space-y-0.5 p-2" aria-label="Sections">
      {ITEMS.map(({ href, label, icon: Icon }) => {
        const active = href === path;
        return (
          <Link
            key={href}
            href={href}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] transition ${
              active ? "bg-stone-100 font-medium text-stone-900" : "text-stone-600 hover:bg-stone-50 hover:text-stone-900"
            }`}
          >
            <Icon className="h-4 w-4" strokeWidth={1.8} /> {label}
          </Link>
        );
      })}
    </nav>
  );
}
