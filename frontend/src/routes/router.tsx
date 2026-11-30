import { createBrowserRouter, Navigate } from 'react-router'
import { AppLayout } from '@/components/app-layout'
import { AccountPage } from '@/features/auth/account-page'
import { LoginPage } from '@/features/auth/login-page'
import { CategoriesPage } from '@/features/categories/categories-page'
import { CounterpartiesPage } from '@/features/counterparties/counterparties-page'
import { ProductCreatePage } from '@/features/products/product-create-page'
import { ProductPage } from '@/features/products/product-page'
import { ProductsPage } from '@/features/products/products-page'
import { SettingsPage } from '@/features/settings/settings-page'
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
                index: true,
                element: <Navigate to="/products" replace />,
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
