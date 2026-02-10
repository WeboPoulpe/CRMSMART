import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const { key } = await req.json();
    if (!key) {
      return NextResponse.json({ error: "key requis" }, { status: 400 });
    }

    const mod = await prisma.module.findUnique({ where: { key } });
    if (!mod) {
      return NextResponse.json({ error: "Module introuvable" }, { status: 404 });
    }

    if (!mod.isPremium) {
      return NextResponse.json({ error: "Ce module n'est pas un module premium" }, { status: 400 });
    }

    // TODO: Intégrer Stripe/paiement réel ici
    // Pour l'instant, on simule l'activation après "paiement"
    const updated = await prisma.module.update({
      where: { key },
      data: { enabled: true },
    });

    return NextResponse.json(updated);
  } catch (e) {
    console.error("POST /api/modules/activate error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
