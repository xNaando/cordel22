<template>
  <q-page class="cart-page q-pb-xl"> <!-- Padding bottom for safe area / sticky footer -->

    <!-- Page Header -->
    <div class="row justify-center q-mb-md">
      <div class="col-12 col-md-8 col-lg-6 text-center">
        <div class="glass-purple q-py-md q-px-xl shadow-10" style="border-radius: 0 0 30px 30px; border-top: none;">
            <h1 class="text-h4 text-weight-bolder text-white text-shadow q-mb-xs q-mt-none">Meu Carrinho</h1>
            <p class="text-subtitle1 text-gold text-shadow opacity-80 decoration-lines">Finalize seu pedido</p>
        </div>
      </div>
    </div>

    <div class="container q-px-md">

      <!-- Empty State -->
      <transition appear enter-active-class="animated fadeIn">
        <div v-if="cart.length === 0" class="column items-center justify-center q-py-xl empty-state-container">
            <div class="glass-purple q-pa-xl text-center shadow-10" style="border-radius: 30px; max-width: 500px">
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
          <q-card class="glass-purple shadow-10 cart-card">
            <q-card-section>
                <div class="row items-center q-mb-sm justify-between full-width">
                  <div class="row items-center">
                    <q-icon name="list_alt" color="gold" size="sm" class="q-mr-sm" />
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
                    style="border: 1px solid rgba(241, 194, 7, 0.2);"
                  >
                    <template v-slot:right>
                        <div class="row items-center">
                            <q-icon name="delete" /> Remover
                        </div>
                    </template>

                    <div class="row items-start q-pa-md glass-purple rounded-borders relative-position">
                         <!-- Image -->
                        <q-avatar rounded size="80px" class="q-mr-md shadow-3 border-gold-sm">
                            <q-img :src="item.product.image" :ratio="1" />
                        </q-avatar>

                        <div class="col column justify-between full-height" style="min-height: 80px">
                            <!-- Header -->
                             <div class="row justify-between items-start">
                                <span class="text-subtitle1 text-weight-bold text-gold ellipsis-2-lines leading-tight col-11 text-shadow">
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

                             <!-- Addons -->
                             <div v-if="item.selectedAddons?.length > 0" class="text-caption text-white-70 q-my-sm">
                                <div v-for="addon in item.selectedAddons" :key="addon.id" class="row items-center">
                                    <q-icon name="add_circle" size="12px" color="gold" class="q-mr-xs" />
                                    {{ addon.quantity }}x {{ addon.name }}
                                </div>
                             </div>

                             <!-- Footer: Price & Quantity -->
                             <div class="row justify-between items-end q-mt-md">
                                <span class="text-h6 text-gold text-weight-bolder text-shadow">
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
                                        color="gold"
                                        @click="updateQuantity(index, item.quantity + 1)"
                                    />
                                </div>
                             </div>
                        </div>
                    </div>
                  </q-slide-item>
              </div>

              <q-separator color="white" dark class="opacity-20 q-my-md" />
              <div class="row justify-end items-baseline">
                 <span class="text-h4 text-gold q-mr-md text-weight-bold text-shadow">Total:</span>
                 <span class="text-h4 text-gold text-weight-bolder text-shadow">{{ formatCurrency(cartTotal) }}</span>
              </div>
            </q-card-section>
          </q-card>
        </div>

        <!-- Order Form Column -->
        <div class="col-12 col-md-5">
          <q-card class="glass-purple shadow-10 cart-card">
            <q-card-section>
              <div class="row items-center q-mb-sm">
                 <q-icon name="local_shipping" color="gold" size="sm" class="q-mr-sm" />
                 <h2 class="text-h6 text-weight-bold text-white q-my-none">Entrega</h2>
              </div>
              <q-separator color="white" dark class="opacity-20 q-mb-md" />

              <q-form @submit="submitOrder" class="q-gutter-md">
                 <!-- Customer Info -->
                <div class="row q-col-gutter-sm">
                  <div class="col-12">
                    <q-input v-model="customerName" label="Nome Completo" outlined dark color="gold" class="input-premium" :rules="[val => !!val || 'Obrigatório']">
                      <template v-slot:prepend><q-icon name="person" color="gold" /></template>
                    </q-input>
                  </div>
                  <div class="col-12">
                    <q-input v-model="customerPhone" label="Telefone / WhatsApp" outlined dark color="gold" class="input-premium" mask="(##) #####-####" :rules="[val => !!val || 'Obrigatório']">
                      <template v-slot:prepend><q-icon name="phone" color="gold" /></template>
                    </q-input>
                  </div>
                </div>

                <!-- Address -->
                <div class="row q-col-gutter-sm">
                   <div class="col-7">
                        <q-input
                            v-model="addressCep"
                            label="CEP"
                            outlined dark color="gold"
                            class="input-premium"
                            mask="#####-###" unmasked-value
                            :rules="[val => !val || val.length === 8 || 'Inválido']"
                        >
                             <template v-slot:append>
                                <q-btn round dense flat icon="search" color="gold" @click="fetchAddress" :loading="searchingCep" />
                             </template>
                        </q-input>
                   </div>
                   <div class="col-5">
                       <q-input v-model="addressNumber" label="Número" outlined dark color="gold" class="input-premium" :rules="[val => !!val || 'Obrigatório']" />
                   </div>
                </div>

                <div class="row q-col-gutter-sm">
                    <div class="col-12">
                         <q-input v-model="addressStreet" label="Rua" outlined dark color="gold" class="input-premium" :rules="[val => !!val || 'Obrigatório']" />
                    </div>
                    <div class="col-12">
                        <q-input v-model="addressNeighborhood" label="Bairro" outlined dark color="gold" class="input-premium" :rules="[val => !!val || 'Obrigatório']" />
                    </div>
                    <div class="col-12">
                        <q-input v-model="addressComplement" label="Complemento / Ponto de Ref." outlined dark color="gold" class="input-premium" />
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
                    :disable="!settingsStore.storeOpen"
                    type="submit"
                  />
                </div>
              </q-form>
            </q-card-section>
          </q-card>
        </div>
      </div>



      <!-- Spacer for footer -->
      <div class="q-pa-xl"></div>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import { useProductsStore } from 'src/stores/productsStore';
import { useOrdersStore } from 'src/stores/ordersStore';
import { useAuthStore } from 'src/stores/authStore';
import { useSettingsStore } from 'src/stores/settingsStore';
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

// Address Fields
const addressCep = ref('');
const addressStreet = ref('');
const addressNumber = ref('');
const addressNeighborhood = ref('');
const addressCity = ref('');
const addressState = ref('');
const addressComplement = ref('');

const loading = ref(false);
const searchingCep = ref(false);

// Persistence Logic
const STORAGE_KEY = 'cart_user_data';

const loadPersistedData = () => {
  const data = localStorage.getItem(STORAGE_KEY);
  if (data) {
    try {
      const parsed = JSON.parse(data);
      customerName.value = parsed.customerName || '';
      customerPhone.value = parsed.customerPhone || '';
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
  [customerName, customerPhone, addressCep, addressStreet, addressNumber, addressNeighborhood, addressCity, addressState, addressComplement],
  () => {
    const data = {
      customerName: customerName.value,
      customerPhone: customerPhone.value,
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

const removeItem = (index: number) => {
  productsStore.removeFromCart(index);
  $q.notify({
    message: 'Item removido',
    color: 'dark',
    icon: 'delete',
    position: 'top',
    timeout: 1000,
    classes: 'glass-positive' // Reusing style name for consistency
  });
};

// Handle slide remove action
const onSlideRemove = ({ reset }, index: number) => {
    $q.dialog({
        title: 'Remover Item',
        message: 'Deseja remover este item do carrinho?',
        class: 'glass-purple border-gold',
        dark: true,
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
       addressState.value = data.uf;
    }
  } catch (error) {
    $q.notify({ message: 'Erro ao buscar CEP', color: 'negative' });
  } finally {
    searchingCep.value = false;
  }
};

const submitOrder = async () => {
    // Basic validation
  if (!customerName.value || !customerPhone.value || !addressStreet.value || !addressNumber.value || !addressNeighborhood.value) {
      $q.notify({ message: 'Preencha todos os campos obrigatórios', color: 'warning', icon: 'warning' });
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
    const result = await ordersStore.createOrder(
      authStore.userId,
      customerName.value,
      customerPhone.value,
      formattedAddress,
      JSON.parse(JSON.stringify(cart.value))
    );

    loading.value = false;

    if (result.success && result.orderId) {
      $q.notify({
        message: 'Pedido realizado!',
        color: 'positive',
        icon: 'check_circle',
        position: 'top',
        classes: 'glass-positive'
      });
      productsStore.clearCart();
      router.push({ path: '/pedidos', query: { selected: result.orderId } });
    } else {
      $q.notify({ message: result.error || 'Erro ao criar pedido.', color: 'negative' });
    }
  } catch (error: any) {
    loading.value = false;
    $q.notify({ message: 'Erro inesperado.', color: 'negative' });
  }
};

onMounted(() => {
  settingsStore.startSettingsListener();
  loadPersistedData();
  // Auto-login if needed
  if (!authStore.isAuthenticated && !authStore.isAdmin) {
    authStore.loginAnonymous();
  }
});

onUnmounted(() => {
    settingsStore.stopSettingsListener();
});
</script>

<style scoped lang="scss">
.cart-page {
  min-height: 100vh;
}

.cart-card {
    border-radius: 20px;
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
}

// Input styles override helper
:deep(.input-premium .q-field__control) {
    background: rgba(0, 0, 0, 0.2) !important;
}

/* Fix Chrome Autofill Background */
:deep(input:-webkit-autofill),
:deep(input:-webkit-autofill:hover),
:deep(input:-webkit-autofill:focus),
:deep(input:-webkit-autofill:active) {
    /* Match the glass-purple theme color, but solid */
    -webkit-box-shadow: 0 0 0 1000px #2C1137 inset !important;
    -webkit-text-fill-color: #f1c207 !important;
    caret-color: #f1c207 !important;
    transition: background-color 5000s ease-in-out 0s;
}
</style>
