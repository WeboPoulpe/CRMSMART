import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";

const m = await import("../src/generated/prisma/client.ts");
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new m.PrismaClient({ adapter });

const clients = await prisma.client.findMany();
const c = (name: string) => clients.find((cl) => cl.nom.includes(name))!;

await prisma.deal.deleteMany();
await prisma.deal.createMany({
  data: [
    { projet: "Audit financier 2025", clientId: c("Rennes").id, montantHt: 8500, stage: "PROSPECT", dateRelance: new Date("2025-02-15"), position: 0 },
    { projet: "Restructuration comptable", clientId: c("Nantes").id, montantHt: 12000, stage: "PROSPECT", dateRelance: new Date("2025-01-20"), position: 1 },
    { projet: "Accompagnement LOLF", clientId: c("Bretagne").id, montantHt: 15000, stage: "DEVIS_ENVOYE", dateRelance: new Date("2025-02-28"), position: 0 },
    { projet: "Formation contrôle gestion", clientId: c("Fougères").id, montantHt: 4500, stage: "DEVIS_ENVOYE", dateRelance: new Date("2025-01-10"), position: 1 },
    { projet: "Conseil stratégique Q2", clientId: c("Martin").id, montantHt: 18000, stage: "SIGNE", position: 0 },
    { projet: "Optimisation processus", clientId: c("Dupont").id, montantHt: 9500, stage: "SIGNE", position: 1 },
    { projet: "Diagnostic RH", clientId: c("Dupont").id, montantHt: 6000, stage: "PERDU", position: 0 },
  ],
});

const count = await prisma.deal.count();
console.log(`${count} deals créés`);
await prisma.$disconnect();
