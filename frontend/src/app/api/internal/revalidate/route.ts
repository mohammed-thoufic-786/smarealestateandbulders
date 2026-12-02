import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

function tokensMatch(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  if (leftBuffer.length !== rightBuffer.length) return false;
  return timingSafeEqual(leftBuffer, rightBuffer);
}

export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  const provided = request.headers.get("x-revalidation-secret");

  if (!secret || !provided || !tokensMatch(secret, provided)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let slug: string | undefined;
  let type: "property" | "blog" = "property";
  try {
    const body = (await request.json()) as { slug?: unknown; type?: unknown };
    if (typeof body.slug === "string" && /^[a-z0-9-]{1,220}$/.test(body.slug)) {
      slug = body.slug;
    }
    if (body.type === "blog" || body.type === "property") {
      type = body.type;
    }
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (type === "blog") {
    revalidateTag("blogs", "max");
    if (slug) revalidateTag(`blog:${slug}`, "max");
    return NextResponse.json({ ok: true, revalidated: slug ? `blog:${slug}` : "blogs" });
  }

  revalidateTag("properties", "max");
  if (slug) revalidateTag(`property:${slug}`, "max");

  return NextResponse.json({ ok: true, revalidated: slug ?? "properties" });
}
