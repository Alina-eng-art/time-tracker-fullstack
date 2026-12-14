import { ApiProperty } from "@nestjs/swagger";
import { z } from "zod";

export const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(8, "Мінімум 8 символів").max(72),
});

/** Классы нужны только для Swagger-документации; проверка идёт через Zod-схему. */
export class CredentialsDto {
  @ApiProperty({ example: "alina@example.com" })
  email: string;

  @ApiProperty({ example: "strong-password", minLength: 8 })
  password: string;
}
