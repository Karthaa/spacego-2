import { ImageResponse } from "next/og";
import { LOGO_MARK } from "@/components/brand/Logo";

// PNG icons for the web app manifest (Android and desktop install need 192
// and 512 pixel PNGs). Same tile as app/apple-icon.tsx; the logo keeps well
// inside the safe zone, so the tile also works as a maskable icon.
const ACCENT = "#0f766e";
const ON_ACCENT = "#ffffff";
const SIZES = new Set([192, 512]);

export async function GET(_request: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size: raw } = await params;
  const size = Number(raw);
  if (!SIZES.has(size)) return new Response("Not found", { status: 404 });

  const mark = Math.round(size * 0.9);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: ACCENT,
        }}
      >
        <svg width={mark} height={mark} viewBox={LOGO_MARK.viewBox}>
          <path d={LOGO_MARK.room} fill={ON_ACCENT} />
          <rect {...LOGO_MARK.block} fill={ON_ACCENT} />
        </svg>
      </div>
    ),
    {
      width: size,
      height: size,
      headers: { "Cache-Control": "public, max-age=604800, immutable" },
    }
  );
}
