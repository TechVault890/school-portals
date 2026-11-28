import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import pg from 'pg';

const appUrl = process.env.DATABASE_APP_URL;
const adminUrl = process.env.DATABASE_URL ?? process.env.DATABASE_ADMIN_URL;

const skip = !appUrl || !adminUrl;

function connect(url: string): pg.Client {
  return new pg.Client({ connectionString: url });
}

async function withClient(url: string, fn: (c: pg.Client) => Promise<void>) {
  const c = connect(url);
  await c.connect();
  try {
    await fn(c);
  } finally {
    await c.end();
  }
}

async function setTenant(c: pg.Client, tenantId: string | null) {
  if (tenantId) {
    await c.query("SELECT set_config('app.tenant_id', $1, false)", [tenantId]);
  } else {
    await c.query('RESET app.tenant_id');
  }
}

test('RLS isolates tenants for the app role and audit log is append-only', { skip }, async () => {
  const tenantA = randomUUID();
  const tenantB = randomUUID();
  const userA = randomUUID();
  const userB = randomUUID();

  await withClient(adminUrl!, async (admin) => {
    await admin.query(
      `INSERT INTO "Tenant" (id, slug, name, "updatedAt") VALUES ($1,$2,$3, now()),($4,$5,$6, now())`,
      [tenantA, `t-a-${tenantA.slice(0, 8)}`, 'Tenant A', tenantB, `t-b-${tenantB.slice(0, 8)}`, 'Tenant B'],
    );
    await admin.query(
      `INSERT INTO users (id, email, "passwordHash", status, "updatedAt") VALUES ($1,$2,'x','ACTIVE', now()),($3,$4,'x','ACTIVE', now())`,
      [userA, `a-${userA}@test.local`, userB, `b-${userB}@test.local`],
    );
    await admin.query(
      `INSERT INTO memberships (id, tenant_id, user_id, role, status, "updatedAt") VALUES
         (gen_random_uuid(),$1,$2,'STUDENT','ACTIVE', now()),
         (gen_random_uuid(),$3,$4,'STUDENT','ACTIVE', now())`,
      [tenantA, userA, tenantB, userB],
    );
  });

  try {
    await withClient(appUrl!, async (app) => {
      await setTenant(app, null);
      const none = await app.query('SELECT count(*)::int AS n FROM memberships');
      assert.equal(none.rows[0].n, 0, 'no tenant set must reveal no rows');

      await setTenant(app, tenantA);
      const a = await app.query('SELECT count(*)::int AS n FROM memberships');
      assert.equal(a.rows[0].n, 1, 'tenant A must see only its membership');

      await setTenant(app, tenantB);
      const b = await app.query('SELECT user_id FROM memberships');
      assert.equal(b.rows.length, 1);
      assert.equal(b.rows[0].user_id, userB, 'tenant B must not see tenant A rows');

      await setTenant(app, tenantA);
      await assert.rejects(
        app.query("UPDATE audit_logs SET action='x' WHERE action='y'"),
        /permission denied/,
        'app role must not update the audit log',
      );
      await app.query(
        `INSERT INTO audit_logs (id, tenant_id, action, hash) VALUES (gen_random_uuid(),$1,'test','h')`,
        [tenantA],
      );
    });
  } finally {
    await withClient(adminUrl!, async (admin) => {
      await admin.query('DELETE FROM "Tenant" WHERE id = ANY($1::uuid[])', [[tenantA, tenantB]]);
      await admin.query('DELETE FROM users WHERE id = ANY($1::uuid[])', [[userA, userB]]);
    });
  }
});