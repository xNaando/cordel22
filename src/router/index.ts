import { defineRouter } from '#q-app/wrappers';
import {
  createMemoryHistory,
  createRouter,
  createWebHashHistory,
  createWebHistory,
} from 'vue-router';
import { watch } from 'vue';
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

export default defineRouter(function ({ store }) {
  const createHistory = process.env.SERVER
    ? createMemoryHistory
    : (process.env.VUE_ROUTER_MODE === 'history' ? createWebHistory : createWebHashHistory);

  const Router = createRouter({
    scrollBehavior: (_to, _from, savedPosition) => {
      if (savedPosition) {
        return savedPosition;
      }

      return { left: 0, top: 0 };
    },
    routes,

    // Leave this as is and make changes in quasar.conf.js instead!
    // quasar.conf.js -> build -> vueRouterMode
    // quasar.conf.js -> build -> publicPath
    history: createHistory(process.env.VUE_ROUTER_BASE),
  });

  // Initialize auth listener
  const authStore = useAuthStore(store);
  authStore.initAuthListener();

  // Navigation guards
  Router.beforeEach(async (to, from, next) => {
    // Wait for Firebase Auth to initialize (com timeout de segurança)
    if (!authStore.initialized) {
      await Promise.race([
        new Promise<void>(resolve => {
          const unwatch = watch(() => authStore.initialized, (val) => {
            if (val) {
              unwatch();
              resolve();
            }
          });
        }),
        new Promise<void>(resolve => {
          // Timeout de segurança: após 3 segundos, permite navegação mesmo sem inicialização
          setTimeout(() => {
            resolve();
          }, 3000);
        })
      ]);
    }

    const requiresAuth = to.matched.some(record => record.meta.requiresAuth);
    const isAdminRoute = to.path.startsWith('/admin');
    const isDriverRoute = to.path.startsWith('/driver');
    const isAdminLoginPage = to.path === '/admin/login';
    const isDriverLoginPage = to.path === '/driver/login';

    // 1. Proteger rotas Admin
    if (isAdminRoute && requiresAuth && !authStore.isAdmin) {
      next('/admin/login');
    }
    // Redirecionar admin logado da página de login para o dashboard
    else if (isAdminLoginPage && authStore.isAdmin) {
      next('/admin/dashboard');
    }
    // 2. Proteger rotas Motoqueiro
    else if (isDriverRoute && requiresAuth && !authStore.isDriver) {
      next('/driver/login');
    }
    // Redirecionar motoqueiro logado da página de login para o dashboard
    else if (isDriverLoginPage && authStore.isDriver) {
      next('/driver/dashboard');
    }
    // 3. Login Anônimo para Clientes (rotas que não são admin nem driver)
    else if (!isAdminRoute && !isDriverRoute && !authStore.isAuthenticated && authStore.initialized) {
      await authStore.loginAnonymous();
      next();
    }
    else {
      next();
    }
  });

  return Router;
});
