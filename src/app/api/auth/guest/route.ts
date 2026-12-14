import { NextResponse } from "next/server";
import { grantGuestAccess } from "@/lib/auth";

export async function POST() {
  await grantGuestAccess();
  return NextResponse.json({ ok: true });
}
