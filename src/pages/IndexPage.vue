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
                 <q-chip color="purple-8" text-color="white" class="text-weight-bold text-subtitle1 category-chip q-mx-md">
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
                    @add-to-cart="openProductDialog"
                    @click="openProductDialog(product)"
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
                @add-to-cart="openProductDialog"
                @click="openProductDialog(product)"
              />
            </div>
          </div>
      </div>

    </div>

    <!-- Product Details Dialog -->
    <q-dialog v-model="dialogVisible">
      <q-card class="glass-purple column no-wrap relative-position product-detail-card">
        <q-btn
          icon="close"
          round
          flat
          dense
          color="white"
          class="absolute-top-right q-ma-md"
          style="background: rgba(0, 0, 0, 0.4); z-index: 99;"
          v-close-popup
        />

        <!-- Scrollable Content -->
        <div class="col scroll">
            <div class="relative-position">
                <img
                    :src="selectedProduct?.image"
                    class="product-detail-image"
                />
                <div class="absolute-bottom text-h6 text-shadow q-pa-md" style="background: linear-gradient(to top, rgba(0,0,0,0.8), transparent)">
                    {{ selectedProduct?.name }}
                </div>
            </div>

            <q-card-section>
            <div class="text-subtitle1 q-mb-sm text-white">{{ selectedProduct?.description }}</div>
            <div class="text-h6 text-gold text-weight-bold text-shadow">{{ formatCurrency(basePrice) }}</div>
            </q-card-section>

            <q-separator color="white" dark class="opacity-20" />

            <!-- Acompanhamentos (ANTES dos acréscimos) -->
            <q-card-section v-if="productAccompaniments.length > 0" class="q-pb-sm">
              <div class="row items-center justify-between q-mb-md">
                <div class="text-subtitle2 text-weight-bold text-purple-3">
                  <q-icon name="restaurant_menu" size="sm" class="q-mr-xs" />
                  Acompanhamentos
                </div>
                <div
                  class="accompaniment-counter"
                  :class="selectedAccompanimentsCount >= accompanimentLimit ? 'accompaniment-counter--full' : ''"
                >
                  <q-icon :name="selectedAccompanimentsCount >= accompanimentLimit ? 'check_circle' : 'radio_button_unchecked'" size="14px" class="q-mr-xs" />
                  {{ selectedAccompanimentsCount }}/{{ accompanimentLimit }}
                </div>
              </div>
              <div class="row q-gutter-sm">
                <div
                  v-for="acc in productAccompaniments"
                  :key="acc.id"
                  class="accompaniment-chip"
                  :class="{
                    'accompaniment-chip--selected': (selectedAccompanimentsQuantities[acc.id] || 0) > 0,
                    'accompaniment-chip--disabled': selectedAccompanimentsCount >= accompanimentLimit && !(selectedAccompanimentsQuantities[acc.id] || 0)
                  }"
                  @click="toggleAccompaniment(acc.id)"
                >
                  <q-icon
                    :name="(selectedAccompanimentsQuantities[acc.id] || 0) > 0 ? 'check_circle' : 'add_circle_outline'"
                    size="15px"
                    class="q-mr-xs accompaniment-chip-icon"
                  />
                  {{ acc.name }}
                </div>
              </div>
            </q-card-section>

            <q-separator v-if="productAccompaniments.length > 0 && productAddons.length > 0" color="white" dark class="opacity-20" />

            <q-card-section v-if="productAddons.length > 0">
            <div class="text-subtitle2 text-weight-bold q-mb-sm text-gold">Acréscimos</div>
            <div class="scroll-y">
                <q-list separator dark>
                    <q-item v-for="addon in productAddons" :key="addon.id">
                    <q-item-section>
                        <q-item-label class="text-white">{{ addon.name }}</q-item-label>
                        <q-item-label caption class="text-white-70">+ {{ formatCurrency(addon.price) }}</q-item-label>
                    </q-item-section>

                    <q-item-section side>
                        <div class="row items-center q-gutter-sm">
                            <q-btn
                                round dense flat icon="remove_circle_outline"
                                color="white"
                                @click="updateAddonQuantity(addon.id, -1)"
                                :disable="(selectedAddonsQuantities[addon.id] || 0) <= 0"
                            />
                            <span class="text-subtitle1 text-weight-bold text-white" style="min-width: 20px; text-align: center;">
                                {{ selectedAddonsQuantities[addon.id] || 0 }}
                            </span>
                            <q-btn
                                round dense flat icon="add_circle_outline"
                                class="text-secondary"
                                @click="updateAddonQuantity(addon.id, 1)"
                            />
                        </div>
                    </q-item-section>
                    </q-item>
                </q-list>
            </div>
            </q-card-section>

            <q-separator color="white" dark class="opacity-20" />

            <q-card-section>
              <div class="text-subtitle2 text-weight-bold q-mb-sm text-gold">Observação do item (opcional)</div>
              <q-input
                v-model="observation"
                type="textarea"
                autogrow
                standout="bg-transparent text-white"
                color="secondary"
                label="Ex.: sem banana, ponto da carne, molho à parte"
                label-color="secondary"
                input-style="color: white"
                maxlength="140"
                :counter="false"
                class="text-white gold-border"
              />
            </q-card-section>
        </div>

        <q-separator color="white" dark class="opacity-20" />

        <!-- Fixed Actions Footer -->
        <q-card-actions align="between" class="q-pa-md col-auto bg-black-20">
           <div class="row items-center">
             <q-btn round flat icon="remove" color="white" @click="quantity > 1 ? quantity-- : null" :disable="quantity <= 1" />
             <span class="text-h6 q-mx-md text-white">{{ quantity }}</span>
             <q-btn round flat icon="add" color="white" @click="quantity++" />
           </div>

           <q-btn
            rounded
            :label="`Adicionar - ${formatCurrency(totalPrice)}`"
            @click="confirmAddToCart"
            class="q-px-lg btn-gold shadow-3 text-weight-bold"
           />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- Success Confirmation Dialog -->
    <!-- Accompaniment Warning Dialog -->
    <q-dialog v-model="accompanimentWarningVisible" transition-show="jump-up" transition-hide="jump-down">
      <q-card class="accompaniment-warning-card">
        <q-card-section class="column items-center q-pa-lg">
          <div class="warning-icon-wrapper q-mb-md">
            <q-icon name="restaurant_menu" size="48px" color="gold" />
          </div>
          <div class="text-h6 text-white text-center text-weight-bold q-mb-xs">
            Monte seu pedido completo!
          </div>
          <div class="text-body2 text-center text-white-70 q-mb-lg" style="line-height: 1.6">
            Você escolheu <span class="text-gold text-weight-bold">{{ selectedAccompanimentsCount }}</span>
            de <span class="text-gold text-weight-bold">{{ accompanimentLimit }}</span> acompanhamentos.<br/>
            Selecione todos para continuar.
          </div>

          <div class="accompaniment-progress-bar q-mb-lg">
            <div
              class="accompaniment-progress-fill"
              :style="{ width: `${(selectedAccompanimentsCount / accompanimentLimit) * 100}%` }"
            />
          </div>

          <q-btn
            unelevated
            rounded
            label="Entendi, vou escolher!"
            icon="arrow_back"
            class="full-width btn-gold-warning text-weight-bold"
            v-close-popup
          />
        </q-card-section>
      </q-card>
    </q-dialog>

    <q-dialog v-model="successDialogVisible">
      <q-card class="glass-purple" style="width: 90vw; max-width: 400px; border-radius: 20px;">
        <q-card-section class="column items-center q-pb-none">
          <q-avatar icon="check_circle" color="positive" text-color="white" size="lg" class="shadow-3" />
          <div class="text-h6 text-white text-center q-mt-md text-shadow">Adicionado com sucesso!</div>
          <div class="text-white-70 text-center q-mt-sm">O que deseja fazer agora?</div>
        </q-card-section>

        <q-card-actions align="center" class="column q-ma-md q-gutter-y-sm">
           <q-btn
            push
            color="white"
            text-color="dark"
            label="Continuar comprando"
            class="full-width text-weight-bold shadow-3"
            v-close-popup
            @click="closeAllDialogs"
           />
           <q-btn
            push
            label="Ir para o carrinho"
            class="full-width btn-gold text-weight-bold shadow-3"
            @click="goToCart"
           />
        </q-card-actions>
      </q-card>
    </q-dialog>



  </q-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import { useProductsStore, Product, CartAddon, CartAccompaniment } from 'src/stores/productsStore';
import { useCategoriesStore } from 'src/stores/categoriesStore';
import { useAddonsStore, Addon } from 'src/stores/addonsStore';
import { useAccompanimentsStore } from 'src/stores/accompanimentsStore';
import { useSettingsStore } from 'src/stores/settingsStore';
import ProductCard from 'src/components/ProductCard.vue';

const router = useRouter();
const $q = useQuasar();
const productsStore = useProductsStore();
const categoriesStore = useCategoriesStore();
const addonsStore = useAddonsStore();
const accompanimentsStore = useAccompanimentsStore();
const settingsStore = useSettingsStore();

const selectedCategory = ref('all');
const searchTerm = ref('');

// Dialog State
const dialogVisible = ref(false);
const successDialogVisible = ref(false);
const accompanimentWarningVisible = ref(false);
const selectedProduct = ref<Product | null>(null);
// Map accompanimentId -> quantity
const selectedAccompanimentsQuantities = ref<Record<string, number>>({});
// Map addonId -> quantity
const selectedAddonsQuantities = ref<Record<string, number>>({});
const quantity = ref(1);
const observation = ref('');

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
const cartItemsCount = computed(() => productsStore.cartItemsCount);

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

const productAccompaniments = computed(() => {
  if (!selectedProduct.value || !selectedProduct.value.accompanimentIds) return [];

  return accompanimentsStore.accompaniments.filter(acc =>
      selectedProduct.value?.accompanimentIds?.some((id: any) => {
          const val = typeof id === 'object' ? id.value : id;
          return val === acc.id;
      })
  );
});

const selectedAccompanimentsCount = computed(() => {
  return Object.values(selectedAccompanimentsQuantities.value).reduce((sum, qty) => sum + qty, 0);
});

const accompanimentLimit = computed(() => {
  return selectedProduct.value?.accompanimentLimit || productAccompaniments.value.length;
});

const productAddons = computed(() => {
  if (!selectedProduct.value || !selectedProduct.value.addonIds) return [];

  return addonsStore.addons.filter(addon =>
      selectedProduct.value?.addonIds?.some((id: any) => {
          const val = typeof id === 'object' ? id.value : id;
          return val === addon.id;
      }) && addon.available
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


const openProductDialog = (product: Product) => {
  if (!settingsStore.storeOpen) {
      $q.notify({
          message: 'A loja está fechada no momento.',
          color: 'warning',
          icon: 'lock',
          position: 'bottom'
      });
      return;
  }
  selectedProduct.value = product;
  selectedAccompanimentsQuantities.value = {};
  selectedAddonsQuantities.value = {};
  quantity.value = 1;
  observation.value = '';
  dialogVisible.value = true;
};

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

const updateAccompanimentQuantity = (accompanimentId: string, delta: number) => {
    const current = selectedAccompanimentsQuantities.value[accompanimentId] || 0;
    if (delta > 0 && selectedAccompanimentsCount.value >= accompanimentLimit.value) return;
    const newQty = Math.max(0, current + delta);
    selectedAccompanimentsQuantities.value[accompanimentId] = newQty;
};

const toggleAccompaniment = (accompanimentId: string) => {
    const current = selectedAccompanimentsQuantities.value[accompanimentId] || 0;
    if (current > 0) {
        selectedAccompanimentsQuantities.value[accompanimentId] = 0;
    } else {
        if (selectedAccompanimentsCount.value >= accompanimentLimit.value) return;
        selectedAccompanimentsQuantities.value[accompanimentId] = 1;
    }
};

const updateAddonQuantity = (addonId: string, delta: number) => {
    const current = selectedAddonsQuantities.value[addonId] || 0;
    const newQty = Math.max(0, current + delta);
    selectedAddonsQuantities.value[addonId] = newQty;
};

const confirmAddToCart = () => {
  if (!selectedProduct.value) return;

  if (productAccompaniments.value.length > 0 && selectedAccompanimentsCount.value < accompanimentLimit.value) {
    accompanimentWarningVisible.value = true;
    return;
  }

  // Convert accompaniment map to CartAccompaniment[]
  const accompanimentsToAdd: CartAccompaniment[] = productAccompaniments.value
    .filter(acc => (selectedAccompanimentsQuantities.value[acc.id] || 0) > 0)
    .map(acc => ({
        id: acc.id,
        name: acc.name,
        quantity: selectedAccompanimentsQuantities.value[acc.id] ?? 0
    }));

  // Convert addon map to CartAddon[]
  const addonsToAdd: CartAddon[] = productAddons.value
    .filter(addon => (selectedAddonsQuantities.value[addon.id] || 0) > 0)
    .map(addon => ({
        ...addon,
        quantity: selectedAddonsQuantities.value[addon.id] ?? 0
    }));

  productsStore.addToCart(selectedProduct.value, quantity.value, accompanimentsToAdd, addonsToAdd, observation.value.trim());

  // Close product details dialog
  dialogVisible.value = false;

  // Show success dialog
  successDialogVisible.value = true;
};

const closeAllDialogs = () => {
    dialogVisible.value = false;
    successDialogVisible.value = false;
    observation.value = '';
};

const goToCart = () => {
  if (cartItemsCount.value === 0) {
    $q.notify({
      message: 'Seu carrinho está vazio',
      color: 'warning',
      icon: 'shopping_cart',
      position: 'bottom'
    });
    return;
  }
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

.product-detail-card {
  width: 90vw;
  max-width: 500px;
  max-height: 80vh;
  border-radius: 20px;

  @media (max-width: 600px) {
    max-height: 90vh;
    width: 95vw;
  }
}

.product-detail-image {
  width: 100%;
  height: 450px;
  object-fit: cover;
  display: block;

  @media (max-width: 600px) {
    height: 220px;
  }
}

.product-search-input {
  :deep(.q-field__control) {
    background: rgba(44, 17, 55, 0.7);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    border-radius: 12px;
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
    color: rgba(255, 255, 255, 0.5);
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
}
</style>

