import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Serves an uploaded image. URLs carry ?v=<timestamp>, so a new upload gets a new URL and old copies can be cached forever. */
export async function GET(_req: Request, { params }: { params: { key: string } }) {
  if (!["background", "banner"].includes(params.key)) return new NextResponse("Not found", { status: 404 });
  const rows = await query<{ mime: string; data: string }>(`SELECT mime, data FROM images WHERE key = $1`, [params.key]);
  if (!rows[0]) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(Buffer.from(rows[0].data, "base64"), {
    headers: { "Content-Type": rows[0].mime, "Cache-Control": "private, max-age=31536000, immutable" },
  });
}
