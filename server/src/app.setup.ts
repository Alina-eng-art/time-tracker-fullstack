import { INestApplication } from "@nestjs/common";

/** Общие настройки приложения: используются и в main.ts, и в e2e-тестах. */
export function configureApp(app: INestApplication) {
  app.setGlobalPrefix("api");
  app.enableCors({
    origin: process.env.CLIENT_URL?.split(",") ?? "http://localhost:5173",
  });
}
