import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { publishCateringMenu } from "@/lib/data-store";
import type { CateringItem } from "@/lib/types";

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { items?: CateringItem[] };

    if (!Array.isArray(body.items)) {
      return NextResponse.json(
        { error: "Catering items array is required." },
        { status: 400 }
      );
    }

    const updated = await publishCateringMenu(body.items);

    revalidatePath("/");
    revalidatePath("/admin");

    return NextResponse.json({ ok: true, data: updated });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to publish catering menu.",
      },
      { status: 500 }
    );
  }
}
