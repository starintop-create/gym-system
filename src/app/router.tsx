import { createBrowserRouter } from 'react-router-dom'
import { PreviewPage } from '@/features/dashboard/PreviewPage'
import { MemberPlaceholder } from '@/features/dashboard/MemberPlaceholder'
import { LoginPage } from '@/features/auth/pages/LoginPage'
import { RegisterPage } from '@/features/auth/pages/RegisterPage'
import { ForgotPasswordPage } from '@/features/auth/pages/ForgotPasswordPage'
import { ResetPasswordPage } from '@/features/auth/pages/ResetPasswordPage'
import { ProfilePage } from '@/features/profile/pages/ProfilePage'
import { RoleManagementPage } from '@/features/roles/pages/RoleManagementPage'
import { MembersPage } from '@/features/members/pages/MembersPage'
import { MemberDetailPage } from '@/features/members/pages/MemberDetailPage'
import { CreateMemberPage } from '@/features/members/pages/CreateMemberPage'
import { SubscriptionPlansPage } from '@/features/subscriptions/pages/SubscriptionPlansPage'
import { SubscriptionPlanFormPage } from '@/features/subscriptions/pages/SubscriptionPlanFormPage'
import { SubscriptionsPage } from '@/features/subscriptions/pages/SubscriptionsPage'
import { NewSubscriptionPage } from '@/features/subscriptions/pages/NewSubscriptionPage'
import { SubscriptionDetailPage } from '@/features/subscriptions/pages/SubscriptionDetailPage'
import { MemberSubscriptionHistoryPage } from '@/features/subscriptions/pages/MemberSubscriptionHistoryPage'
import { MySubscriptionsPage } from '@/features/subscriptions/pages/MySubscriptionsPage'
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
          { path: 'subscriptions', element: <MySubscriptionsPage /> },
        ],
      },
    ],
  },
  {
    path: '/admin',
    element: <ProtectedRoute />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          {
            element: <ProtectedRoute permission="members.view" />,
            children: [{ index: true, element: <MembersPage /> }],
          },
          {
            path: 'members',
            element: <ProtectedRoute permission="members.view" />,
            children: [
              { index: true, element: <MembersPage /> },
              {
                path: 'new',
                element: <ProtectedRoute permission="members.create" />,
                children: [{ index: true, element: <CreateMemberPage /> }],
              },
              { path: ':id', element: <MemberDetailPage /> },
            ],
          },
          {
            path: 'plans',
            children: [
              {
                element: <ProtectedRoute permission="subscriptions.view" />,
                children: [{ index: true, element: <SubscriptionPlansPage /> }],
              },
              {
                path: 'new',
                element: <ProtectedRoute permission="subscriptions.create" />,
                children: [{ index: true, element: <SubscriptionPlanFormPage /> }],
              },
              {
                path: ':id',
                element: <ProtectedRoute permission="subscriptions.create" />,
                children: [{ index: true, element: <SubscriptionPlanFormPage /> }],
              },
            ],
          },
          {
            path: 'subscriptions',
            children: [
              {
                element: <ProtectedRoute permission="subscriptions.view" />,
                children: [{ index: true, element: <SubscriptionsPage /> }],
              },
              {
                path: 'new',
                element: <ProtectedRoute permission="subscriptions.create" />,
                children: [{ index: true, element: <NewSubscriptionPage /> }],
              },
              {
                path: 'member/:memberId',
                element: <ProtectedRoute permission="subscriptions.view" />,
                children: [{ index: true, element: <MemberSubscriptionHistoryPage /> }],
              },
              {
                path: ':id',
                element: <ProtectedRoute permission="subscriptions.view" />,
                children: [{ index: true, element: <SubscriptionDetailPage /> }],
              },
            ],
          },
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
