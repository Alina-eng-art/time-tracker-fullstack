import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AuthModule } from "../auth/auth.module";
import { Task } from "./task.entity";
import { TasksController } from "./tasks.controller";
import { TasksService } from "./tasks.service";
import { TimeEntry } from "./time-entry.entity";
import { TimerService } from "./timer.service";

@Module({
  imports: [TypeOrmModule.forFeature([Task, TimeEntry]), AuthModule],
  controllers: [TasksController],
  providers: [TasksService, TimerService],
})
export class TasksModule {}
