// One-time script to seed the 3 fixed login accounts. Run with:
//   npx tsx prisma/seed-users.ts
// Safe to re-run — uses upsert, so it just updates the hash if accounts
// already exist rather than erroring or duplicating.
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const ACCOUNTS = [
  { email: "zain.abideen@softwarefinder.com", password: "Zain@123", name: "Zain" },
  { email: "umer.faraz@softwarefinder.com", password: "Umer@123", name: "Umer Faraz" },
  { email: "muhammad.yussaf@softwarefinder.com", password: "Yussaf@123", name: "Khawaja Muhammad Yussaf" },
];

async function main() {
  for (const account of ACCOUNTS) {
    const passwordHash = await bcrypt.hash(account.password, 10);
    await prisma.user.upsert({
      where: { email: account.email },
      update: { passwordHash, name: account.name },
      create: { email: account.email, passwordHash, name: account.name },
    });
    console.log(`Seeded: ${account.email}`);
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (err) => {
    console.error(err);
    await prisma.$disconnect();
    process.exit(1);
  });
