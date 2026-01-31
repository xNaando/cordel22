<template>
  <q-layout view="hHh lpR fFf">
    <q-header elevated class="bg-primary text-white">
      <StoreClosedBanner />
      <q-toolbar>
        <q-toolbar-title class="row items-center">
          <q-icon name="store" size="32px" class="q-mr-sm" />
          <span class="text-h5 text-weight-bold">Cordel Luzia</span>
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

    <q-footer class="bg-grey-9 text-white">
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
import { useProductsStore } from 'src/stores/productsStore';
import StoreClosedBanner from 'src/components/StoreClosedBanner.vue';

const productsStore = useProductsStore();
const cartItemsCount = computed(() => productsStore.cartItemsCount);
</script>
