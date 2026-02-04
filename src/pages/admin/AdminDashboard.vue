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
             <q-btn flat round color="white" icon="settings" @click="showSettingsDialog = true">
                <q-tooltip class="bg-black">Configurações</q-tooltip>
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
      <!-- Stats Cards (Filters) -->
      <div class="row q-col-gutter-sm q-mb-lg">
        <!-- Card: TODOS -->
        <div class="col-6 col-sm-4 col-md-2">
            <q-card
                class="stat-card cursor-pointer"
                :class="{ 'active-card': filterTab === 'all', 'glass-purple': filterTab !== 'all' }"
                @click="filterTab = 'all'"
                v-ripple
            >
                <q-card-section class="column items-center justify-center text-center q-pa-sm" style="height: 100%">
                    <q-icon name="list_alt" size="28px" class="q-mb-xs" :class="filterTab === 'all' ? 'text-white' : 'text-gold'" />
                    <div class="text-caption text-uppercase text-weight-bold" :class="filterTab === 'all' ? 'text-white' : 'text-white-70'">Todos</div>
                    <div class="text-h5 text-weight-bold" :class="filterTab === 'all' ? 'text-white' : 'text-gold'">{{ totalOrdersCount }}</div>
                </q-card-section>
            </q-card>
        </div>

        <!-- Card: PENDENTES -->
        <div class="col-6 col-sm-4 col-md-2">
            <q-card
                class="stat-card cursor-pointer"
                :class="{ 'active-card-warning': filterTab === 'pendente', 'glass-purple': filterTab !== 'pendente' }"
                @click="filterTab = 'pendente'"
                v-ripple
            >
                <q-card-section class="column items-center justify-center text-center q-pa-sm" style="height: 100%">
                    <q-icon name="schedule" size="28px" class="q-mb-xs" :class="filterTab === 'pendente' ? 'text-white' : 'text-orange'" />
                    <div class="text-caption text-uppercase text-weight-bold" :class="filterTab === 'pendente' ? 'text-white' : 'text-white-70'">Pendentes</div>
                    <div class="text-h5 text-weight-bold" :class="filterTab === 'pendente' ? 'text-white' : 'text-orange'">{{ pendingCount }}</div>
                </q-card-section>
            </q-card>
        </div>

        <!-- Card: EM PREPARO -->
        <div class="col-6 col-sm-4 col-md-2">
            <q-card
                class="stat-card cursor-pointer"
                :class="{ 'active-card-info': filterTab === 'preparando', 'glass-purple': filterTab !== 'preparando' }"
                @click="filterTab = 'preparando'"
                v-ripple
            >
                 <q-card-section class="column items-center justify-center text-center q-pa-sm" style="height: 100%">
                    <q-icon name="restaurant" size="28px" class="q-mb-xs" :class="filterTab === 'preparando' ? 'text-white' : 'text-info'" />
                    <div class="text-caption text-uppercase text-weight-bold" :class="filterTab === 'preparando' ? 'text-white' : 'text-white-70'">Preparo</div>
                    <div class="text-h5 text-weight-bold" :class="filterTab === 'preparando' ? 'text-white' : 'text-info'">{{ preparingCount }}</div>
                </q-card-section>
            </q-card>
        </div>

        <!-- Card: EM ENTREGA -->
        <div class="col-6 col-sm-4 col-md-2">
            <q-card
                class="stat-card cursor-pointer"
                :class="{ 'active-card-purple': filterTab === 'saiu_para_entrega', 'glass-purple': filterTab !== 'saiu_para_entrega' }"
                @click="filterTab = 'saiu_para_entrega'"
                v-ripple
            >
                 <q-card-section class="column items-center justify-center text-center q-pa-sm" style="height: 100%">
                    <q-icon name="two_wheeler" size="28px" class="q-mb-xs" :class="filterTab === 'saiu_para_entrega' ? 'text-white' : 'text-purple-3'" />
                    <div class="text-caption text-uppercase text-weight-bold" :class="filterTab === 'saiu_para_entrega' ? 'text-white' : 'text-white-70'">Entrega</div>
                    <div class="text-h5 text-weight-bold" :class="filterTab === 'saiu_para_entrega' ? 'text-white' : 'text-purple-3'">{{ deliveryCount }}</div>
                </q-card-section>
            </q-card>
        </div>

         <!-- Card: CONCLUÍDAS -->
        <div class="col-6 col-sm-4 col-md-2">
            <q-card
                class="stat-card cursor-pointer"
                 :class="{ 'active-card-positive': filterTab === 'entregue', 'glass-purple': filterTab !== 'entregue' }"
                @click="filterTab = 'entregue'"
                v-ripple
            >
                 <q-card-section class="column items-center justify-center text-center q-pa-sm" style="height: 100%">
                    <q-icon name="check_circle" size="28px" class="q-mb-xs" :class="filterTab === 'entregue' ? 'text-white' : 'text-positive'" />
                    <div class="text-caption text-uppercase text-weight-bold" :class="filterTab === 'entregue' ? 'text-white' : 'text-white-70'">Concluídas</div>
                    <div class="text-h5 text-weight-bold" :class="filterTab === 'entregue' ? 'text-white' : 'text-positive'">{{ completedCount }}</div>
                </q-card-section>
            </q-card>
        </div>

         <!-- Card: CANCELADOS -->
        <div class="col-6 col-sm-4 col-md-2">
            <q-card
                class="stat-card cursor-pointer"
                :class="{ 'active-card-negative': filterTab === 'cancelado', 'glass-purple': filterTab !== 'cancelado' }"
                @click="filterTab = 'cancelado'"
                v-ripple
            >
                 <q-card-section class="column items-center justify-center text-center q-pa-sm" style="height: 100%">
                    <q-icon name="cancel" size="28px" class="q-mb-xs" :class="filterTab === 'cancelado' ? 'text-white' : 'text-negative'" />
                    <div class="text-caption text-uppercase text-weight-bold" :class="filterTab === 'cancelado' ? 'text-white' : 'text-white-70'">Cancelado</div>
                    <div class="text-h5 text-weight-bold" :class="filterTab === 'cancelado' ? 'text-white' : 'text-negative'">{{ cancelledCount }}</div>
                </q-card-section>
            </q-card>
        </div>
      </div>

      <!-- Date Filters (Replaces Tabs) -->
      <q-card class="glass-purple no-shadow q-mb-lg border-gold" style="border-radius: 12px; overflow: hidden">
         <q-card-section class="q-py-lg q-px-md">
            <div class="row items-center justify-between q-col-gutter-md">
                <div class="col-12 col-md-auto text-center q-mb-sm-none">
                     <div class="text-h5 text-gold text-weight-bold row items-center justify-center">
                        <q-icon name="date_range" size="32px" class="q-mr-sm" />
                        Período
                     </div>
                </div>

                <div class="col-12 col-md row q-col-gutter-md justify-center justify-md-start items-center">
                    <q-input
                       v-model="startDate"
                       outlined
                       dark
                       label="Data Inicial"
                       label-color="gold"
                       color="gold"
                       class="col-12 col-sm-5 col-md-3 input-gold-border text-subtitle1"
                       mask="##/##/####"
                     >
                       <template v-slot:append>
                         <q-icon name="event" class="cursor-pointer text-gold" size="28px">
                           <q-popup-proxy ref="startDatePopup" transition-show="scale" transition-hide="scale" anchor="top right" self="top right">
                             <q-date
                                v-model="startDate"
                                mask="DD/MM/YYYY"
                                color="gold"
                                dark
                                text-color="black"
                                class="glass-purple no-shadow"
                                :locale="ptBrLocale"
                                @update:model-value="startDatePopup?.hide()"
                             >
                               <div class="row items-center justify-end q-pa-sm" style="margin-top: -15px">
                                 <q-btn v-close-popup label="Fechar" color="white" flat dense />
                               </div>
                             </q-date>
                           </q-popup-proxy>
                         </q-icon>
                       </template>
                     </q-input>

                      <q-input
                       v-model="endDate"
                       outlined
                       dark
                       label="Data Final"
                       label-color="gold"
                       color="gold"
                       class="col-12 col-sm-5 col-md-3 input-gold-border text-subtitle1"
                       mask="##/##/####"
                     >
                       <template v-slot:append>
                         <q-icon name="event" class="cursor-pointer text-gold" size="28px">
                           <q-popup-proxy ref="endDatePopup" transition-show="scale" transition-hide="scale" anchor="top right" self="top right">
                             <q-date
                                v-model="endDate"
                                mask="DD/MM/YYYY"
                                color="gold"
                                dark
                                text-color="black"
                                class="glass-purple no-shadow"
                                :locale="ptBrLocale"
                                @update:model-value="endDatePopup?.hide()"
                             >
                               <div class="row items-center justify-end q-pa-sm" style="margin-top: -15px">
                                 <q-btn v-close-popup label="Fechar" color="white" flat dense />
                               </div>
                             </q-date>
                           </q-popup-proxy>
                         </q-icon>
                       </template>
                     </q-input>

                     <!-- Total Counter (Desktop) -->
                     <div class="col-md-auto gt-sm q-ml-md">
                         <div class="text-subtitle1 text-white-70 text-uppercase text-weight-bold">
                             TOTAL DE PEDIDOS: <span class="text-h5 text-gold text-weight-bold q-ml-xs">{{ filteredOrders.length }}</span>
                         </div>
                     </div>
                </div>

                 <!-- Mobile Counter -->
                 <div class="col-12 text-center lt-md">
                     <div class="text-subtitle1 text-white-70 text-uppercase">
                         TOTAL DE PEDIDOS: <span class="text-gold text-weight-bold">{{ filteredOrders.length }}</span>
                     </div>
                 </div>
            </div>
         </q-card-section>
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
    <!-- Dialog de Confirmação de Status -->
    <q-dialog v-model="showConfirmDialog" persistent backdrop-filter="blur(4px)">
      <q-card class="glass-purple border-gold" style="min-width: 350px; border-radius: 20px;">
        <q-card-section class="column items-center q-pb-none q-pt-lg">
          <q-avatar icon="warning" color="warning" text-color="dark" size="60px" class="shadow-5 q-mb-md" />
          <div class="text-h5 text-weight-bold text-white text-center">Atenção!</div>
        </q-card-section>

        <q-card-section class="q-px-lg text-center">
          <p class="text-h6 text-white">
            Esta ação é <span class="text-weight-bold text-negative">IRREVERSÍVEL</span>.
          </p>
          <p class="text-subtitle1 text-white">
            Deseja realmente alterar o status para
            <span class="text-weight-bold text-uppercase" :class="pendingNewStatus === 'entregue' ? 'text-positive' : 'text-negative'">"{{ pendingNewStatus }}"</span>?
          </p>
        </q-card-section>

        <q-card-actions align="center" class="q-pb-lg q-px-lg">
          <q-btn
            push
            label="Voltar"
            color="white"
            text-color="dark"
            v-close-popup
            class="q-mr-sm shadow-3"
            no-caps
          />
          <q-btn
            push
            :label="pendingNewStatus === 'cancelado' ? 'Cancelar' : 'Confirmar'"
            :color="pendingNewStatus === 'cancelado' ? 'negative' : 'positive'"
            text-color="white"
            class="q-px-lg shadow-3"
            @click="confirmStatusChange"
            no-caps
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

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

    <admin-settings-dialog v-model="showSettingsDialog" />
  </q-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { useQuasar, date } from 'quasar';
import { useAuthStore } from 'src/stores/authStore';

import { useOrdersStore, OrderStatus } from 'src/stores/ordersStore';
import { useSettingsStore } from 'src/stores/settingsStore';
import { useDriversStore } from 'src/stores/driversStore';
import OrderCard from 'src/components/OrderCard.vue';
import AdminSettingsDialog from 'src/components/AdminSettingsDialog.vue';

const router = useRouter();
const $q = useQuasar();
const authStore = useAuthStore();
const ordersStore = useOrdersStore();
const settingsStore = useSettingsStore();
const driversStore = useDriversStore();

// Date Setup
const today = new Date();
const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);

const startDate = ref(date.formatDate(today, 'DD/MM/YYYY')); // Default to today for "Day View"
const endDate = ref(date.formatDate(today, 'DD/MM/YYYY'));

// Popup Refs for auto-close
const startDatePopup = ref<any>(null);
const endDatePopup = ref<any>(null);

const filterTab = ref<string>('all');
const showDriverSelector = ref(false);
const showSettingsDialog = ref(false);
const showConfirmDialog = ref(false); // New dialog state
const selectedOrderId = ref<string | null>(null);
const pendingNewStatus = ref<OrderStatus | ''>(''); // Track status to confirm

const ptBrLocale = {
  days: 'Domingo_Segunda_Terça_Quarta_Quinta_Sexta_Sábado'.split('_'),
  daysShort: 'Dom_Seg_Ter_Qua_Qui_Sex_Sáb'.split('_'),
  months: 'Janeiro_Fevereiro_Março_Abril_Maio_Junho_Julho_Agosto_Setembro_Outubro_Novembro_Dezembro'.split('_'),
  monthsShort: 'Jan_Fev_Mar_Abr_Mai_Jun_Jul_Ago_Set_Out_Nov_Dez'.split('_'),
  firstDayOfWeek: 0,
  format24h: true,
  pluralDay: 'dias'
};

// Computed properties
const orders = computed(() => ordersStore.orders);
const activeDrivers = computed(() => driversStore.drivers.filter(d => d.active));

// Helper to filter by date
const ordersInDateRange = computed(() => {
    let list = [...orders.value];

    if (startDate.value && endDate.value) {
        const start = date.extractDate(startDate.value, 'DD/MM/YYYY');
        const end = date.extractDate(endDate.value, 'DD/MM/YYYY');

        // Set hours for inclusive comparison
        start.setHours(0, 0, 0, 0);
        end.setHours(23, 59, 59, 999);

        list = list.filter(o => {
            if (!o.createdAt) return false;
            const orderDate = o.createdAt.toDate();
            return orderDate >= start && orderDate <= end;
        });
    }

    return list;
});


const filteredOrders = computed(() => {
  if (filterTab.value === 'all') {
    return ordersInDateRange.value;
  }
  return ordersInDateRange.value.filter(o => o.status === filterTab.value);
});


// Counts based on DATE RANGE
const totalOrdersCount = computed(() => ordersInDateRange.value.length);
const pendingCount = computed(() => ordersInDateRange.value.filter(o => o.status === 'pendente').length);
const preparingCount = computed(() => ordersInDateRange.value.filter(o => o.status === 'preparando').length);
const deliveryCount = computed(() => ordersInDateRange.value.filter(o => o.status === 'saiu_para_entrega').length);
const completedCount = computed(() => ordersInDateRange.value.filter(o => o.status === 'entregue').length);
const cancelledCount = computed(() => ordersInDateRange.value.filter(o => o.status === 'cancelado').length);

// Methods
const handleUpdateStatus = async (orderId: string, newStatus: OrderStatus) => {
  if (newStatus === 'saiu_para_entrega') {
    selectedOrderId.value = orderId;
    showDriverSelector.value = true;
    return;
  }

  // Confirmation for irreversible states
  if (newStatus === 'entregue' || newStatus === 'cancelado') {
      selectedOrderId.value = orderId;
      pendingNewStatus.value = newStatus;
      showConfirmDialog.value = true;
      return;
  }

  await processStatusUpdate(orderId, newStatus);
};

const confirmStatusChange = async () => {
    if (selectedOrderId.value && pendingNewStatus.value) {
        await processStatusUpdate(selectedOrderId.value, pendingNewStatus.value);
        showConfirmDialog.value = false;
        selectedOrderId.value = null;
        pendingNewStatus.value = '';
    }
};

const processStatusUpdate = async (orderId: string, newStatus: OrderStatus) => {
  const result = await ordersStore.updateOrderStatus(orderId, newStatus);

  if (result.success) {
    $q.notify({
      message: 'Status atualizado com sucesso!',
      color: 'positive',
      icon: 'check_circle',
      position: 'bottom'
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
      position: 'bottom'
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
    class: 'glass-purple border-gold text-white',
    dark: true,
    persistent: true,
    ok: {
      label: 'Confirmar',
      color: 'positive',
      push: true,
      textColor: 'white'
    },
    cancel: {
      label: 'Voltar',
      color: 'white',
      textColor: 'dark',
      push: true
    }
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

const toggleStore = (val: boolean) => {
    $q.dialog({
        title: val ? 'Abrir Loja' : 'Fechar Loja',
        message: val
            ? 'Tem certeza que deseja <span class="text-positive text-weight-bold">ABRIR</span> a loja para novos pedidos?'
            : 'Tem certeza que deseja <span class="text-negative text-weight-bold">FECHAR</span> a loja? Novos clientes não poderão fazer pedidos.',
        html: true,
        class: 'glass-purple border-gold text-gold',
        dark: true,
        persistent: true,
        ok: {
            label: val ? 'Abrir' : 'Fechar',
            color: val ? 'positive' : 'negative',
            push: true,
            textColor: 'white'
        },
        cancel: {
            label: 'Voltar',
            color: 'white',
            textColor: 'dark',
            push: true
        }
    }).onOk(async () => {
        const result = await settingsStore.toggleStoreStatus(val);
        if (result.success) {
            $q.notify({
                message: val ? 'Loja ABERTA com sucesso!' : 'Loja FECHADA com sucesso!',
                color: val ? 'positive' : 'warning',
                icon: val ? 'store' : 'lock',
                position: 'bottom',
                classes: 'glass-positive'
            });
        } else {
            $q.notify({ message: 'Erro ao alterar status', color: 'negative' });
        }
    }).onCancel(() => {
        // Enforce the old value visually if cancelled (optional, but good UX if v-model updated eagerly)
        // With q-toggle :model-value (one-way), it shouldn't visually update until store changes,
        // but if it does, we might need a force update.
        // For now, since we use :model-value="settingsStore.storeOpen", it should remain correct.
    });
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

/* Custom Date Picker Styling */
:deep(.q-date__calendar-item button.bg-gold) {
    background: transparent !important;
    border: 2px solid #f1c207 !important;
    color: #f1c207 !important;
    font-weight: bold;
}

:deep(.q-date__calendar-item button.bg-gold .q-btn__content) {
    color: #f1c207 !important;
}

:deep(.q-date__header) {
    color: white !important;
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
  border: 1px solid rgba(241, 194, 7, 0.3); // Default border
  // No glass-purple here by default on ALL, handled by dynamic classes

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 16px rgba(0, 0, 0, 0.2);
  }
}

// Active States for Cards
.active-card {
    background: linear-gradient(135deg, #424242 0%, #212121 100%) !important; /* Neutral Dark for "Todos" */
    border-color: #f1c207 !important;
    box-shadow: 0 0 15px rgba(241, 194, 7, 0.4);
}

.active-card-warning {
    background: linear-gradient(135deg, #ff9800 0%, #f57c00 100%) !important; /* Visual Orange for Warning/Pending */
    border-color: #fff !important;
    box-shadow: 0 0 15px rgba(255, 152, 0, 0.5);
}

.active-card-info {
    background: linear-gradient(135deg, #31CCEC 0%, #26a69a 100%) !important;
    border-color: #fff !important;
}

.active-card-purple {
    background: linear-gradient(135deg, #ab47bc 0%, #8e24aa 100%) !important;
    border-color: #fff !important;
}

.active-card-positive {
     background: linear-gradient(135deg, #21ba45 0%, #1b5e20 100%) !important;
     border-color: #fff !important;
}

.active-card-negative {
     background: linear-gradient(135deg, #c10015 0%, #8c000f 100%) !important;
     border-color: #fff !important;
}


// Date Input Style override
:deep(.input-gold-border .q-field__control) {
    border-radius: 8px;
}

.hover-effect:hover {
    background: rgba(255, 255, 255, 0.05);
}

.border-bottom-gold {
    border-bottom: 1px solid rgba(241, 194, 7, 0.2);
}
</style>
