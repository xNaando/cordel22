<template>
  <q-card class="order-card">
    <q-card-section class="bg-primary text-white">
      <div class="row items-center justify-between">
        <div>
          <div class="text-h6">Pedido #{{ order.id.slice(-6).toUpperCase() }}</div>
          <div class="text-caption">{{ formatDate(order.createdAt) }}</div>
        </div>
        <q-chip
          :color="getStatusColor(order.status)"
          text-color="white"
          :icon="getStatusIcon(order.status)"
        >
          {{ getStatusLabel(order.status) }}
        </q-chip>
      </div>
    </q-card-section>

    <q-card-section>
      <div class="text-subtitle2 text-weight-bold q-mb-sm">Cliente</div>
      <div class="q-mb-xs"><q-icon name="person" /> {{ order.customerName }}</div>
      <div class="q-mb-xs"><q-icon name="phone" /> {{ order.customerPhone }}</div>
      <div><q-icon name="location_on" /> {{ order.customerAddress }}</div>
    </q-card-section>

    <q-separator />

    <q-card-section>
      <div class="text-subtitle2 text-weight-bold q-mb-sm">Itens do Pedido</div>
      <q-list dense>
        <q-item v-for="item in order.items" :key="item.productId">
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
        <div class="text-h6 text-weight-bold">Total</div>
        <div class="text-h6 text-primary text-weight-bold">
          R$ {{ order.total.toFixed(2) }}
        </div>
      </div>
    </q-card-section>
    <q-card-section v-if="order.driverName" class="bg-grey-2">
      <div class="row items-center">
        <q-icon name="delivery_dining" color="primary" size="24px" class="q-mr-sm" />
        <div class="text-subtitle2">Entregador: <span class="text-weight-bold">{{ order.driverName }}</span></div>
      </div>
    </q-card-section>

    <q-card-actions v-if="showActions" align="center" class="q-px-md q-pb-md column q-gutter-y-sm">
      <q-btn-dropdown
        color="primary"
        label="Alterar Status"
        icon="update"
        class="full-width"
      >
        <q-list>
          <q-item
            v-for="status in availableStatuses"
            :key="status.value"
            clickable
            v-close-popup
            @click="$emit('update-status', order.id, status.value)"
          >
            <q-item-section avatar>
              <q-icon :name="status.icon" :color="status.color" />
            </q-item-section>
            <q-item-section>
              <q-item-label>{{ status.label }}</q-item-label>
            </q-item-section>
          </q-item>
        </q-list>
      </q-btn-dropdown>

      <q-btn-dropdown
        v-if="order.status === 'preparando' || order.status === 'pendente'"
        color="secondary"
        label="Atribuir Motoqueiro"
        icon="person_add"
        class="full-width"
      >
        <q-list>
          <q-item
            v-for="driver in activeDrivers"
            :key="driver.id"
            clickable
            v-close-popup
            @click="handleAssignDriver(driver)"
          >
            <q-item-section avatar>
              <q-icon name="delivery_dining" />
            </q-item-section>
            <q-item-section>
              <q-item-label>{{ driver.name }}</q-item-label>
            </q-item-section>
          </q-item>
          <q-item v-if="activeDrivers.length === 0">
            <q-item-section class="text-italic text-grey">Nenhum motoqueiro ativo</q-item-section>
          </q-item>
        </q-list>
      </q-btn-dropdown>
    </q-card-actions>
  </q-card>
</template>

<script setup lang="ts">
import { Order, OrderStatus } from 'src/stores/ordersStore';
import { useDriversStore, Driver } from 'src/stores/driversStore';
import { Timestamp } from 'firebase/firestore';
import { computed } from 'vue';

interface Props {
  order: Order;
  showActions?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  showActions: false
});

const emit = defineEmits(['update-status', 'assign-driver']);

const driversStore = useDriversStore();
const activeDrivers = computed(() => driversStore.drivers.filter(d => d.active));

const handleAssignDriver = (driver: Driver) => {
  emit('assign-driver', props.order.id, driver.id, driver.name);
};

const availableStatuses = [
  { value: 'pendente', label: 'Pendente', icon: 'schedule', color: 'orange' },
  { value: 'preparando', label: 'Preparando', icon: 'restaurant', color: 'blue' },
  { value: 'saiu_para_entrega', label: 'Saiu para Entrega', icon: 'delivery_dining', color: 'purple' },
  { value: 'entregue', label: 'Entregue', icon: 'check_circle', color: 'green' },
  { value: 'cancelado', label: 'Cancelado', icon: 'cancel', color: 'red' }
];

const getStatusColor = (status: OrderStatus): string => {
  const colors: Record<OrderStatus, string> = {
    pendente: 'orange',
    preparando: 'blue',
    saiu_para_entrega: 'purple',
    entregue: 'green',
    cancelado: 'red'
  };
  return colors[status];
};

const getStatusIcon = (status: OrderStatus): string => {
  const icons: Record<OrderStatus, string> = {
    pendente: 'schedule',
    preparando: 'restaurant',
    saiu_para_entrega: 'delivery_dining',
    entregue: 'check_circle',
    cancelado: 'cancel'
  };
  return icons[status];
};

const getStatusLabel = (status: OrderStatus): string => {
  const labels: Record<OrderStatus, string> = {
    pendente: 'Pendente',
    preparando: 'Preparando',
    saiu_para_entrega: 'Saiu para Entrega',
    entregue: 'Entregue',
    cancelado: 'Cancelado'
  };
  return labels[status];
};

const formatDate = (timestamp: Timestamp): string => {
  const date = timestamp.toDate();
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};
</script>

<style scoped lang="scss">
.order-card {
  border-radius: 12px;
  overflow: hidden;
  transition: all 0.3s ease;

  &:hover {
    box-shadow: 0 8px 16px rgba(0, 0, 0, 0.1);
  }
}
</style>
