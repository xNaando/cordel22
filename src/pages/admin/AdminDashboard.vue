<template>
  <q-page class="dashboard-page">
    <div class="page-header">
      <div class="container">
        <div class="row items-center justify-between">
          <div>
            <h1 class="text-h3 text-weight-bold text-gold text-shadow q-mb-xs">Dashboard</h1>
            <div class="row items-center q-gutter-sm">
                <p class="text-subtitle1 text-white-70 q-ma-none">Gerenciamento de Pedidos</p>
                <q-separator vertical color="white" inset />
                <q-toggle
                    :model-value="settingsStore.storeOpen"
                    @update:model-value="toggleStore"
                    checked-icon="check"
                    color="green"
                    unchecked-icon="clear"
                    label="Loja Aberta"
                    left-label
                    class="text-white text-weight-bold"
                />
            </div>
          </div>
          <div>
            <q-btn
              flat
              color="white"
              label="Produtos"
              icon="inventory_2"
              to="/admin/products"
              class="q-mr-sm"
            />
            <q-btn
              flat
              color="white"
              label="Categorias"
              icon="category"
              to="/admin/categories"
              class="q-mr-sm"
            />
            <q-btn
              flat
              color="white"
              label="Acréscimos"
              icon="extension"
              to="/admin/addons"
              class="q-mr-sm"
            />
            <q-btn
              flat
              color="white"
              label="Relatórios"
              icon="bar_chart"
              to="/admin/reports"
              class="q-mr-sm"
            />
            <q-btn
              flat
              color="white"
              label="Motoqueiros"
              icon="delivery_dining"
              to="/admin/drivers"
              class="q-mr-sm"
            />
            <q-btn
              flat
              color="white"
              label="Configurações"
              icon="settings"
              to="/admin/settings"
              class="q-mr-sm"
            />
            <q-btn
              label="Sair"
              icon="logout"
              @click="handleLogout"
              class="btn-gold"
            />
          </div>
        </div>
      </div>
    </div>

    <div class="container q-pa-md">
      <!-- Stats Cards -->
      <div class="row q-col-gutter-md q-mb-lg">
        <div class="col-12 col-sm-6 col-md-3">
          <q-card class="stat-card glass-purple border-gold">
            <q-card-section>
              <div class="row items-center">
                <q-icon name="schedule" size="48px" class="q-mr-md text-gold" />
                <div>
                  <div class="text-h4 text-weight-bold text-white">{{ pendingCount }}</div>
                  <div class="text-caption text-gold">Pendentes</div>
                </div>
              </div>
            </q-card-section>
          </q-card>
        </div>

        <div class="col-12 col-sm-6 col-md-3">
          <q-card class="stat-card glass-purple border-gold">
            <q-card-section>
              <div class="row items-center">
                <q-icon name="restaurant" size="48px" class="q-mr-md text-gold" />
                <div>
                  <div class="text-h4 text-weight-bold text-white">{{ preparingCount }}</div>
                  <div class="text-caption text-gold">Em Preparo</div>
                </div>
              </div>
            </q-card-section>
          </q-card>
        </div>

        <div class="col-12 col-sm-6 col-md-3">
          <q-card class="stat-card glass-purple border-gold">
            <q-card-section>
              <div class="row items-center">
                <q-icon name="delivery_dining" size="48px" class="q-mr-md text-gold" />
                <div>
                  <div class="text-h4 text-weight-bold text-white">{{ deliveryCount }}</div>
                  <div class="text-caption text-gold">Em Entrega</div>
                </div>
              </div>
            </q-card-section>
          </q-card>
        </div>

        <div class="col-12 col-sm-6 col-md-3">
          <q-card class="stat-card glass-purple border-gold">
            <q-card-section>
              <div class="row items-center">
                <q-icon name="receipt_long" size="48px" class="q-mr-md text-gold" />
                <div>
                  <div class="text-h4 text-weight-bold text-white">{{ totalOrders }}</div>
                  <div class="text-caption text-gold">Total Hoje</div>
                </div>
              </div>
            </q-card-section>
          </q-card>
        </div>
      </div>

      <!-- Filter Tabs -->
      <q-card class="q-mb-md">
        <q-tabs
          v-model="filterTab"
          dense
          class="text-white"
          active-color="gold"
          indicator-color="gold"
          align="justify"
        >
          <q-tab name="all" label="Todos" />
          <q-tab name="pendente" label="Pendentes" />
          <q-tab name="preparando" label="Em Preparo" />
          <q-tab name="saiu_para_entrega" label="Em Entrega" />
          <q-tab name="entregue" label="Entregues" />
        </q-tabs>
      </q-card>

      <!-- Orders List -->
      <div v-if="filteredOrders.length === 0" class="text-center q-pa-xl">
        <q-icon name="inbox" size="120px" color="grey-5" />
        <h3 class="text-h5 text-grey-7 q-mt-md">Nenhum pedido encontrado</h3>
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
    <q-dialog v-model="showDriverSelector" persistent>
      <q-card style="min-width: 350px; border-radius: 16px;">
        <q-card-section class="bg-primary text-white row items-center">
          <div class="text-h6">Selecionar Motoqueiro</div>
          <q-space />
          <q-btn icon="close" flat round dense v-close-popup />
        </q-card-section>

        <q-separator />

        <q-card-section class="q-pa-none">
          <q-list separator>
            <q-item
              v-for="driver in activeDrivers"
              :key="driver.id"
              clickable
              v-close-popup
              @click="confirmAssignDriver(driver)"
              class="q-py-md"
            >
              <q-item-section avatar>
                <q-avatar color="secondary" text-color="white" icon="delivery_dining" />
              </q-item-section>
              <q-item-section>
                <q-item-label class="text-weight-bold">{{ driver.name }}</q-item-label>
                <q-item-label caption>{{ driver.phone }}</q-item-label>
              </q-item-section>
              <q-item-section side>
                <q-icon name="chevron_right" />
              </q-item-section>
            </q-item>

            <q-item v-if="activeDrivers.length === 0" class="q-pa-lg text-center">
              <q-item-section>
                <q-icon name="sentiment_dissatisfied" size="48px" color="grey-5" />
                <div class="text-grey-7 q-mt-sm">Nenhum motoqueiro ativo encontrado</div>
                <q-btn flat color="primary" label="Gerenciar Motoqueiros" to="/admin/drivers" class="q-mt-sm" />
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
    persistent: true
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

.page-header {
  background: linear-gradient(135deg, #2c1137 0%, #3d1c4a 100%);
  padding: 30px 0;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.container {
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 24px;
}

.text-white-70 {
  opacity: 0.9;
}

.stat-card {
  border-radius: 12px;
  transition: all 0.3s ease;

  &:hover {
    transform: translateY(-4px);
    box-shadow: 0 8px 16px rgba(0, 0, 0, 0.1);
  }

  &.stat-pending {
    background: linear-gradient(135deg, #f1c207 0%, #d4a706 100%);
    color: #2c1137;
  }

  &.stat-preparing {
    background: linear-gradient(135deg, #3d1c4a 0%, #2c1137 100%);
    color: white;
  }

  &.stat-delivery {
    background: linear-gradient(135deg, #2c1137 0%, #1a0a21 100%);
    color: white;
  }

  &.stat-total {
    background: linear-gradient(135deg, #f1c207 0%, #d4a706 100%);
    color: #2c1137;
  }
}
</style>
