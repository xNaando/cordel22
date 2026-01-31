<template>
  <q-page class="q-pa-md driver-dashboard">
    <div class="row q-col-gutter-sm q-mb-md">
      <div class="col-6">
        <q-card class="bg-secondary text-white text-center q-pa-sm">
          <div class="text-caption">Ativos</div>
          <div class="text-h5 text-weight-bold">{{ activeOrdersCount }}</div>
        </q-card>
      </div>
      <div class="col-6">
        <q-card class="bg-green text-white text-center q-pa-sm">
          <div class="text-caption">Entregues Hoje</div>
          <div class="text-h5 text-weight-bold">{{ completedTodayCount }}</div>
        </q-card>
      </div>
    </div>

    <div v-if="ordersStore.loading" class="flex flex-center q-pa-xl">
      <q-spinner-dots color="secondary" size="40px" />
    </div>

    <div v-else-if="orders.length === 0" class="flex flex-center q-pa-xl column text-grey-6">
      <q-icon name="auto_stories" size="80px" />
      <div class="text-h6 q-mt-md text-center">Nenhuma entrega ativa no momento</div>
      <div class="text-caption text-center">Aguarde novos pedidos no painel.</div>
    </div>

    <div v-else class="row q-col-gutter-md">
      <div v-for="order in orders" :key="order.id" class="col-12">
        <q-card class="order-card-mobile shadow-3" :class="order.status">
          <q-card-section>
            <div class="row justify-between items-start">
              <div>
                <div class="text-h6 text-weight-bold">#{{ order.id.slice(-6).toUpperCase() }}</div>
                <div class="text-caption">{{ order.status === 'entregue' ? 'Entrega concluída' : 'Em entrega' }}</div>
              </div>
              <q-chip :color="getStatusColor(order.status)" text-color="white" dense :icon="order.status === 'entregue' ? 'check_circle' : 'delivery_dining'">
                {{ getStatusLabel(order.status) }}
              </q-chip>
            </div>
            
            <div class="q-mt-sm">
              <div class="text-subtitle1 text-weight-bold row items-center">
                <q-icon name="person" class="q-mr-xs" /> {{ order.customerName }}
              </div>
              <div class="text-subtitle2 text-grey-8 row items-center q-mt-xs">
                <q-icon name="phone" class="q-mr-xs" /> {{ order.customerPhone }}
              </div>
              <div class="text-primary text-weight-bold q-mt-md text-h6">
                 <q-icon name="location_on" /> {{ order.customerAddress }}
              </div>
            </div>
          </q-card-section>

          <q-card-actions class="q-px-md q-pb-md">
            <div class="row q-col-gutter-sm full-width">
              <div class="col-6">
                <q-btn
                  outline
                  color="primary"
                  icon="content_copy"
                  label="Endereço"
                  class="full-width"
                  @click="copyToClipboard(order.customerAddress, 'Endereço copiado!')"
                />
              </div>
              <div class="col-6">
                <q-btn
                  outline
                  color="green"
                  icon="content_copy"
                  label="Telefone"
                  class="full-width"
                  @click="copyToClipboard(order.customerPhone, 'Telefone copiado!')"
                />
              </div>
            </div>
          </q-card-actions>

          <q-separator inset />

          
          <q-card-section class="q-pt-none">
            <q-expansion-item
              label="Ver itens e detalhes do pedido"
              header-class="text-grey-7"
              dense
            >
              <q-list dense class="q-mt-sm">
                <q-item v-for="item in order.items" :key="item.productId">
                  <q-item-section>{{ item.quantity }}x {{ item.productName }}</q-item-section>
                  <q-item-section side>R$ {{ (item.price * item.quantity).toFixed(2) }}</q-item-section>
                </q-item>
                <q-separator class="q-my-sm" />
                <q-item>
                  <q-item-section class="text-weight-bold">Total a receber</q-item-section>
                  <q-item-section side class="text-weight-bold text-primary">R$ {{ order.total.toFixed(2) }}</q-item-section>
                </q-item>
              </q-list>
            </q-expansion-item>
          </q-card-section>
        </q-card>
      </div>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue';
import { useAuthStore } from 'src/stores/authStore';
import { useOrdersStore } from 'src/stores/ordersStore';
import { useQuasar } from 'quasar';
import { Timestamp } from 'firebase/firestore';

const $q = useQuasar();
const authStore = useAuthStore();
const ordersStore = useOrdersStore();

const orders = computed(() => {
  return ordersStore.orders
    .filter(o => o.status === 'saiu_para_entrega')
    .sort((a, b) => b.createdAt.seconds - a.createdAt.seconds);
});

const activeOrdersCount = computed(() => ordersStore.orders.filter(o => o.status === 'saiu_para_entrega').length);

const completedTodayCount = computed(() => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  return ordersStore.orders.filter(o => {
    if (o.status !== 'entregue') return false;
    const orderDate = o.updatedAt.toDate();
    return orderDate >= today;
  }).length;
});


const getStatusColor = (status: string) => status === 'entregue' ? 'green' : 'purple';
const getStatusLabel = (status: string) => status === 'entregue' ? 'Concluído' : 'Em Rota';

const copyToClipboard = (text: string, message: string) => {
  navigator.clipboard.writeText(text).then(() => {
    $q.notify({
      message,
      color: 'positive',
      icon: 'check',
      timeout: 2000
    });
  }).catch(() => {
    $q.notify({
      message: 'Erro ao copiar para a área de transferência',
      color: 'negative',
      icon: 'error'
    });
  });
};

onMounted(() => {
  if (authStore.user?.uid) {
    ordersStore.startDriverOrdersListener(authStore.user.uid);
  }
});

onUnmounted(() => {
  ordersStore.stopOrdersListener();
});
</script>

<style scoped>
.driver-dashboard {
  min-height: 100vh;
}

.order-card-mobile {
  border-radius: 16px;
  border-left: 6px solid #ccc;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(4px);
}
.order-card-mobile.saiu_para_entrega {
  border-left-color: #9c27b0;
}
.order-card-mobile.entregue {
  border-left-color: #4caf50;
  opacity: 0.9;
}
</style>
