import { createApp } from './app.js';
import { appPrisma } from './lib/prisma.js';

const port = Number(process.env.API_PORT ?? 4000);

const app = createApp();

const server = app.listen(port, () => {
  console.warn(`School Portals API listening on :${port} (${process.env.NODE_ENV ?? 'development'})`);
});

const signals = ['SIGTERM', 'SIGINT'] as const;
for (const signal of signals) {
  process.on(signal, async () => {
    console.warn(`Received ${signal}, shutting down.`);
    server.close();
    await appPrisma.$disconnect();
    process.exit(0);
  });
}
