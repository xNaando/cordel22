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
            @add-to-cart="openProductDialog"
          />
        </div>
      </div>

    </div>

    <!-- Product Details Dialog -->
    <q-dialog v-model="dialogVisible" position="bottom">
      <q-card style="width: 100%; max-width: 500px; border-radius: 20px 20px 0 0;">
        <q-img :src="selectedProduct?.image" :ratio="16/9" style="height: 200px;">
          <div class="absolute-bottom text-h6">
            {{ selectedProduct?.name }}
          </div>
        </q-img>

        <q-card-section>
          <div class="text-subtitle1 q-mb-sm">{{ selectedProduct?.description }}</div>
          <div class="text-h6 text-primary">{{ formatCurrency(basePrice) }}</div>
        </q-card-section>

        <q-separator />

        <q-card-section v-if="productAddons.length > 0">
          <div class="text-subtitle2 text-weight-bold q-mb-sm">Adicionais</div>
          <q-list separator>
            <q-item v-for="addon in productAddons" :key="addon.id">
              <q-item-section>
                <q-item-label>{{ addon.name }}</q-item-label>
                <q-item-label caption>+ {{ formatCurrency(addon.price) }}</q-item-label>
              </q-item-section>
              
              <q-item-section side>
                <div class="row items-center q-gutter-sm">
                    <q-btn 
                        round dense flat icon="remove_circle_outline" 
                        color="grey-7"
                        @click="updateAddonQuantity(addon.id, -1)"
                        :disable="(selectedAddonsQuantities[addon.id] || 0) <= 0"
                    />
                    <span class="text-subtitle1 text-weight-bold" style="min-width: 20px; text-align: center;">
                        {{ selectedAddonsQuantities[addon.id] || 0 }}
                    </span>
                    <q-btn 
                        round dense flat icon="add_circle_outline" 
                        color="primary"
                        @click="updateAddonQuantity(addon.id, 1)"
                    />
                </div>
              </q-item-section>
            </q-item>
          </q-list>
        </q-card-section>

        <q-separator />

        <q-card-actions align="between" class="q-pa-md">
           <div class="row items-center">
             <q-btn round flat icon="remove" @click="quantity > 1 ? quantity-- : null" :disable="quantity <= 1" />
             <span class="text-h6 q-mx-md">{{ quantity }}</span>
             <q-btn round flat icon="add" @click="quantity++" />
           </div>

           <q-btn 
            color="primary" 
            rounded 
            :label="`Adicionar - ${formatCurrency(totalPrice)}`"
            @click="confirmAddToCart"
            class="q-px-xl"
           />
        </q-card-actions>
      </q-card>
    </q-dialog>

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

    <!-- Store Closed Banner -->
    <q-footer v-if="!settingsStore.storeOpen" class="bg-negative text-white q-pa-md text-center">
        <div class="text-h6 text-weight-bold flex flex-center">
            <q-icon name="lock" size="sm" class="q-mr-sm" />
            LOJA FECHADA
        </div>
        <div class="text-subtitle2">No momento não estamos aceitando pedidos.</div>
    </q-footer>
  </q-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import { useProductsStore, Product, CartAddon } from 'src/stores/productsStore';
import { useCategoriesStore } from 'src/stores/categoriesStore';
import { useAddonsStore, Addon } from 'src/stores/addonsStore';
import { useSettingsStore } from 'src/stores/settingsStore';
import ProductCard from 'src/components/ProductCard.vue';

const router = useRouter();
const $q = useQuasar();
const productsStore = useProductsStore();
const categoriesStore = useCategoriesStore();
const addonsStore = useAddonsStore();
const settingsStore = useSettingsStore();

const selectedCategory = ref('all');

// Dialog State
const dialogVisible = ref(false);
const selectedProduct = ref<Product | null>(null);
// Map addonId -> quantity
const selectedAddonsQuantities = ref<Record<string, number>>({});
const quantity = ref(1);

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

const productAddons = computed(() => {
  if (!selectedProduct.value || !selectedProduct.value.addonIds) return [];
  // Filter addons that match the IDs in product.addonIds
  return addonsStore.addons.filter(addon => 
    selectedProduct.value?.addonIds?.includes(addon.id) && addon.available
  );
});

const basePrice = computed(() => selectedProduct.value ? selectedProduct.value.price : 0);

const totalPrice = computed(() => {
  const addonsTotal = productAddons.value.reduce((sum, addon) => {
    const qty = selectedAddonsQuantities.value[addon.id] || 0;
    return sum + (addon.price * qty);
  }, 0);
  return (basePrice.value + addonsTotal) * quantity.value;
});

onMounted(() => {
  productsStore.startProductsListener();
  categoriesStore.startCategoriesListener();
  addonsStore.startAddonsListener();
  settingsStore.startSettingsListener();
});

onUnmounted(() => {
  productsStore.stopProductsListener();
  categoriesStore.stopCategoriesListener();
  addonsStore.stopAddonsListener();
  settingsStore.stopSettingsListener();
});

const selectCategory = (id: string) => {
  selectedCategory.value = id;
};


const openProductDialog = (product: Product) => {
  if (!settingsStore.storeOpen) {
      $q.notify({
          message: 'A loja está fechada no momento.',
          color: 'warning',
          icon: 'lock',
          position: 'top'
      });
      return;
  }
  selectedProduct.value = product;
  selectedAddonsQuantities.value = {};
  quantity.value = 1;
  dialogVisible.value = true;
};

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

const updateAddonQuantity = (addonId: string, delta: number) => {
    const current = selectedAddonsQuantities.value[addonId] || 0;
    const newQty = Math.max(0, current + delta);
    selectedAddonsQuantities.value[addonId] = newQty;
};

const confirmAddToCart = () => {
  if (!selectedProduct.value) return;

  // Convert map back to CartAddon[]
  const addonsToAdd: CartAddon[] = productAddons.value
    .filter(addon => (selectedAddonsQuantities.value[addon.id] || 0) > 0)
    .map(addon => ({
        ...addon,
        quantity: selectedAddonsQuantities.value[addon.id]
    }));

  productsStore.addToCart(selectedProduct.value, quantity.value, addonsToAdd);
  
  $q.notify({
    message: `${selectedProduct.value.name} adicionado ao carrinho!`,
    color: 'positive',
    icon: 'check_circle',
    position: 'top',
    timeout: 1500
  });
  
  dialogVisible.value = false;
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

