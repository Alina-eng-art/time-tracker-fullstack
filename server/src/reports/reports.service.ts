import { Injectable } from "@nestjs/common";
import { DataSource } from "typeorm";
import { ReportRow, buildCsv } from "./csv";

@Injectable()
export class ReportsService {
  constructor(private readonly dataSource: DataSource) {}

  /**
   * Время по каждой задаче: LEFT JOIN + GROUP BY.
   * Для идущего таймера (endedAt IS NULL) считаем до NOW().
   * LEFT JOIN — чтобы задачи без записей времени тоже попали в отчёт (с нулём).
   */
  async summary(userId: string): Promise<{ rows: ReportRow[]; totalSeconds: number }> {
    const raw: { taskId: string; title: string; seconds: string }[] =
      await this.dataSource.query(
        `SELECT t.id AS "taskId",
                t.title,
                COALESCE(
                  SUM(EXTRACT(EPOCH FROM (COALESCE(e."endedAt", NOW()) - e."startedAt"))),
                  0
                )::bigint AS seconds
           FROM tasks t
           LEFT JOIN time_entries e ON e."taskId" = t.id
          WHERE t."userId" = $1
          GROUP BY t.id, t.title
          ORDER BY seconds DESC, t.title ASC`,
        [userId]
      );
    const rows = raw.map((r) => ({ ...r, seconds: Number(r.seconds) }));
    return { rows, totalSeconds: rows.reduce((s, r) => s + r.seconds, 0) };
  }

  async csv(userId: string): Promise<string> {
    return buildCsv((await this.summary(userId)).rows);
  }
}
