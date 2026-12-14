import { ApiPropertyOptional, ApiProperty } from "@nestjs/swagger";
import { z } from "zod";

export const createTaskSchema = z.object({
  title: z.string().trim().min(1, "Назва обов’язкова").max(120),
});

export const updateTaskSchema = z
  .object({
    title: z.string().trim().min(1).max(120).optional(),
    done: z.boolean().optional(),
  })
  .refine((v) => v.title !== undefined || v.done !== undefined, {
    message: "Передай title або done",
  });

export class CreateTaskDto {
  @ApiProperty({ example: "Верстка головної сторінки", maxLength: 120 })
  title: string;
}

export class UpdateTaskDto {
  @ApiPropertyOptional({ example: "Нова назва" })
  title?: string;

  @ApiPropertyOptional({ example: true })
  done?: boolean;
}
