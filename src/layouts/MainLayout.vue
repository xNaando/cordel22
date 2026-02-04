<template>
  <q-layout view="hHh lpR fFf">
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

        <q-btn flat round dense to="/" class="q-mr-sm" style="height: 64px">
           <q-avatar size="56px">
             <img src="/images/logo.png">
           </q-avatar>
        </q-btn>

        <div class="row q-gutter-x-sm justify-center col-grow no-wrap">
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
            :class="{ 'active-nav': route.path === '/pedidos' }"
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

        <div class="col-shrink" style="min-width: 48px">
          <!-- Espaço reservado para equilíbrio visual -->
        </div>
      </q-toolbar>
    </q-header>

    <q-page-container>
      <router-view />
    </q-page-container>

    <q-footer class="bg-primary text-white">
      <q-toolbar>
        <q-toolbar-title class="text-center">
          <div class="text-caption">
            © 2026 Cordel Luzia - Todos os direitos reservados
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
import { useProductsStore } from 'src/stores/productsStore';
import { useSettingsStore } from 'src/stores/settingsStore';
import StoreClosedBanner from 'src/components/StoreClosedBanner.vue';

const $q = useQuasar();
const route = useRoute();
const productsStore = useProductsStore();
const settingsStore = useSettingsStore();
const cartItemsCount = computed(() => productsStore.cartItemsCount);

const showBackButton = computed(() => {
  return route.path !== '/';
});

// Initialize settings listener to load Mercado Pago keys
onMounted(() => {
  settingsStore.startSettingsListener();
});

onUnmounted(() => {
  settingsStore.stopSettingsListener();
});
</script>

<style scoped lang="scss">
.q-header {
  background: linear-gradient(135deg, rgba(44, 17, 55, 0.95) 0%, rgba(118, 75, 162, 0.8) 100%) !important;
  backdrop-filter: blur(8px);
}

.active-nav {
  background: rgba(241, 194, 7, 0.2);
  color: #f1c207;
  font-weight: bold;
}
</style>
