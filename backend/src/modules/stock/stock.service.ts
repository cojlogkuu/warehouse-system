import { Injectable } from '@nestjs/common'
import { assertDateRange, startOfLocalDay, startOfNextDay } from '../../common/calendar-dates'
import { PageDto } from '../../common/pagination.dto'
import {
  type MovementQueryDto,
  StockLevelDto,
  type StockLevelQueryDto,
  StockMovementDto,
} from './stock.dto'
import { StockLedgerService } from './stock-ledger.service'
import { StockLevelService } from './stock-level.service'

/**
 * Read side of the stock: current levels and the movement history.
 */
@Injectable()
export class StockService {
  /**
   * Creates the service.
   *
   * @param ledger - The stock ledger.
   * @param levels - The cached stock levels.
   */
  constructor(
    private readonly ledger: StockLedgerService,
    private readonly levels: StockLevelService,
  ) {}

  /**
   * Lists the current stock of the active products.
   *
   * @param levelQuery - Conditions of the list.
   * @returns The stock levels, ordered by product name.
   */
  async getLevels(levelQuery: StockLevelQueryDto): Promise<StockLevelDto[]> {
    const products = await this.levels.listLevels(levelQuery)
    return products.map((product) => StockLevelDto.fromRecord(product))
  }

  /**
   * Lists one page of the movement history.
   *
   * @param movementQuery - Conditions, order and position of the page.
   * @returns The page.
   * @throws BadRequestException if the period ends before it starts.
   */
  async getMovements(movementQuery: MovementQueryDto): Promise<PageDto<StockMovementDto>> {
    const { from: fromDate, to: toDate } = movementQuery
    assertDateRange(fromDate, toDate)
    const [movements, totalCount] = await this.ledger.listMovements(
      {
        productId: movementQuery.productId,
        type: movementQuery.type,
        documentId: movementQuery.documentId,
        occurredFrom: fromDate ? startOfLocalDay(fromDate) : undefined,
        occurredBefore: toDate ? startOfNextDay(toDate) : undefined,
      },
      movementQuery,
    )
    return PageDto.fromRecords(
      movements.map((movement) => StockMovementDto.fromRecord(movement)),
      totalCount,
      movementQuery,
    )
  }
}
