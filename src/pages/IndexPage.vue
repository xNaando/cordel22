<template>
  <q-page class="menu-page">
    <div class="row justify-center q-mb-sm">
      <div class="col-12 col-md-8 col-lg-6 text-center">
        <div class="glass-purple q-py-md q-px-xl shadow-10" style="border-radius: 0 0 30px 30px; border-top: none;">
            <h1 class="text-h4 text-weight-bolder text-white text-shadow q-mb-xs q-mt-none">Cardápio</h1>
            <p class="text-subtitle1 text-gold text-shadow opacity-80 decoration-lines">Nossas Delícias</p>
        </div>
      </div>
    </div>

    <div class="container q-pa-md">

      <!-- Categories Filter -->
      <div class="row justify-center" style="margin-bottom: 20px">
        <div class="categories-wrapper q-mb-xl glass-purple shadow-10 overflow-hidden relative-position" :class="{ 'has-overflow': showArrows }">

          <q-btn
            v-if="showArrows"
            flat
            round
            color="secondary"
            icon="chevron_left"
            class="absolute-left q-ml-none custom-nav-btn"
            style="top: 50%; transform: translateY(-50%); z-index: 10;"
            @click="scrollCategories('left')"
          />

          <div
            ref="categoriesScroll"
            class="row no-wrap q-gutter-md overflow-auto hide-scrollbar categories-inner scroll-smooth"
            :class="showArrows ? 'justify-start' : 'justify-center'"
          >

            <!-- Static "Todos" Category -->
            <div
              class="category-item column items-center cursor-pointer"
              :class="{ 'active': selectedCategory === 'all' }"
              @click="selectCategory('all')"
            >
              <q-avatar
                size="70px"
                class="category-avatar shadow-5"
                style="background-image: url('/images/logo.png'); background-size: cover; background-position: center;"
              />
              <span class="q-mt-sm text-weight-bolder text-white text-shadow category-text">Todos</span>
            </div>

            <!-- Dynamic Categories -->
            <div
              v-for="category in categories"
              :key="category.id"
              class="category-item column items-center cursor-pointer"
              :class="{ 'active': selectedCategory === category.id }"
              @click="selectCategory(category.id)"
            >
              <q-avatar
                size="70px"
                class="category-avatar shadow-5"
                :style="{ backgroundImage: `url(${category.image})`, backgroundSize: 'cover', backgroundPosition: 'center' }"
              />
              <span class="q-mt-sm text-weight-bolder text-white text-shadow category-text">{{ category.name }}</span>
            </div>

          </div>

          <q-btn
            v-if="showArrows"
            flat
            round
            color="secondary"
            icon="chevron_right"
            class="absolute-right q-mr-none custom-nav-btn"
            style="top: 50%; transform: translateY(-50%); z-index: 10;"
            @click="scrollCategories('right')"
          />
        </div>
      </div>

      <!-- Product Search Filter -->
      <div class="row justify-center q-mb-lg">
        <div class="col-12 col-md-8 col-lg-6">
          <q-input
            v-model="searchTerm"
            placeholder="Buscar produto..."
            outlined
            dark
            color="white"
            label-color="white"
            class="product-search-input"
            clearable
          >
            <template v-slot:prepend>
              <q-icon name="search" color="white" />
            </template>
          </q-input>
        </div>
      </div>

      <!-- Products Display -->

      <!-- State 1: "Todos" Selected - Show All grouped or grid?
           User said: "filtrar os produtos que estao naquela categoria"
           Let's show a single grid for simplicity and cleaner UI given dynamic nature.
      -->

      <div v-if="selectedCategory === 'all'">
        <div v-for="category in categories" :key="category.id" class="q-mb-xl">
           <div v-if="getProductsByCategory(category.id).length > 0">
              <div class="row items-center q-mb-md">
                 <div class="category-line" />
                 <q-chip
                   color="purple-8"
                   text-color="white"
                   class="text-weight-bold text-subtitle1 category-chip q-mx-md"
                   :class="{ 'category-chip--compact': isLongCategoryName(category.name) }"
                 >
                   <q-icon name="restaurant_menu" size="sm" class="q-mr-xs" />
                   {{ category.name }}
                 </q-chip>
                 <div class="category-line" />
              </div>

              <div class="row q-col-gutter-md">
                <div
                  v-for="product in getProductsByCategory(category.id)"
                  :key="product.id"
                  class="col-6 col-sm-4 col-md-2"
                >
                  <product-card
                    :product="product"
                    @add-to-cart="goToProductDetails"
                    @click="goToProductDetails(product)"
                  />
                </div>
              </div>
           </div>
        </div>
        <div v-if="products.length === 0" class="text-center q-pa-xl">
             <h3 class="text-h5 text-grey-7">Nenhum produto disponível no momento.</h3>
        </div>
      </div>

      <div v-else>
          <div v-if="filteredProducts.length === 0" class="text-center q-pa-xl">
            <h3 class="text-h5 text-grey-7">Nenhum produto encontrado nesta categoria.</h3>
          </div>

          <div v-else class="row q-col-gutter-md">
            <div
              v-for="product in filteredProducts"
              :key="product.id"
              class="col-6 col-sm-4 col-md-2"
            >
              <product-card
                :product="product"
                @add-to-cart="goToProductDetails"
                @click="goToProductDetails(product)"
              />
            </div>
          </div>
      </div>

    </div>
  </q-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue';
import { useRouter } from 'vue-router';
import { useProductsStore, Product } from 'src/stores/productsStore';
import { useCategoriesStore } from 'src/stores/categoriesStore';
import { useAddonsStore } from 'src/stores/addonsStore';
import { useAccompanimentsStore } from 'src/stores/accompanimentsStore';
import { useSettingsStore } from 'src/stores/settingsStore';
import ProductCard from 'src/components/ProductCard.vue';

const router = useRouter();
const productsStore = useProductsStore();
const categoriesStore = useCategoriesStore();
const addonsStore = useAddonsStore();
const accompanimentsStore = useAccompanimentsStore();
const settingsStore = useSettingsStore();

const selectedCategory = ref('all');
const searchTerm = ref('');

// Bindable data
const categories = computed(() => {
  return categoriesStore.categories
    .filter(c => c.available !== false)
    .sort((a, b) => {
      const orderA = a.displayOrder ?? 999999;
      const orderB = b.displayOrder ?? 999999;
      return orderA - orderB;
    });
});
const products = computed(() => productsStore.products.filter(p => p.available));

const filteredProducts = computed(() => {
  let filtered = [];

  if (selectedCategory.value === 'all') {
    filtered = products.value.sort((a, b) => {
      const orderA = a.displayOrder ?? 999999;
      const orderB = b.displayOrder ?? 999999;
      return orderA - orderB;
    });
  } else {
    filtered = productsStore.productsByCategory(selectedCategory.value);
  }

  // Filtrar por nome se houver termo de busca
  if (searchTerm.value && searchTerm.value.trim()) {
    const term = searchTerm.value.toLowerCase().trim();
    filtered = filtered.filter(product =>
      product.name.toLowerCase().includes(term)
    );
  }

  return filtered;
});

const getProductsByCategory = (categoryId: string) => {
    let categoryProducts = productsStore.productsByCategory(categoryId);

    // Filtrar por nome se houver termo de busca
    if (searchTerm.value && searchTerm.value.trim()) {
      const term = searchTerm.value.toLowerCase().trim();
      categoryProducts = categoryProducts.filter(product =>
        product.name.toLowerCase().includes(term)
      );
    }

    return categoryProducts;
};

onMounted(() => {
  productsStore.startProductsListener();
  categoriesStore.startCategoriesListener();
  addonsStore.startAddonsListener();
  accompanimentsStore.startAccompanimentsListener();
  settingsStore.startSettingsListener();
});

onUnmounted(() => {
  productsStore.stopProductsListener();
  categoriesStore.stopCategoriesListener();
  addonsStore.stopAddonsListener();
  accompanimentsStore.stopAccompanimentsListener();
  settingsStore.stopSettingsListener();
});

const selectCategory = (id: string) => {
  selectedCategory.value = id;
};

const goToProductDetails = (product: Product) => {
  router.push(`/produto/${product.id}`);
};

const isLongCategoryName = (name: string) => {
  return name.trim().length > 28;
};

const goToCart = () => {
  router.push('/carrinho');
};

const categoriesScroll = ref<HTMLElement | null>(null);
const showArrows = ref(false);

const checkOverflow = () => {
  const el = categoriesScroll.value;
  if (el) {
    showArrows.value = el.scrollWidth > el.clientWidth;
  }
};

watch(categories, async () => {
    await nextTick();
    checkOverflow();
}, { deep: true });

onMounted(() => {
    window.addEventListener('resize', checkOverflow);
    // Initial check after everything is mounted and potentially fetched
    setTimeout(checkOverflow, 500);
});

onUnmounted(() => {
    window.removeEventListener('resize', checkOverflow);
});

const scrollCategories = (direction: 'left' | 'right') => {
  if (!categoriesScroll.value) return;
  const scrollAmount = 300;
  const currentScroll = categoriesScroll.value.scrollLeft;

  categoriesScroll.value.scrollTo({
    left: direction === 'left' ? currentScroll - scrollAmount : currentScroll + scrollAmount,
    behavior: 'smooth'
  });
};
</script>

<style scoped lang="scss">
.accompaniment-warning-card {
  width: 88vw;
  max-width: 360px;
  border-radius: 24px !important;
  background: linear-gradient(145deg, #1e0836 0%, #2d1054 60%, #1a0628 100%);
  border: 1.5px solid rgba(241, 194, 7, 0.4);
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.6), 0 0 30px rgba(241, 194, 7, 0.15);
  overflow: hidden;

  &::before {
    content: '';
    position: absolute;
    top: 0; left: 0; right: 0;
    height: 3px;
    background: linear-gradient(90deg, transparent, #f1c207, transparent);
  }
}

.warning-icon-wrapper {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: rgba(241, 194, 7, 0.12);
  border: 2px solid rgba(241, 194, 7, 0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 0 20px rgba(241, 194, 7, 0.2);
}

.accompaniment-progress-bar {
  width: 100%;
  height: 8px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.1);
  overflow: hidden;
}

.accompaniment-progress-fill {
  height: 100%;
  border-radius: 4px;
  background: linear-gradient(90deg, #9c27b0, #f1c207);
  transition: width 0.4s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 0 8px rgba(241, 194, 7, 0.4);
}

.btn-gold-warning {
  background: linear-gradient(135deg, #b8860b, #f1c207) !important;
  color: #1a0628 !important;
  font-size: 0.95rem;
  padding: 10px 20px;
  box-shadow: 0 4px 15px rgba(241, 194, 7, 0.35);
}

.accompaniment-counter {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  border-radius: 20px;
  font-size: 0.8rem;
  font-weight: 700;
  background: rgba(74, 20, 140, 0.5);
  border: 1.5px solid rgba(149, 117, 205, 0.5);
  color: rgba(255, 255, 255, 0.75);
  transition: all 0.3s ease;

  &--full {
    background: rgba(241, 194, 7, 0.2);
    border-color: #f1c207;
    color: #f1c207;
    box-shadow: 0 0 8px rgba(241, 194, 7, 0.3);
  }
}

.accompaniment-chip {
  display: inline-flex;
  align-items: center;
  padding: 8px 14px;
  border-radius: 20px;
  border: 1.5px solid rgba(149, 117, 205, 0.45);
  background: rgba(74, 20, 140, 0.25);
  color: rgba(255, 255, 255, 0.75);
  font-size: 0.85rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.22s cubic-bezier(0.4, 0, 0.2, 1);
  user-select: none;

  .accompaniment-chip-icon {
    transition: transform 0.22s ease;
    color: rgba(149, 117, 205, 0.8);
  }

  &:active:not(.accompaniment-chip--disabled) {
    transform: scale(0.93);
  }

  &--selected {
    border-color: #f1c207;
    background: rgba(241, 194, 7, 0.15);
    color: #f1c207;
    font-weight: 700;
    box-shadow: 0 0 12px rgba(241, 194, 7, 0.3), inset 0 0 8px rgba(241, 194, 7, 0.08);

    .accompaniment-chip-icon {
      color: #f1c207;
      transform: scale(1.15);
    }
  }

  &--disabled {
    opacity: 0.35;
    cursor: not-allowed;
    pointer-events: none;
  }
}

.gold-border {
  border: 1px solid #d4af37 !important;
  border-radius: 12px;
}
.menu-page {
  min-height: 100vh;
}


.text-white-70 {
  opacity: 0.9;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
}

.categories-wrapper {
  border-radius: 30px;
  width: fit-content;
  max-width: 100%;
  margin: 0 auto;
  transition: width 0.2s ease;

  &.has-overflow {
    width: 100%;
  }
}

.categories-inner {
  padding: 30px 16px 16px;

  @media (max-width: 600px) {
    padding: 25px 16px 20px;
  }
}



.category-chip {
  font-size: 1rem;
  padding: 6px 14px;
  height: auto;
  border-radius: 16px;
  max-width: min(100%, 100vw - 32px);
  white-space: normal;
  overflow-wrap: anywhere;
  text-align: center;
}

.category-chip--compact {
  font-size: 0.9rem;
}

.category-line {
  flex: 1;
  height: 3px;
  background: linear-gradient(90deg, transparent, #7B1FA2, transparent);
  border-radius: 2px;
}

.category-item {
  opacity: 0.8;
  transition: opacity 0.2s ease;
  min-width: 90px;
  text-align: center;

  &:hover {
    opacity: 1;
    transform: translateY(-8px);
  }

  &.active {
    opacity: 1;

    .category-avatar {
      box-shadow: 0 0 0 3px #f1c207, 0 0 20px rgba(255, 193, 7, 0.5); // Gold Ring
      transform: scale(1.1);
    }

    span {
      color: #f1c207 !important; // Gold Text
    }
  }
}

.text-shadow {
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.5);
}

.category-avatar {
  transition: box-shadow 0.2s ease, transform 0.2s ease;
  box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.2);
  box-sizing: border-box;
  transform-origin: center;
  overflow: hidden;
  background-color: white; /* Fallback */
}

.category-text {
  text-align: center;
  width: 100%;
  line-height: 1.2;
}

.cart-fab {
  box-shadow: 0 8px 24px rgba(102, 126, 234, 0.4);
  transition: transform 0.2s ease;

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

.scroll-smooth {
  scroll-behavior: smooth;
}

.custom-nav-btn {
  /* No background, no hover background */
  background: transparent !important;

  &:hover, &:active, &:focus {
    background: transparent !important;
  }
}

.product-search-input {
  :deep(.q-field__control) {
    background: rgba(44, 17, 55, 0.7);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    border-radius: 12px;
  }

  :deep(.q-field__input) {
    color: #ffffff !important;
  }

  :deep(.q-field__native) {
    color: #ffffff;
    font-size: 1rem;

    @media (max-width: 600px) {
      font-size: 0.9rem;
    }
  }

  :deep(.q-field__label) {
    color: rgba(255, 255, 255, 0.7);
  }

  :deep(.q-field--focused .q-field__label) {
    color: #ffffff;
  }

  :deep(.q-field--outlined .q-field__control:before) {
    border-color: rgba(255, 255, 255, 0.3);
  }

  :deep(.q-field--outlined.q-field--focused .q-field__control:before) {
    border-color: #ffffff;
    border-width: 2px;
  }

  :deep(.q-field__append) {
    color: #ffffff;
  }

  :deep(input::placeholder) {
    color: #ffffff;
  }

  :deep(.q-placeholder) {
    color: #ffffff !important;
  }
}

@media (max-width: 600px) {
  .categories-wrapper,
  .category-item,
  .category-avatar,
  .cart-fab,
  .accompaniment-counter,
  .accompaniment-chip,
  .accompaniment-chip .accompaniment-chip-icon {
    transition: none !important;
  }

  .category-item:hover,
  .cart-fab:hover {
    transform: none;
  }

  .category-item.active .category-avatar {
    transform: none;
    box-shadow: 0 0 0 2px #f1c207;
  }

  .product-search-input :deep(.q-field__control) {
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
  }

  .category-avatar {
    box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.18);
  }

  .category-chip {
    max-width: calc(100vw - 24px);
    margin-left: 8px !important;
    margin-right: 8px !important;
    line-height: 1.2;
  }

  .category-chip--compact {
    font-size: 0.78rem;
    padding: 6px 10px;
  }
}
</style>

