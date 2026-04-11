<template>
  <q-layout :view="isFooterNotFixed ? 'hHh lpR fff' : 'hHh lpR fFf'">
    <q-header elevated class="bg-primary text-white">
      <StoreClosedBanner />
      <q-toolbar>
        <div class="col-shrink" style="min-width: 48px">
          <q-btn
            v-if="showBackButton"
            flat
            round
            icon="arrow_back"
            @click="$router.push('/')"
          />
        </div>

        <q-btn flat round dense to="/" class="q-mr-sm logo-btn" style="height: 64px">
           <q-avatar size="56px" style="background: white; border: 2px solid #2c1137; overflow: hidden;">
             <img src="/images/logo.png" style="width: 100%; height: 100%; object-fit: contain; transform: scale(1.5);">
           </q-avatar>
        </q-btn>

        <div class="row q-gutter-x-sm justify-center col-grow no-wrap nav-icons-container">
          <q-btn
            flat
            rounded
            :label="$q.screen.gt.xs ? 'Cardápio' : ''"
            icon="restaurant_menu"
            @click="$router.push('/')"
            :class="{ 'active-nav': route.path === '/' }"
          />
          <q-btn
            flat
            rounded
            :label="$q.screen.gt.xs ? 'Meus Pedidos' : ''"
            icon="receipt_long"
            @click="$router.push('/pedidos')"
            :class="{ 'active-nav': route.path === '/pedidos' || route.path.startsWith('/pedido/') }"
          />
          <q-btn
            flat
            rounded
            :label="$q.screen.gt.xs ? 'Carrinho' : ''"
            icon="shopping_cart"
            @click="$router.push('/carrinho')"
            :class="{ 'active-nav': route.path === '/carrinho' }"
          >
            <q-badge v-if="cartItemsCount > 0" color="red" floating rounded>
              {{ cartItemsCount }}
            </q-badge>
          </q-btn>
        </div>

        <div class="col-shrink balance-space" style="min-width: 48px">
          <!-- Espaço reservado para equilíbrio visual -->
        </div>
      </q-toolbar>
    </q-header>

    <q-page-container>
      <router-view />
    </q-page-container>

    <CustomerChatWidget />

    <q-footer :class="['text-white', { 'footer-not-fixed': isFooterNotFixed }]" style="background-color: #3a1e34; border-top: 2px solid #f1c207;">
      <q-toolbar>
        <q-toolbar-title class="text-center">
          <div class="text-caption">
            2026 Cordel Luzia - Todos os direitos reservados
          </div>
        </q-toolbar-title>
      </q-toolbar>
    </q-footer>
  </q-layout>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue';
import { useQuasar } from 'quasar';
import { useRoute } from 'vue-router';
import CustomerChatWidget from 'src/components/CustomerChatWidget.vue';
import { useChatStore } from 'src/stores/chatStore';
import { useProductsStore } from 'src/stores/productsStore';
import { useSettingsStore } from 'src/stores/settingsStore';
import StoreClosedBanner from 'src/components/StoreClosedBanner.vue';

const $q = useQuasar();
const route = useRoute();
const chatStore = useChatStore();
const productsStore = useProductsStore();
const settingsStore = useSettingsStore();
const cartItemsCount = computed(() => productsStore.cartItemsCount);

const showBackButton = computed(() => {
  return route.path !== '/';
});

const isFooterNotFixed = computed(() => {
  const path = route.path;
  return path === '/' ||
         path.startsWith('/produto/') ||
         path === '/pedidos' ||
         path === '/carrinho' ||
         path.startsWith('/pedido/');
});

// Initialize settings listener to load Mercado Pago keys
onMounted(() => {
  settingsStore.startSettingsListener();
  chatStore.startCustomerChatListener();
});

onUnmounted(() => {
  settingsStore.stopSettingsListener();
  chatStore.cleanupCustomerChat();
});
</script>

<style scoped lang="scss">
.q-header {
  background: rgba(58, 30, 52, 0.95) !important;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border-bottom: 2px solid #f1c207;
}

.active-nav {
  background: rgba(58, 30, 52, 0.95);
  color: white !important;
  font-weight: bold;
  border: 2px solid #f1c207 !important;
  box-shadow: 0 0 10px rgba(255, 193, 7, 0.3);
}

// Ajusta o layout em dispositivos móveis para dar mais espaço à logo
@media (max-width: 599px) {
  .q-header {
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
  }

  // Remove o espaço reservado à direita em mobile
  .balance-space {
    min-width: 0 !important;
    width: 0 !important;
    padding: 0 !important;
    margin: 0 !important;
  }

  // Move os ícones mais para a direita em mobile
  .nav-icons-container {
    margin-left: auto !important;
    justify-content: flex-end !important;
    padding-left: 8px !important;
    flex: 0 0 auto !important;
  }

  // Garante que a logo tenha espaço suficiente e não seja espremida
  .logo-btn {
    flex-shrink: 0 !important;
    min-width: auto !important;
    margin-right: 4px !important;
  }
}

// Footer não fixo na página inicial
.footer-not-fixed {
  position: relative !important;
}

// Sobrescrever o posicionamento fixo do Quasar na página inicial
:deep(.q-layout__section--marginal.footer-not-fixed) {
  position: relative !important;
  bottom: auto !important;
}
</style>
