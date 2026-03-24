<template>
  <q-page class="orders-page">
    <div class="row justify-center q-mb-md">
      <div class="col-12 col-md-8 col-lg-6 text-center">
        <div class="glass-purple q-py-md q-px-xl shadow-10" style="border-radius: 0 0 30px 30px; border-top: none;">
            <h1 class="text-h4 text-weight-bolder text-white text-shadow q-mb-xs q-mt-none">Meus Pedidos</h1>
            <p class="text-subtitle1 text-gold text-shadow opacity-80 decoration-lines">Histórico</p>
        </div>
      </div>
    </div>

    <div class="container q-pa-md">
      <!-- Loading State -->
      <div v-if="loading" class="column items-center justify-center q-py-xl">
        <q-spinner-orbit color="gold" size="80px" />
        <p class="text-h6 q-mt-md text-white blink-animation">Carregando seus pedidos...</p>
      </div>

      <!-- Empty State -->
      <transition
        appear
        enter-active-class="animated fadeIn"
        leave-active-class="animated fadeOut"
      >
        <div v-if="!loading && userOrders.length === 0" class="flex flex-center q-py-xl">
          <q-card class="glass-purple text-center q-pa-xl shadow-10" style="border-radius: 30px; max-width: 500px; width: 100%;">
            <q-icon name="receipt_long" size="100px" color="white" class="q-mb-md opacity-50" />
            <h3 class="text-h4 text-weight-bold text-white q-my-md">Sem pedidos ainda</h3>
            <p class="text-subtitle1 text-white-70 q-mb-lg">
              Experimente nossos deliciosos açaís e acompanhe tudo por aqui!
            </p>
            <q-btn
              class="btn-gold shadow-3 q-px-xl q-py-sm text-weight-bold letter-spacing-1"
              label="Ver Cardápio"
              icon="restaurant_menu"
              @click="$router.push('/')"
              rounded
              unelevated
              size="lg"
            />
          </q-card>
        </div>
      </transition>

      <!-- Orders List -->
      <transition-group
        appear
        enter-active-class="animated fadeInUp"
        leave-active-class="animated fadeOut"
        tag="div"
        class="row q-col-gutter-lg"
      >
        <div
          v-for="(order, index) in userOrders"
          :key="order.id"
          class="col-12 col-md-6 col-lg-4"
          :id="`order-${order.id}`"
          :style="{ animationDelay: `${index * 100}ms` }"
        >
          <q-card
            class="glass-purple order-card column full-height"
            :class="{ 'highlighted-order': order.id === highlightedId }"
            @click="viewOrder(order.id)"
          >
            <!-- Order Header -->
            <q-card-section class="q-pb-sm">
              <div class="row justify-between items-start no-wrap">
                <div class="column">
                  <div class="row items-center q-gutter-x-sm">
                    <q-icon name="receipt" color="gold" size="sm" />
                    <span class="text-h6 text-weight-bold text-white">#{{ order.id.slice(-6).toUpperCase() }}</span>
                  </div>
                  <div class="text-caption text-white-70 q-mt-xs flex items-center">
                    <q-icon name="event" size="xs" class="q-mr-xs" />
                    {{ formatDate(order.createdAt) }}
                  </div>
                </div>

                <q-badge
                    v-if="order.paymentStatus === 'approved' || order.paid === true"
                    color="positive"
                    class="q-py-xs q-px-sm text-weight-bold shadow-2 q-mr-sm"
                    rounded
                >
                    <q-icon name="verified" class="q-mr-xs" /> PAGO
                </q-badge>
                <q-badge
                    :color="getStatusColor(order.status)"
                    class="q-py-xs q-px-sm text-weight-bold shadow-2"
                    rounded
                >
                  {{ getStatusLabel(order.status) }}
                </q-badge>
              </div>
            </q-card-section>

            <q-separator color="white" dark inset class="opacity-20" />

            <!-- Order Items Preview (Limit to 3 items) -->
            <q-card-section class="q-py-sm col-grow">
              <div class="column q-gutter-y-sm">
                <div
                  v-for="item in order.items.slice(0, 3)"
                  :key="item.productId"
                  class="column item-row q-mb-xs"
                >
                  <div class="row items-center col overflow-hidden text-white">
                    <q-badge color="grey-9 text-gold" :label="item.quantity + 'x'" class="q-mr-sm text-weight-bold" />
                    <span class="text-ellipsis">{{ item.productName }}</span>
                  </div>

                  <!-- Accompaniments Preview -->
                  <div v-if="item.selectedAccompaniments && item.selectedAccompaniments.length > 0" class="q-pl-lg row wrap">
                     <span
                        v-for="(acc, idx) in item.selectedAccompaniments"
                        :key="acc.id"
                        class="text-caption text-purple-3 q-mr-sm"
                     >
                        <q-icon name="restaurant_menu" size="10px" /> {{ acc.quantity }}x {{ acc.name }}{{ idx < item.selectedAccompaniments.length - 1 ? ',' : '' }}
                     </span>
                  </div>

                  <!-- Addons Preview -->
                  <div v-if="item.selectedAddons && item.selectedAddons.length > 0" class="q-pl-lg row wrap">
                     <span
                        v-for="(addon, idx) in item.selectedAddons"
                        :key="addon.id"
                        class="text-caption text-white-70 q-mr-sm"
                     >
                        + {{ addon.quantity }}x {{ addon.name }}{{ idx < item.selectedAddons.length - 1 ? ',' : '' }}
                     </span>
                  </div>
                </div>

                <div v-if="order.items.length > 3" class="text-caption text-gold text-center q-mt-xs font-italic">
                  + {{ order.items.length - 3 }} outros itens...
                </div>
              </div>
            </q-card-section>

            <q-space />

            <q-separator color="white" dark inset class="opacity-20" />

            <!-- Order Footer -->
            <q-card-section class="bg-white-05">
              <div class="row justify-between items-center">
                <span class="text-subtitle2 text-white-70">Total do Pedido</span>
                <span class="text-h5 text-gold text-weight-bolder text-shadow">{{ formatCurrency(order.total) }}</span>
              </div>

              <q-btn
                flat
                class="full-width q-mt-sm text-gold hover-gold-bg border-gold-dash"
                label="Ver Detalhes"
                icon-right="arrow_forward"
                rounded
                dense
              />
            </q-card-section>

            <q-inner-loading :showing="order.id === viewingId" color="gold">
              <q-spinner-pie size="50px" color="gold" />
            </q-inner-loading>
          </q-card>
        </div>
      </transition-group>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useQuasar } from 'quasar';
import { useOrdersStore, OrderStatus } from 'src/stores/ordersStore';
import { useAuthStore } from 'src/stores/authStore';
import { useProductsStore } from 'src/stores/productsStore';
import { Timestamp } from 'firebase/firestore';

const router = useRouter();
const route = useRoute();
const $q = useQuasar();
const ordersStore = useOrdersStore();
const authStore = useAuthStore();
const productsStore = useProductsStore();

const loading = ref(true);
const viewingId = ref<string | null>(null);
const highlightedId = ref<string | null>(null);

// Filtrar pedidos apenas do usuário logado
const userOrders = computed(() => {
  return ordersStore.orders
    .filter(order => order.userId === authStore.userId)
    .sort((a, b) => b.createdAt.seconds - a.createdAt.seconds); // Sort by newest
});

// Observar mudanças na rota para atualizar o highlightedId
watch(() => route.query.selected, (newSelected) => {
  highlightedId.value = (newSelected as string) || null;
  // Rolar para o pedido selecionado se existir
  if (highlightedId.value) {
    setTimeout(() => {
      const el = document.getElementById(`order-${highlightedId.value}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 500);
  }
}, { immediate: true });

onMounted(async () => {
  loading.value = true;
  highlightedId.value = route.query.selected as string || null;

  // Pagamento online: limpar carrinho quando voltamos do MP (query params ou fallback por sessionStorage)
  const cameFromPayment =
    route.query.status === 'success' ||
    route.query.payment_id ||
    route.query.payment_status === 'approved';
  if (cameFromPayment) {
    productsStore.clearCart();
    sessionStorage.removeItem('pendingPaymentReturn');
    $q.notify({
      message: 'Pagamento aprovado! Seu pedido aparecerá abaixo.',
      color: 'positive',
      icon: 'check_circle',
      position: 'bottom'
    });
    router.replace({ path: '/pedidos' });
  }

  // Iniciar listener de pedidos se necessário
  ordersStore.startOrdersListener();

  // Aguarda os dados carregarem; fallback: se veio do MP sem query (link "Voltar") e há pedido pago recente, limpa carrinho
  setTimeout(() => {
    loading.value = false;
    const hadPendingReturn = sessionStorage.getItem('pendingPaymentReturn');
    if (hadPendingReturn && !cameFromPayment) {
      const twoMinutesAgo = Date.now() - 2 * 60 * 1000;
      const hasRecentPaidOrder = ordersStore.orders
        .filter((o) => o.userId === authStore.userId)
        .some(
          (o) =>
            (o.paid === true || o.paymentStatus === 'approved') &&
            o.createdAt &&
            typeof o.createdAt.toMillis === 'function' &&
            o.createdAt.toMillis() > twoMinutesAgo
        );
      if (hasRecentPaidOrder) {
        productsStore.clearCart();
        sessionStorage.removeItem('pendingPaymentReturn');
        $q.notify({
          message: 'Pagamento aprovado! Seu pedido aparecerá abaixo.',
          color: 'positive',
          icon: 'check_circle',
          position: 'bottom'
        });
      }
    }

    // Rolar para o pedido selecionado se existir
    if (highlightedId.value) {
      setTimeout(() => {
        const el = document.getElementById(`order-${highlightedId.value}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 500);
    }
  }, 1000);
});

const viewOrder = (orderId: string) => {
  viewingId.value = orderId;
  // Small delay to show spinner
  setTimeout(() => {
      router.push(`/pedido/${orderId}`);
  }, 400);
};

const formatDate = (timestamp: Timestamp): string => {
  if (!timestamp) return '';
  const date = timestamp.toDate();
  return date.toLocaleString('pt-BR', {
    day: '2-digit', month: 'short',
    hour: '2-digit', minute: '2-digit'
  });
};

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

const getStatusColor = (status: OrderStatus) => {
  const colors: Record<OrderStatus, string> = {
    pendente: 'warning',
    preparando: 'info',
    saiu_para_entrega: 'deep-purple-3',
    entregue: 'positive',
    cancelado: 'negative'
  };
  return colors[status] || 'grey';
};

const getStatusLabel = (status: OrderStatus) => {
  const labels: Record<OrderStatus, string> = {
    pendente: 'Pendente',
    preparando: 'Preparando',
    saiu_para_entrega: 'Em Rota',
    entregue: 'Entregue',
    cancelado: 'Cancelado'
  };
  return labels[status] || status;
};
</script>

<style scoped lang="scss">
.orders-page {
  min-height: 100vh;
  /* Background is handled by global body style, but we can add a subtle overlay if needed */
}

.container {
  max-width: 1200px;
  margin: 0 auto;
}

.decoration-lines {
    display: flex;
    align-items: center;
    justify-content: center;

    &::before, &::after {
        content: "";
        height: 1px;
        width: 40px;
        background: #f1c207;
        margin: 0 10px;
        opacity: 0.6;
    }
}

// Estilo específico para cards de pedidos - sobrescreve o estilo global glass-purple
.orders-page .order-card.glass-purple {
  border-radius: 20px;
  cursor: pointer;
  transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
  border: 1px solid rgba(241, 194, 7, 0.2) !important;
  background: rgba(44, 17, 55, 0.8) !important; // Roxo semi-transparente
  backdrop-filter: blur(8px);
  overflow: hidden;
  will-change: transform, box-shadow;

  &:hover {
    transform: translateY(-8px) scale(1.02);
    border-color: rgba(241, 194, 7, 0.6) !important;
    box-shadow: 0 15px 35px rgba(0, 0, 0, 0.4), 0 0 15px rgba(241, 194, 7, 0.2);

    .hover-gold-bg {
        background: rgba(241, 194, 7, 0.15);
    }
  }

  // O card selecionado fica com um roxo mais opaco e borda brilhante
  &.highlighted-order {
    background: rgba(44, 17, 55, 0.95) !important;
    border: 2px solid #f1c207 !important;
    box-shadow: 0 0 30px rgba(241, 194, 7, 0.5);
    animation: glow-pulse 2s infinite;

    // Garantir textos brancos/dourados no card destacado
    .text-white {
      color: rgba(255, 255, 255, 1) !important;
    }

    .text-white-70 {
      color: rgba(255, 255, 255, 0.9) !important;
    }

    .text-gold {
      color: #f1c207 !important;
      text-shadow: 0 0 8px rgba(241, 194, 7, 0.5);
    }

    // Ícones dourados mais brilhantes
    .q-icon {
      &[color="gold"] {
        color: #f1c207 !important;
        filter: drop-shadow(0 0 4px rgba(241, 194, 7, 0.6));
      }
    }

    // Separadores mais visíveis com dourado
    .q-separator {
      background: rgba(241, 194, 7, 0.4) !important;
    }

    // Footer com fundo levemente mais escuro que o normal do card
    .bg-white-05 {
      background: rgba(0, 0, 0, 0.2) !important;
    }

    // Badge de quantidade com fundo dourado
    .q-badge[color="grey-9"] {
      background: rgba(241, 194, 7, 0.2) !important;
      color: #f1c207 !important;
      border: 1px solid rgba(241, 194, 7, 0.4);
    }
  }
}

.bg-white-05 {
    background: rgba(255, 255, 255, 0.03);
}

.opacity-20 { opacity: 0.2; }
.opacity-50 { opacity: 0.5; }
.opacity-80 { opacity: 0.8; }

.text-white-70 {
  color: rgba(255, 255, 255, 0.7);
}

.text-shadow {
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.5);
}

.border-gold-dash {
    border: 1px dashed rgba(241, 194, 7, 0.3);
}

.text-ellipsis {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.blink-animation {
    animation: blink 2s infinite ease-in-out;
}

@keyframes blink {
    0%, 100% { opacity: 0.6; }
    50% { opacity: 1; }
}

@keyframes glow-pulse {
  0% { box-shadow: 0 0 5px rgba(241, 194, 7, 0.3); }
  50% { box-shadow: 0 0 25px rgba(241, 194, 7, 0.6); }
  100% { box-shadow: 0 0 5px rgba(241, 194, 7, 0.3); }
}

// Fade in up animation for list
.animated {
    animation-duration: 0.6s;
    animation-fill-mode: both;
}

.fadeInUp {
    animation-name: fadeInUp;
}

@keyframes fadeInUp {
    from {
        opacity: 0;
        transform: translate3d(0, 40px, 0);
    }
    to {
        opacity: 1;
        transform: translate3d(0, 0, 0);
    }
}
</style>
