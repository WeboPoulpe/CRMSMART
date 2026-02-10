import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Default business settings
const DEFAULTS: Record<string, string> = {
  tjm_default: "900",
  bareme_ik: "0.447",
  tva_default: "20",
  custom_categories: "[]", // JSON array of extra categories
  theme_overrides: "{}", // JSON object of theme color overrides
  company_name: "CGR Conseil",
};

export async function GET() {
  try {
    const settings = await prisma.setting.findMany();
    const result: Record<string, string> = { ...DEFAULTS };

    for (const s of settings) {
      result[s.key] = s.value;
    }

    return NextResponse.json(result);
  } catch (e) {
    console.error("GET /api/settings error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const updates: Record<string, string> = body;

    for (const [key, value] of Object.entries(updates)) {
      await prisma.setting.upsert({
        where: { key },
        create: { key, value },
        update: { value },
      });
    }

    // Return all settings after update
    const settings = await prisma.setting.findMany();
    const result: Record<string, string> = { ...DEFAULTS };
    for (const s of settings) {
      result[s.key] = s.value;
    }

    return NextResponse.json(result);
  } catch (e) {
    console.error("PATCH /api/settings error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
