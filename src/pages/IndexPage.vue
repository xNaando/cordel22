<template>
  <q-page class="menu-page">
    <div class="page-header">
      <h1 class="text-h3 text-weight-bold text-white q-mb-md">Cardápio</h1>
      <p class="text-h6 text-white-70">Escolha seus produtos favoritos</p>
    </div>

    <div class="container q-pa-md">
      
      <!-- Categories Filter (Bolotas) -->
      <div class="categories-wrapper q-mb-xl">
        <div class="row no-wrap q-gutter-md overflow-auto hide-scrollbar justify-center">
          
          <!-- Static "Todos" Category -->
          <div 
            class="category-item column items-center cursor-pointer"
            :class="{ 'active': selectedCategory === 'all' }"
            @click="selectCategory('all')"
          >
            <q-avatar size="80px" class="category-avatar shadow-2">
              <img src="/images/acai-300.jpg" style="object-fit: cover;">
            </q-avatar>
            <span class="q-mt-sm text-weight-bold">Todos</span>
          </div>

          <!-- Dynamic Categories -->
          <div 
            v-for="category in categories"
            :key="category.id"
            class="category-item column items-center cursor-pointer"
            :class="{ 'active': selectedCategory === category.id }"
            @click="selectCategory(category.id)"
          >
            <q-avatar size="80px" class="category-avatar shadow-2">
              <img :src="category.image" style="object-fit: cover;">
            </q-avatar>
            <span class="q-mt-sm text-weight-bold">{{ category.name }}</span>
          </div>

        </div>
      </div>

      <!-- Products Display -->
      
      <!-- State 1: "Todos" Selected - Show All grouped or grid? 
           User said: "filtrar os produtos que estao naquela categoria"
           Let's show a single grid for simplicity and cleaner UI given dynamic nature.
      -->
      
      <div v-if="filteredProducts.length === 0" class="text-center q-pa-xl">
        <h3 class="text-h5 text-grey-7">Nenhum produto encontrado nesta categoria.</h3>
      </div>

      <div v-else class="row q-col-gutter-md">
        <div
          v-for="product in filteredProducts"
          :key="product.id"
          class="col-12 col-sm-6 col-md-4"
        >
          <product-card
            :product="product"
            @add-to-cart="handleAddToCart"
          />
        </div>
      </div>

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
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import { useProductsStore, Product } from 'src/stores/productsStore';
import { useCategoriesStore } from 'src/stores/categoriesStore';
import ProductCard from 'src/components/ProductCard.vue';

const router = useRouter();
const $q = useQuasar();
const productsStore = useProductsStore();
const categoriesStore = useCategoriesStore();

const selectedCategory = ref('all');

// Bindable data
const categories = computed(() => categoriesStore.categories);
const products = computed(() => productsStore.products);
const cartItemsCount = computed(() => productsStore.cartItemsCount);

const filteredProducts = computed(() => {
  if (selectedCategory.value === 'all') {
    return products.value;
  }
  return products.value.filter(p => p.category === selectedCategory.value);
});

onMounted(() => {
  productsStore.startProductsListener();
  categoriesStore.startCategoriesListener();
});

onUnmounted(() => {
  productsStore.stopProductsListener();
  categoriesStore.stopCategoriesListener();
});

const selectCategory = (id: string) => {
  selectedCategory.value = id;
};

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

/* Category Filter Styles */
.categories-wrapper {
  overflow-x: auto;
  padding-bottom: 10px;
}

.category-item {
  opacity: 0.7;
  transition: all 0.3s ease;
  min-width: 100px;
  
  &:hover {
    opacity: 1;
    transform: translateY(-5px);
  }

  &.active {
    opacity: 1;
    
    .category-avatar {
      border: 3px solid #764ba2; // Primary color
      transform: scale(1.1);
    }
  }
}

.category-avatar {
  transition: all 0.3s ease;
  border: 3px solid transparent;
}

.cart-fab {
  box-shadow: 0 8px 24px rgba(102, 126, 234, 0.4);
  transition: all 0.3s ease;

  &:hover {
    transform: scale(1.1);
  }
}

/* Hide Scrollbar but allow scroll */
.hide-scrollbar::-webkit-scrollbar {
  display: none;
}
.hide-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
</style>

