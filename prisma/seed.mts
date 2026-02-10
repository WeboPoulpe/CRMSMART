import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";

const prismaModule = await import("../src/generated/prisma/client.ts");
const PrismaClient = prismaModule.PrismaClient;

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  await prisma.invoice.deleteMany();
  await prisma.expense.deleteMany();
  await prisma.client.deleteMany();

  const clients = await Promise.all([
    prisma.client.create({
      data: { nom: "Mairie de Rennes", ville: "Rennes", zone: "FRR", email: "contact@mairie-rennes.fr" },
    }),
    prisma.client.create({
      data: { nom: "Conseil Régional Bretagne", ville: "Brest", zone: "FRR_PLUS", email: "contact@region-bretagne.fr" },
    }),
    prisma.client.create({
      data: { nom: "SAS Dupont Consulting", ville: "Paris", zone: "STANDARD", email: "direction@dupont-consulting.fr" },
    }),
    prisma.client.create({
      data: { nom: "CC du Pays de Fougères", ville: "Fougères", zone: "FRR", email: "contact@cc-fougeres.fr" },
    }),
    prisma.client.create({
      data: { nom: "Cabinet Martin & Associés", ville: "Lyon", zone: "STANDARD", email: "cabinet@martin-associes.fr" },
    }),
    prisma.client.create({
      data: { nom: "Métropole de Nantes", ville: "Nantes", zone: "FRR_PLUS", email: "dga@nantes-metropole.fr" },
    }),
  ]);
  console.log(`${clients.length} clients créés`);

  const expensesData = [
    { chronoGlobal: "NDF25-001", chronoCategorie: "NDF25-001", label: "Déplacement client Rennes - Train AR", montantHt: 245.0, tva: 10, type: "NDF" as const, categorie: "TRANSPORT" as const, source: "PRO" as const, transmisComptable: true, datePaiement: new Date("2025-01-15") },
    { chronoGlobal: "NDF25-002", chronoCategorie: "FAC25-001", label: "Fournitures bureau Q1", montantHt: 89.5, tva: 20, type: "FACTURE" as const, categorie: "FOURNITURES" as const, source: "PRO" as const, transmisComptable: true, datePaiement: new Date("2025-01-22") },
    { chronoGlobal: "NDF25-003", chronoCategorie: "IK25-001", label: "IK Janvier - 520km", montantHt: 312.4, tva: 0, type: "IK" as const, categorie: "TRANSPORT" as const, source: "PERSO" as const, transmisComptable: false, datePaiement: new Date("2025-01-31") },
    { chronoGlobal: "NDF25-004", chronoCategorie: "NDF25-002", label: "Repas client Paris", montantHt: 67.8, tva: 10, type: "NDF" as const, categorie: "RESTAURATION" as const, source: "PRO" as const, transmisComptable: true, datePaiement: new Date("2025-02-05") },
    { chronoGlobal: "NDF25-005", chronoCategorie: "FAC25-002", label: "Licence logiciel comptabilité", montantHt: 450.0, tva: 20, type: "FACTURE" as const, categorie: "LOGICIEL" as const, source: "PRO" as const, transmisComptable: true, datePaiement: new Date("2025-02-10") },
    { chronoGlobal: "NDF25-006", chronoCategorie: "NDF25-003", label: "Hébergement mission Brest - 2 nuits", montantHt: 185.0, tva: 10, type: "NDF" as const, categorie: "HEBERGEMENT" as const, source: "PRO" as const, transmisComptable: false, datePaiement: new Date("2025-02-18") },
    { chronoGlobal: "NDF25-007", chronoCategorie: "IK25-002", label: "IK Février - 380km", montantHt: 228.0, tva: 0, type: "IK" as const, categorie: "TRANSPORT" as const, source: "PERSO" as const, transmisComptable: false, datePaiement: new Date("2025-02-28") },
    { chronoGlobal: "NDF25-008", chronoCategorie: "FAC25-003", label: "Abonnement téléphonie Pro", montantHt: 35.0, tva: 20, type: "FACTURE" as const, categorie: "TELECOM" as const, source: "PRO" as const, transmisComptable: true, datePaiement: new Date("2025-03-01") },
    { chronoGlobal: "NDF25-009", chronoCategorie: "NDF25-004", label: "Déplacement Nantes - Péages + Essence", montantHt: 95.2, tva: 20, type: "NDF" as const, categorie: "TRANSPORT" as const, source: "PERSO" as const, transmisComptable: false, datePaiement: new Date("2025-03-12") },
    { chronoGlobal: "NDF25-010", chronoCategorie: "IK25-003", label: "IK Mars - 640km", montantHt: 384.0, tva: 0, type: "IK" as const, categorie: "TRANSPORT" as const, source: "PERSO" as const, transmisComptable: false, datePaiement: new Date("2025-03-31") },
  ];

  for (const e of expensesData) {
    await prisma.expense.create({ data: e });
  }
  console.log(`${expensesData.length} dépenses créées`);

  const invoicesData = [
    { reference: "FAC25-001", clientId: clients[0].id, montantHt: 4500, tva: 20, joursPrestes: 5, tjm: 900, dateFacture: new Date("2025-01-20"), datePaiement: new Date("2025-02-20"), payee: true },
    { reference: "FAC25-002", clientId: clients[1].id, montantHt: 7200, tva: 20, joursPrestes: 8, tjm: 900, dateFacture: new Date("2025-02-01"), datePaiement: new Date("2025-03-01"), payee: true },
    { reference: "FAC25-003", clientId: clients[2].id, montantHt: 3600, tva: 20, joursPrestes: 4, tjm: 900, dateFacture: new Date("2025-02-20"), payee: false },
    { reference: "FAC25-004", clientId: clients[0].id, montantHt: 5400, tva: 20, joursPrestes: 6, tjm: 900, dateFacture: new Date("2025-03-10"), payee: false },
    { reference: "FAC25-005", clientId: clients[4].id, montantHt: 9000, tva: 20, joursPrestes: 10, tjm: 900, dateFacture: new Date("2025-03-15"), datePaiement: new Date("2025-04-15"), payee: true },
    { reference: "FAC25-006", clientId: clients[5].id, montantHt: 6300, tva: 20, joursPrestes: 7, tjm: 900, dateFacture: new Date("2025-03-25"), payee: false },
    { reference: "FAC25-007", clientId: clients[3].id, montantHt: 2700, tva: 20, joursPrestes: 3, tjm: 900, dateFacture: new Date("2025-04-05"), payee: false },
  ];

  for (const inv of invoicesData) {
    await prisma.invoice.create({ data: inv });
  }
  console.log(`${invoicesData.length} factures créées`);

  console.log("\nSeed terminé !");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
