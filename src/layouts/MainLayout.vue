<template>
  <q-layout view="hHh lpR fFf">
    <q-header elevated class="bg-primary text-white">
      <StoreClosedBanner />
      <q-toolbar>
        <q-btn
          v-if="showBackButton"
          flat
          round
          icon="arrow_back"
          @click="$router.push('/')"
          class="q-mr-sm"
        />

        <q-toolbar-title class="row items-center">
          <q-icon name="store" size="32px" class="q-mr-sm" />
          <span :class="$q.screen.gt.xs ? 'text-h5' : 'text-h6'" class="text-weight-bold">Cordel Luzia</span>
        </q-toolbar-title>

        <q-btn
          v-if="cartItemsCount > 0"
          flat
          round
          icon="shopping_cart"
          @click="$router.push('/carrinho')"
        >
          <q-badge color="red" floating rounded>
            {{ cartItemsCount }}
          </q-badge>
        </q-btn>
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
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useProductsStore } from 'src/stores/productsStore';
import StoreClosedBanner from 'src/components/StoreClosedBanner.vue';

const route = useRoute();
const productsStore = useProductsStore();
const cartItemsCount = computed(() => productsStore.cartItemsCount);

const showBackButton = computed(() => {
  return route.path !== '/';
});
</script>
