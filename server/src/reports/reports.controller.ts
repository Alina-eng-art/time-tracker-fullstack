import { Controller, Get, Header, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { AuthUser } from "../common/auth-request";
import { CurrentUser } from "../common/current-user.decorator";
import { JwtAuthGuard } from "../common/jwt-auth.guard";
import { ReportsService } from "./reports.service";

@ApiTags("reports")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("reports")
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get("summary")
  @ApiOperation({ summary: "Секунды по каждой задаче и общая сумма" })
  summary(@CurrentUser() user: AuthUser) {
    return this.reports.summary(user.id);
  }

  @Get("export")
  @Header("Content-Type", "text/csv; charset=utf-8")
  @Header("Content-Disposition", 'attachment; filename="time-report.csv"')
  @ApiOperation({ summary: "Отчёт в формате CSV" })
  export(@CurrentUser() user: AuthUser) {
    return this.reports.csv(user.id);
  }
}
