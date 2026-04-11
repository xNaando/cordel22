<template>
  <q-page class="product-details-page q-pa-md q-pb-xl">
    <div class="container">
      <div v-if="!product" class="text-center q-pa-xl">
        <div class="text-h6 text-white q-mb-md">Produto não encontrado.</div>
        <q-btn label="Voltar ao cardápio" class="btn-gold text-weight-bold" rounded @click="router.push('/')" />
      </div>

      <template v-else>
        <q-card class="glass-purple product-detail-page-card">
          <div class="relative-position">
            <img :src="product.image" class="product-detail-image" />
            <q-btn
              icon="arrow_back"
              round
              flat
              dense
              color="white"
              class="absolute-top-left q-ma-md"
              style="background: rgba(0, 0, 0, 0.4); z-index: 10;"
              @click="router.back()"
            />
            <div class="absolute-bottom text-h5 text-shadow q-pa-md page-product-title">
              {{ product.name }}
            </div>
          </div>

          <q-card-section>
            <div class="text-subtitle1 q-mb-sm text-white">{{ product.description }}</div>
            <div class="text-h6 text-gold text-weight-bold text-shadow">{{ formatCurrency(basePrice) }}</div>
          </q-card-section>

          <q-separator color="white" dark class="opacity-20" />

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
                      <span class="text-subtitle1 text-weight-bold text-white addon-qty">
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

          <q-separator color="white" dark class="opacity-20" />

          <q-card-actions align="between" class="q-pa-md bg-black-20 product-actions-sticky">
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
      </template>
    </div>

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
            <div class="accompaniment-progress-fill" :style="{ width: `${(selectedAccompanimentsCount / accompanimentLimit) * 100}%` }" />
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
            @click="continueShopping"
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
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import { useProductsStore, Product, CartAddon, CartAccompaniment } from 'src/stores/productsStore';
import { useAddonsStore } from 'src/stores/addonsStore';
import { useAccompanimentsStore } from 'src/stores/accompanimentsStore';
import { useSettingsStore } from 'src/stores/settingsStore';

const route = useRoute();
const router = useRouter();
const $q = useQuasar();
const productsStore = useProductsStore();
const addonsStore = useAddonsStore();
const accompanimentsStore = useAccompanimentsStore();
const settingsStore = useSettingsStore();

const successDialogVisible = ref(false);
const accompanimentWarningVisible = ref(false);
const selectedAccompanimentsQuantities = ref<Record<string, number>>({});
const selectedAddonsQuantities = ref<Record<string, number>>({});
const quantity = ref(1);
const observation = ref('');

const productId = computed(() => String(route.params.id || ''));
const product = computed<Product | undefined>(() => productsStore.products.find((item) => item.id === productId.value));
const cartItemsCount = computed(() => productsStore.cartItemsCount);

const productAccompaniments = computed(() => {
  if (!product.value || !product.value.accompanimentIds) return [];

  return accompanimentsStore.accompaniments.filter(acc =>
    product.value?.accompanimentIds?.some((id: any) => {
      const val = typeof id === 'object' ? id.value : id;
      return val === acc.id;
    })
  );
});

const selectedAccompanimentsCount = computed(() => {
  return Object.values(selectedAccompanimentsQuantities.value).reduce((sum, qty) => sum + qty, 0);
});

const accompanimentLimit = computed(() => {
  return product.value?.accompanimentLimit || productAccompaniments.value.length;
});

const productAddons = computed(() => {
  if (!product.value || !product.value.addonIds) return [];

  return addonsStore.addons.filter(addon =>
    product.value?.addonIds?.some((id: any) => {
      const val = typeof id === 'object' ? id.value : id;
      return val === addon.id;
    }) && addon.available
  );
});

const basePrice = computed(() => product.value ? product.value.price : 0);

const totalPrice = computed(() => {
  const addonsTotal = productAddons.value.reduce((sum, addon) => {
    const qty = selectedAddonsQuantities.value[addon.id] || 0;
    return sum + (addon.price * qty);
  }, 0);
  return (basePrice.value + addonsTotal) * quantity.value;
});

onMounted(() => {
  productsStore.startProductsListener();
  addonsStore.startAddonsListener();
  accompanimentsStore.startAccompanimentsListener();
  settingsStore.startSettingsListener();
});

onUnmounted(() => {
  productsStore.stopProductsListener();
  addonsStore.stopAddonsListener();
  accompanimentsStore.stopAccompanimentsListener();
  settingsStore.stopSettingsListener();
});

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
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
  if (!product.value) return;

  if (!settingsStore.storeOpen) {
    $q.notify({
      message: 'A loja está fechada no momento.',
      color: 'warning',
      icon: 'lock',
      position: 'bottom'
    });
    return;
  }

  if (productAccompaniments.value.length > 0 && selectedAccompanimentsCount.value < accompanimentLimit.value) {
    accompanimentWarningVisible.value = true;
    return;
  }

  const accompanimentsToAdd: CartAccompaniment[] = productAccompaniments.value
    .filter(acc => (selectedAccompanimentsQuantities.value[acc.id] || 0) > 0)
    .map(acc => ({
      id: acc.id,
      name: acc.name,
      quantity: selectedAccompanimentsQuantities.value[acc.id] ?? 0
    }));

  const addonsToAdd: CartAddon[] = productAddons.value
    .filter(addon => (selectedAddonsQuantities.value[addon.id] || 0) > 0)
    .map(addon => ({
      ...addon,
      quantity: selectedAddonsQuantities.value[addon.id] ?? 0
    }));

  productsStore.addToCart(product.value, quantity.value, accompanimentsToAdd, addonsToAdd, observation.value.trim());
  successDialogVisible.value = true;
};

const closeSuccessDialog = () => {
  successDialogVisible.value = false;
};

const continueShopping = () => {
  successDialogVisible.value = false;

  const previousRoute = window.history.state?.back as string | undefined;

  if (previousRoute === '/' || previousRoute?.startsWith('/?')) {
    router.back();
    return;
  }

  router.push('/');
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
</script>

<style scoped lang="scss">
.product-details-page {
  min-height: 100vh;
}

.container {
  max-width: 720px;
  margin: 0 auto;
}

.product-detail-page-card {
  overflow: hidden;
  border-radius: 24px;
}

.page-product-title {
  width: 100%;
  background: linear-gradient(to top, rgba(0, 0, 0, 0.8), transparent);
}

.product-detail-image {
  width: 100%;
  height: 380px;
  object-fit: cover;
  display: block;
}

.addon-qty {
  min-width: 20px;
  text-align: center;
}

.product-actions-sticky {
  position: sticky;
  bottom: 0;
  z-index: 2;
}

.accompaniment-warning-card {
  width: 88vw;
  max-width: 360px;
  border-radius: 24px !important;
  background: linear-gradient(145deg, #1e0836 0%, #2d1054 60%, #1a0628 100%);
  border: 1.5px solid rgba(241, 194, 7, 0.4);
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.6), 0 0 30px rgba(241, 194, 7, 0.15);
  overflow: hidden;
}

.accompaniment-warning-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, transparent, #f1c207, transparent);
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
}

.accompaniment-counter--full {
  background: rgba(241, 194, 7, 0.2);
  border-color: #f1c207;
  color: #f1c207;
  box-shadow: 0 0 8px rgba(241, 194, 7, 0.3);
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
  user-select: none;
}

.accompaniment-chip-icon {
  color: rgba(149, 117, 205, 0.8);
}

.accompaniment-chip--selected {
  border-color: #f1c207;
  background: rgba(241, 194, 7, 0.15);
  color: #f1c207;
  font-weight: 700;
}

.accompaniment-chip--selected .accompaniment-chip-icon {
  color: #f1c207;
}

.accompaniment-chip--disabled {
  opacity: 0.35;
  cursor: not-allowed;
  pointer-events: none;
}

.gold-border {
  border: 1px solid #d4af37 !important;
  border-radius: 12px;
}

@media (max-width: 600px) {
  .product-details-page {
    padding-left: 12px;
    padding-right: 12px;
  }

  .product-detail-image {
    height: 220px;
  }

  .product-actions-sticky {
    flex-direction: column;
    gap: 12px;
    align-items: stretch;
  }
}
</style>
