import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { prisma } from "./db.js";
import { logger } from "./logger.js";

const config = loadConfig();
const app = createApp(config);

const server = app.listen(config.port, () => {
  logger.info({ port: config.port }, "Chowchow API listening");
});

let shuttingDown = false;

async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) {
    return;
  }
  shuttingDown = true;
  logger.info({ signal }, "Chowchow API shutdown requested");

  await new Promise<void>((resolve) => {
    server.close((error) => {
      if (error) {
        logger.error({ err: error }, "Error closing HTTP server");
      }
      resolve();
    });
  });

  try {
    const closeApp = app.locals.close as (() => Promise<void>) | undefined;
    await closeApp?.();
  } catch (error) {
    logger.error({ err: error }, "Error closing application resources");
  }

  await prisma.$disconnect();
}

process.once("SIGINT", () => {
  void shutdown("SIGINT");
});
process.once("SIGTERM", () => {
  void shutdown("SIGTERM");
});
