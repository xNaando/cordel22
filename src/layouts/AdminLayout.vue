<template>
  <q-layout view="hHh lpR fFf">
    <q-header elevated class="text-white admin-header" style="background: #3a1e34; border-bottom: 2px solid #f1c207;">
      <!-- Desktop: Tudo em uma linha -->
      <q-toolbar v-if="$q.screen.gt.xs" class="admin-toolbar-desktop">
        <!-- Left side: Back button + Logo -->
        <div class="row items-center">
          <q-btn
            flat
            round
            icon="arrow_back"
            @click="handleBack"
            class="q-mr-sm text-secondary"
            :style="{ visibility: showBackButton ? 'visible' : 'hidden' }"
          />

          <q-toolbar-title class="row items-center text-secondary">
            <q-avatar size="56px" class="q-mr-sm" style="background: white; border: 2px solid #2c1137; overflow: hidden;">
               <img src="/images/logo.png" style="width: 100%; height: 100%; object-fit: contain; transform: scale(1.5);">
            </q-avatar>
            <span class="text-h5 text-weight-bold">Admin Cordel Luzia</span>
          </q-toolbar-title>
        </div>

        <!-- Center: Store Toggle, Navigation, Settings -->
        <div v-if="route.path !== '/admin/login'" class="row items-center" style="flex: 1; justify-content: center;">
          <!-- Store Toggle -->
          <q-toggle
            :model-value="settingsStore.storeOpen"
            @update:model-value="toggleStore"
            checked-icon="store"
            color="positive"
            unchecked-icon="lock_clock"
            keep-color
            :label="$q.screen.gt.sm ? (settingsStore.storeOpen ? 'Loja Aberta' : 'Loja Fechada') : ''"
            left-label
            class="text-weight-bold q-mr-md"
            :class="settingsStore.storeOpen ? 'text-positive' : 'text-grey-5'"
            dense
          >
            <q-tooltip v-if="$q.screen.lt.md" class="bg-black">
              {{ settingsStore.storeOpen ? 'Loja Aberta' : 'Loja Fechada' }}
            </q-tooltip>
          </q-toggle>

          <q-separator vertical color="white" inset class="q-mr-md" />

          <!-- Navigation Buttons -->
          <q-btn
            v-if="$q.screen.gt.xs"
            flat
            round
            color="white"
            icon="dashboard"
            to="/admin/dashboard"
            :class="{ 'nav-btn-active': route.path === '/admin/dashboard' }"
            class="nav-btn"
          >
            <q-tooltip class="bg-black">Dashboard</q-tooltip>
          </q-btn>
          <q-btn
            flat
            round
            color="white"
            icon="inventory_2"
            to="/admin/products"
            :class="{ 'nav-btn-active': route.path === '/admin/products' }"
            class="nav-btn"
          >
            <q-tooltip class="bg-black">Produtos</q-tooltip>
          </q-btn>
          <q-btn
            flat
            round
            color="white"
            icon="category"
            to="/admin/categories"
            :class="{ 'nav-btn-active': route.path === '/admin/categories' }"
            class="nav-btn"
          >
            <q-tooltip class="bg-black">Categorias</q-tooltip>
          </q-btn>
          <q-btn
            v-if="$q.screen.gt.xs"
            flat
            round
            color="white"
            icon="bar_chart"
            to="/admin/reports"
            :class="{ 'nav-btn-active': route.path === '/admin/reports' }"
            class="nav-btn"
          >
            <q-tooltip class="bg-black">Relatórios</q-tooltip>
          </q-btn>
          <q-btn
            v-if="$q.screen.gt.xs"
            flat
            round
            color="white"
            icon="two_wheeler"
            to="/admin/drivers"
            :class="{ 'nav-btn-active': route.path === '/admin/drivers' }"
            class="nav-btn"
          >
            <q-tooltip class="bg-black">Motoqueiros</q-tooltip>
          </q-btn>
          <q-btn
            flat
            round
            color="white"
            icon="restaurant_menu"
            to="/admin/accompaniments"
            :class="{ 'nav-btn-active': route.path === '/admin/accompaniments' }"
            class="nav-btn"
          >
            <q-tooltip class="bg-black">Acompanhamentos</q-tooltip>
          </q-btn>
          <q-btn
            flat
            round
            color="white"
            icon="add_circle"
            to="/admin/addons"
            :class="{ 'nav-btn-active': route.path === '/admin/addons' }"
            class="nav-btn"
          >
            <q-tooltip class="bg-black">Acréscimos</q-tooltip>
          </q-btn>
          <q-btn
            flat
            round
            color="white"
            icon="people"
            to="/admin/customers"
            :class="{ 'nav-btn-active': route.path === '/admin/customers' }"
            class="nav-btn"
          >
            <q-tooltip class="bg-black">Clientes</q-tooltip>
          </q-btn>
          <q-btn
            flat
            round
            color="white"
            icon="forum"
            to="/admin/chats"
            :class="{ 'nav-btn-active': route.path === '/admin/chats' }"
            class="nav-btn"
          >
            <q-badge v-if="chatStore.adminUnreadTotal > 0" color="negative" floating rounded>
              {{ chatStore.adminUnreadTotal }}
            </q-badge>
            <q-tooltip class="bg-black">Conversas</q-tooltip>
          </q-btn>
          <q-btn
            flat
            round
            color="white"
            icon="settings"
            to="/admin/settings"
            :class="{ 'nav-btn-active': route.path === '/admin/settings' }"
            class="nav-btn"
          >
            <q-tooltip class="bg-black">Configurações</q-tooltip>
          </q-btn>
        </div>

        <!-- Right side: Logout -->
        <div v-if="route.path !== '/admin/login'" class="row items-center">
          <q-btn
            dense
            flat
            color="negative"
            icon="logout"
            @click="handleLogout"
            class="q-mr-sm"
          >
            <q-tooltip class="bg-negative">Sair</q-tooltip>
          </q-btn>
        </div>
      </q-toolbar>

      <!-- Mobile: 2 linhas -->
      <template v-if="$q.screen.lt.sm">
        <!-- Linha 1: Botão Voltar + Logo + Texto -->
        <q-toolbar class="admin-toolbar-mobile-line1">
          <div class="row items-center full-width">
            <!-- Back Button -->
            <q-btn
              flat
              round
              icon="arrow_back"
              @click="handleBack"
              class="text-secondary admin-back-mobile"
              :style="{ visibility: showBackButton ? 'visible' : 'hidden' }"
              size="sm"
            />

            <!-- Logo + Texto (centralizado) -->
            <q-toolbar-title class="row items-center justify-center text-secondary admin-title-mobile">
              <q-avatar size="40px" class="q-mr-sm" style="background: white; border: 2px solid #2c1137; overflow: hidden;">
                 <img src="/images/logo.png" style="width: 100%; height: 100%; object-fit: contain; transform: scale(1.5);">
              </q-avatar>
              <span class="text-subtitle1 text-weight-bold">Admin Cordel Luzia</span>
            </q-toolbar-title>

            <!-- Espaço vazio para balancear o botão voltar -->
            <div class="admin-back-mobile" :style="{ visibility: showBackButton ? 'visible' : 'hidden' }"></div>
          </div>
        </q-toolbar>

        <!-- Linha 2: Todos os botões -->
        <q-toolbar v-if="route.path !== '/admin/login'" class="admin-toolbar-mobile-line2">
          <div class="row items-center full-width admin-buttons-container">
            <!-- Store Toggle - Esquerda -->
            <div class="admin-toggle-wrapper">
              <q-toggle
                :model-value="settingsStore.storeOpen"
                @update:model-value="toggleStore"
                checked-icon="store"
                color="positive"
                unchecked-icon="lock_clock"
                keep-color
                class="text-weight-bold admin-toggle-mobile"
                :class="settingsStore.storeOpen ? 'text-positive' : 'text-grey-5'"
                dense
                size="sm"
              >
                <q-tooltip class="bg-black">
                  {{ settingsStore.storeOpen ? 'Loja Aberta' : 'Loja Fechada' }}
                </q-tooltip>
              </q-toggle>
            </div>

            <!-- Navigation Buttons - Meio -->
            <div class="admin-nav-buttons-wrapper">
              <q-btn
                flat
                round
                color="white"
                icon="dashboard"
                to="/admin/dashboard"
                :class="{ 'nav-btn-active': route.path === '/admin/dashboard' }"
                class="nav-btn nav-btn-mobile"
                size="sm"
              >
                <q-tooltip class="bg-black">Dashboard</q-tooltip>
              </q-btn>
              <q-btn
                flat
                round
                color="white"
                icon="inventory_2"
                to="/admin/products"
                :class="{ 'nav-btn-active': route.path === '/admin/products' }"
                class="nav-btn nav-btn-mobile"
                size="sm"
              >
                <q-tooltip class="bg-black">Produtos</q-tooltip>
              </q-btn>
              <q-btn
                flat
                round
                color="white"
                icon="category"
                to="/admin/categories"
                :class="{ 'nav-btn-active': route.path === '/admin/categories' }"
                class="nav-btn nav-btn-mobile"
                size="sm"
              >
                <q-tooltip class="bg-black">Categorias</q-tooltip>
              </q-btn>
              <q-btn
                flat
                round
                color="white"
                icon="bar_chart"
                to="/admin/reports"
                :class="{ 'nav-btn-active': route.path === '/admin/reports' }"
                class="nav-btn nav-btn-mobile"
                size="sm"
              >
                <q-tooltip class="bg-black">Relatórios</q-tooltip>
              </q-btn>
              <q-btn
                flat
                round
                color="white"
                icon="two_wheeler"
                to="/admin/drivers"
                :class="{ 'nav-btn-active': route.path === '/admin/drivers' }"
                class="nav-btn nav-btn-mobile"
                size="sm"
              >
                <q-tooltip class="bg-black">Motoqueiros</q-tooltip>
              </q-btn>
              <q-btn
                flat
                round
                color="white"
                icon="restaurant_menu"
                to="/admin/accompaniments"
                :class="{ 'nav-btn-active': route.path === '/admin/accompaniments' }"
                class="nav-btn nav-btn-mobile"
                size="sm"
              >
                <q-tooltip class="bg-black">Acompanhamentos</q-tooltip>
              </q-btn>
              <q-btn
                flat
                round
                color="white"
                icon="add_circle"
                to="/admin/addons"
                :class="{ 'nav-btn-active': route.path === '/admin/addons' }"
                class="nav-btn nav-btn-mobile"
                size="sm"
              >
                <q-tooltip class="bg-black">Acréscimos</q-tooltip>
              </q-btn>
              <q-btn
                flat
                round
                color="white"
                icon="people"
                to="/admin/customers"
                :class="{ 'nav-btn-active': route.path === '/admin/customers' }"
                class="nav-btn nav-btn-mobile"
                size="sm"
              >
                <q-tooltip class="bg-black">Clientes</q-tooltip>
              </q-btn>
              <q-btn
                flat
                round
                color="white"
                icon="forum"
                to="/admin/chats"
                :class="{ 'nav-btn-active': route.path === '/admin/chats' }"
                class="nav-btn nav-btn-mobile"
                size="sm"
              >
                <q-badge v-if="chatStore.adminUnreadTotal > 0" color="negative" floating rounded>
                  {{ chatStore.adminUnreadTotal }}
                </q-badge>
                <q-tooltip class="bg-black">Conversas</q-tooltip>
              </q-btn>
              <q-btn
                flat
                round
                color="white"
                icon="settings"
                to="/admin/settings"
                :class="{ 'nav-btn-active': route.path === '/admin/settings' }"
                class="nav-btn nav-btn-mobile"
                size="sm"
              >
                <q-tooltip class="bg-black">Configurações</q-tooltip>
              </q-btn>
            </div>

            <!-- Logout - Direita -->
            <div class="admin-logout-wrapper">
              <q-btn
                dense
                flat
                color="negative"
                icon="logout"
                @click="handleLogout"
                class="nav-btn-mobile"
                size="sm"
              >
                <q-tooltip class="bg-negative">Sair</q-tooltip>
              </q-btn>
            </div>
          </div>
        </q-toolbar>
      </template>
    </q-header>

    <q-page-container>
      <router-view />
    </q-page-container>
  </q-layout>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import { useNotifications } from 'src/composables/useNotifications';
import { useAuthStore } from 'src/stores/authStore';
import { useChatStore } from 'src/stores/chatStore';
import { useSettingsStore } from 'src/stores/settingsStore';

const route = useRoute();
const router = useRouter();
const $q = useQuasar();
const { requestPermission } = useNotifications();
const authStore = useAuthStore();
const chatStore = useChatStore();
const settingsStore = useSettingsStore();

const showBackButton = computed(() => {
  return route.path !== '/admin/login' && route.path !== '/admin/dashboard';
});

const handleBack = () => {
  if (route.path === '/admin/dashboard') {
    router.push('/');
  } else {
    router.push('/admin/dashboard');
  }
};

const toggleStore = (val: boolean) => {
    $q.dialog({
        title: val ? 'Abrir Loja' : 'Fechar Loja',
        message: val
            ? 'Tem certeza que deseja <span class="text-positive text-weight-bold">ABRIR</span> a loja para novos pedidos?'
            : 'Tem certeza que deseja <span class="text-negative text-weight-bold">FECHAR</span> a loja? Novos clientes não poderão fazer pedidos.',
        html: true,
        class: 'glass-card border-secondary text-secondary',
        dark: true,
        persistent: true,
        ok: {
            label: val ? 'Abrir' : 'Fechar',
            color: val ? 'positive' : 'negative',
            push: true,
            textColor: 'white'
        },
        cancel: {
            label: 'Voltar',
            color: 'white',
            textColor: 'dark',
            push: true
        }
    }).onOk(async () => {
        const result = await settingsStore.toggleStoreStatus(val);
        if (result.success) {
            $q.notify({
                message: val ? 'Loja ABERTA com sucesso!' : 'Loja FECHADA com sucesso!',
                color: val ? 'positive' : 'warning',
                icon: val ? 'store' : 'lock',
                position: 'bottom',
                classes: 'glass-positive'
            });
        } else {
            $q.notify({ message: 'Erro ao alterar status', color: 'negative' });
        }
    });
};

const handleLogout = async () => {
  const result = await authStore.logout();
  if (result.success) {
    $q.notify({
      message: 'Logout realizado com sucesso',
      color: 'info',
      icon: 'info'
    });
    router.push('/admin/login');
  }
};

onMounted(async () => {
  await requestPermission();
  // Start settings listener if not already started
  if (!settingsStore.unsubscribe) {
    settingsStore.startSettingsListener();
  }
  chatStore.startAdminChatsListener();
});

onUnmounted(() => {
  chatStore.stopAdminChatsListener();
});
</script>

<style scoped lang="scss">
// Desktop: Layout original (tudo em uma linha)
.admin-toolbar-desktop {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

// Mobile: Linha 1 (Botão Voltar + Logo + Texto)
.admin-toolbar-mobile-line1 {
  min-height: 56px;
  padding: 8px 4px;
  display: flex;
  justify-content: center;
  align-items: center;

  .full-width {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .admin-title-mobile {
    flex: 1;
    display: flex;
    justify-content: center;
  }
}

.admin-back-mobile {
  width: 32px;
  min-width: 32px;
  flex-shrink: 0;
}

// Mobile: Linha 2 (Todos os botões)
.admin-toolbar-mobile-line2 {
  min-height: 48px;
  padding: 4px 4px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  display: flex;
  justify-content: center;
  align-items: center;

  .admin-buttons-container {
    width: 100%;
    max-width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
  }
}

// Toggle da loja - Esquerda
.admin-toggle-wrapper {
  flex-shrink: 0;
  margin-left: 10px;
}

.admin-toggle-mobile {
  margin-right: 0 !important;
}

// Botões de navegação - Meio
.admin-nav-buttons-wrapper {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 2px;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  padding: 0 4px;

  // Esconder scrollbar mas manter funcionalidade
  scrollbar-width: none;
  -ms-overflow-style: none;

  &::-webkit-scrollbar {
    display: none;
  }
}

// Logout - Direita
.admin-logout-wrapper {
  flex-shrink: 0;
  margin-right: 6px;
}

.nav-btn-mobile {
  flex-shrink: 0;
  padding: 4px !important;
  min-width: 32px !important;
  width: 32px !important;
  height: 32px !important;
  margin: 0 !important;
}

.nav-btn {
  transition: all 0.3s ease;
  flex-shrink: 0;

  @media (max-width: 599px) {
    padding: 6px;
    min-width: 36px;
    width: 36px;
    height: 36px;
  }

  &:hover {
    background: rgba(255, 193, 7, 0.1) !important;
  }
}

.nav-btn-active {
  background: rgba(255, 193, 7, 0.2) !important;
  color: #f1c207 !important;
  border: 2px solid #f1c207 !important;
  box-shadow: 0 0 10px rgba(255, 193, 7, 0.3) !important;

  :deep(.q-icon) {
    color: #f1c207 !important;
  }
}
</style>
