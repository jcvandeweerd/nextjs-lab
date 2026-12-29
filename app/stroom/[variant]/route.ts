import { fields, isVariant, streamlines, variants } from "@/lib/field";

export const generateStaticParams = () => variants.map((variant) => ({ variant }));

/** Eerste beeld van de hero, en het eindbeeld zonder WebGL of met reduced motion. */
export async function GET(_: Request, { params }: { params: Promise<{ variant: string }> }) {
  const { variant } = await params;
  if (!isVariant(variant)) return new Response("Niet gevonden", { status: 404 });

  const field = fields[variant];
  const land = field.islands
    .map((i) => `<circle cx="${i.x}" cy="${i.y}" r="${i.r}"/>`)
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${field.width} ${field.height}"><rect width="100%" height="100%" fill="#1a34e0"/><path d="${streamlines(field)}" fill="none" stroke="#8fa2ff" stroke-width="3" stroke-linejoin="round"/><g fill="#e6ec8f">${land}</g></svg>`;

  return new Response(svg, {
    headers: {
      "content-type": "image/svg+xml",
      "cache-control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
