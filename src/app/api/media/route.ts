import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { listMediaAssets } from "@/lib/data-store";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const assets = await listMediaAssets();
  return NextResponse.json({ assets });
}
