import { BadRequestException, Injectable } from "@nestjs/common";
import { DataSource, IsNull } from "typeorm";
import { TasksService } from "./tasks.service";
import { TimeEntry } from "./time-entry.entity";

@Injectable()
export class TimerService {
  constructor(
    private readonly tasks: TasksService,
    private readonly dataSource: DataSource
  ) {}

  async start(userId: string, taskId: string): Promise<TimeEntry> {
    const task = await this.tasks.findOwned(userId, taskId);
    if (task.done) throw new BadRequestException("Task is already done");

    return this.dataSource.transaction(async (m) => {
      // сначала останавливаем текущий таймер пользователя (если есть)
      await m.update(TimeEntry, { userId, endedAt: IsNull() }, { endedAt: new Date() });
      return m.save(
        m.create(TimeEntry, { userId, taskId, startedAt: new Date(), endedAt: null })
      );
    });
  }

  async stop(userId: string): Promise<void> {
    await this.dataSource
      .getRepository(TimeEntry)
      .update({ userId, endedAt: IsNull() }, { endedAt: new Date() });
  }
}
