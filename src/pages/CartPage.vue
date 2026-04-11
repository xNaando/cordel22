<template>
  <q-page class="cart-page q-pb-xl"> <!-- Padding bottom for safe area / sticky footer -->

    <!-- Page Header -->
    <div class="row justify-center q-mb-md">
      <div class="col-12 col-md-8 col-lg-6 text-center">
        <div class="glass-header q-py-md q-px-xl shadow-10 cart-header-bg" style="border-radius: 0 0 30px 30px; border-top: none;">
            <h1 class="text-h4 text-weight-bolder text-white text-shadow q-mb-xs q-mt-none">Meu Carrinho</h1>
            <p class="text-subtitle1 text-secondary text-shadow opacity-80 decoration-lines">Finalize seu pedido</p>
        </div>
      </div>
    </div>

    <div class="container q-px-md">

      <!-- Empty State -->
      <transition appear enter-active-class="animated fadeIn">
        <div v-if="cart.length === 0" class="column items-center justify-center q-py-xl empty-state-container">
            <div class="glass-card q-pa-xl text-center shadow-10" style="border-radius: 30px; max-width: 500px">
                <q-icon name="shopping_cart" size="100px" color="white" class="opacity-50 q-mb-md" />
                <h3 class="text-h5 text-white text-weight-bold q-mt-md">Seu carrinho está vazio</h3>
                <p class="text-white-70 q-mb-lg">Adicione itens deliciosos para prosseguir.</p>
                <q-btn
                class="btn-gold shadow-3 q-px-xl"
                label="Ver Cardápio"
                icon="restaurant_menu"
                @click="$router.push('/')"
                rounded
                unelevated
                size="lg"
                />
            </div>
        </div>
      </transition>

      <div v-if="cart.length > 0" class="row q-col-gutter-lg q-mb-xl">
        <!-- Cart Items Column -->
        <div class="col-12 col-md-7">
          <q-card class="glass-card shadow-10 cart-card">
            <q-card-section>
                <div class="row items-center q-mb-sm justify-between full-width">
                  <div class="row items-center">
                    <q-icon name="list_alt" color="secondary" size="sm" class="q-mr-sm" />
                    <h2 class="text-h6 text-weight-bold text-white q-my-none">Itens do Pedido</h2>
                  </div>
                </div>
              <q-separator color="white" dark class="opacity-20 q-mb-md" />

              <!-- Scrollable list wrapper if needed, but usually full height is better -->
              <div class="column q-gutter-y-md">
                  <q-slide-item
                    v-for="(item, index) in cart"
                    :key="index"
                    @right="opt => onSlideRemove(opt, index)"
                    right-color="negative"
                    class="cart-item-slide rounded-borders q-mb-md shadow-2"
                    style="border: 1px solid rgba(211, 47, 47, 0.2);"
                  >
                    <template v-slot:right>
                        <div class="row items-center">
                            <q-icon name="delete" /> Remover
                        </div>
                    </template>

                    <div class="row items-start q-pa-md glass-inner rounded-borders relative-position">
         <!-- Image -->
        <q-avatar rounded size="80px" class="q-mr-md shadow-3 border-secondary-sm">
                            <q-img :src="item.product.image" :ratio="1" />
                        </q-avatar>

                        <div class="col column justify-between full-height" style="min-height: 80px">
                            <!-- Header -->
                             <div class="row justify-between items-start">
                                <span class="text-subtitle1 text-weight-bold text-secondary ellipsis-2-lines leading-tight col-11 text-shadow">
                                    {{ item.product.name }}
                                </span>
                                <!-- Remove btn (desktop mainly) -->
                                <q-btn
                                    flat round dense size="sm"
                                    icon="close" color="grey-5"
                                    class="absolute-top-right q-ma-xs"
                                    @click="removeItem(index)"
                                />
                             </div>

                             <!-- Acompanhamentos -->
                             <div v-if="item.selectedAccompaniments?.length > 0" class="text-caption text-purple-3 q-mt-sm">
                                <div class="text-caption text-weight-bold text-purple-3 q-mb-xs">Acompanhamentos:</div>
                                <div v-for="acc in item.selectedAccompaniments" :key="acc.id" class="row items-center">
                                    <q-icon name="restaurant_menu" size="12px" color="purple-3" class="q-mr-xs" />
                                    {{ acc.quantity }}x {{ acc.name }}
                                </div>
                             </div>

                             <!-- Addons -->
                             <div v-if="item.selectedAddons?.length > 0" class="text-caption text-white-70 q-my-sm">
                                <div class="text-caption text-weight-bold text-white-70 q-mb-xs" v-if="item.selectedAccompaniments?.length > 0">Acréscimos:</div>
                                <div v-for="addon in item.selectedAddons" :key="addon.id" class="row items-center">
                                    <q-icon name="add_circle" size="12px" color="secondary" class="q-mr-xs" />
                                    {{ addon.quantity }}x {{ addon.name }}
                                </div>
                             </div>

                             <div class="q-mt-sm full-width">
                                <q-input
                                  :model-value="item.observation || ''"
                                  @update:model-value="val => updateObservation(index, val)"
                                  dense
                                  outlined
                                  dark
                                  color="secondary"
                                  label="Observação do item (opcional)"
                                  label-color="secondary"
                                  type="textarea"
                                  autogrow
                                  maxlength="140"
                                  :counter="false"
                                  class="text-white gold-border"
                                />
                             </div>

                             <!-- Footer: Price & Quantity -->
                             <div class="row justify-between items-end q-mt-md">
                                <span class="text-h6 text-secondary text-weight-bolder text-shadow">
                                    R$ {{ (item.product.price + (item.selectedAddons || []).reduce((a,b)=>a+(b.price * b.quantity),0)).toFixed(2) }}
                                </span>

                                <div class="quantity-control glass-control row items-center no-wrap shadow-1">
                                    <q-btn
                                        round dense flat
                                        icon="remove" size="sm"
                                        color="white"
                                        @click="updateQuantity(index, item.quantity - 1)"
                                    />
                                    <span class="text-subtitle1 text-white text-weight-bold q-mx-md">{{ item.quantity }}</span>
                                    <q-btn
                                        round dense flat
                                        icon="add" size="sm"
                                        color="secondary"
                                        @click="updateQuantity(index, item.quantity + 1)"
                                    />
                                </div>
                             </div>
                        </div>
                    </div>
                  </q-slide-item>
              </div>

              <q-separator color="white" dark class="opacity-20 q-my-md" />

              <!-- Subtotal -->
              <div class="row justify-between items-baseline q-mb-xs">
                 <span class="text-subtitle1 text-white-70">Subtotal:</span>
                 <span class="text-subtitle1 text-white text-weight-bold">{{ formatCurrency(cartTotal) }}</span>
              </div>

               <!-- Delivery Fee -->
              <div class="row justify-between items-baseline q-mb-md">
                 <span class="text-subtitle1 text-white-70">Taxa de Entrega:</span>
                 <span class="text-subtitle1 text-gold text-weight-bold">
                    <span v-if="calculatingFee">Calculando...</span>
                    <!-- Only show FREE if we have a successful distance calculation that resulted in 0 fee, OR if store has no fee set -->
                    <span v-else-if="deliveryFee === 0 && distance > 0">Grátis</span>
                    <span v-else-if="deliveryFee > 0">+ {{ formatCurrency(deliveryFee) }}</span>
                    <span v-else>--</span>
                 </span>
              </div>

              <div v-if="distanceLimitExceeded" class="q-mb-md text-negative text-caption text-right">
                 Endereço fora da área de entrega.
              </div>

              <div class="row justify-end items-baseline">
                 <span class="text-h4 text-secondary q-mr-md text-weight-bold text-shadow">Total:</span>
                 <span class="text-h4 text-secondary text-weight-bolder text-shadow">{{ formatCurrency(finalTotal) }}</span>
              </div>
            </q-card-section>
          </q-card>
        </div>

        <!-- Order Form Column -->
        <div class="col-12 col-md-5">
          <q-card class="glass-card shadow-10 cart-card">
            <q-card-section>
              <div class="row items-center q-mb-sm">
                 <q-icon name="local_shipping" color="secondary" size="sm" class="q-mr-sm" />
                 <h2 class="text-h6 text-weight-bold text-white q-my-none">Entrega</h2>
              </div>
              <q-separator color="white" dark class="opacity-20 q-mb-md" />

              <q-form @submit="submitOrder" class="q-gutter-md">
                 <!-- Customer Info -->
                <div class="row q-col-gutter-sm">
                  <div class="col-12">
                    <q-input v-model="customerName" label="Nome Completo" outlined dark color="secondary" class="input-premium" :rules="[val => !!val || 'Obrigatório']">
                      <template v-slot:prepend><q-icon name="person" color="secondary" /></template>
                    </q-input>
                  </div>
                  <div class="col-12">
                    <q-input v-model="customerPhone" label="Telefone / WhatsApp" outlined dark color="secondary" class="input-premium" mask="(##) #####-####" :rules="[val => !!val || 'Obrigatório']">
                      <template v-slot:prepend><q-icon name="phone" color="secondary" /></template>
                    </q-input>
                  </div>
                  <div class="col-12">
                    <!-- Campo oculto para confundir o autocomplete do navegador -->
                    <input type="email" autocomplete="off" style="position: absolute; opacity: 0; width: 0; height: 0; pointer-events: none;" tabindex="-1" />
                    <q-input
                      v-model="customerEmail"
                      label="Email (para pagamento online)"
                      outlined dark color="secondary"
                      class="input-premium"
                      type="email"
                      autocomplete="new-password"
                      :rules="[
                        val => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val) || 'Email inválido'
                      ]"
                    >
                      <template v-slot:prepend><q-icon name="email" color="secondary" /></template>
                    </q-input>
                  </div>
                </div>

                <!-- Address -->
                <div class="row q-col-gutter-sm">
                   <div class="col-7">
                        <q-input
                            v-model="addressCep"
                            label="CEP"
                            outlined dark color="secondary"
                            class="input-premium"
                            mask="#####-###" unmasked-value
                            :rules="[val => !val || val.length === 8 || 'Inválido']"
                        >
                             <template v-slot:append>
                                <q-btn round dense flat icon="search" color="secondary" @click="fetchAddress" :loading="searchingCep" />
                             </template>
                        </q-input>
                   </div>
                   <div class="col-5">
                       <q-input v-model="addressNumber" label="Número" outlined dark color="secondary" class="input-premium" :rules="[val => !!val || 'Obrigatório']" />
                   </div>
                </div>

                <div class="row q-col-gutter-sm">
                    <div class="col-12">
                         <q-input v-model="addressStreet" label="Rua" outlined dark color="secondary" class="input-premium" :rules="[val => !!val || 'Obrigatório']" />
                    </div>
                    <div class="col-12">
                        <q-input v-model="addressNeighborhood" label="Bairro" outlined dark color="secondary" class="input-premium" :rules="[val => !!val || 'Obrigatório']" />
                    </div>
                    <div class="col-12">
                        <q-input v-model="addressComplement" label="Complemento / Ponto de Ref." outlined dark color="secondary" class="input-premium" autocomplete="off" />
                    </div>
                     <!-- Hidden City -->
                    <div class="col-12 hidden">
                         <q-input v-model="addressCity" label="Cidade" />
                    </div>
                </div>


                <div class="row justify-end q-mt-md">
                   <q-btn
                    label="Finalizar Pedido"
                    icon-right="check_circle"
                    class="btn-gold q-px-xl shadow-3 full-width"
                    rounded
                    size="lg"
                    :loading="loading"
                    :disable="!canSubmitOrder"
                    @click="submitOrder"
                  />
                </div>
              </q-form>
            </q-card-section>
          </q-card>
        </div>
      </div>

      <!-- Mobile Fixed Footer -->
      <transition appear enter-active-class="animated slideInUp" leave-active-class="animated slideOutDown">
        <div v-if="$q.screen.lt.sm && cart.length > 0" class="fixed-bottom cart-mobile-footer glass-purple-solid shadow-up-10 z-top">
          <div class="row justify-between items-center q-px-md q-py-sm">
             <div class="column">
                <span class="text-caption text-white-70 leading-tight">Total c/ Entrega</span>
                <span class="text-h5 text-gold text-weight-bolder leading-tight text-shadow" style="line-height: 1">{{ formatCurrency(finalTotal) }}</span>
             </div>

             <!-- Botão que apenas scrola para a seção de finalizar do form. -->
             <q-btn
              v-if="!loading"
              label="Continuar"
              icon-right="arrow_downward"
              class="btn-gold q-px-md shadow-3 text-weight-bold"
              rounded
              size="md"
              @click="scrollToBottom"
            />
            <q-spinner v-if="loading" color="gold" size="2em" class="q-mr-sm" />
          </div>
        </div>
      </transition>

      <!-- Spacer for footer -->
      <div class="q-pa-xl"></div>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import { functions, db } from 'src/boot/firebase';
import { httpsCallable } from 'firebase/functions';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { useProductsStore } from 'src/stores/productsStore';
import { useOrdersStore, type PaymentMethod } from 'src/stores/ordersStore';
import { useAuthStore } from 'src/stores/authStore';
import { useSettingsStore } from 'src/stores/settingsStore';
import { geocodeAddress, calculateDistance } from 'src/utils/geo';
import axios from 'axios';



const router = useRouter();
const $q = useQuasar();
const productsStore = useProductsStore();
const ordersStore = useOrdersStore();
const authStore = useAuthStore();
const settingsStore = useSettingsStore();

const cart = computed(() => productsStore.cart);
const cartTotal = computed(() => productsStore.cartTotal);

const customerName = ref('');
const customerPhone = ref('');
const customerEmail = ref('');

// Address Fields
const addressCep = ref('');
const addressStreet = ref('');
const addressNumber = ref('');
const addressNeighborhood = ref('');
const addressCity = ref('');
const addressState = ref('');
const addressComplement = ref('');

const paymentMethod = ref<PaymentMethod>('online_payment');

const loading = ref(false);
const searchingCep = ref(false);

// Delivery Logic
const distance = ref(0);
const deliveryFee = ref(0);
const calculatingFee = ref(false);

const hasMaxDeliveryDistance = computed(() => settingsStore.deliveryMaxDistanceKm > 0);
const distanceLimitExceeded = computed(() => {
    if (!hasMaxDeliveryDistance.value) {
        return false;
    }

    if (distance.value <= 0 || calculatingFee.value) {
        return false;
    }

    return distance.value > settingsStore.deliveryMaxDistanceKm;
});

const requiredFieldsFilled = computed(() => {
    return Boolean(
        customerName.value.trim()
        && customerPhone.value.trim()
        && addressStreet.value.trim()
        && addressNumber.value.trim()
        && addressNeighborhood.value.trim()
    );
});

const canSubmitOrder = computed(() => {
    return settingsStore.storeOpen
        && requiredFieldsFilled.value
        && !calculatingFee.value
        && !distanceLimitExceeded.value;
});

const finalTotal = computed(() => {
    return productsStore.cartTotal + deliveryFee.value;
});

onMounted(() => {
  loadPersistedData();
});

// Persistence Logic
const STORAGE_KEY = 'cart_user_data';

const loadPersistedData = () => {
  const data = localStorage.getItem(STORAGE_KEY);
  if (data) {
    try {
      const parsed = JSON.parse(data);
      customerName.value = parsed.customerName || '';
      customerPhone.value = parsed.customerPhone || '';
      customerEmail.value = parsed.customerEmail || '';
      addressCep.value = parsed.addressCep || '';
      addressStreet.value = parsed.addressStreet || '';
      addressNumber.value = parsed.addressNumber || '';
      addressNeighborhood.value = parsed.addressNeighborhood || '';
      addressCity.value = parsed.addressCity || '';
      addressState.value = parsed.addressState || '';
      addressComplement.value = parsed.addressComplement || '';
    } catch (e) {
      console.error('Erro ao carregar dados do cache:', e);
    }
  }
};

watch(
  [customerName, customerPhone, customerEmail, addressCep, addressStreet, addressNumber, addressNeighborhood, addressCity, addressState, addressComplement],
  () => {
    const data = {
      customerName: customerName.value,
      customerPhone: customerPhone.value,
      customerEmail: customerEmail.value,
      addressCep: addressCep.value,
      addressStreet: addressStreet.value,
      addressNumber: addressNumber.value,
      addressNeighborhood: addressNeighborhood.value,
      addressCity: addressCity.value,
      addressState: addressState.value,
      addressComplement: addressComplement.value
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  },
  { deep: true }
);

const updateQuantity = (index: number, quantity: number) => {
  if (quantity < 1) {
      // Optional: prompt to confirm removal? For now, we allow 1 as min in +/- buttons logic
      // But if standard is to remove on 0:
      // productsStore.updateQuantity(index, 0); // Logic typically handles removal inside store or we check here
      return;
  }
  productsStore.updateQuantity(index, quantity);
};

const updateObservation = (index: number, observation: string | number | null) => {
  const safe = typeof observation === 'string'
    ? observation
    : observation !== null && observation !== undefined
      ? String(observation)
      : '';
  productsStore.updateObservation(index, safe.trim());
};

const removeItem = (index: number) => {
  productsStore.removeFromCart(index);
  $q.notify({
    message: 'Item removido',
    color: 'dark',
    icon: 'delete',
    position: 'bottom',
    classes: 'glass-positive' // Reusing style name for consistency
  });
};

// Handle slide remove action
const onSlideRemove = ({ reset }: { reset: () => void }, index: number) => {
    $q.dialog({
        title: 'Remover Item',
        message: 'Deseja remover este item do carrinho?',
        class: 'glass-card border-secondary',
        dark: true,
        persistent: true,
        ok: { label: 'Sim', color: 'positive', push: true, textColor: 'white' },
        cancel: { label: 'Voltar', color: 'white', textColor: 'dark', push: true }
    }).onOk(() => {
        removeItem(index);
    }).onCancel(() => {
        reset(); // Reset slide position
    });
};

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

const fetchAddress = async () => {
  if (!addressCep.value || addressCep.value.length !== 8) {
      $q.notify({ message: 'Digite um CEP válido', color: 'warning' });
      return;
  }

  searchingCep.value = true;
  try {
    const { data } = await axios.get(`https://viacep.com.br/ws/${addressCep.value}/json/`);
    if (data.erro) {
       $q.notify({ message: 'CEP não encontrado', color: 'negative' });
    } else {
       addressStreet.value = data.logradouro;
       addressNeighborhood.value = data.bairro;
       addressCity.value = data.localidade;
       addressState.value = data.uf;
    }
  } catch (error) {
    $q.notify({ message: 'Erro ao buscar CEP', color: 'negative' });
  } finally {
    searchingCep.value = false;
  }
};

// Calculate Delivery Fee Watcher
let searchTimeout: any = null;
let latestRequestId = 0; // Track latest request to avoid race conditions

watch([addressCep, addressStreet, addressNumber, addressCity, addressState], () => {
    // Clear previous timeout handling (Debounce)
    if (searchTimeout) clearTimeout(searchTimeout);

    const fullAddress = `${addressStreet.value}, ${addressNumber.value} - ${addressCity.value}, ${addressState.value}`;

    distance.value = 0;
    deliveryFee.value = 0;

    // Initial validation to fail fast if empty
    if (!addressStreet.value || !addressNumber.value || !addressCity.value) {
         calculatingFee.value = false;
         return;
    }

    calculatingFee.value = true; // Show loading immediately

    // Set new timeout
    searchTimeout = setTimeout(async () => {
        const requestId = ++latestRequestId; // Increment ID for this request

        if (!settingsStore.storeLat || !settingsStore.storeLng) {
            console.warn('CartPage: Store location not set in settings.');
             if (requestId === latestRequestId) calculatingFee.value = false;
            return;
        }


        try {
            const coords = await geocodeAddress(fullAddress);

            // Check if this request is still the latest one
            if (requestId !== latestRequestId) {
                console.warn(`CartPage: [Req #${requestId}] Stale request ignored. Latest is #${latestRequestId}`);
                return;
            }

            if (coords) {
                const dist = calculateDistance(
                    settingsStore.storeLat,
                    settingsStore.storeLng,
                    coords.lat,
                    coords.lng
                );
                distance.value = dist;

                // Calculate Fee: Max(MinFee, Dist * PricePerKm)
                // Appply 1.25x multiplier to compensate for straight-line distance vs driving distance
                const adjustedPricePerKm = settingsStore.deliveryPricePerKm * 1.25;
                const calculated = dist * adjustedPricePerKm;

                deliveryFee.value = Math.max(settingsStore.deliveryMinFee, calculated);
            } else {
                // Could not find address
                distance.value = 0;
                deliveryFee.value = 0;
                console.warn(`CartPage: [Req #${requestId}] Address not found during calculation`);
                $q.notify({ message: 'Endereço não localizado para cálculo da taxa.', color: 'warning', timeout: 2000 });
            }
        } catch (e) {
            if (requestId === latestRequestId) {
                distance.value = 0;
                deliveryFee.value = 0;
                console.error(`CartPage: [Req #${requestId}] Error calculating delivery:`, e);
            }
        } finally {
            if (requestId === latestRequestId) {
                calculatingFee.value = false;
            }
        }
    }, 1500); // 1.5s wait to ensure user stopped typing
});

// Payment Brick Logic


const loadMercadoPagoScript = () => {
    return new Promise((resolve, reject) => {
        if ((window as any).MercadoPago) {
            resolve((window as any).MercadoPago);
            return;
        }
        const script = document.createElement('script');
        script.src = 'https://sdk.mercadopago.com/js/v2';
        script.onload = () => resolve((window as any).MercadoPago);
        script.onerror = reject;
        document.body.appendChild(script);
    });
};

// Setup DOM interceptor to fix SVGs before they're added
const setupSvgInterceptor = () => {
    // Only run if not already set up
    if ((window as any).__svgInterceptorSet) return;
    (window as any).__svgInterceptorSet = true;

    // Observe body for new nodes
    const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
            if (mutation.addedNodes.length) {
                mutation.addedNodes.forEach((node) => {
                    // Check if node is SVG or contains SVG
                    if (node.nodeName === 'SVG') {
                        fixSvg(node as SVGElement);
                    } else if (node.nodeType === 1 && (node as Element).getElementsByTagName) { // Ensure it's an element
                        const svgs = (node as Element).getElementsByTagName('svg');
                        for (let i = 0; i < svgs.length; i++) {
                            const svg = svgs[i];
                            if (svg) fixSvg(svg);
                        }
                    }
                });
            }
        });
    });

    observer.observe(document.body, { childList: true, subtree: true });
};


const fixSvg = (svg: SVGElement) => {
    if (!svg) return;

    // Force attributes if missing or empty
    if (!svg.getAttribute('width') || svg.getAttribute('width') === '') {
        svg.setAttribute('width', '24');
    }
    if (!svg.getAttribute('height') || svg.getAttribute('height') === '') {
        svg.setAttribute('height', '24');
    }

    // Also try style
    if (!svg.style.width) svg.style.width = '24px';
    if (!svg.style.height) svg.style.height = '24px';
};

// Function to fix SVG attributes - more aggressive approach
const fixSvgAttributes = () => {
    const container = document.getElementById('paymentBrick_container');
    if (!container) return;

    // Fix existing SVGs
    const svgs = container.querySelectorAll('svg');
    svgs.forEach(fixSvg);
};



// Payment Brick rendering
const paymentBrickController = ref<any>(null);
const brickKey = ref(0);

const renderPaymentBrick = async () => {
    try {
        // Buscar public key do backend (nunca expor no frontend)
        const getPublicKeyFn = httpsCallable(functions, 'getMercadoPagoPublicKey');
        const result: any = await getPublicKeyFn();

        if (!result.data || !result.data.success || !result.data.publicKey) {
            console.warn('Mercado Pago Public Key is missing.');
            $q.notify({
                message: 'Configuração de pagamento não encontrada. Entre em contato com o suporte.',
                color: 'warning',
                timeout: 3000
            });
            return;
        }

        const publicKey = result.data.publicKey;

        // Increment key to force DOM refresh
        brickKey.value++;

        // Wait for DOM update
        await new Promise(r => setTimeout(r, 100));

        // Setup SVG interceptor BEFORE loading the brick
        setupSvgInterceptor();

        await loadMercadoPagoScript();
        const mp = new (window as any).MercadoPago(publicKey, {
            locale: 'pt-BR'
        });
        const bricksBuilder = mp.bricks();

        // Determine enabled methods based on selection
        const paymentMethodsConfig: any = {
            maxInstallments: 12, // Increased max installments
            minInstallments: 1,
        };

        if (paymentMethod.value === 'online_pix') {
             // Should not happen as we hide the brick, but for safety:
             paymentMethodsConfig.creditCard = [];
             paymentMethodsConfig.debitCard = [];
             paymentMethodsConfig.ticket = [];
             paymentMethodsConfig.bankTransfer = 'all'; // Enable PIX
             paymentMethodsConfig.atm = [];
             paymentMethodsConfig.mercadoPago = [];
        } else if (paymentMethod.value === 'online_credit_card') {
             paymentMethodsConfig.bankTransfer = [];
             paymentMethodsConfig.ticket = [];
             paymentMethodsConfig.atm = [];
             paymentMethodsConfig.mercadoPago = []; // Disable Wallet
             paymentMethodsConfig.debitCard = [];    // Disable Debit
             paymentMethodsConfig.creditCard = 'all'; // Enable Card
        }

        const settings = {
            initialization: {
                amount: finalTotal.value, // Use Final Total including delivery
                payer: {
                    email: customerEmail.value || (customerName.value && customerName.value.trim() ? `${customerName.value.replace(/\s+/g, '').toLowerCase()}@cliente.com` : 'cliente@cordel.com'),
                    entityType: 'individual',
                },
            },
            customization: {
                paymentMethods: paymentMethodsConfig,
                visual: {
                    style: {
                        theme: 'dark',
                    }
                },
            },
            callbacks: {
                onReady: () => {
                   // Brick ready - fix SVG attributes
                   fixSvgAttributes();

                   // Scroll to brick once ready
                   const container = document.getElementById('paymentBrick_container');
                   if (container) {
                       container.scrollIntoView({ behavior: 'smooth', block: 'center' });
                       // Add smooth transition for height changes
                       container.style.transition = 'height 0.3s ease-in-out, min-height 0.3s ease-in-out';

                       // Variable to track if we clicked
                       let clicked = false;
                       let attempts = 0;

                       // Deep Shadow DOM traverser to find elements
                       const deepQuery = (root: Element | ShadowRoot, predicate: (el: HTMLElement) => boolean): HTMLElement | null => {
                           if (!root) return null;
                           const children = root.querySelectorAll('*');
                           for (let i = 0; i < children.length; i++) {
                               const el = children[i] as HTMLElement;
                               if (predicate(el)) return el;
                               if (el.shadowRoot) {
                                   const found = deepQuery(el.shadowRoot, predicate);
                                   if (found) return found;
                               }
                           }
                           return null;
                       };

                        const autoClickCreditCard = () => {
                           if (clicked) return true; // Already success
                           const container = document.getElementById('paymentBrick_container');
                           if (!container) return false;

                           // Predicate to find the target
                           const isTarget = (el: HTMLElement) => {
                               // 1. Check for Radio Input that might be the selector
                               if (el.tagName === 'INPUT' && (el as HTMLInputElement).type === 'radio') {
                                   // Check labels or attributes if possible, or just click the first one if we assume Card is top
                                   // But safer to check surrounding text
                                   return true;
                               }

                               // 2. Check for Text matches
                               const text = el.innerText?.toLowerCase() || '';
                               if (text.includes('cartão de crédito') || text.includes('novo cartão') || text.includes('adicionar cartão')) {
                                   // return clickable elements
                                   return el.tagName === 'BUTTON' || el.tagName === 'LABEL' || el.classList.contains('payment-option');
                               }
                               return false;
                           };

                           // Better Predicate: Find the specific Credit Card Radio or Button
                           const targetNode = deepQuery(container, (el) => {
                                const text = el.textContent?.toLowerCase() || '';
                                // Match text specific to credit card header/option
                                if (text.includes('cartão de crédito') || text.includes('crédito') || text.includes('novo cartão')) {
                                    // We want the radio or the container that triggers it.
                                    // Usually "payment-method-option" class or similar
                                    if (el.classList.contains('payment-option') || el.getAttribute('role') === 'button' || el.tagName === 'LABEL') {
                                        return true;
                                    }
                                    // If it's just a span with text, we might need its parent
                                }
                                return false;
                           });

                           if (targetNode) {
                               targetNode.click();
                               clicked = true;
                               return true;
                           }

                           // Fallback strategy: Click the FIRST radio button found (usually Card is first if configured as such)
                           const firstRadio = deepQuery(container, el => el.tagName === 'INPUT' && (el as HTMLInputElement).type === 'radio');
                           if (firstRadio) {
                               firstRadio.click();
                               // Also try dispatching change
                               const event = new Event('change', { bubbles: true });
                               firstRadio.dispatchEvent(event);
                               clicked = true;
                               return true;
                           }
                       }
                   }
                },
                onSubmit: async (paymentFormData: any) => {
                   return processOnlineOrder(paymentFormData);
                },
                onError: (error: any) => {
                    console.error('Brick Error:', error);
                    $q.notify({ message: 'Erro no módulo de pagamento.', color: 'negative' });
                },
            },
        };

        // Prevent double render
        if (paymentBrickController.value) {
            try {
                (paymentBrickController.value as any).unmount();
                paymentBrickController.value = null; // Ensure null before re-create
            } catch (e) { /* ignore unmount error */ }
        }

        // Wait slightly for clean DOM
        await new Promise(r => setTimeout(r, 50));

        paymentBrickController.value = await bricksBuilder.create(
            'payment',
            'paymentBrick_container',
            settings
        );

        // Remove scroll from here as it is now in onReady

        // Fix SVG attributes after render as backup
        setTimeout(() => fixSvgAttributes(), 100);

    } catch (error) {
         console.error('Error rendering brick:', error);
         $q.notify({
             message: 'Erro ao carregar pagamento. Verifique a Chave Pública nas configurações.',
             color: 'negative'
         });
    }
};

// Watch for Payment Method change
watch(paymentMethod, (newVal) => {
    if (newVal === 'online_credit_card') {
        renderPaymentBrick();
    } else {
        // Unmount if switching away from online payment
        if (paymentBrickController.value) {
            try {
                 (paymentBrickController.value as any).unmount();
                 paymentBrickController.value = null;
            } catch (e) {}
        }
    }
});

// Removed watch for public key - now fetched from backend when needed

const processOnlineOrder = (paymentFormData: any) => {
    return new Promise<void>(async (resolve, reject) => {
        try {
            // Add required fields
            paymentFormData.transaction_amount = finalTotal.value;
            // Ensure amount is float/number if needed, usually passed as is

            if (!paymentFormData.payment_method_id) {
                if (paymentMethod.value === 'online_pix') paymentFormData.payment_method_id = 'pix';
            }

            // Create order first
            const formattedAddress = `${addressStreet.value}, ${addressNumber.value} - ${addressNeighborhood.value}, ${addressCity.value} - ${addressState.value}` + (addressComplement.value ? ` (${addressComplement.value})` : '');

            const result = await ordersStore.createOrder(
                authStore.userId!,
                customerName.value,
                customerPhone.value,
                formattedAddress,
                JSON.parse(JSON.stringify(cart.value)),
                paymentMethod.value, // Pass the correct payment method
                finalTotal.value,
                deliveryFee.value,
                distance.value
            );

            if (!result.success || !result.orderId) {
                throw new Error(result.error || 'Falha ao criar pedido');
            }

            // Call Cloud Function
            const processPaymentFn = httpsCallable(functions, 'processPayment');
            const apiResult: any = await processPaymentFn({
                formData: paymentFormData,
                orderId: result.orderId
            });

            const paymentResponse = apiResult.data;

            // Handle PIX
            if (paymentResponse.status === 'approved') {
                $q.notify({ message: 'Pagamento Aprovado!', color: 'positive', icon: 'check_circle' });
                productsStore.clearCart();
                router.push({ path: '/pedidos', query: { selected: result.orderId } });
                resolve();
            } else {
                $q.notify({ message: paymentResponse.message || 'Erro no pagamento', color: 'negative' });
                resolve();
            }
        } catch (error: any) {
            console.error('Payment error:', error);
            $q.notify({ message: error.message || 'Erro no pagamento', color: 'negative' });
            reject(error);
        }
    });
};

const submitOrder = async () => {
    // Basic validation
  if (!customerName.value || !customerPhone.value || !addressStreet.value || !addressNumber.value || !addressNeighborhood.value) {
      $q.notify({ message: 'Preencha todos os campos obrigatórios', color: 'warning', icon: 'warning' });
      return;
  }

  if (distanceLimitExceeded.value) {
      $q.notify({
          message: 'Endereço fora da área de entrega.',
          color: 'negative',
          icon: 'warning'
      });
      return;
  }

  if (calculatingFee.value) {
      $q.notify({ message: 'Aguarde o cálculo da taxa de entrega.', color: 'warning', icon: 'hourglass_top' });
      return;
  }

  const formattedAddress = `${addressStreet.value}, ${addressNumber.value} - ${addressNeighborhood.value}, ${addressCity.value} - ${addressState.value}` + (addressComplement.value ? ` (${addressComplement.value})` : '');

  // Auth Handling
  if (!authStore.isAuthenticated) {
    $q.notify({ message: 'Conectando...', color: 'secondary', icon: 'cloud_sync', timeout: 1000 });
    loading.value = true;
    try {
      const authResult = await authStore.loginAnonymous();
      if (!authResult.success) {
        $q.notify({ message: 'Erro de conexão', color: 'negative' });
        loading.value = false;
        return;
      }
      // Wait for auth prop to propagate
      await new Promise(r => setTimeout(r, 500));
    } catch (e) {
      loading.value = false;
      return;
    }
  }

  if (!authStore.userId) {
      $q.notify({ message: 'Erro de autenticação.', color: 'negative' });
      loading.value = false;
      return;
  }

  loading.value = true;

  try {
    // Online payment - create Mercado Pago preference WITHOUT creating order
    // Order will be created by webhook after payment confirmation
    try {
        const createPreferenceFn = httpsCallable(functions, 'createPreference');

        // Send ONLY product/addon IDs - backend will validate and fetch real data
        // Don't send names/prices from frontend for security
        const items = cart.value.map(item => ({
          productId: item.product.id,
          quantity: item.quantity,
          addonIds: item.selectedAddons ? item.selectedAddons.map(addon => ({
            id: addon.id,
            quantity: addon.quantity
          })) : []
        }));

        // Create a PENDING order in Firestore first
        // Store ONLY product/addon IDs - backend will validate and fetch real data
        const pendingOrder = {
           userId: authStore.userId,
           customerName: customerName.value,
           customerPhone: customerPhone.value,
           customerAddress: formattedAddress,
           customerCep: addressCep.value || '',
           customerStreet: addressStreet.value || '',
           customerNumber: addressNumber.value || '',
           customerNeighborhood: addressNeighborhood.value || '',
           customerCity: addressCity.value || '',
           customerState: addressState.value || '',
           customerComplement: addressComplement.value || '',
           // Store ONLY IDs - backend will validate and fetch real names/prices from database
           items: cart.value.map(item => ({
             id: item.product.id, // Only ID
             quantity: item.quantity,
             observation: item.observation || '',
             selectedAccompaniments: item.selectedAccompaniments ? item.selectedAccompaniments.map(acc => ({
               id: acc.id,
               quantity: acc.quantity
             })) : [],
             selectedAddons: item.selectedAddons ? item.selectedAddons.map(addon => ({
               id: addon.id, // Only ID
               quantity: addon.quantity
             })) : []
           })),
           total: finalTotal.value, // Incluir taxa de entrega (will be validated by backend)
           deliveryFee: deliveryFee.value, // Will be validated by backend
           distance: distance.value,
           createdAt: serverTimestamp(),
           status: 'draft' // Internal status
        };

        const pendingOrderRef = await addDoc(collection(db, 'pending_orders'), pendingOrder);
        const pendingOrderId = pendingOrderRef.id;

        const preferenceData = {
          items, // Only IDs - backend will validate and fetch real data
          pendingOrderId, // Pass ONLY the ID
          deliveryFee: deliveryFee.value, // Will be validated by backend
          payer: {
            name: customerName.value,
            email: customerEmail.value || `${customerName.value.replace(/\s+/g, '').toLowerCase()}@cliente.com`,
            phone: customerPhone.value.replace(/\D/g, '')
          }
        };

        const preferenceResult: any = await createPreferenceFn(preferenceData);

        if (preferenceResult.data && preferenceResult.data.init_point) {
          loading.value = false;
          sessionStorage.setItem('pendingPaymentReturn', String(Date.now()));
          // Redirect to Mercado Pago Checkout Pro (cart is cleared only after payment success on OrdersPage)
          window.location.href = preferenceResult.data.init_point;
        } else {
          throw new Error('Failed to create payment preference');
        }
    } catch (error: any) {
      loading.value = false;
      console.error('Error creating preference:', error);
      $q.notify({
        message: 'Erro ao criar pagamento. Tente novamente.',
        color: 'negative'
      });
    }
  } catch (error: any) {
    loading.value = false;
    console.error(error);
    $q.notify({ message: 'Erro inesperado.', color: 'negative' });
  }
};

const scrollToBottom = () => {
  window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
};

</script>

<style scoped lang="scss">
.gold-border {
  border: 1px solid #d4af37 !important;
  border-radius: 12px;
}
.cart-page {
  min-height: 100vh;
  background-color: transparent;
}

/* Fix for potential SVG conflicts in Payment Brick */
#paymentBrick_container :deep(svg) {
    max-width: 100% !important;
    max-height: 100% !important;
    width: auto !important;
    height: auto !important;
    min-width: 16px !important;
    min-height: 16px !important;
}
#paymentBrick_container :deep(svg[width=""]),
#paymentBrick_container :deep(svg[height=""]) {
    width: 24px !important;
    height: 24px !important;
}
#paymentBrick_container :deep(img) {
    max-width: none !important;
    max-height: none !important;
    display: inline-block !important;
    border-radius: 0 !important;
}
/* ... existing styles ... */
.cart-card {
    border-radius: 20px;
    background: #3a1e34 !important;
}

.cart-header-bg {
    background-color: #3a1e34 !important;
}

.decoration-lines {
    display: flex;
    align-items: center;
    justify-content: center;
    &::before, &::after {
        content: ""; height: 1px; width: 40px; background: #f1c207; margin: 0 10px; opacity: 0.6;
    }
}

.glass-control {
    background: rgba(255, 255, 255, 0.1);
    border-radius: 50px;
    border: 1px solid rgba(255, 255, 255, 0.1);
    padding: 2px;
}

.glass-inner {
    background: rgba(58, 30, 52, 0.95) !important;
    border: 1px solid rgba(255, 193, 7, 0.3) !important;
    transition: all 0.3s ease;

    &:hover {
        border-color: rgba(255, 193, 7, 0.6) !important;
        box-shadow: 0 4px 15px rgba(255, 193, 7, 0.2);
    }
}

.bg-item-glass {
    background: rgba(0, 0, 0, 0.2);
}

.rounded-borders {
    border-radius: 12px;
}

.text-white-70 { color: rgba(255, 255, 255, 0.7); }
.opacity-20 { opacity: 0.2; }
.opacity-50 { opacity: 0.5; }
.opacity-80 { opacity: 0.8; }

.leading-tight { line-height: 1.1; }

.cart-footer {
    border-top: 1px solid rgba(241, 194, 7, 0.3);
}

.glass-purple-solid {
    background: #2c1137; /* Fallback */
    background: rgba(44, 17, 55, 0.98);
    backdrop-filter: blur(10px);
}

// Mobile optimization for sticky footer safe area
@media (max-width: 599px) {
    .cart-page {
        padding-bottom: 90px;
    }

    .cart-mobile-footer {
        border-top-left-radius: 20px;
        border-top-right-radius: 20px;
        border-top: 1px solid rgba(255, 193, 7, 0.3);
        padding-bottom: env(safe-area-inset-bottom);
    }

    // Ajusta o card de pagamento em mobile
    .glass-card.q-pa-md {
        padding: 12px !important;
    }

    // Ajusta o espaçamento entre os botões de pagamento em mobile
    .payment-buttons-container.row.q-col-gutter-md {
        margin-left: -4px !important;
        margin-right: -4px !important;

        > div {
            padding-left: 4px !important;
            padding-right: 4px !important;
        }
    }

    // Ajusta APENAS os botões de pagamento em mobile para evitar que o texto saia
    .payment-method-btn.q-btn.btn-gold,
    .payment-method-btn.q-btn.glass-btn {
        padding: 6px 2px !important;
        overflow: hidden !important;
        min-height: 120px !important;
        position: relative !important;

        // Garante que o fundo cubra toda a área do botão
        &::before {
            content: '' !important;
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            right: 0 !important;
            bottom: 0 !important;
            background: inherit !important;
            border-radius: inherit !important;
            z-index: 0 !important;
        }

        .q-btn__content {
            width: 100% !important;
            padding: 0 !important;
            overflow: hidden !important;
            display: flex !important;
            justify-content: center !important;
            align-items: center !important;
            position: relative !important;
            z-index: 1 !important;
        }

        .column {
            width: 100% !important;
            max-width: 100% !important;
            overflow: hidden !important;
            padding: 0 4px !important;
            box-sizing: border-box !important;
        }

        .text-caption {
            font-size: 0.55rem !important;
            line-height: 1.1 !important;
            white-space: normal !important;
            word-wrap: break-word !important;
            overflow-wrap: break-word !important;
            max-width: 100% !important;
            padding: 0 2px !important;
            text-align: center !important;
            margin-top: 2px !important;
        }
    }

    // Estilo específico para botão de pagamento selecionado (btn-gold) em mobile
    .payment-method-btn.q-btn.btn-gold {
        background: #f1c207 !important;
        color: #000000 !important;

        &::before {
            background: #f1c207 !important;
        }
    }
}

// Input styles override helper
:deep(.input-premium .q-field__control) {
    background: #321735 !important;
}

// Override focused input border to gold instead of red
:deep(.q-field--outlined.q-field--focused .q-field__control:after) {
    border-color: #f1c207 !important;
}

:deep(.q-field--outlined.q-field--focused .q-field__control:before) {
    border-color: #f1c207 !important;
}

/* Fix Chrome Autofill Background */
:deep(input:-webkit-autofill),
:deep(input:-webkit-autofill:hover),
:deep(input:-webkit-autofill:focus),
:deep(input:-webkit-autofill:active) {
    /* Fundo roxo escuro e texto branco quando autofill estiver ativo */
    -webkit-box-shadow: 0 0 0 1000px #321735 inset !important;
    -webkit-text-fill-color: #ffffff !important;
    caret-color: #ffffff !important;
    transition: background-color 5000s ease-in-out 0s;
}

/* Payment Brick Customization */

/* 1. Hide Email Input and Layout Containers for it */
#paymentBrick_container :deep(form) > div > div > div:has(input[type="email"]) {
    display: none !important;
}

/* 2. Hide Specific Disclaimers (Targeting by content/context if possible, but generic 'p' was too aggressive) */
/* Trying to target the help text below inputs specifically */
#paymentBrick_container :deep(.helper-text),
#paymentBrick_container :deep(.svelte-1t5w15o), /* Common MP classes, might change */
#paymentBrick_container :deep(p[class*="disclaimer"]),
#paymentBrick_container :deep(div[class*="disclaimer"]) {
    display: none !important;
}
/* Hide the specific "O Pix tem limite..." text which usually appears in a specific container */
#paymentBrick_container :deep(div.svelte-1dbjm52) { /* Risky specific class */
    display: none !important;
}

/* 4. Hide the Internal Submit Button safely */
#paymentBrick_container :deep(button[type="submit"]) {
     opacity: 0 !important;
     position: absolute !important;
     width: 1px !important;
     height: 1px !important;
     pointer-events: none !important;
     overflow: hidden !important;
}
/* Also hide the 'chevron' icon that indicates expansion if possible */
#paymentBrick_container :deep(.chevron),
#paymentBrick_container :deep([data-testid="chevron-icon"]) {
    display: none !important;
}

#paymentBrick_container :deep(button[type="submit"]),
#paymentBrick_container :deep(button.svelte-1mc8a4s) {
    display: none !important;
    visibility: hidden !important;
    height: 0 !important;
    width: 0 !important;
    padding: 0 !important;
    margin: 0 !important;
    overflow: hidden !important;
}

/* 5. General SVG Tweaks */
#paymentBrick_container :deep(svg) {
    max-width: 32px !important;
    max-height: 32px !important;
}

</style>


<style>
/* Unscoped global overrides for Mercado Pago Brick structure */
/* Hide "Meios de pagamento" and section headers */
#paymentBrick_container .svelte-header-text,
#paymentBrick_container h3,
#paymentBrick_container h2,
#paymentBrick_container .header-container,
#paymentBrick_container [class*="header"],
#paymentBrick_container [class*="Header"] {
    display: none !important;
}

/* Hide the payment method list entirely if we are forcing one */
#paymentBrick_container .payment-method-list,
#paymentBrick_container ul[class*="list"],
#paymentBrick_container .svelte-1b635l {
    display: none !important;
}
</style>
