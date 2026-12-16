import { app } from './app';
import { config } from './config';
import { pool } from './db';

const server = app.listen(config.port, () => {
  console.log(`Valuzy Core API a ouvir em http://localhost:${config.port}`);
});

async function shutdown(signal: string): Promise<void> {
  console.log(`A terminar (${signal})`);
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });

  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
