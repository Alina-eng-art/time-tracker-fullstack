import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import { AuthRequest, AuthUser } from "./auth-request";

/** Достаёт пользователя, которого положил в запрос JwtAuthGuard. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser =>
    ctx.switchToHttp().getRequest<AuthRequest>().user
);
