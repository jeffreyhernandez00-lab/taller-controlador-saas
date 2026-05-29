import "dotenv/config";
import { env } from "./config/env.js";
import { buildApp } from "./app.js";

const app = await buildApp();

try {
  await app.listen({ port: env.API_PORT, host: "0.0.0.0" });
  app.log.info(`API ejecutándose en puerto ${env.API_PORT}`);
} catch (error) {
  app.log.error(error);
  process.exit(1);
}

