import path from "node:path";
import sharp from "sharp";

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") return new Response(null, { status: 404 });
  const name = new URL(request.url).searchParams.get("name") ?? "";
  if (!/^[a-z0-9-]+$/.test(name)) return new Response(null, { status: 400 });
  const file = path.join(process.cwd(), "public/assets/scene/tex", `${name}.webp`);
  const { size } = await sharp(Buffer.from(await request.arrayBuffer())).webp({ quality: 86 }).toFile(file);
  return new Response(`${Math.round(size / 1024)} KB`);
}