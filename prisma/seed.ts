import { PrismaClient } from "../lib/generated/prisma/client";
import { adminSeed, clientSeed, customerSeed, packageSeed, paymentMethodSeed } from "../lib/seed-data";

const prisma = new PrismaClient();

async function main() {
  await prisma.admin.upsert({
    where: { id: adminSeed.id },
    update: { name: adminSeed.name, email: adminSeed.email, role: adminSeed.role },
    create: adminSeed,
  });

  for (const item of customerSeed) {
    await prisma.customer.upsert({
      where: { id: item.id },
      update: { name: item.name, email: item.email, password: item.password },
      create: {
        id: item.id,
        name: item.name,
        email: item.email,
        password: item.password,
      },
    });
  }

  const existingPackages = await prisma.package.count();
  let seededPackages = 0;
  if (existingPackages === 0) {
    for (const item of packageSeed) {
      await prisma.package.create({ data: item });
    }
    seededPackages = packageSeed.length;
  }

  for (const item of clientSeed) {
    await prisma.client.upsert({ where: { id: item.id }, update: item, create: item });
  }

  for (const item of paymentMethodSeed) {
    await prisma.paymentMethod.upsert({
      where: { id: item.id },
      update: {
        name: item.name,
        description: item.description,
        icon: item.icon ?? null,
        accountInfo: item.accountInfo ?? null,
        active: item.active,
      },
      create: {
        id: item.id,
        name: item.name,
        description: item.description,
        icon: item.icon ?? null,
        accountInfo: item.accountInfo ?? null,
        active: item.active,
      },
    });
  }

  console.log(
    `Seeded ${customerSeed.length} customers, ${seededPackages} packages (${existingPackages} existing), ${clientSeed.length} clients, and ${paymentMethodSeed.length} payment methods.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
