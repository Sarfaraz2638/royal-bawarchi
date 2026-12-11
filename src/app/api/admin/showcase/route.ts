import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { publishShowcase } from "@/lib/data-store";
import type { CustomerReview, PreparationVideo } from "@/lib/types";

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      videos?: PreparationVideo[];
      reviews?: CustomerReview[];
    };

    const updated = await publishShowcase({
      videos: Array.isArray(body.videos) ? body.videos : undefined,
      reviews: Array.isArray(body.reviews) ? body.reviews : undefined,
    });

    revalidatePath("/");
    revalidatePath("/admin");

    return NextResponse.json({ ok: true, data: updated });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to publish videos & reviews.",
      },
      { status: 500 }
    );
  }
}
