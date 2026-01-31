<template>
  <q-page class="q-pa-md orders-page">
    <div class="page-header">
      <h1 class="text-h3 text-weight-bold text-white text-shadow">Meus Pedidos</h1>
    </div>

    <div class="container q-mt-md">
      <div v-if="loading" class="text-center q-pa-xl">
        <q-spinner color="primary" size="80px" />
        <p class="text-h6 q-mt-md text-white">Carregando seus pedidos...</p>
      </div>

      <div v-else-if="userOrders.length === 0" class="text-center q-pa-xl glass-purple shadow-10" style="border-radius: 20px;">
        <q-icon name="receipt_long" size="100px" color="white" style="opacity: 0.5" />
        <h3 class="text-h5 text-white q-mt-md">Você ainda não fez nenhum pedido</h3>
        <q-btn
          class="btn-gold q-mt-md"
          label="Ir para o Cardápio"
          @click="$router.push('/')"
          rounded
        />
      </div>

      <div v-else class="row q-col-gutter-md">
        <div v-for="order in userOrders" :key="order.id" class="col-12 col-md-6" :id="`order-${order.id}`">
          <q-card 
            class="glass-purple shadow-10 order-card" 
            :class="{ 'highlighted-order': order.id === highlightedId }"
            @click="viewOrder(order.id)"
          >
            <q-card-section>
              <div class="row justify-between items-center">
                <div>
                  <div class="text-h6 text-weight-bold text-white">Pedido #{{ order.id.slice(-6).toUpperCase() }}</div>
                  <div class="text-caption text-white-70">{{ formatDate(order.createdAt) }}</div>
                </div>
                <q-chip :color="getStatusColor(order.status)" text-color="white" label-color="white">
                  {{ getStatusLabel(order.status) }}
                </q-chip>
              </div>
            </q-card-section>

            <q-separator dark />

            <q-card-section>
              <div v-for="item in order.items" :key="item.productId" class="row justify-between text-white">
                <span>{{ item.quantity }}x {{ item.productName }}</span>
                <span>R$ {{ (item.price * item.quantity).toFixed(2) }}</span>
              </div>
            </q-card-section>

            <q-separator dark />

            <q-card-section>
              <div class="row justify-between items-center">
                <span class="text-weight-bold text-white">Total</span>
                <span class="text-h6 text-gold text-weight-bold">R$ {{ order.total.toFixed(2) }}</span>
              </div>
            </q-card-section>
            
            <q-inner-loading :showing="order.id === viewingId">
              <q-spinner-dots size="50px" color="gold" />
            </q-inner-loading>
          </q-card>
        </div>
      </div>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useOrdersStore, OrderStatus } from 'src/stores/ordersStore';
import { useAuthStore } from 'src/stores/authStore';
import { Timestamp } from 'firebase/firestore';

const router = useRouter();
const route = useRoute();
const ordersStore = useOrdersStore();
const authStore = useAuthStore();

const loading = ref(true);
const viewingId = ref<string | null>(null);
const highlightedId = ref<string | null>(null);

// Filtrar pedidos apenas do usuário logado
const userOrders = computed(() => {
  return ordersStore.orders.filter(order => order.userId === authStore.userId);
});

onMounted(async () => {
  loading.value = true;
  highlightedId.value = route.query.selected as string || null;

  // Iniciar listener de pedidos se necessário
  ordersStore.startOrdersListener();
  
  // Aguarda um pouco para os dados carregarem
  setTimeout(() => {
    loading.value = false;
    
    // Rolar para o pedido selecionado se existir
    if (highlightedId.value) {
      setTimeout(() => {
        const el = document.getElementById(`order-${highlightedId.value}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 100);
    }
  }, 1000);
});

const viewOrder = (orderId: string) => {
  viewingId.value = orderId;
  router.push(`/pedido/${orderId}`);
};

const formatDate = (timestamp: Timestamp): string => {
  if (!timestamp) return '';
  const date = timestamp.toDate();
  return date.toLocaleString('pt-BR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
};

const getStatusColor = (status: OrderStatus) => {
  const colors: Record<OrderStatus, string> = {
    pendente: 'orange',
    preparando: 'blue',
    saiu_para_entrega: 'purple',
    entregue: 'positive',
    cancelado: 'negative'
  };
  return colors[status] || 'grey';
};

const getStatusLabel = (status: OrderStatus) => {
  const labels: Record<OrderStatus, string> = {
    pendente: 'Pendente',
    preparando: 'Em Preparo',
    saiu_para_entrega: 'Em Entrega',
    entregue: 'Entregue',
    cancelado: 'Cancelado'
  };
  return labels[status] || status;
};
</script>

<style scoped lang="scss">
.orders-page {
  min-height: 100vh;
}

.page-header {
  background: linear-gradient(135deg, rgba(44, 17, 55, 0.95) 0%, rgba(118, 75, 162, 0.8) 100%);
  padding: 40px 24px;
  text-align: center;
  border-radius: 0 0 30px 30px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

.container {
  max-width: 1200px;
  margin: 0 auto;
}

.order-card {
  border-radius: 20px;
  cursor: pointer;
  transition: all 0.3s ease;
  border: 1px solid rgba(241, 194, 7, 0.1);

  &:hover {
    transform: translateY(-5px);
    border-color: rgba(241, 194, 7, 0.4);
    box-shadow: 0 8px 25px rgba(0, 0, 0, 0.3);
  }

  &.highlighted-order {
    border: 2px solid #f1c207;
    box-shadow: 0 0 20px rgba(241, 194, 7, 0.4);
    animation: pulse-gold 2s infinite;
  }
}

@keyframes pulse-gold {
  0% { box-shadow: 0 0 0 0 rgba(241, 194, 7, 0.5); }
  70% { box-shadow: 0 0 0 15px rgba(241, 194, 7, 0); }
  100% { box-shadow: 0 0 0 0 rgba(241, 194, 7, 0); }
}

.text-white-70 {
  opacity: 0.7;
}

.text-shadow {
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.5);
}
</style>
