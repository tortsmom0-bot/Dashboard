"use client";

import { useRef, useState, useTransition } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { removeImage, uploadImage } from "@/app/actions";

/** Resize in the browser (max 2000px, JPEG) so uploads are small and iPhone photos work. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  const img = bitmap ?? (await new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file);
  }));
  const scale = Math.min(1, 2000 / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), "image/jpeg", 0.85));
}

export function ImageUpload({ imageKey, label, current }: { imageKey: "background" | "banner"; label: string; current: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const uploaded = current.startsWith("/api/image/");

  const onPick = (file: File | undefined) => {
    if (!file) return;
    setMsg("Uploading…");
    start(async () => {
      try {
        const blob = await shrink(file);
        const fd = new FormData();
        fd.set("key", imageKey);
        fd.set("file", new File([blob], `${imageKey}.jpg`, { type: "image/jpeg" }));
        setMsg(await uploadImage(fd));
      } catch {
        setMsg("Couldn't read that image. Try a JPG or PNG.");
      }
      if (input.current) input.current.value = "";
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div
        className="h-14 w-24 shrink-0 rounded-lg border border-stone-200 bg-stone-100 bg-cover bg-center"
        style={current ? { backgroundImage: `url("${current}")` } : undefined}
        aria-hidden
      />
      <div className="min-w-0 flex-1">
        <p className="text-[12.5px] font-medium text-stone-700">{label}</p>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <button type="button" className="btn-ghost border border-stone-200" onClick={() => input.current?.click()} disabled={pending}>
            <ImagePlus className="mr-1 h-3.5 w-3.5" /> {uploaded ? "Replace" : "Upload image"}
          </button>
          {current && (
            <form action={removeImage}>
              <input type="hidden" name="key" value={imageKey} />
              <button className="btn-ghost" disabled={pending} title={`Remove ${label.toLowerCase()}`} aria-label={`Remove ${label.toLowerCase()}`}>
                <Trash2 className="mr-1 h-3.5 w-3.5" /> Remove
              </button>
            </form>
          )}
          {msg && <span className="text-[11.5px] text-stone-500" role="status">{msg}</span>}
        </div>
      </div>
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => onPick(e.target.files?.[0])} />
    </div>
  );
}
