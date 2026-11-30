import { Controller, Get, Query } from '@nestjs/common'
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger'
import { Roles } from '../../common/decorators/roles.decorator'
import { Role } from '../../generated/prisma/enums'
import { MovementDynamicsReportService } from './movement-dynamics-report.service'
import {
  MovementDynamicsQueryDto,
  MovementDynamicsReportDto,
  StockOnDateQueryDto,
  StockOnDateReportDto,
  ValuationQueryDto,
  ValuationReportDto,
} from './reports.dto'
import { StockOnDateReportService } from './stock-on-date-report.service'
import { StockValuationService } from './valuation/stock-valuation.service'

/**
 * REST routes of the reports (JSON only). Everyone may see the stock on a date and the movement
 * dynamics; the financial valuation is for administrators, managers and accountants.
 */
@ApiTags('reports')
@ApiBearerAuth()
@Controller('reports')
export class ReportsController {
  /**
   * Creates the controller.
   *
   * @param stockOnDate - Report of the stock on a date.
   * @param movementDynamics - Report of the movement dynamics.
   * @param valuation - Financial valuation.
   */
  constructor(
    private readonly stockOnDate: StockOnDateReportService,
    private readonly movementDynamics: MovementDynamicsReportService,
    private readonly valuation: StockValuationService,
  ) {}

  /**
   * Shows the quantities on hand at the end of a day.
   *
   * @param stockOnDateQuery - Date, filters and page.
   * @returns The report.
   */
  @Get('stock-on-date')
  @ApiOkResponse({ type: StockOnDateReportDto })
  showStockOnDate(@Query() stockOnDateQuery: StockOnDateQueryDto): Promise<StockOnDateReportDto> {
    return this.stockOnDate.generate(stockOnDateQuery)
  }

  /**
   * Shows receipts, shipments and write-offs of a range of days.
   *
   * @param dynamicsQuery - Range, granularity, filters and page.
   * @returns The report.
   */
  @Get('movement-dynamics')
  @ApiOkResponse({ type: MovementDynamicsReportDto })
  showMovementDynamics(
    @Query() dynamicsQuery: MovementDynamicsQueryDto,
  ): Promise<MovementDynamicsReportDto> {
    return this.movementDynamics.generate(dynamicsQuery)
  }

  /**
   * Shows the value of the stock at the end of a day.
   *
   * @param valuationQuery - Date, method, filters and page.
   * @returns The report.
   */
  @Get('valuation')
  @Roles(Role.ADMIN, Role.MANAGER, Role.ACCOUNTANT)
  @ApiOkResponse({ type: ValuationReportDto })
  showValuation(@Query() valuationQuery: ValuationQueryDto): Promise<ValuationReportDto> {
    return this.valuation.valuate(valuationQuery)
  }
}
