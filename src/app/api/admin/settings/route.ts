import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { saveKitchenSettings } from "@/lib/data-store";

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      kitchen_origin_address?: string;
      driver_whatsapp_number?: string;
      interac_email?: string;
    };

    const saved = await saveKitchenSettings({
      kitchen_origin_address: body.kitchen_origin_address ?? "",
      driver_whatsapp_number: body.driver_whatsapp_number ?? "",
      interac_email: body.interac_email ?? "",
    });
    revalidatePath("/");
    revalidatePath("/admin");
    return NextResponse.json({ ok: true, settings: saved });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Could not save kitchen settings.",
      },
      { status: 500 }
    );
  }
}
