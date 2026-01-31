<template>
  <q-page class="q-pa-md driver-dashboard">
    <div class="page-header">
      <h1 class="text-h3 text-weight-bold text-white">Acompanhar Pedido</h1>
    </div>

    <div class="container q-pa-md">
      <div v-if="loading" class="text-center q-pa-xl">
        <q-spinner color="primary" size="80px" />
        <p class="text-h6 q-mt-md">Carregando pedido...</p>
      </div>

      <div v-else-if="!currentOrder" class="text-center q-pa-xl">
        <q-icon name="error_outline" size="120px" color="grey-5" />
        <h3 class="text-h5 text-grey-7 q-mt-md">Pedido não encontrado</h3>
        <q-btn
          color="primary"
          label="Voltar ao Cardápio"
          @click="$router.push('/')"
          class="q-mt-md"
        />
      </div>

      <div v-else class="row q-col-gutter-lg">
        <!-- Order Details -->
        <div class="col-12 col-md-6">
          <q-card class="order-details-card">
            <q-card-section class="bg-primary text-white">
              <h2 class="text-h5 text-weight-bold">
                Pedido #{{ currentOrder.id.slice(-6).toUpperCase() }}
              </h2>
              <p class="q-mb-none">{{ formatDate(currentOrder.createdAt) }}</p>
            </q-card-section>

            <q-separator />

            <q-card-section>
              <h3 class="text-subtitle1 text-weight-bold q-mb-sm">Dados do Cliente</h3>
              <div class="q-mb-xs"><q-icon name="person" /> {{ currentOrder.customerName }}</div>
              <div class="q-mb-xs"><q-icon name="phone" /> {{ currentOrder.customerPhone }}</div>
              <div><q-icon name="location_on" /> {{ currentOrder.customerAddress }}</div>
            </q-card-section>

            <q-separator />

            <q-card-section>
              <h3 class="text-subtitle1 text-weight-bold q-mb-sm">Itens do Pedido</h3>
              <q-list dense>
                <q-item v-for="item in currentOrder.items" :key="item.productId">
                  <q-item-section>
                    <q-item-label>{{ item.quantity }}x {{ item.productName }}</q-item-label>
                  </q-item-section>
                  <q-item-section side>
                    <q-item-label>R$ {{ (item.price * item.quantity).toFixed(2) }}</q-item-label>
                  </q-item-section>
                </q-item>
              </q-list>
            </q-card-section>

            <q-separator />

            <q-card-section>
              <div class="row items-center justify-between">
                <span class="text-h6 text-weight-bold">Total</span>
                <span class="text-h5 text-primary text-weight-bold">
                  R$ {{ currentOrder.total.toFixed(2) }}
                </span>
              </div>
            </q-card-section>
          </q-card>
        </div>

        <!-- Order Status Timeline -->
        <div class="col-12 col-md-6">
          <q-card class="status-card">
            <q-card-section>
              <h2 class="text-h5 text-weight-bold q-mb-md">Status do Pedido</h2>
              <order-status-timeline 
                :status="currentOrder.status" 
                :updated-at="currentOrder.updatedAt"
              />
            </q-card-section>
          </q-card>

          <div class="q-mt-md text-center">
            <p class="text-body1 text-grey-7">
              <q-icon name="info" /> Esta página atualiza automaticamente
            </p>
          </div>
        </div>
      </div>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { useRoute } from 'vue-router';
import { useOrdersStore } from 'src/stores/ordersStore';
import { Timestamp } from 'firebase/firestore';
import OrderStatusTimeline from 'src/components/OrderStatusTimeline.vue';

const route = useRoute();
const ordersStore = useOrdersStore();

const loading = ref(true);
const currentOrder = computed(() => ordersStore.currentOrder);

const formatDate = (timestamp: Timestamp): string => {
  if (!timestamp) return '';
  const date = timestamp.toDate();
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

// Observar o estado de carregamento
watch(() => ordersStore.currentOrder, (newOrder) => {
  if (newOrder) {
    loading.value = false;
  }
});

onMounted(() => {
  const orderId = route.params.id as string;
  if (orderId) {
    loading.value = true;
    ordersStore.startCurrentOrderListener(orderId);
  }
});

onUnmounted(() => {
  ordersStore.stopCurrentOrderListener();
});
</script>

<style scoped lang="scss">
.driver-dashboard {
  min-height: 100vh;
}

.page-header {
  background: linear-gradient(135deg, #2c1137 0%, #3d1c4a 100%);
  padding: 40px 24px;
  text-align: center;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.container {
  max-width: 1200px;
  margin: 0 auto;
}

.order-details-card,
.status-card {
  border-radius: 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.order-card-mobile {
  border-radius: 16px;
  border-left: 6px solid #ccc;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(4px);
}
</style>
