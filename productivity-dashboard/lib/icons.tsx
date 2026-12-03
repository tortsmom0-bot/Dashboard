import {
  Book, BookOpen, Brain, Briefcase, Coins, Dumbbell, Heart, Home, Laptop, Lightbulb, Music,
  Palette, Plane, Sprout, Star, Users, Utensils, Wallet, type LucideIcon,
} from "lucide-react";

export const AREA_ICONS: Record<string, LucideIcon> = {
  dumbbell: Dumbbell, coins: Coins, wallet: Wallet, laptop: Laptop, briefcase: Briefcase,
  utensils: Utensils, "book-open": BookOpen, book: Book, lightbulb: Lightbulb, brain: Brain,
  heart: Heart, home: Home, users: Users, music: Music, plane: Plane, palette: Palette,
  sprout: Sprout, star: Star,
};

export const AREA_COLORS = [
  "#7fa88b", "#e3b75a", "#7d9ee8", "#a88bdc", "#ee8a7e", "#5fb9c0", "#9a7fe0",
  "#d98bb5", "#8c9aa8", "#c9a27e",
];

export function AreaIcon({ icon, className, color }: { icon: string; className?: string; color?: string }) {
  const Icon = AREA_ICONS[icon] ?? Sprout;
  return <Icon className={className} style={color ? { color } : undefined} aria-hidden />;
}
