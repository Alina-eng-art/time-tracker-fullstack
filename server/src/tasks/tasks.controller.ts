import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { AuthUser } from "../common/auth-request";
import { CurrentUser } from "../common/current-user.decorator";
import { JwtAuthGuard } from "../common/jwt-auth.guard";
import { ZodValidationPipe } from "../common/zod.pipe";
import {
  CreateTaskDto,
  UpdateTaskDto,
  createTaskSchema,
  updateTaskSchema,
} from "./tasks.schema";
import { TasksService, toEntryDto, toTaskDto } from "./tasks.service";
import { TimerService } from "./timer.service";

@ApiTags("tasks")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller()
export class TasksController {
  constructor(
    private readonly tasks: TasksService,
    private readonly timer: TimerService
  ) {}

  @Get("tasks")
  @ApiOperation({ summary: "Список задач пользователя" })
  async list(@CurrentUser() user: AuthUser) {
    return (await this.tasks.list(user.id)).map(toTaskDto);
  }

  @Post("tasks")
  @ApiOperation({ summary: "Создать задачу" })
  async create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createTaskSchema)) dto: CreateTaskDto
  ) {
    return toTaskDto(await this.tasks.create(user.id, dto.title));
  }

  @Patch("tasks/:id")
  @ApiOperation({ summary: "Переименовать задачу или отметить выполненной" })
  async update(
    @CurrentUser() user: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(updateTaskSchema)) dto: UpdateTaskDto
  ) {
    return toTaskDto(await this.tasks.update(user.id, id, dto));
  }

  @Delete("tasks/:id")
  @HttpCode(204)
  @ApiOperation({ summary: "Удалить задачу вместе с записями времени" })
  async remove(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string) {
    await this.tasks.remove(user.id, id);
  }

  @Get("entries")
  @ApiOperation({ summary: "Все записи времени пользователя" })
  async entries(@CurrentUser() user: AuthUser) {
    return (await this.tasks.listEntries(user.id)).map(toEntryDto);
  }

  @Post("tasks/:id/start")
  @HttpCode(200)
  @ApiOperation({ summary: "Запустить таймер (текущий таймер остановится)" })
  async start(@CurrentUser() user: AuthUser, @Param("id", ParseUUIDPipe) id: string) {
    return toEntryDto(await this.timer.start(user.id, id));
  }

  @Post("timer/stop")
  @HttpCode(204)
  @ApiOperation({ summary: "Остановить текущий таймер" })
  async stop(@CurrentUser() user: AuthUser) {
    await this.timer.stop(user.id);
  }
}
