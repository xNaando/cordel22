<template>
  <q-page class="menu-page">
    <div class="page-header">
      <h1 class="text-h3 text-weight-bold text-white q-mb-md">Cardápio</h1>
      <p class="text-h6 text-white-70">Escolha seus produtos favoritos</p>
    </div>

    <div class="container q-pa-md">
      <!-- Açaí -->
      <section class="q-mb-xl">
        <h2 class="text-h4 text-weight-bold q-mb-md">
          <q-icon name="icecream" color="primary" size="md" />
          Açaí
        </h2>
        <div class="row q-col-gutter-md">
          <div
            v-for="product in acaiProducts"
            :key="product.id"
            class="col-12 col-sm-6 col-md-4"
          >
            <product-card
              :product="product"
              @add-to-cart="handleAddToCart"
            />
          </div>
        </div>
      </section>

      <!-- Sucos -->
      <section class="q-mb-xl">
        <h2 class="text-h4 text-weight-bold q-mb-md">
          <q-icon name="local_drink" color="primary" size="md" />
          Sucos
        </h2>
        <div class="row q-col-gutter-md">
          <div
            v-for="product in sucoProducts"
            :key="product.id"
            class="col-12 col-sm-6 col-md-4"
          >
            <product-card
              :product="product"
              @add-to-cart="handleAddToCart"
            />
          </div>
        </div>
      </section>

      <!-- Adicionais -->
      <section class="q-mb-xl">
        <h2 class="text-h4 text-weight-bold q-mb-md">
          <q-icon name="add_circle" color="primary" size="md" />
          Adicionais
        </h2>
        <div class="row q-col-gutter-md">
          <div
            v-for="product in adicionalProducts"
            :key="product.id"
            class="col-12 col-sm-6 col-md-3"
          >
            <product-card
              :product="product"
              @add-to-cart="handleAddToCart"
            />
          </div>
        </div>
      </section>
    </div>

    <!-- Floating Cart Button -->
    <q-page-sticky position="bottom-right" :offset="[18, 18]">
      <q-btn
        fab
        color="primary"
        icon="shopping_cart"
        @click="goToCart"
        size="lg"
        class="cart-fab"
      >
        <q-badge
          v-if="cartItemsCount > 0"
          color="red"
          floating
          rounded
        >
          {{ cartItemsCount }}
        </q-badge>
      </q-btn>
    </q-page-sticky>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import { useProductsStore, Product } from 'src/stores/productsStore';
import ProductCard from 'src/components/ProductCard.vue';

const router = useRouter();
const $q = useQuasar();
const productsStore = useProductsStore();

onMounted(() => {
  productsStore.startProductsListener();
});

onUnmounted(() => {
  productsStore.stopProductsListener();
});

const acaiProducts = computed(() => productsStore.productsByCategory('acai'));
const sucoProducts = computed(() => productsStore.productsByCategory('suco'));
const adicionalProducts = computed(() => productsStore.productsByCategory('adicional'));
const cartItemsCount = computed(() => productsStore.cartItemsCount);

const handleAddToCart = (product: Product) => {
  productsStore.addToCart(product);
  $q.notify({
    message: `${product.name} adicionado ao carrinho!`,
    color: 'positive',
    icon: 'check_circle',
    position: 'top',
    timeout: 1500
  });
};

const goToCart = () => {
  if (cartItemsCount.value === 0) {
    $q.notify({
      message: 'Seu carrinho está vazio',
      color: 'warning',
      icon: 'shopping_cart',
      position: 'top'
    });
    return;
  }
  router.push('/carrinho');
};
</script>

<style scoped lang="scss">
.menu-page {
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  min-height: 100vh;
}

.page-header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 60px 24px 40px;
  text-align: center;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.text-white-70 {
  opacity: 0.9;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
}

.cart-fab {
  box-shadow: 0 8px 24px rgba(102, 126, 234, 0.4);
  transition: all 0.3s ease;

  &:hover {
    transform: scale(1.1);
  }
}
</style>

