import { Column, Entity, Index, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { Task } from "./task.entity";

/**
 * Один отрезок работы над задачей. endedAt = NULL — таймер идёт.
 * Частичный уникальный индекс гарантирует на уровне БД:
 * у пользователя не может быть двух запущенных таймеров одновременно.
 */
@Entity("time_entries")
@Index("one_active_timer_per_user", ["userId"], {
  unique: true,
  where: '"endedAt" IS NULL',
})
export class TimeEntry {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Index()
  @Column("uuid")
  taskId: string;

  @ManyToOne(() => Task, (t) => t.entries, { onDelete: "CASCADE" })
  task: Task;

  @Column("uuid")
  userId: string;

  @Column({ type: "timestamptz" })
  startedAt: Date;

  @Column({ type: "timestamptz", nullable: true })
  endedAt: Date | null;
}
