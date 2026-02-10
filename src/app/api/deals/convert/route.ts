import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const body = await req.json();

  // Get the deal
  const deal = await prisma.deal.findUnique({
    where: { id: body.dealId },
    include: { client: true },
  });

  if (!deal) {
    return NextResponse.json({ error: "Deal introuvable" }, { status: 404 });
  }

  if (deal.stage !== "SIGNE") {
    return NextResponse.json(
      { error: "Seuls les deals SIGNÉ peuvent être convertis" },
      { status: 400 }
    );
  }

  // Generate next invoice reference
  const lastInvoice = await prisma.invoice.findFirst({
    orderBy: { reference: "desc" },
  });
  const year = new Date().getFullYear().toString().slice(-2);
  let nextNum = 1;
  if (lastInvoice?.reference) {
    const match = lastInvoice.reference.match(/FAC\d+-(\d+)/);
    if (match) nextNum = parseInt(match[1]) + 1;
  }
  const reference = `FAC${year}-${String(nextNum).padStart(3, "0")}`;

  // Create the invoice
  const invoice = await prisma.invoice.create({
    data: {
      reference,
      clientId: deal.clientId,
      montantHt: body.montantHt ?? deal.montantHt,
      tva: body.tva ?? 20,
      joursPrestes: body.joursPrestes,
      tjm: body.tjm,
      dateFacture: new Date(body.dateFacture || new Date()),
      notes: `Converti depuis deal: ${deal.projet}`,
    },
  });

  // Update the deal with converted invoice reference
  await prisma.deal.update({
    where: { id: deal.id },
    data: { convertedInvoiceId: invoice.id },
  });

  return NextResponse.json(invoice, { status: 201 });
}
