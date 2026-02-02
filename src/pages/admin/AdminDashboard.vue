<template>
  <q-page class="dashboard-page">
    <!-- Compact Header -->
    <div class="page-header glass-purple-header q-mb-md">
      <div class="container">
        <div class="row items-center justify-between no-wrap q-py-sm">
          <!-- Left: Title & Status -->
          <div class="row items-center q-gutter-x-md">
            <div>
              <h1 class="text-h5 text-weight-bold text-gold text-shadow q-my-none" style="line-height: 1.1">Dashboard</h1>
              <div class="text-caption text-white-70">Gerenciamento</div>
            </div>

            <q-separator vertical color="gold" style="opacity: 0.3; height: 30px" />

            <div class="store-status-wrapper">
               <q-toggle
                    :model-value="settingsStore.storeOpen"
                    @update:model-value="toggleStore"
                    checked-icon="store"
                    color="positive"
                    unchecked-icon="lock_clock"
                    keep-color
                    :label="settingsStore.storeOpen ? 'Loja Aberta' : 'Loja Fechada'"
                    left-label
                    class="text-weight-bold"
                    :class="settingsStore.storeOpen ? 'text-positive' : 'text-grey-5'"
                    dense
                />
            </div>
          </div>

          <!-- Right: Navigation -->
          <div class="row items-center q-gutter-sm">
             <q-btn flat round color="white" icon="inventory_2" to="/admin/products">
                <q-tooltip class="bg-black">Produtos</q-tooltip>
             </q-btn>
             <q-btn flat round color="white" icon="category" to="/admin/categories">
                <q-tooltip class="bg-black">Categorias</q-tooltip>
             </q-btn>
             <q-btn flat round color="white" icon="extension" to="/admin/addons">
                <q-tooltip class="bg-black">Acréscimos</q-tooltip>
             </q-btn>
             <q-btn flat round color="white" icon="bar_chart" to="/admin/reports">
                <q-tooltip class="bg-black">Relatórios</q-tooltip>
             </q-btn>
             <q-btn flat round color="white" icon="two_wheeler" to="/admin/drivers">
                <q-tooltip class="bg-black">Motoqueiros</q-tooltip>
             </q-btn>

             <q-separator vertical color="white" inset />

             <q-btn
               dense
               flat
               color="negative"
               icon="logout"
               @click="handleLogout"
             >
                <q-tooltip class="bg-negative">Sair</q-tooltip>
             </q-btn>
          </div>
        </div>
      </div>
    </div>

    <div class="container q-px-md">
      <!-- Stats Cards -->
      <div class="row q-col-gutter-md q-mb-lg">
        <div class="col-6 col-sm-6 col-md">
          <q-card class="stat-card glass-purple border-gold">
            <q-card-section class="row items-center justify-between no-wrap">
              <div>
                <div class="text-caption text-orange text-uppercase text-weight-bold">Pendentes</div>
                <div :class="$q.screen.lt.sm ? 'text-h6' : 'text-h4'" class="text-weight-bold text-white">{{ pendingCount }}</div>
              </div>
              <q-icon name="schedule" :size="$q.screen.lt.sm ? '24px' : '40px'" class="text-orange opacity-50" />
            </q-card-section>
          </q-card>
        </div>

        <div class="col-6 col-sm-6 col-md">
          <q-card class="stat-card glass-purple border-gold">
             <q-card-section class="row items-center justify-between no-wrap">
              <div>
                <div class="text-caption text-info text-uppercase text-weight-bold">Em Preparo</div>
                <div :class="$q.screen.lt.sm ? 'text-h6' : 'text-h4'" class="text-weight-bold text-white">{{ preparingCount }}</div>
              </div>
              <q-icon name="restaurant" :size="$q.screen.lt.sm ? '24px' : '40px'" class="text-info opacity-50" />
            </q-card-section>
          </q-card>
        </div>

        <div class="col-6 col-sm-6 col-md">
          <q-card class="stat-card glass-purple border-gold">
             <q-card-section class="row items-center justify-between no-wrap">
              <div>
                <div class="text-caption text-purple-3 text-uppercase text-weight-bold">Em Entrega</div>
                <div :class="$q.screen.lt.sm ? 'text-h6' : 'text-h4'" class="text-weight-bold text-white">{{ deliveryCount }}</div>
              </div>
              <q-icon name="two_wheeler" :size="$q.screen.lt.sm ? '24px' : '40px'" class="text-purple-3 opacity-50" />
            </q-card-section>
          </q-card>
        </div>

        <div class="col-6 col-sm-6 col-md">
          <q-card class="stat-card glass-purple border-gold">
            <q-card-section class="row items-center justify-between no-wrap">
              <div>
                <div class="text-caption text-positive text-uppercase text-weight-bold">Concluídas</div>
                <div :class="$q.screen.lt.sm ? 'text-h6' : 'text-h4'" class="text-weight-bold text-white">{{ completedCount }}</div>
              </div>
              <q-icon name="check_circle" :size="$q.screen.lt.sm ? '24px' : '40px'" class="text-positive opacity-50" />
            </q-card-section>
          </q-card>
        </div>

        <div class="col-6 col-sm-6 col-md">
          <q-card class="stat-card glass-purple border-gold">
            <q-card-section class="row items-center justify-between no-wrap">
              <div>
                <div class="text-caption text-negative text-uppercase text-weight-bold">Cancelado</div>
                <div :class="$q.screen.lt.sm ? 'text-h6' : 'text-h4'" class="text-weight-bold text-white">{{ cancelledCount }}</div>
              </div>
              <q-icon name="cancel" :size="$q.screen.lt.sm ? '24px' : '40px'" class="text-negative opacity-50" />
            </q-card-section>
          </q-card>
        </div>
      </div>

      <!-- Filter Tabs -->
      <q-card class="glass-purple no-shadow q-mb-md border-gold" style="border-radius: 12px; overflow: hidden">
        <q-tabs
          v-model="filterTab"
          dense
          class="text-white bg-transparent"
          active-color="gold"
          indicator-color="gold"
          align="justify"
          active-class="bg-white-10"
        >
          <q-tab name="all" label="Todos" icon="list" />
          <q-tab name="pendente" label="Pendentes" icon="schedule" class="text-orange" />
          <q-tab name="preparando" label="Em Preparo" icon="soup_kitchen" class="text-info" />
          <q-tab name="saiu_para_entrega" label="Em Entrega" icon="two_wheeler" class="text-purple-3" />
          <q-tab name="entregue" label="Entregues" icon="check_circle" class="text-positive" />
          <q-tab name="cancelado" label="Cancelados" icon="cancel" class="text-negative" />
        </q-tabs>
      </q-card>

      <!-- Orders List -->
      <div v-if="filteredOrders.length === 0" class="text-center q-pa-xl glass-purple border-gold" style="border-radius: 12px">
        <q-icon name="inbox" size="80px" color="gold" style="opacity: 0.5" />
        <h3 class="text-h6 text-white-70 q-mt-md">Nenhum pedido encontrado</h3>
      </div>

      <div v-else class="row q-col-gutter-md">
        <div
          v-for="order in filteredOrders"
          :key="order.id"
          class="col-12 col-md-6 col-lg-4"
        >
          <order-card
            :order="order"
            :show-actions="true"
            @update-status="handleUpdateStatus"
            @unassign-driver="handleUnassignDriver"
          />
        </div>
      </div>
    </div>

    <!-- Dialog para Selecionar Motoqueiro ao mudar status -->
    <q-dialog v-model="showDriverSelector" persistent backdrop-filter="blur(4px)">
      <q-card class="glass-purple border-gold" style="min-width: 350px; border-radius: 16px;">
        <q-card-section class="row items-center border-bottom-gold">
          <div class="text-h6 text-gold">Selecionar Motoqueiro</div>
          <q-space />
          <q-btn icon="close" flat round dense color="white" v-close-popup />
        </q-card-section>

        <q-card-section class="q-pa-none">
          <q-list separator class="text-white">
            <q-item
              v-for="driver in activeDrivers"
              :key="driver.id"
              clickable
              v-close-popup
              @click="confirmAssignDriver(driver)"
              class="q-py-md hover-effect"
            >
              <q-item-section avatar>
                <q-avatar color="transparent" text-color="gold" icon="two_wheeler" font-size="32px" />
              </q-item-section>
              <q-item-section>
                <q-item-label class="text-weight-bold text-gold">{{ driver.name }}</q-item-label>
                <q-item-label caption class="text-white-70">{{ driver.phone }}</q-item-label>
              </q-item-section>
              <q-item-section side>
                <q-icon name="chevron_right" color="gold" />
              </q-item-section>
            </q-item>

            <q-item v-if="activeDrivers.length === 0" class="q-pa-lg text-center">
              <q-item-section>
                <q-icon name="no_moped" size="48px" color="grey-5" />
                <div class="text-grey-5 q-mt-sm">Nenhum motoqueiro ativo</div>
                <q-btn flat color="gold" label="Gerenciar Motoqueiros" to="/admin/drivers" class="q-mt-sm" />
              </q-item-section>
            </q-item>
          </q-list>
        </q-card-section>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import { useAuthStore } from 'src/stores/authStore';

import { useOrdersStore, OrderStatus } from 'src/stores/ordersStore';
import { useSettingsStore } from 'src/stores/settingsStore';
import { useDriversStore } from 'src/stores/driversStore';
import OrderCard from 'src/components/OrderCard.vue';

const router = useRouter();
const $q = useQuasar();
const authStore = useAuthStore();
const ordersStore = useOrdersStore();
const settingsStore = useSettingsStore();
const driversStore = useDriversStore();

const filterTab = ref<string>('all');
const showDriverSelector = ref(false);
const selectedOrderId = ref<string | null>(null);

// Computed properties
const orders = computed(() => ordersStore.orders);
const activeDrivers = computed(() => driversStore.drivers.filter(d => d.active));

const filteredOrders = computed(() => {
  if (filterTab.value === 'all') {
    return orders.value;
  }
  return ordersStore.ordersByStatus(filterTab.value as OrderStatus);
});

const pendingCount = computed(() => ordersStore.pendingOrdersCount);
const preparingCount = computed(() => ordersStore.preparingOrdersCount);
const deliveryCount = computed(() => ordersStore.ordersByStatus('saiu_para_entrega').length);
const completedCount = computed(() => ordersStore.ordersByStatus('entregue').length);
const cancelledCount = computed(() => ordersStore.ordersByStatus('cancelado').length);
const totalOrders = computed(() => orders.value.length);

// Methods
const handleUpdateStatus = async (orderId: string, newStatus: OrderStatus) => {
  if (newStatus === 'saiu_para_entrega') {
    selectedOrderId.value = orderId;
    showDriverSelector.value = true;
    return;
  }

  const result = await ordersStore.updateOrderStatus(orderId, newStatus);

  if (result.success) {
    $q.notify({
      message: 'Status atualizado com sucesso!',
      color: 'positive',
      icon: 'check_circle',
      position: 'top'
    });
  } else {
    $q.notify({
      message: 'Erro ao atualizar status',
      color: 'negative',
      icon: 'error'
    });
  }
};

const confirmAssignDriver = async (driver: any) => {
  if (!selectedOrderId.value) return;

  const result = await ordersStore.assignDriver(selectedOrderId.value, driver.id, driver.name);

  if (result.success) {
    $q.notify({
      message: `Pedido atribuído a ${driver.name}`,
      color: 'positive',
      icon: 'delivery_dining',
      position: 'top'
    });
    selectedOrderId.value = null;
  } else {
    $q.notify({
      message: 'Erro ao atribuir motoqueiro',
      color: 'negative',
      icon: 'error'
    });
  }
};

const handleUnassignDriver = async (orderId: string) => {
  $q.dialog({
    title: 'Desvincular Motoqueiro',
    message: 'Deseja realmente remover o motoqueiro deste pedido? O status do pedido continuará o mesmo.',
    cancel: true,
    persistent: true,
    class: 'glass-purple border-gold text-white',
    dark: true
  }).onOk(async () => {
    const result = await ordersStore.unassignDriver(orderId);
    if (result.success) {
      $q.notify({
        message: 'Motoqueiro desvinculado com sucesso!',
        color: 'info',
        icon: 'person_remove'
      });
    } else {
      $q.notify({
        message: 'Erro ao desvincular motoqueiro',
        color: 'negative'
      });
    }
  });
};

const toggleStore = async (val: boolean) => {
    const result = await settingsStore.toggleStoreStatus(val);
    if (result.success) {
        $q.notify({
            message: val ? 'Loja ABERTA com sucesso!' : 'Loja FECHADA com sucesso!',
            color: val ? 'positive' : 'warning',
            icon: val ? 'store' : 'lock'
        });
    } else {
        $q.notify({ message: 'Erro ao alterar status', color: 'negative' });
    }
};

const handleLogout = async () => {
  const result = await authStore.logout();
  if (result.success) {
    $q.notify({
      message: 'Logout realizado com sucesso',
      color: 'info',
      icon: 'info'
    });
    router.push('/admin/login');
  }
};

// Lifecycle
onMounted(() => {
  // Start listening to orders in real-time
  ordersStore.startOrdersListener();
  settingsStore.startSettingsListener();
  driversStore.startDriversListener();
});

onUnmounted(() => {
  // Clean up listeners when leaving the page
  ordersStore.stopOrdersListener();
  settingsStore.stopSettingsListener();
  driversStore.stopDriversListener();
});
</script>

<style scoped lang="scss">
.dashboard-page {
  min-height: 100vh;
}

// Compact Header Style
.page-header {
  background: rgba(44, 17, 55, 0.95);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid rgba(241, 194, 7, 0.3);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
  // Padding handled by q-py-sm in template
}

.container {
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 16px;
}

.text-white-70 {
  opacity: 0.7;
}

.opacity-50 {
    opacity: 0.5;
}

.bg-white-10 {
    background: rgba(255, 255, 255, 0.1);
}

.stat-card {
  border-radius: 12px;
  transition: all 0.3s ease;
  height: 100%;

  &:hover {
    transform: translateY(-4px);
    box-shadow: 0 8px 16px rgba(0, 0, 0, 0.2);
    border-color: #f1c207 !important;
  }
}

.hover-effect:hover {
    background: rgba(255, 255, 255, 0.05);
}

.border-bottom-gold {
    border-bottom: 1px solid rgba(241, 194, 7, 0.2);
}
</style>
