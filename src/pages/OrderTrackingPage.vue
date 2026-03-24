<template>
  <q-page class="driver-dashboard">
    <!-- Header Sub-bar -->
    <div class="row justify-center q-mb-md">
      <div class="col-12 col-md-8 col-lg-6 text-center">
        <div class="glass-purple q-py-md q-px-xl shadow-10" style="border-radius: 0 0 30px 30px; border-top: none;">
            <h1 class="text-h4 text-weight-bolder text-white text-shadow q-mb-xs q-mt-none">Rastreio de Pedido</h1>
            <p class="text-subtitle1 text-gold text-shadow opacity-80 decoration-lines">Acompanhe sua entrega em tempo real</p>
        </div>
      </div>
    </div>

    <div class="container q-pa-md">
      <div v-if="loading" class="text-center q-pa-xl">
        <q-spinner-orbit color="gold" size="80px" />
        <p class="text-h6 q-mt-md text-white blink-animation">Carregando informações...</p>
      </div>

      <div v-else-if="!currentOrder" class="text-center q-pa-xl">
        <div class="glass-purple q-pa-xl inline-block shadow-10" style="border-radius: 30px">
            <q-icon name="error_outline" size="100px" color="white" class="opacity-50" />
            <h3 class="text-h5 text-white q-mt-md">Pedido não encontrado</h3>
            <q-btn
              class="btn-gold q-mt-md shadow-3"
              label="Voltar ao Cardápio"
              @click="$router.push('/')"
              rounded
              unelevated
            />
        </div>
      </div>

      <div v-else class="row q-col-gutter-lg">
        <!-- Order Details -->
        <div class="col-12 col-md-6">
          <q-card class="glass-purple shadow-10 order-details-card full-height">
            <q-card-section class="text-center q-pb-none">
              <h2 class="text-h5 text-weight-bold text-white text-shadow q-mb-none">
                Pedido #{{ currentOrder.id.slice(-6).toUpperCase() }}
              </h2>
              <p class="text-gold opacity-80 decoration-lines q-mt-xs">{{ formatDate(currentOrder.createdAt) }}</p>
            </q-card-section>

            <q-separator color="white" dark class="opacity-20 q-my-sm" />

            <q-card-section>
              <h3 class="text-subtitle1 text-weight-bold q-mb-md text-gold"><q-icon name="person_pin" class="q-mr-xs"/> Dados da Entrega</h3>
              <div class="text-white q-mb-sm flex items-center"><q-icon name="person" class="q-mr-sm text-gold" /> {{ currentOrder.customerName }}</div>
              <div class="text-white q-mb-sm flex items-center"><q-icon name="phone" class="q-mr-sm text-gold" /> {{ currentOrder.customerPhone }}</div>
              <div class="text-white flex items-center"><q-icon name="location_on" class="q-mr-sm text-gold" /> {{ currentOrder.customerAddress }}</div>
            </q-card-section>

            <q-separator color="white" dark class="opacity-20" />

            <q-card-section>
              <h3 class="text-subtitle1 text-weight-bold q-mb-md text-gold"><q-icon name="receipt_long" class="q-mr-xs"/> Itens</h3>
              <q-list dense dark separator>
                <q-item v-for="item in currentOrder.items" :key="item.productId" class="q-px-none column items-start">
                  <div class="row full-width justify-between items-center">
                      <q-item-section>
                        <q-item-label class="text-white">{{ item.quantity }}x {{ item.productName }}</q-item-label>
                      </q-item-section>
                      <q-item-section side>
                        <q-item-label class="text-gold text-weight-bold">
                            R$ {{ ((item.price + (item.selectedAddons?.reduce((a,b)=>a+(b.price*b.quantity),0)||0)) * item.quantity).toFixed(2) }}
                        </q-item-label>
                      </q-item-section>
                  </div>

                   <!-- Accompaniments Display -->
                  <div v-if="item.selectedAccompaniments && item.selectedAccompaniments.length > 0" class="q-pl-md full-width">
                        <div v-for="acc in item.selectedAccompaniments" :key="acc.id" class="text-caption text-purple-3 row items-center">
                            <q-icon name="restaurant_menu" size="10px" color="purple-3" class="q-mr-xs" />
                            {{ acc.quantity }}x {{ acc.name }}
                        </div>
                  </div>

                   <!-- Addons Display -->
                  <div v-if="item.selectedAddons && item.selectedAddons.length > 0" class="q-pl-md full-width">
                        <div v-for="addon in item.selectedAddons" :key="addon.id" class="text-caption text-white-70 row items-center">
                            <q-icon name="add_circle" size="10px" color="gold" class="q-mr-xs" />
                            {{ addon.quantity }}x {{ addon.name }} (+ R$ {{ addon.price.toFixed(2) }})
                        </div>
                  </div>
                </q-item>
              </q-list>
            </q-card-section>

            <q-separator color="white" dark class="opacity-20" />

            <q-card-section class="bg-white-05">
              <div class="row items-center justify-between">
                <span class="text-h6 text-white text-shadow">Total</span>
                <span class="text-h4 text-gold text-weight-bolder text-shadow">
                  R$ {{ currentOrder.total.toFixed(2) }}
                </span>
              </div>
            </q-card-section>
          </q-card>
        </div>

        <!-- Order Status Timeline -->
        <div class="col-12 col-md-6">
          <q-card class="glass-purple shadow-10 status-card full-height">
            <q-card-section>
              <h2 class="text-h5 text-weight-bold q-mb-lg text-white text-center text-shadow">Status do Pedido</h2>
              <order-status-timeline
                :status="currentOrder.status"
                :updated-at="currentOrder.updatedAt"
              />
            </q-card-section>
          </q-card>

          <div class="q-mt-md text-center">
            <p class="text-body2 text-white-70 flex flex-center justify-center">
              <q-icon name="sync" class="q-mr-xs spin-slow" /> Atualização automática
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
