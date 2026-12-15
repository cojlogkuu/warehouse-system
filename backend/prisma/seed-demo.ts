import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { hash } from 'bcrypt'
import { BCRYPT_COST, MAX_PASSWORD_BYTES, MIN_PASSWORD_LENGTH } from '../src/common/constants'
import { CounterpartyType, type Prisma, PrismaClient, Role } from '../src/generated/prisma/client'

/** Password of every demo user. Intentionally simple: this is a local learning project. */
const DEMO_PASSWORD = 'qwerty'

/** A demo user. */
interface DemoUser {
  email: string
  fullName: string
  role: Role
}

/** A demo unit of measure. */
interface DemoUnit {
  code: string
  name: string
}

/** A demo product category. */
interface DemoCategory {
  name: string
  description: string
}

/** A demo counterparty; its tax number is its unique key. */
interface DemoCounterparty {
  name: string
  type: CounterpartyType
  taxId: string
  email: string
  phone: string
  address: string
}

/** A demo product, linked to the other demo rows by their unique keys. */
interface DemoProduct {
  sku: string
  name: string
  description: string
  categoryName: string
  unitCode: string
  supplierTaxId: string
  price: string
  minStockLevel: string
}

/** How many rows of one kind a run created and how many it found already present. */
interface RowCounts {
  created: number
  skipped: number
}

const DEMO_USERS: DemoUser[] = [
  { email: 'roman.manager@warehouse.example', fullName: 'Roman Manager', role: Role.MANAGER },
  {
    email: 'roman.storekeeper@warehouse.example',
    fullName: 'Roman Storekeeper',
    role: Role.STOREKEEPER,
  },
  {
    email: 'roman.accountant@warehouse.example',
    fullName: 'Roman Accountant',
    role: Role.ACCOUNTANT,
  },
]

const DEMO_UNITS: DemoUnit[] = [
  { code: 'box', name: 'Box' },
  { code: 'l', name: 'Liter' },
  { code: 'm', name: 'Meter' },
]

const DEMO_CATEGORIES: DemoCategory[] = [
  { name: 'Electrical', description: 'Lamps, cables and other electrical supplies' },
  { name: 'Paint and Coatings', description: 'Paints, varnishes and wood protection' },
  { name: 'Packaging', description: 'Boxes and other shipping materials' },
]

const DEMO_COUNTERPARTIES: DemoCounterparty[] = [
  {
    name: 'Carpathian Retail Group',
    type: CounterpartyType.CUSTOMER,
    taxId: '4000000004',
    email: 'orders@carpathian-retail.example',
    phone: '+380 32 555 01 01',
    address: '12 Stryiska Street, Lviv, Ukraine',
  },
  {
    name: 'Lviv Electrical Wholesale',
    type: CounterpartyType.SUPPLIER,
    taxId: '5000000005',
    email: 'sales@lviv-electrical.example',
    phone: '+380 32 555 02 02',
    address: '7 Zamarstynivska Street, Lviv, Ukraine',
  },
  {
    name: 'Dnister Industrial Trading',
    type: CounterpartyType.BOTH,
    taxId: '6000000006',
    email: 'office@dnister-trading.example',
    phone: '+380 32 555 03 03',
    address: '31 Khmelnytskoho Street, Lviv, Ukraine',
  },
]

const DEMO_PRODUCTS: DemoProduct[] = [
  {
    sku: 'ELC-101',
    name: 'LED Bulb E27 10 W',
    description: 'Warm white LED bulb, 10 W, E27 socket',
    categoryName: 'Electrical',
    unitCode: 'box',
    supplierTaxId: '5000000005',
    price: '12.50',
    minStockLevel: '20',
  },
  {
    sku: 'ELC-102',
    name: 'Extension Cable 5 m',
    description: 'Three-socket extension cable, sold by the meter',
    categoryName: 'Electrical',
    unitCode: 'm',
    supplierTaxId: '6000000006',
    price: '3.20',
    minStockLevel: '0',
  },
  {
    sku: 'PNT-201',
    name: 'White Wall Paint',
    description: 'Matt white interior wall paint, sold by the liter',
    categoryName: 'Paint and Coatings',
    unitCode: 'l',
    supplierTaxId: '6000000006',
    price: '4.80',
    minStockLevel: '50',
  },
  {
    sku: 'PNT-202',
    name: 'Wood Varnish Glossy',
    description: 'Glossy transparent varnish for indoor wood',
    categoryName: 'Paint and Coatings',
    unitCode: 'l',
    supplierTaxId: '5000000005',
    price: '7.90',
    minStockLevel: '10',
  },
  {
    sku: 'PKG-301',
    name: 'Cardboard Box 40x30x30',
    description: 'Corrugated shipping box, 40 x 30 x 30 cm',
    categoryName: 'Packaging',
    unitCode: 'box',
    supplierTaxId: '6000000006',
    price: '1.10',
    minStockLevel: '0',
  },
]

/**
 * Stops the run when the environment must not receive demo data or is not configured.
 *
 * @returns The connection string of the database.
 * @throws Error if NODE_ENV is production or DATABASE_URL is missing.
 */
function readConnectionString(): string {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('The demo seed refuses to run when NODE_ENV is production')
  }
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) {
    throw new Error('DATABASE_URL is required')
  }
  return connectionString
}

/**
 * Checks that the demo password follows the password policy of the application.
 *
 * @throws Error if the demo password is too short or too long.
 */
function assertPasswordAllowed(): void {
  if (
    Array.from(DEMO_PASSWORD).length < MIN_PASSWORD_LENGTH ||
    Buffer.byteLength(DEMO_PASSWORD) > MAX_PASSWORD_BYTES
  ) {
    throw new Error('The demo password does not fit the password policy')
  }
}

/**
 * Checks that the base seed has run, because the demo data builds on it.
 *
 * @param transaction - Client of the surrounding transaction.
 * @throws Error if there is no active administrator.
 */
async function assertAdminExists(transaction: Prisma.TransactionClient): Promise<void> {
  const activeAdmins = await transaction.user.count({
    where: { role: Role.ADMIN, isActive: true },
  })
  if (activeAdmins === 0) {
    throw new Error('No active administrator found. Run the base seed first: yarn db:seed')
  }
}

/**
 * Creates the demo units that are not present yet. A unit counts as present if its code or its
 * name is taken.
 *
 * @param transaction - Client of the surrounding transaction.
 * @returns The created and skipped counts.
 */
async function seedUnits(transaction: Prisma.TransactionClient): Promise<RowCounts> {
  const counts: RowCounts = { created: 0, skipped: 0 }
  for (const unit of DEMO_UNITS) {
    const existingUnit = await transaction.unit.findFirst({
      where: { OR: [{ code: unit.code }, { name: unit.name }] },
    })
    if (existingUnit) {
      counts.skipped++
      continue
    }
    await transaction.unit.create({ data: unit })
    counts.created++
  }
  return counts
}

/**
 * Creates the demo categories that are not present yet.
 *
 * @param transaction - Client of the surrounding transaction.
 * @returns The created and skipped counts.
 */
async function seedCategories(transaction: Prisma.TransactionClient): Promise<RowCounts> {
  const counts: RowCounts = { created: 0, skipped: 0 }
  for (const category of DEMO_CATEGORIES) {
    const existingCategory = await transaction.category.findUnique({
      where: { name: category.name },
    })
    if (existingCategory) {
      counts.skipped++
      continue
    }
    await transaction.category.create({ data: category })
    counts.created++
  }
  return counts
}

/**
 * Creates the demo counterparties that are not present yet, matched by tax number.
 *
 * @param transaction - Client of the surrounding transaction.
 * @returns The created and skipped counts.
 */
async function seedCounterparties(transaction: Prisma.TransactionClient): Promise<RowCounts> {
  const counts: RowCounts = { created: 0, skipped: 0 }
  for (const counterparty of DEMO_COUNTERPARTIES) {
    const existingCounterparty = await transaction.counterparty.findUnique({
      where: { taxId: counterparty.taxId },
    })
    if (existingCounterparty) {
      counts.skipped++
      continue
    }
    await transaction.counterparty.create({ data: counterparty })
    counts.created++
  }
  return counts
}

/**
 * Creates the demo users that are not present yet, matched by e-mail address. The password is
 * hashed once, with the same cost as in the application, and only if a user is created.
 *
 * @param transaction - Client of the surrounding transaction.
 * @returns The created and skipped counts.
 */
async function seedUsers(transaction: Prisma.TransactionClient): Promise<RowCounts> {
  const counts: RowCounts = { created: 0, skipped: 0 }
  let passwordHash: string | null = null
  for (const user of DEMO_USERS) {
    const email = user.email.trim().toLowerCase()
    const existingUser = await transaction.user.findUnique({ where: { email } })
    if (existingUser) {
      counts.skipped++
      continue
    }
    passwordHash ??= await hash(DEMO_PASSWORD, BCRYPT_COST)
    await transaction.user.create({
      data: { email, passwordHash, fullName: user.fullName, role: user.role },
    })
    counts.created++
  }
  return counts
}

/**
 * Creates the demo products that are not present yet, matched by SKU. Category, unit and supplier
 * are found by their unique keys, so a row that already exists is reused. The quantity stays 0.
 *
 * @param transaction - Client of the surrounding transaction.
 * @returns The created and skipped counts.
 * @throws Error if a category, unit or supplier of a product cannot be found.
 */
async function seedProducts(transaction: Prisma.TransactionClient): Promise<RowCounts> {
  const counts: RowCounts = { created: 0, skipped: 0 }
  for (const product of DEMO_PRODUCTS) {
    const existingProduct = await transaction.product.findUnique({ where: { sku: product.sku } })
    if (existingProduct) {
      counts.skipped++
      continue
    }
    const category = await transaction.category.findUnique({
      where: { name: product.categoryName },
    })
    const unit = await transaction.unit.findUnique({ where: { code: product.unitCode } })
    const supplier = await transaction.counterparty.findUnique({
      where: { taxId: product.supplierTaxId },
    })
    if (!category || !unit || !supplier) {
      throw new Error(`The category, unit or supplier of product ${product.sku} was not found`)
    }
    await transaction.product.create({
      data: {
        sku: product.sku,
        name: product.name,
        description: product.description,
        price: product.price,
        minStockLevel: product.minStockLevel,
        categoryId: category.id,
        unitId: unit.id,
        supplierId: supplier.id,
      },
    })
    counts.created++
  }
  return counts
}

/**
 * Prints the counts of one kind of rows, without any of their data.
 *
 * @param rowKind - Name of the kind of rows.
 * @param counts - Created and skipped counts.
 */
function printCounts(rowKind: string, counts: RowCounts): void {
  console.log(
    `${rowKind}: created ${counts.created.toString()}, skipped ${counts.skipped.toString()}`,
  )
}

/**
 * Fills the database with demo data in one transaction. Existing rows are matched by their
 * unique keys and left untouched; nothing is deleted.
 *
 * @returns A promise that resolves once the demo data is in place.
 * @throws Error if the run is not allowed, the base seed is missing or the database rejects a row.
 */
async function runDemoSeed(): Promise<void> {
  const connectionString = readConnectionString()
  assertPasswordAllowed()
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) })
  try {
    await prisma.$transaction(async (transaction) => {
      await assertAdminExists(transaction)
      printCounts('Units', await seedUnits(transaction))
      printCounts('Categories', await seedCategories(transaction))
      printCounts('Counterparties', await seedCounterparties(transaction))
      printCounts('Users', await seedUsers(transaction))
      printCounts('Products', await seedProducts(transaction))
    })
  } finally {
    await prisma.$disconnect()
  }
}

runDemoSeed().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'The demo seed failed')
  process.exitCode = 1
})
