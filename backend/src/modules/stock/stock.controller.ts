import { Controller, Get, Query } from '@nestjs/common'
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger'
import { ApiPageResponse, type PageDto } from '../../common/pagination.dto'
import { MovementQueryDto, StockLevelDto, StockLevelQueryDto, StockMovementDto } from './stock.dto'
import { StockService } from './stock.service'

/**
 * REST routes of the stock. Every role may read the levels and the movement history.
 */
@ApiTags('stock')
@ApiBearerAuth()
@Controller('stock')
export class StockController {
  /**
   * Creates the controller.
   *
   * @param stock - Read side of the stock.
   */
  constructor(private readonly stock: StockService) {}

  /**
   * Lists the current stock of the active products.
   *
   * @param levelQuery - Conditions of the list.
   * @returns The stock levels.
   */
  @Get()
  @ApiOkResponse({ type: [StockLevelDto] })
  listStockLevels(@Query() levelQuery: StockLevelQueryDto): Promise<StockLevelDto[]> {
    return this.stock.getLevels(levelQuery)
  }

  /**
   * Lists the movement history page by page.
   *
   * @param movementQuery - Conditions, order and position of the page.
   * @returns The page.
   */
  @Get('movements')
  @ApiPageResponse(StockMovementDto)
  listMovements(@Query() movementQuery: MovementQueryDto): Promise<PageDto<StockMovementDto>> {
    return this.stock.getMovements(movementQuery)
  }
}
