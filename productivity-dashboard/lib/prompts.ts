/** Journal prompts; one per day, rotating. */
export const PROMPTS = [
  "What are three things you're grateful for today?",
  "What would make today a great day?",
  "What's one thing you're proud of from this week?",
  "What drained your energy recently, and what restored it?",
  "Describe a small moment that made you smile.",
  "What's on your mind that you haven't said out loud?",
  "What's one habit you want to strengthen, and why?",
  "Who made a difference to you lately? What would you tell them?",
  "What did you learn today?",
  "What are you looking forward to?",
  "If today had a title, what would it be?",
  "What's something you'd like to let go of?",
  "How did you take care of yourself today?",
  "What's a challenge you're facing, and what's one next step?",
  "What does your ideal day look like, from morning to night?",
  "What's something you did today that your future self will thank you for?",
  "Where did you feel most like yourself this week?",
  "What's a worry you can set down for tonight?",
  "Write about a place that makes you feel calm.",
  "What would you do this week if you weren't afraid?",
  "What's one kind thing you can do for someone tomorrow?",
  "What surprised you today?",
  "Which of your goals feels closest right now? What's moving it forward?",
  "What does 'enough' look like for you today?",
  "Describe your mood in three words, and why.",
  "What's a recent win, no matter how small?",
  "What boundaries would make your days easier?",
  "What do you want more of in your life? Less of?",
  "What advice would you give yourself a year ago?",
  "What's one thing you can simplify this week?",
];

export function promptFor(day: string): string {
  const n = Math.floor(Date.parse(`${day}T00:00:00Z`) / 86400000);
  return PROMPTS[((n % PROMPTS.length) + PROMPTS.length) % PROMPTS.length];
}

export const MOODS = [
  { value: 1, emoji: "😞", label: "Rough" },
  { value: 2, emoji: "🙁", label: "Low" },
  { value: 3, emoji: "😐", label: "Okay" },
  { value: 4, emoji: "🙂", label: "Good" },
  { value: 5, emoji: "😄", label: "Great" },
] as const;
