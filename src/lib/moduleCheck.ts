import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function checkModuleEnabled(moduleKey: string): Promise<NextResponse | null> {
  const mod = await prisma.module.findUnique({ where: { key: moduleKey } });
  if (!mod || !mod.enabled) {
    return NextResponse.json(
      {
        error: "Module non activé",
        moduleKey,
        isPremium: mod?.isPremium ?? false,
        price: mod?.price ?? null,
      },
      { status: 403 }
    );
  }
  return null;
}
