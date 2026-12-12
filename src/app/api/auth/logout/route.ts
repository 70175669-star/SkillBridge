import { NextResponse } from "next/server";
import { destroyCurrentSession } from "@/lib/auth";

export async function POST() {
  try {
    await destroyCurrentSession();
    return NextResponse.json({ message: "Signed out." });
  } catch (err) {
    console.error("Logout error:", err);
    return NextResponse.json({ error: "Sign out failed." }, { status: 500 });
  }
}
