import { hash, Algorithm } from '@node-rs/argon2';
import { PrismaClient, Role, UserStatus, MembershipStatus, SubscriptionStatus } from '@prisma/client';

const prisma = new PrismaClient();

function argonOptions() {
  return {
    algorithm: Algorithm.Argon2id,
    memoryCost: Number(process.env.ARGON2_MEMORY_KIB ?? 19456),
    timeCost: Number(process.env.ARGON2_TIME_COST ?? 2),
    parallelism: Number(process.env.ARGON2_PARALLELISM ?? 1),
  };
}

async function upsertUser(email: string, password: string, status: UserStatus) {
  const passwordHash = await hash(password, argonOptions());
  return prisma.user.upsert({
    where: { email },
    update: { status },
    create: { email, passwordHash, status, emailVerifiedAt: new Date() },
  });
}

async function main() {
  const adminEmail = process.env.SEED_PLATFORM_ADMIN_EMAIL ?? 'admin@platform.co.ke';
  const adminPassword = process.env.SEED_PLATFORM_ADMIN_PASSWORD ?? 'ChangeMe123!';

  const platformAdmin = await upsertUser(adminEmail, adminPassword, UserStatus.ACTIVE);
  console.warn(`Platform super admin ready: ${platformAdmin.email}`);

  const demoSlug = 'demo';
  const tenant = await prisma.tenant.upsert({
    where: { slug: demoSlug },
    update: {},
    create: {
      slug: demoSlug,
      name: 'Demo College of Kenya',
      legalName: 'Demo College of Kenya Ltd',
      status: 'active',
      branding: { primary: '#1d4ed8', accent: '#f59e0b' },
    },
  });

  await prisma.subscription.upsert({
    where: { tenantId: tenant.id },
    update: {},
    create: {
      tenantId: tenant.id,
      plan: 'trial',
      status: SubscriptionStatus.TRIAL,
      priceCents: 0n,
      currency: 'KES',
    },
  });

  const collegeAdminEmail = `admin@${demoSlug}.platform.co.ke`;
  const collegeAdmin = await upsertUser(collegeAdminEmail, adminPassword, UserStatus.ACTIVE);

  await prisma.membership.upsert({
    where: {
      tenantId_userId_role: {
        tenantId: tenant.id,
        userId: collegeAdmin.id,
        role: Role.COLLEGE_ADMIN,
      },
    },
    update: { status: MembershipStatus.ACTIVE },
    create: {
      tenantId: tenant.id,
      userId: collegeAdmin.id,
      role: Role.COLLEGE_ADMIN,
      status: MembershipStatus.ACTIVE,
    },
  });

  await prisma.featureFlag.upsert({
    where: { tenantId_key: { tenantId: tenant.id, key: 'online_applications' } },
    update: {},
    create: { tenantId: tenant.id, key: 'online_applications', enabled: true },
  });

  console.warn(`Demo tenant ready: ${tenant.slug} (${tenant.id})`);
  console.warn(`College admin ready: ${collegeAdmin.email}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => {
    void prisma.$disconnect();
  });