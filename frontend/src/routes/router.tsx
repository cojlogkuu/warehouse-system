import { createBrowserRouter } from 'react-router'
import { AppLayout } from '@/components/app-layout'
import { AccountPage } from '@/features/auth/account-page'
import { LoginPage } from '@/features/auth/login-page'
import { CategoriesPage } from '@/features/categories/categories-page'
import { CounterpartiesPage } from '@/features/counterparties/counterparties-page'
import { DashboardPage } from '@/features/dashboard/dashboard-page'
import { DocumentCreatePage } from '@/features/documents/document-create-page'
import { DocumentPage } from '@/features/documents/document-page'
import { DocumentsPage } from '@/features/documents/documents-page'
import { NotificationsPage } from '@/features/notifications/notifications-page'
import { ProductCreatePage } from '@/features/products/product-create-page'
import { ProductPage } from '@/features/products/product-page'
import { ProductsPage } from '@/features/products/products-page'
import { MovementDynamicsPage } from '@/features/reports/movement-dynamics-page'
import { StockOnDatePage } from '@/features/reports/stock-on-date-page'
import { ValuationPage } from '@/features/reports/valuation-page'
import { SettingsPage } from '@/features/settings/settings-page'
import { MovementsPage } from '@/features/stock/movements-page'
import { StockPage } from '@/features/stock/stock-page'
import { UnitsPage } from '@/features/units/units-page'
import { UsersPage } from '@/features/users/users-page'
import { NotFoundPage } from '@/routes/not-found-page'
import { RequireAuth } from '@/routes/require-auth'
import { RequireCapability } from '@/routes/require-capability'
import { RouteErrorPage } from '@/routes/route-error-page'

/** The pages of the application and who may open them. */
export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage />, errorElement: <RouteErrorPage /> },
  {
    element: <RequireAuth />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: <AppLayout />,
        children: [
          {
            // A crash of one page keeps the navigation
            errorElement: <RouteErrorPage />,
            children: [
              {
                element: <RequireCapability capability="viewStock" />,
                children: [
                  { index: true, element: <DashboardPage /> },
                  { path: 'stock', element: <StockPage /> },
                  { path: 'movements', element: <MovementsPage /> },
                ],
              },
              {
                element: <RequireCapability capability="handleNotifications" />,
                children: [{ path: 'notifications', element: <NotificationsPage /> }],
              },
              {
                element: <RequireCapability capability="viewDocuments" />,
                children: [
                  { path: 'receipts', element: <DocumentsPage documentType="RECEIPT" /> },
                  { path: 'shipments', element: <DocumentsPage documentType="SHIPMENT" /> },
                  { path: 'write-offs', element: <DocumentsPage documentType="WRITE_OFF" /> },
                  { path: 'documents/:documentId', element: <DocumentPage /> },
                ],
              },
              {
                element: <RequireCapability capability="editDrafts" />,
                children: [
                  { path: 'receipts/new', element: <DocumentCreatePage documentType="RECEIPT" /> },
                  {
                    path: 'shipments/new',
                    element: <DocumentCreatePage documentType="SHIPMENT" />,
                  },
                  {
                    path: 'write-offs/new',
                    element: <DocumentCreatePage documentType="WRITE_OFF" />,
                  },
                ],
              },
              {
                element: <RequireCapability capability="viewStockReports" />,
                children: [
                  { path: 'reports/stock-on-date', element: <StockOnDatePage /> },
                  { path: 'reports/movement-dynamics', element: <MovementDynamicsPage /> },
                ],
              },
              {
                element: <RequireCapability capability="viewValuation" />,
                children: [{ path: 'reports/valuation', element: <ValuationPage /> }],
              },
              { path: 'account', element: <AccountPage /> },
              {
                element: <RequireCapability capability="viewCatalog" />,
                children: [
                  { path: 'products', element: <ProductsPage /> },
                  { path: 'products/:productId', element: <ProductPage /> },
                  { path: 'categories', element: <CategoriesPage /> },
                  { path: 'units', element: <UnitsPage /> },
                  { path: 'counterparties', element: <CounterpartiesPage /> },
                ],
              },
              {
                element: <RequireCapability capability="manageProducts" />,
                children: [{ path: 'products/new', element: <ProductCreatePage /> }],
              },
              {
                element: <RequireCapability capability="manageUsers" />,
                children: [{ path: 'users', element: <UsersPage /> }],
              },
              {
                element: <RequireCapability capability="manageSettings" />,
                children: [{ path: 'settings', element: <SettingsPage /> }],
              },
              { path: '*', element: <NotFoundPage /> },
            ],
          },
        ],
      },
    ],
  },
])
