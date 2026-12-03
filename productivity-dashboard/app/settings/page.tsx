import { Shell } from "@/components/Shell";
import { Settings as SettingsIcon, Grid2x2 } from "lucide-react";
import { addArea, saveSettings, toggleArchiveArea, updateArea } from "@/app/actions";
import { ResettingForm } from "@/components/ResettingForm";
import { SubmitButton } from "@/components/SubmitButton";
import { AreaBadgeIcon, Card } from "@/components/ui";
import { getAreas, getSettings } from "@/lib/data";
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
  const [s, areas] = await Promise.all([getSettings(), getAreas(true)]);
  return (
    <Shell>
    <div className="grid gap-4 xl:grid-cols-2">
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
            <li key={a.id} className={`flex flex-wrap items-center gap-2 ${a.archived ? "opacity-50" : ""}`}>
              <form action={updateArea} className="flex flex-1 flex-wrap items-center gap-2">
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
