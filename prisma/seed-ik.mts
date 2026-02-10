import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";

const m = await import("../src/generated/prisma/client.ts");
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new m.PrismaClient({ adapter });

// Update existing IK entries with km and trajet data
const ikExpenses = await prisma.expense.findMany({ where: { type: "IK" } });

const ikData = [
  { km: 520, trajet: "AR Soulaines-Troyes" },
  { km: 380, trajet: "AR Soulaines-Troyes" },
  { km: 640, trajet: "AR Soulaines-Reims" },
];

for (let i = 0; i < ikExpenses.length && i < ikData.length; i++) {
  await prisma.expense.update({
    where: { id: ikExpenses[i].id },
    data: {
      km: ikData[i].km,
      trajet: ikData[i].trajet,
      montantHt: Math.round(ikData[i].km * 0.447 * 100) / 100,
    },
  });
}

// Add more IK entries with varied trajets
const newIKs = [
  { chronoGlobal: "NDF25-011", chronoCategorie: "IK25-004", label: "IK Avril - 460km", montantHt: Math.round(460 * 0.447 * 100) / 100, tva: 0, type: "IK" as const, categorie: "TRANSPORT" as const, source: "PERSO" as const, transmisComptable: false, datePaiement: new Date("2025-04-30"), km: 460, trajet: "AR Soulaines-Troyes" },
  { chronoGlobal: "NDF25-012", chronoCategorie: "IK25-005", label: "IK Mai - 290km", montantHt: Math.round(290 * 0.447 * 100) / 100, tva: 0, type: "IK" as const, categorie: "TRANSPORT" as const, source: "PERSO" as const, transmisComptable: false, datePaiement: new Date("2025-05-31"), km: 290, trajet: "AR Soulaines-Dijon" },
  { chronoGlobal: "NDF25-013", chronoCategorie: "IK25-006", label: "IK Juin - 520km", montantHt: Math.round(520 * 0.447 * 100) / 100, tva: 0, type: "IK" as const, categorie: "TRANSPORT" as const, source: "PERSO" as const, transmisComptable: false, datePaiement: new Date("2025-06-30"), km: 520, trajet: "AR Soulaines-Troyes" },
];

for (const ik of newIKs) {
  await prisma.expense.upsert({
    where: { chronoGlobal: ik.chronoGlobal },
    update: ik,
    create: ik,
  });
}

const totalKm = await prisma.expense.aggregate({ where: { type: "IK" }, _sum: { km: true } });
console.log(`IK mis à jour. Total km: ${totalKm._sum.km}`);
await prisma.$disconnect();
