<template>
  <q-page class="cart-page">
    <div class="page-header">
      <h1 class="text-h3 text-weight-bold text-white">Carrinho</h1>
    </div>

    <div class="container q-pa-md">
      <div v-if="cart.length === 0" class="empty-cart">
        <q-icon name="shopping_cart" size="120px" color="grey-5" />
        <h3 class="text-h5 text-grey-7 q-mt-md">Seu carrinho está vazio</h3>
        <q-btn
          color="primary"
          label="Ver Cardápio"
          icon="restaurant_menu"
          @click="$router.push('/')"
          class="q-mt-md"
          size="lg"
        />
      </div>

      <div v-else class="row q-col-gutter-lg">
        <!-- Cart Items -->
        <div class="col-12 col-md-7">
          <q-card class="cart-items-card">
            <q-card-section>
              <h2 class="text-h5 text-weight-bold">Itens do Pedido</h2>
            </q-card-section>

            <q-separator />

            <q-list>
              <q-item v-for="(item, index) in cart" :key="index">
                <q-item-section avatar>
                  <q-avatar rounded size="80px">
                    <img :src="item.product.image" :alt="item.product.name" />
                  </q-avatar>
                </q-item-section>

                <q-item-section>
                  <q-item-label class="text-weight-bold">{{ item.product.name }}</q-item-label>
                  <div v-if="item.selectedAddons?.length > 0" class="text-caption text-grey">
                    <div v-for="addon in item.selectedAddons" :key="addon.id">
                        + {{ addon.quantity }}x {{ addon.name }}
                    </div>
                  </div>
                  <q-item-label caption>R$ {{ (item.product.price + (item.selectedAddons || []).reduce((a,b)=>a+(b.price * b.quantity),0)).toFixed(2) }}</q-item-label>
                </q-item-section>

                <q-item-section side>
                  <div class="row items-center q-gutter-sm">
                    <q-btn
                      round
                      dense
                      flat
                      icon="remove"
                      @click="updateQuantity(index, item.quantity - 1)"
                    />
                    <span class="text-h6">{{ item.quantity }}</span>
                    <q-btn
                      round
                      dense
                      flat
                      icon="add"
                      @click="updateQuantity(index, item.quantity + 1)"
                    />
                    <q-btn
                      round
                      dense
                      flat
                      icon="delete"
                      color="negative"
                      @click="removeItem(index)"
                    />
                  </div>
                </q-item-section>
              </q-item>
            </q-list>
          </q-card>
        </div>

        <!-- Order Form -->
        <div class="col-12 col-md-5">
          <q-card class="order-form-card">
            <q-card-section>
              <h2 class="text-h5 text-weight-bold q-mb-md">Dados para Entrega</h2>

              <q-form @submit="submitOrder" class="q-gutter-md">
                <div class="row q-col-gutter-sm">
                  <div class="col-12">
                    <q-input
                      v-model="customerName"
                      label="Nome Completo"
                      outlined
                      :rules="[val => !!val || 'Nome é obrigatório']"
                    >
                      <template v-slot:prepend>
                        <q-icon name="person" />
                      </template>
                    </q-input>
                  </div>
                </div>

                <div class="row q-col-gutter-sm">
                  <div class="col-12">
                    <q-input
                      v-model="customerPhone"
                      label="Telefone"
                      outlined
                      mask="(##) #####-####"
                      :rules="[val => !!val || 'Telefone é obrigatório']"
                    >
                      <template v-slot:prepend>
                        <q-icon name="phone" />
                      </template>
                    </q-input>
                  </div>
                </div>

                <div class="row q-col-gutter-sm">
                  <div class="col-12 col-md-5">
                    <q-input
                      v-model="addressCep"
                      label="CEP"
                      outlined
                      mask="#####-###"
                      unmasked-value
                      :rules="[val => !!val || 'CEP obrigatório', val => val.length === 8 || 'CEP inválido']"
                    >
                      <template v-slot:append>
                        <q-btn flat round icon="search" @click="fetchAddress" :loading="searchingCep" />
                      </template>
                    </q-input>
                  </div>
                  <div class="col-12 col-md-7">
                     <q-input
                      v-model="addressCity"
                      label="Cidade"
                      outlined
                      :rules="[val => !!val || 'Cidade é obrigatória']"
                    />
                  </div>
                </div>

                <div class="row q-col-gutter-sm">
                   <div class="col-12 col-md-9">
                    <q-input
                      v-model="addressStreet"
                      label="Rua / Avenida"
                      outlined
                      :rules="[val => !!val || 'Rua é obrigatória']"
                    />
                  </div>
                  <div class="col-12 col-md-3">
                    <q-input
                      v-model="addressNumber"
                      label="Nº"
                      outlined
                      :rules="[val => !!val || 'Obrigatório']"
                    />
                  </div>
                </div>

                <div class="row q-col-gutter-sm">
                  <div class="col-12 col-md-6">
                    <q-input
                      v-model="addressNeighborhood"
                      label="Bairro"
                      outlined
                      :rules="[val => !!val || 'Bairro é obrigatório']"
                    />
                  </div>
                   <div class="col-12 col-md-6">
                    <q-input
                      v-model="addressComplement"
                      label="Complemento (Opcional)"
                      outlined
                    />
                  </div>
                </div>

                <div class="hidden">
                    <q-input v-model="addressState" />
                </div>

                <q-separator />

                <div class="total-section">
                  <div class="row items-center justify-between q-mb-md">
                    <span class="text-h6">Total</span>
                    <span class="text-h5 text-primary text-weight-bold">
                      R$ {{ cartTotal.toFixed(2) }}
                    </span>
                  </div>

                  <div v-if="!settingsStore.storeOpen" class="q-mb-md bg-negative text-white q-pa-sm rounded-borders text-center">
                    <q-icon name="lock" /> Loja Fechada - Não é possível finalizar
                  </div>

                  <q-btn
                    type="submit"
                    color="primary"
                    label="Finalizar Pedido"
                    icon="check_circle"
                    size="lg"
                    class="full-width"
                    :loading="loading"
                    :disable="!settingsStore.storeOpen"
                  />
                </div>
              </q-form>
            </q-card-section>
          </q-card>
        </div>
      </div>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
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

const updateQuantity = (index: number, quantity: number) => {
  productsStore.updateQuantity(index, quantity);
};

const removeItem = (index: number) => {
  productsStore.removeFromCart(index);
  $q.notify({
    message: 'Item removido do carrinho',
    color: 'info',
    icon: 'info',
    position: 'top'
  });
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
       // Focus on Number field properly if possible, or just notify
       $q.notify({ message: 'Endereço encontrado!', color: 'positive', position: 'top' });
    }
  } catch (error) {
    $q.notify({ message: 'Erro ao buscar CEP', color: 'negative' });
  } finally {
    searchingCep.value = false;
  }
};

const submitOrder = async () => {
  if (!customerName.value || !customerPhone.value || !addressStreet.value || !addressNumber.value || !addressNeighborhood.value) {
      $q.notify({ message: 'Preencha todos os campos obrigatórios', color: 'warning' });
      return;
  }
  
  console.log('Iniciando submitOrder');
  
  const formattedAddress = `${addressStreet.value}, ${addressNumber.value} - ${addressNeighborhood.value}, ${addressCity.value} - ${addressState.value}` + (addressComplement.value ? ` (${addressComplement.value})` : '');

  
  // Verificar se o usuário está autenticado
  if (!authStore.isAuthenticated) {
    console.log('Usuário não autenticado. Tentando login anônimo...');
    $q.notify({
      message: 'Aguarde, conectando...',
      color: 'warning',
      icon: 'hourglass_empty',
      position: 'top',
      timeout: 1000
    });
    
    // Tentar fazer login anônimo
    loading.value = true;
    try {
      const authResult = await authStore.loginAnonymous();
      console.log('Resultado login anônimo:', authResult);
      
      if (!authResult.success) {
        $q.notify({
          message: 'Erro ao conectar: ' + (authResult.error || 'Desconhecido'),
          color: 'negative',
          icon: 'error'
        });
        loading.value = false;
        return;
      }
      
      // Aguardar um pouco para garantir que o userId está disponível
      await new Promise(resolve => setTimeout(resolve, 500));
    } catch (e) {
      console.error('Exceção no login anônimo:', e);
      loading.value = false;
      return;
    }
  }

  console.log('UserId:', authStore.userId);
  if (!authStore.userId) {
    console.error('UserId não encontrado após tentativa de login');
    $q.notify({
      message: 'Erro ao identificar usuário. Tente recarregar a página.',
      color: 'negative',
      icon: 'error'
    });
    loading.value = false;
    return;
  }

  loading.value = true;

  try {
    console.log('Enviando pedido para store...');
    const result = await ordersStore.createOrder(
      authStore.userId,
      customerName.value,
      customerPhone.value,
      formattedAddress,
      JSON.parse(JSON.stringify(cart.value)) // Clone to avoid Proxy issues
    );
    console.log('Resultado createOrder:', result);

    loading.value = false;

    if (result.success && result.orderId) {
      console.log('Pedido criado com sucesso ID:', result.orderId);
      $q.notify({
        message: 'Pedido realizado com sucesso!',
        color: 'positive',
        icon: 'check_circle',
        position: 'top'
      });

      productsStore.clearCart();
      router.push(`/pedido/${result.orderId}`);
    } else {
      console.error('Falha ao criar pedido:', result.error);
      $q.notify({
        message: result.error || 'Erro ao criar pedido.',
        color: 'negative',
        icon: 'error'
      });
    }
  } catch (error: any) {
    loading.value = false;
    console.error('Erro crítico no submitOrder:', error);
    $q.notify({
      message: 'Erro inesperado: ' + (error.message || error),
      color: 'negative',
      icon: 'error'
    });
  }
};

// Garantir que o usuário está autenticado quando a página carrega
onMounted(async () => {
  settingsStore.startSettingsListener();
  if (!authStore.isAuthenticated && !authStore.isAdmin) {
    await authStore.loginAnonymous();
  }
});

onUnmounted(() => {
    settingsStore.stopSettingsListener();
});
</script>

<style scoped lang="scss">
.cart-page {
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  min-height: 100vh;
}

.page-header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 40px 24px;
  text-align: center;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.container {
  max-width: 1200px;
  margin: 0 auto;
}

.empty-cart {
  text-align: center;
  padding: 80px 20px;
}

.cart-items-card,
.order-form-card {
  border-radius: 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.total-section {
  padding-top: 16px;
}
</style>
