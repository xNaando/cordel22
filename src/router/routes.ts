import type { RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  // Customer routes
  {
    path: '/',
    component: () => import('layouts/MainLayout.vue'),
    children: [
      { path: '', component: () => import('pages/IndexPage.vue') },
      { path: 'produto/:id', component: () => import('pages/ProductDetailsPage.vue') },
      { path: 'carrinho', component: () => import('pages/CartPage.vue') },
      { path: 'pedidos', component: () => import('pages/OrdersPage.vue') },
      { path: 'pedido/:id', component: () => import('pages/OrderTrackingPage.vue') }
    ],
  },

  // Admin routes
  {
    path: '/admin',
    component: () => import('layouts/AdminLayout.vue'),
    children: [
      {
        path: 'login',
        component: () => import('pages/admin/AdminLoginPage.vue')
      },
      {
        path: 'dashboard',
        component: () => import('pages/admin/AdminDashboard.vue'),
        meta: { requiresAuth: true }
      },
      {
        path: 'products',
        component: () => import('pages/admin/AdminProductsPage.vue'),
        meta: { requiresAuth: true }
      },
      {
        path: 'categories',
        component: () => import('pages/admin/AdminCategoriesPage.vue'),
        meta: { requiresAuth: true }
      },

      {
        path: 'accompaniments',
        component: () => import('pages/admin/AdminAccompanimentsPage.vue'),
        meta: { requiresAuth: true }
      },
      {
        path: 'addons',
        component: () => import('pages/admin/AdminAddonsPage.vue'),
        meta: { requiresAuth: true }
      },

      {
        path: 'reports',
        component: () => import('pages/admin/AdminReportsPage.vue'),
        meta: { requiresAuth: true }
      },

      {
        path: 'drivers',
        component: () => import('pages/admin/AdminDriversPage.vue'),
        meta: { requiresAuth: true }
      },
      {
        path: 'customers',
        component: () => import('pages/admin/AdminCustomersPage.vue'),
        meta: { requiresAuth: true }
      },
      {
        path: 'chats',
        component: () => import('pages/admin/AdminChatsPage.vue'),
        meta: { requiresAuth: true }
      },
      {
        path: 'settings',
        component: () => import('pages/admin/AdminSettingsPage.vue'),
        meta: { requiresAuth: true }
      }
    ],
  },

  // Driver routes
  {
    path: '/driver',
    component: () => import('layouts/DriverLayout.vue'),
    children: [
      {
        path: 'login',
        component: () => import('pages/driver/DriverLoginPage.vue')
      },
      {
        path: 'dashboard',
        component: () => import('pages/driver/DriverDashboard.vue'),
        meta: { requiresAuth: true }
      }
    ]
  },

  // Always leave this as last one,
  // but you can also remove it
  {
    path: '/:catchAll(.*)*',
    component: () => import('pages/ErrorNotFound.vue'),
  },
];

export default routes;
