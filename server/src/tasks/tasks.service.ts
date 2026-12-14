import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { DataSource, IsNull, Repository } from "typeorm";
import { Task } from "./task.entity";
import { TimeEntry } from "./time-entry.entity";

/** Формат записи времени для фронтенда: время в миллисекундах (Unix timestamp). */
export const toEntryDto = (e: TimeEntry) => ({
  id: e.id,
  taskId: e.taskId,
  start: e.startedAt.getTime(),
  end: e.endedAt ? e.endedAt.getTime() : null,
});

export const toTaskDto = (t: Task) => ({
  id: t.id,
  title: t.title,
  done: t.done,
  createdAt: t.createdAt.getTime(),
});

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task) private readonly tasks: Repository<Task>,
    @InjectRepository(TimeEntry) private readonly entries: Repository<TimeEntry>,
    private readonly dataSource: DataSource
  ) {}

  list(userId: string) {
    return this.tasks.find({ where: { userId }, order: { createdAt: "DESC" } });
  }

  create(userId: string, title: string) {
    return this.tasks.save(this.tasks.create({ userId, title }));
  }

  /** Находит задачу только если она принадлежит пользователю, иначе 404. */
  async findOwned(userId: string, id: string): Promise<Task> {
    const task = await this.tasks.findOne({ where: { id, userId } });
    if (!task) throw new NotFoundException("Task not found");
    return task;
  }

  async update(userId: string, id: string, patch: { title?: string; done?: boolean }) {
    const task = await this.findOwned(userId, id);
    return this.dataSource.transaction(async (m) => {
      if (patch.done === true) {
        // завершая задачу, останавливаем её таймер
        await m.update(
          TimeEntry,
          { taskId: id, endedAt: IsNull() },
          { endedAt: new Date() }
        );
      }
      Object.assign(task, patch);
      return m.save(task);
    });
  }

  async remove(userId: string, id: string) {
    const task = await this.findOwned(userId, id);
    await this.tasks.remove(task); // записи времени удалятся каскадом (ON DELETE CASCADE)
  }

  listEntries(userId: string) {
    return this.entries.find({ where: { userId }, order: { startedAt: "ASC" } });
  }
}
