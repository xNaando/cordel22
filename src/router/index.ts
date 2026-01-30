import { defineRouter } from '#q-app/wrappers';
import {
  createMemoryHistory,
  createRouter,
  createWebHashHistory,
  createWebHistory,
} from 'vue-router';
import routes from './routes';
import { useAuthStore } from 'src/stores/authStore';

/*
 * If not building with SSR mode, you can
 * directly export the Router instantiation;
 *
 * The function below can be async too; either use
 * async/await or return a Promise which resolves
 * with the Router instance.
 */

export default defineRouter(function (/* { store, ssrContext } */) {
  const createHistory = process.env.SERVER
    ? createMemoryHistory
    : (process.env.VUE_ROUTER_MODE === 'history' ? createWebHistory : createWebHashHistory);

  const Router = createRouter({
    scrollBehavior: () => ({ left: 0, top: 0 }),
    routes,

    // Leave this as is and make changes in quasar.conf.js instead!
    // quasar.conf.js -> build -> vueRouterMode
    // quasar.conf.js -> build -> publicPath
    history: createHistory(process.env.VUE_ROUTER_BASE),
  });

  // Initialize auth listener
  const authStore = useAuthStore();
  authStore.initAuthListener();

  // Navigation guards
  Router.beforeEach((to, from, next) => {
    const requiresAuth = to.matched.some(record => record.meta.requiresAuth);
    const isAdminRoute = to.path.startsWith('/admin');
    const isLoginPage = to.path === '/admin/login';

    // Protect admin routes
    if (requiresAuth && !authStore.isAdmin) {
      next('/admin/login');
    }
    // Redirect logged-in admin from login page to dashboard
    else if (isLoginPage && authStore.isAdmin) {
      next('/admin/dashboard');
    }
    // Initialize anonymous auth for customer routes
    else if (!isAdminRoute && !authStore.isAuthenticated && authStore.initialized) {
      authStore.loginAnonymous();
      next();
    }
    else {
      next();
    }
  });

  return Router;
});
