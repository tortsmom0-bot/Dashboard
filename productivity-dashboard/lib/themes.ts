/** Suggested weekly themes. One is offered each week (rotating) when no theme is set. */
export const THEME_IDEAS: { theme: string; focus: string }[] = [
  { theme: "Health Reset", focus: "Move every day, sleep 8 hours, drink more water." },
  { theme: "Deep Work", focus: "Protect two distraction-free hours each day." },
  { theme: "Money Week", focus: "Track every dollar and cancel one thing you don't use." },
  { theme: "Learn Something New", focus: "Spend 20 minutes a day on one new skill." },
  { theme: "Declutter & Organize", focus: "Clear one space or inbox each day." },
  { theme: "Connection", focus: "Reach out to one person you care about every day." },
  { theme: "Rest & Recharge", focus: "Early nights, slow mornings, less screen time." },
  { theme: "Creativity", focus: "Make something small every day — no judging." },
  { theme: "Discipline", focus: "Do the hard thing first, before checking your phone." },
  { theme: "Gratitude", focus: "Write down three good things each evening." },
  { theme: "Fitness Push", focus: "Hit every workout and add a little more each time." },
  { theme: "Read More", focus: "Read 20 pages a day." },
];

/** A stable suggestion for the week starting on `monday` (YYYY-MM-DD). */
export function suggestionFor(monday: string) {
  const weekNo = Math.floor(Date.parse(`${monday}T00:00:00Z`) / (7 * 86400000));
  return THEME_IDEAS[((weekNo % THEME_IDEAS.length) + THEME_IDEAS.length) % THEME_IDEAS.length];
}
