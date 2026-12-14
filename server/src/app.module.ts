import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AuthModule } from "./auth/auth.module";
import { ReportsModule } from "./reports/reports.module";
import { TasksModule } from "./tasks/tasks.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: "postgres" as const,
        url: config.getOrThrow<string>("DATABASE_URL"),
        ssl:
          config.get("DATABASE_SSL") === "true"
            ? { rejectUnauthorized: false }
            : false,
        autoLoadEntities: true,
        // В разработке таблицы создаются автоматически из entity-классов.
        // В продакшене используют миграции (synchronize там отключён).
        synchronize: config.get("NODE_ENV") !== "production",
        dropSchema: config.get("DB_DROP_SCHEMA") === "true", // только для тестов
      }),
    }),
    AuthModule,
    TasksModule,
    ReportsModule,
  ],
})
export class AppModule {}
