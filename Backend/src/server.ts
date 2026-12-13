import app from './app';
import { env } from './config/env';
import { pool } from './db/pool';
import { expirePendingOrders } from './services/expire-orders';

const server = app.listen(env.PORT, () => {
  console.log(`Raga Books API listening on port ${env.PORT}`);
});

let expirationRunning = false;
const expireReservations = async (): Promise<void> => {
  if (expirationRunning) return;
  expirationRunning = true;
  try {
    const count = await expirePendingOrders();
    if (count > 0) console.log(`Expired ${count} unpaid order reservation(s)`);
  } catch (error: any) {
    if (error?.code !== 'ECONNREFUSED') {
      console.error('Unable to expire unpaid order reservations:', error);
    }
  } finally {
    expirationRunning = false;
  }
};

void expireReservations();
const expirationTimer = setInterval(() => void expireReservations(), 30_000);

async function shutdown(signal: string): Promise<void> {
  console.log(`${signal} received; shutting down`);
  clearInterval(expirationTimer);
  server.close(async (error) => {
    if (error) {
      console.error('HTTP server shutdown failed:', error);
      process.exitCode = 1;
    }
    await pool.end();
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
