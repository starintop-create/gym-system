import { createBrowserRouter } from 'react-router-dom'
import { PreviewPage } from '@/features/dashboard/PreviewPage'
import { AdminPlaceholder } from '@/features/dashboard/AdminPlaceholder'
import { MemberPlaceholder } from '@/features/dashboard/MemberPlaceholder'
import { LoginPage } from '@/features/auth/pages/LoginPage'
import { RegisterPage } from '@/features/auth/pages/RegisterPage'
import { ForgotPasswordPage } from '@/features/auth/pages/ForgotPasswordPage'
import { ResetPasswordPage } from '@/features/auth/pages/ResetPasswordPage'
import { ProfilePage } from '@/features/profile/pages/ProfilePage'
import { RoleManagementPage } from '@/features/roles/pages/RoleManagementPage'
import { ProtectedRoute } from './ProtectedRoute'
import { AdminLayout } from '@/layouts/AdminLayout'
import { AuthLayout } from '@/layouts/AuthLayout'
import { MemberLayout } from '@/layouts/MemberLayout'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <PreviewPage />,
  },
  {
    element: <AuthLayout />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '/forgot-password', element: <ForgotPasswordPage /> },
      { path: '/reset-password', element: <ResetPasswordPage /> },
    ],
  },
  {
    path: '/member',
    element: <ProtectedRoute />,
    children: [
      {
        element: <MemberLayout />,
        children: [
          { index: true, element: <MemberPlaceholder /> },
          { path: 'profile', element: <ProfilePage /> },
        ],
      },
    ],
  },
  {
    path: '/admin',
    element: <ProtectedRoute permission="members.view" />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          { index: true, element: <AdminPlaceholder /> },
          {
            path: 'roles',
            element: <ProtectedRoute ownerOnly />,
            children: [{ index: true, element: <RoleManagementPage /> }],
          },
        ],
      },
    ],
  },
])
