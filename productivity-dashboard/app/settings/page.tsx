import { Shell } from "@/components/Shell";
import { Bell, Palette, RefreshCw, Settings as SettingsIcon, Grid2x2 } from "lucide-react";
import { addArea, saveMorningRoutine, saveMorningTime, saveReviewSettings, saveSettings, sendTestNotification, sendTestReview, syncCalendarNow, toggleArchiveArea, updateArea } from "@/app/actions";
import { StatusAction } from "@/components/StatusAction";
import { AppearanceForm } from "@/components/AppearanceForm";
import { ImageUpload } from "@/components/ImageUpload";
import { resolveAppearance } from "@/lib/appearance";
import { appleCalendarConfigured, getSyncStatus } from "@/lib/applecal";
import { query } from "@/lib/db";
import { ntfyServer, ntfyTopic } from "@/lib/morning";
import { ResettingForm } from "@/components/ResettingForm";
import { SubmitButton } from "@/components/SubmitButton";
import { AreaBadgeIcon, Card } from "@/components/ui";
import { getAreas, getSetting, getSettings } from "@/lib/data";
import { AREA_COLORS, AREA_ICONS } from "@/lib/icons";

export const dynamic = "force-dynamic";

function IconSelect({ defaultValue }: { defaultValue?: string }) {
  return (
    <select name="icon" defaultValue={defaultValue ?? "sprout"} className="input w-auto" aria-label="Icon">
      {Object.keys(AREA_ICONS).map((k) => <option key={k} value={k}>{k}</option>)}
    </select>
  );
}

export default async function SettingsPage() {
  const [s, areas, sync, timeRow, reviewOn, reviewTime] = await Promise.all([
    getSettings(), getAreas(true), getSyncStatus(),
    query<{ value: string }>(`SELECT value FROM settings WHERE key = 'morning_time'`),
    getSetting("review_enabled", "on"), getSetting("review_time", "18:00"),
  ]);
  const morningTime = timeRow[0]?.value || "07:00";
  const configured = appleCalendarConfigured();
  const topic = ntfyTopic();
  const usingDevSecret = !process.env.AUTH_SECRET && !process.env.NTFY_TOPIC;
  const step = "flex gap-2 text-[12.5px] text-stone-600";
  const n = (k: number) => <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-stone-100 text-[11px] font-medium text-stone-600">{k}</span>;
  return (
    <Shell>
    <div className="grid gap-4 xl:grid-cols-2">
      <Card title="Appearance" icon={Palette} id="appearance-settings" className="xl:col-span-2">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <AppearanceForm
            theme={(s as unknown as Record<string, string>).theme || "linen"}
            current={resolveAppearance(s as unknown as Record<string, string>)}
          />
          <div className="space-y-4 border-stone-200 lg:border-l lg:pl-6">
            <p className="text-xs text-stone-500">Your own pictures</p>
            <ImageUpload imageKey="background" label="Page background" current={resolveAppearance(s as unknown as Record<string, string>).bgImage} />
            <ImageUpload imageKey="banner" label="Banner at the top" current={s.banner} />
            <p className="text-[11px] text-stone-400">Photos are resized automatically. Wide, calm pictures work best for the banner.</p>
          </div>
        </div>
      </Card>
      <Card title="Apple Calendar" icon={RefreshCw} id="apple">
        {configured ? (
          <div className="space-y-3">
            <p className="text-[12.5px] text-stone-600">
              {sync.state === "ok" && <>✅ Connected: {sync.detail || "no calendars"}. {sync.events} events synced {sync.at && <>at {new Date(sync.at).toLocaleString("en-US", { timeZone: process.env.APP_TIME_ZONE || "UTC", dateStyle: "medium", timeStyle: "short" })}</>}.</>}
              {sync.state === "error" && <span className="text-red-600">⚠️ {sync.detail}</span>}
              {sync.state === "never" && <>Ready to sync for the first time.</>}
            </p>
            <StatusAction action={syncCalendarNow} label="Sync now" pendingLabel="Syncing…" />
            <p className="text-[11px] text-stone-400">
              Your calendars sync automatically each morning and whenever the dashboard is opened (at most every 30 minutes).
              The dashboard only reads your calendar; it never changes it.
            </p>
          </div>
        ) : (
          <ol className="space-y-2.5">
            <li className={step}>{n(1)}<span>Go to <a className="underline" href="https://account.apple.com" target="_blank" rel="noopener noreferrer">account.apple.com</a>, sign in, then open <b>Sign-In and Security → App-Specific Passwords</b>.</span></li>
            <li className={step}>{n(2)}<span>Click <b>+</b>, name it <b>Life Planner</b>, and copy the password it shows (it looks like <code>abcd-efgh-ijkl-mnop</code>).</span></li>
            <li className={step}>{n(3)}<span>In Vercel, open your project → <b>Settings → Environment Variables</b> and add <code>ICLOUD_USERNAME</code> (your Apple ID email) and <code>ICLOUD_APP_PASSWORD</code> (the password from step 2).</span></li>
            <li className={step}>{n(4)}<span>Redeploy (Deployments → ⋯ → Redeploy). This page will then show a <b>Sync now</b> button.</span></li>
          </ol>
        )}
      </Card>

      <Card title="Morning notification" icon={Bell} id="morning">
        <ol className="space-y-2.5">
          <li className={step}>{n(1)}<span>Install the free <b>ntfy</b> app from the App Store and allow notifications.</span></li>
          <li className={step}>{n(2)}<span>In ntfy, tap <b>+</b> and subscribe to this topic (keep it private; anyone with the name can read your messages):</span></li>
        </ol>
        <p className="my-2 select-all break-all rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-[13px] text-stone-800">{topic}</p>
        {usingDevSecret && <p className="mb-2 text-[11.5px] text-red-600">AUTH_SECRET isn&apos;t set, so this topic name isn&apos;t private. Set AUTH_SECRET in Vercel first.</p>}
        {ntfyServer() !== "https://ntfy.sh" && <p className="mb-2 text-[11.5px] text-stone-500">Server: {ntfyServer()}</p>}
        <ol start={3} className="space-y-2.5">
          <li className={step}>{n(3)}<span>Pick when it arrives, then send a test.</span></li>
        </ol>
        <form action={saveMorningTime} className="mt-2 flex items-center gap-2">
          <input name="morning_time" type="time" defaultValue={morningTime} className="input w-auto" aria-label="Morning notification time" required />
          <SubmitButton className="btn-ghost border border-stone-200">Save time</SubmitButton>
        </form>
        <div className="mt-4 rounded-lg border border-stone-200 bg-stone-50/60 p-3">
          <h3 className="text-[13px] font-semibold text-stone-800">Morning routine</h3>
          <p className="mt-1 text-[12px] text-stone-500">Shown first in your morning message, with a button that opens the video, and on Today&apos;s Plan.</p>
          <form action={saveMorningRoutine} className="mt-2 grid gap-2 sm:grid-cols-[minmax(0,180px)_minmax(0,1fr)_auto]">
            <input name="morning_routine_label" defaultValue={s.morning_routine_label ?? "Morning Pilates"} placeholder="Morning Pilates" maxLength={60} className="input" aria-label="Routine name" />
            <input name="morning_routine_url" type="url" defaultValue={s.morning_routine_url ?? ""} placeholder="Paste the video link (https://…)" pattern="https://.*" className="input" aria-label="Routine video link" />
            <SubmitButton className="btn-ghost border border-stone-200">Save</SubmitButton>
          </form>
        </div>
        <div className="mt-3"><StatusAction action={sendTestNotification} label="Send test notification" pendingLabel="Sending…" /></div>
        <p className="mt-3 text-[11px] text-stone-400">
          Includes this week&apos;s theme, today&apos;s events, your plan, tasks due or overdue, and habits. Vercel&apos;s free plan runs the daily job
          once a day between 9:00 and 10:00 UTC; if your chosen time is earlier than that, the message arrives when the job runs.
        </p>

        <div className="mt-4 border-t border-stone-100 pt-4">
          <h3 className="text-[13px] font-semibold text-stone-800">Sunday weekly review</h3>
          <p className="mt-1 text-[12px] text-stone-500">Every Sunday, a summary of your habits, finished tasks, spending and focus time arrives on the same ntfy topic.</p>
          <form action={saveReviewSettings} className="mt-2 flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-[12.5px] text-stone-700">
              <input type="checkbox" name="review_enabled" defaultChecked={reviewOn !== "off"} className="h-4 w-4 accent-[var(--accent-strong)]" />
              Send it
            </label>
            <input name="review_time" type="time" defaultValue={reviewTime} className="input w-auto" aria-label="Weekly review time" required />
            <SubmitButton className="btn-ghost border border-stone-200">Save</SubmitButton>
          </form>
          <div className="mt-3"><StatusAction action={sendTestReview} label="Send test weekly review" pendingLabel="Sending…" /></div>
        </div>
      </Card>

      <Card title="Page" icon={SettingsIcon}>
        <form action={saveSettings} className="space-y-3">
          {([
            ["title", "Title", s.title],
            ["subtitle", "Subtitle", s.subtitle],
            ["quote", "Banner quote", s.quote],
            ["motto", "Sidebar motto", s.motto],
          ] as const).map(([k, label, v]) => (
            <label key={k} className="block">
              <span className="mb-1 block text-xs text-stone-500">{label}</span>
              <input name={k} defaultValue={v} className="input" maxLength={200} />
            </label>
          ))}
          <label className="block">
            <span className="mb-1 block text-xs text-stone-500">Banner image link (optional, must start with https://)</span>
            <input name="banner" defaultValue={s.banner} placeholder="https://images.unsplash.com/…" className="input" maxLength={2000} />
            <span className="mt-1 block text-[11px] text-stone-400">Leave blank to use the built-in desk illustration.</span>
          </label>
          <div className="flex justify-end"><SubmitButton>Save</SubmitButton></div>
        </form>
      </Card>

      <Card title="Life Areas" icon={Grid2x2}>
        <ul className="space-y-2">
          {areas.map((a) => (
            // On phones each area is its own bordered box, so its controls read as one group when they wrap.
            <li key={a.id} className={`flex flex-wrap items-center gap-2 rounded-lg border border-stone-200 p-2 sm:border-0 sm:p-0 ${a.archived ? "opacity-50" : ""}`}>
              <form action={updateArea} className="contents">
                <input type="hidden" name="id" value={a.id} />
                <AreaBadgeIcon area={a} />
                <input name="name" defaultValue={a.name} className="input min-w-[140px] flex-1" required maxLength={60} aria-label={`Name of ${a.name}`} />
                <input name="color" type="color" defaultValue={a.color} className="h-8 w-10 cursor-pointer rounded border border-stone-200" aria-label={`Color of ${a.name}`} />
                <IconSelect defaultValue={a.icon} />
                <SubmitButton className="btn-ghost border border-stone-200" title={`Save ${a.name}`}>Save</SubmitButton>
              </form>
              <form action={toggleArchiveArea}>
                <input type="hidden" name="id" value={a.id} />
                <SubmitButton className="btn-ghost" title={a.archived ? `Restore ${a.name}` : `Hide ${a.name}`}>{a.archived ? "Restore" : "Hide"}</SubmitButton>
              </form>
            </li>
          ))}
        </ul>
        <h3 className="mb-2 mt-5 text-[12px] font-semibold text-stone-700">Add a life area</h3>
        <ResettingForm action={addArea} className="flex flex-wrap items-center gap-2">
          <input name="name" placeholder="e.g. Relationships" className="input min-w-[140px] flex-1" required maxLength={60} />
          <input name="color" type="color" defaultValue={AREA_COLORS[(areas.length + 7) % AREA_COLORS.length]} className="h-8 w-10 cursor-pointer rounded border border-stone-200" aria-label="Color" />
          <IconSelect />
          <SubmitButton>Add</SubmitButton>
        </ResettingForm>
        <p className="mt-3 text-[11px] text-stone-400">Hidden areas disappear from the dashboard but keep their history.</p>
      </Card>
    </div>
    </Shell>
  );
}
