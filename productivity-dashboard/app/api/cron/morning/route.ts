import { NextResponse, type NextRequest } from "next/server";
import { syncAppleCalendar } from "@/lib/applecal";
import { sendMorning } from "@/lib/morning";
import { isSunday, sendWeeklyReview } from "@/lib/review";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Called once a day by Vercel Cron (see vercel.json). Syncs Apple Calendar, then schedules
 * the morning notification for the time chosen in Settings. Safe to call more than once:
 * the notification goes out at most once per day.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const authorized = secret
    ? req.headers.get("authorization") === `Bearer ${secret}`
    : (req.headers.get("user-agent") ?? "").startsWith("vercel-cron");
  if (!authorized) return new NextResponse("Unauthorized", { status: 401 });

  const sync = await syncAppleCalendar();
  const push = await sendMorning();
  const review = isSunday() ? await sendWeeklyReview() : null;
  return NextResponse.json({
    calendar: sync.ok ? "synced" : sync.error === "Not set up" ? "not set up" : "error",
    notification: push.ok ? "ok" : "error",
    ...(review ? { review: review.ok ? "ok" : "error" } : {}),
  });
}
