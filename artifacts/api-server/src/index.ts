import app from "./app";
import { logger } from "./lib/logger";
import { runExpiryJob } from "./jobs/expiry";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");

  // Run expiry/freshness job on startup and every hour thereafter
  runExpiryJob().catch(e => logger.error({ err: e }, "expiry job failed"));
  setInterval(() => {
    runExpiryJob().catch(e => logger.error({ err: e }, "expiry job failed"));
  }, 60 * 60 * 1000);
});
