import { Body, Controller, Get, HttpCode, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { AuthUser } from "../common/auth-request";
import { CurrentUser } from "../common/current-user.decorator";
import { JwtAuthGuard } from "../common/jwt-auth.guard";
import { ZodValidationPipe } from "../common/zod.pipe";
import { AuthService } from "./auth.service";
import { CredentialsDto, credentialsSchema } from "./auth.schema";

@ApiTags("auth")
@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post("register")
  @ApiOperation({ summary: "Регистрация. Возвращает JWT" })
  register(@Body(new ZodValidationPipe(credentialsSchema)) dto: CredentialsDto) {
    return this.auth.register(dto.email, dto.password);
  }

  @Post("login")
  @HttpCode(200)
  @ApiOperation({ summary: "Вход. Возвращает JWT" })
  login(@Body(new ZodValidationPipe(credentialsSchema)) dto: CredentialsDto) {
    return this.auth.login(dto.email, dto.password);
  }

  @Get("me")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Текущий пользователь" })
  me(@CurrentUser() user: AuthUser) {
    return user;
  }
}
