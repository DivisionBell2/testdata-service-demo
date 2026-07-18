import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { Prisma, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: process.env.PRISMA_DATABASE_URL,
  }),
});

const ENVS = ['staging', 'demo'] as const;

type FixtureSeed = {
  kind: string;
  env: (typeof ENVS)[number];
  payload: Prisma.InputJsonValue;
};

function label(index: number): string {
  return String.fromCharCode(65 + index);
}

function buildFixtures(): FixtureSeed[] {
  const fixtures: FixtureSeed[] = [];

  for (const env of ENVS) {
    for (let i = 0; i < 5; i += 1) {
      fixtures.push({
        kind: 'account',
        env,
        payload: {
          username: `account_${env}_${i}`,
          email: `account${i}@demo-mail.example`,
          displayName: `Account ${label(i)}`,
          status: 'active',
        },
      });
    }

    for (let i = 0; i < 3; i += 1) {
      fixtures.push({
        kind: 'staff',
        env,
        payload: {
          username: `staff_${env}_${i}`,
          email: `staff${i}@demo-mail.example`,
          role: i === 0 ? 'manager' : 'operator',
        },
      });
    }

    for (let i = 0; i < 2; i += 1) {
      fixtures.push({
        kind: 'venue',
        env,
        payload: {
          name: `Venue ${label(i)}`,
          city: 'Demo City',
          capacity: 100 + i * 50,
        },
      });
    }

    for (let i = 0; i < 5; i += 1) {
      fixtures.push({
        kind: 'coupon',
        env,
        payload: {
          code: `COUPON-${label(i)}-${env.toUpperCase()}`,
          discountPercent: 10 + i * 5,
          singleUse: true,
        },
      });
    }

    for (let i = 0; i < 3; i += 1) {
      fixtures.push({
        kind: 'badge',
        env,
        payload: {
          serial: `BADGE-${env.toUpperCase()}-${String(i).padStart(4, '0')}`,
          accessLevel: i + 1,
        },
      });
    }
  }

  return fixtures;
}

async function main(): Promise<void> {
  const fixtures = buildFixtures();

  await prisma.fixture.deleteMany();

  await prisma.fixture.createMany({
    data: fixtures,
  });

  const total = await prisma.fixture.count();
  const byKind = await prisma.fixture.groupBy({
    by: ['kind'],
    _count: { _all: true },
  });

  console.log(`Seeded ${total} fixtures across ${ENVS.length} envs`);
  for (const group of byKind) {
    console.log(`  ${group.kind}: ${group._count._all}`);
  }
}

main()
  .catch((error) => {
    console.error('Seeding failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
