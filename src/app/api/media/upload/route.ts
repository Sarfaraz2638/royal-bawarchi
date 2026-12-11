import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { uploadMediaAsset } from "@/lib/data-store";
import type { MediaAsset } from "@/lib/types";

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const label = formData.get("label");
    const category = formData.get("category");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please attach an image or video file." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const validCategories = new Set([
      "tiffin",
      "catering",
      "hero",
      "brand",
      "flyer",
      "video",
      "review",
      "general",
    ]);
    const parsedCategory =
      typeof category === "string" && validCategories.has(category)
        ? (category as MediaAsset["category"])
        : "general";

    const asset = await uploadMediaAsset({
      buffer,
      originalName: file.name || "dish-photo.jpg",
      mimeType: file.type || "image/jpeg",
      label: typeof label === "string" ? label : undefined,
      category: parsedCategory,
    });

    revalidatePath("/admin");

    return NextResponse.json({ ok: true, asset });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Image upload failed.",
      },
      { status: 400 }
    );
  }
}
