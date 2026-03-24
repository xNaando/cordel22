<template>
  <q-page class="driver-dashboard">
    <div class="page-header q-mb-md">
      <div class="container q-px-md q-py-lg">
        <h1 class="text-h4 text-weight-bold text-gold text-shadow q-my-none">Entregas</h1>
        <div class="text-caption text-white-70">Painel do Motoqueiro</div>
      </div>
    </div>

    <div class="container q-px-md">
       <!-- Stats Grid -->
      <div class="row q-col-gutter-md q-mb-lg">
        <div class="col-6">
          <q-card class="stats-card glass-card border-secondary">
            <q-card-section class="column items-center justify-center q-pa-sm">
              <div class="text-caption text-gold text-uppercase text-weight-bold">Ativas</div>
              <div class="text-h3 text-weight-bold text-white">{{ activeOrdersCount }}</div>
              <q-icon name="two_wheeler" color="gold" size="20px" class="q-mt-xs opacity-50" />
            </q-card-section>
          </q-card>
        </div>
        <div class="col-6">
          <q-card class="stats-card glass-card border-secondary">
            <q-card-section class="column items-center justify-center q-pa-sm">
              <div class="text-caption text-gold text-uppercase text-weight-bold">Hoje</div>
              <div class="text-h3 text-weight-bold text-white">{{ completedTodayCount }}</div>
              <q-icon name="check_circle" color="gold" size="20px" class="q-mt-xs opacity-50" />
            </q-card-section>
          </q-card>
        </div>
      </div>

      <!-- Loading State -->
      <div v-if="ordersStore.loading" class="flex flex-center q-py-xl">
        <q-spinner-orbit color="gold" size="50px" />
      </div>

      <!-- Empty State -->
      <div v-else-if="orders.length === 0" class="column items-center justify-center q-py-xl text-white-70">
        <q-icon name="pending_actions" size="80px" color="gold" class="opacity-50 q-mb-md" />
        <div class="text-h6 text-white text-center text-weight-bold">Tudo tranquilo!</div>
        <div class="text-body2 text-center" style="max-width: 250px">Você não tem entregas ativas no momento. Aguarde novos pedidos.</div>
      </div>

      <!-- Orders List -->
      <div v-else class="column q-gutter-y-md q-pb-xl">
        <div v-for="order in orders" :key="order.id">
          <q-card class="order-card-mobile glass-card border-secondary no-shadow transition-swing">
            <div class="card-header q-pa-md border-bottom-secondary-light row justify-between items-center">
                <div>
                   <div class="row items-center">
                        <span class="text-h6 text-gold text-weight-bold q-mr-sm">#{{ order.id.slice(-4).toUpperCase() }}</span>
                        <q-badge color="positive" text-color="white" class="text-weight-bold">
                            R$ {{ order.total.toFixed(2) }}
                        </q-badge>
                   </div>
                     <div class="text-caption text-white-70">{{ formatDate(order.createdAt) }}</div>
                </div>
                <div class="row items-center q-gutter-x-sm">
                    <q-badge
                        v-if="order.paymentStatus === 'approved' || order.paid === true"
                        color="positive"
                        text-color="white"
                        class="q-py-xs q-px-sm text-weight-bold shadow-2"
                        style="font-size: 0.8rem; border: 1px solid #fff;"
                    >
                        PAGO
                    </q-badge>
                    <q-chip
                        :color="getStatusColor(order.status)"
                        text-color="white"
                        icon="two_wheeler"
                        class="text-weight-bold shadow-2"
                    >
                        {{ getStatusLabel(order.status) }}
                    </q-chip>
                </div>
            </div>

            <q-card-section class="q-pa-md">
              <!-- Customer Info -->
              <!-- Customer Name -->
              <div class="row items-center q-mb-sm">
                  <q-avatar icon="person" color="white-10" text-color="gold" size="md" class="q-mr-md" />
                  <div class="text-subtitle1 text-white text-weight-bold">{{ order.customerName }}</div>
              </div>

              <!-- Phone (Styled like Address) -->
              <div class="phone-box bg-white-05 border-secondary-dashed rounded-borders q-pa-sm q-mb-md row items-center relative-position">
                   <q-icon name="phone" color="gold" size="24px" class="q-mr-md" />
                   <div class="col">
                       <div class="text-body2 text-white text-weight-medium">{{ order.customerPhone }}</div>
                   </div>
                   <q-btn flat round dense color="gold" icon="content_copy" size="sm" class="absolute-top-right q-ma-xs" @click="copyToClipboard(order.customerPhone, 'Telefone copiado!')" />
              </div>

              <!-- Address (Highlighted) -->
              <div class="address-box bg-white-05 border-secondary-dashed rounded-borders q-pa-sm q-mb-md row items-center relative-position">
                   <q-icon name="location_on" color="gold" size="24px" class="q-mr-md" />
                   <div class="col">
                       <div class="text-body2 text-white text-weight-medium" style="line-height: 1.4">{{ order.customerAddress }}</div>
                   </div>
                    <q-btn flat round dense color="gold" icon="content_copy" size="sm" class="absolute-top-right q-ma-xs" @click="copyToClipboard(order.customerAddress, 'Endereço copiado!')" />
              </div>

              <!-- Actions -->
              <div class="row q-col-gutter-sm">
                  <div class="col-6">
                      <q-btn
                        :href="`https://wa.me/55${order.customerPhone.replace(/\D/g, '')}`"
                        target="_blank"
                        class="full-width btn-glass-green text-weight-bold"
                        icon="chat"
                        label="WhatsApp"
                        no-caps
                    />
                  </div>
                  <div class="col-6">
                       <q-btn
                        :href="`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.customerAddress)}`"
                        target="_blank"
                        class="full-width btn-glass-blue text-weight-bold"
                        icon="map"
                        label="Mapa"
                        no-caps
                    />
                  </div>
              </div>
            </q-card-section>

            <q-expansion-item
              expand-separator
              icon="assignment"
              label="Ver Itens do Pedido"
              header-class="text-white bg-white-05"
              expand-icon-class="text-gold"
              class="border-top-secondary-light"
            >
              <q-card class="bg-transparent">
                <q-card-section class="q-pa-md">
                     <q-list dark separator>
                        <q-item v-for="item in order.items" :key="item.id" class="q-px-none column items-start">
                           <div class="row full-width justify-between items-center">
                              <q-item-section>
                                  <q-item-label class="text-white">{{ item.quantity }}x <span class="text-weight-bold">{{ item.productName }}</span></q-item-label>
                              </q-item-section>
                              <q-item-section side>
                                  <q-item-label class="text-gold text-weight-bold">
                                    R$ {{ ((item.price + (item.selectedAddons || []).reduce((a,b)=>a+(b.price*b.quantity),0)) * item.quantity).toFixed(2) }}
                                  </q-item-label>
                              </q-item-section>
                           </div>

                             <!-- Accompaniments Display -->
                            <div v-if="item.selectedAccompaniments && item.selectedAccompaniments.length > 0" class="q-pl-md full-width q-mb-xs">
                                <div v-for="acc in item.selectedAccompaniments" :key="acc.id" class="text-caption text-purple-3 row items-center">
                                    <q-icon name="restaurant_menu" size="10px" color="purple-3" class="q-mr-xs" />
                                    {{ acc.quantity }}x {{ acc.name }}
                                </div>
                            </div>

                             <!-- Addons Display -->
                            <div v-if="item.selectedAddons && item.selectedAddons.length > 0" class="q-pl-md full-width q-mb-sm">
                                <div v-for="addon in item.selectedAddons" :key="addon.id" class="text-caption text-grey-4 row items-center">
                                    <q-icon name="add_circle" size="10px" color="gold" class="q-mr-xs" />
                                    {{ addon.quantity }}x {{ addon.name }}
                                </div>
                            </div>
                        </q-item>
                     </q-list>
                     <div class="row justify-between q-mt-md border-top-secondary-light q-pt-sm">
                         <div class="text-subtitle1 text-white">Total</div>
                         <div class="text-h6 text-gold text-weight-bold">R$ {{ order.total.toFixed(2) }}</div>
                     </div>
                </q-card-section>
              </q-card>
            </q-expansion-item>
          </q-card>
        </div>
      </div>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue';
import { useAuthStore } from 'src/stores/authStore';
import { useOrdersStore } from 'src/stores/ordersStore';
import { useQuasar, date as qDate } from 'quasar';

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

const getStatusColor = (status: string) => status === 'entregue' ? 'positive' : 'warning'; // 'warning' aligns with gold/amber usually, or use 'purple'
const getStatusLabel = (status: string) => status === 'entregue' ? 'Entregue' : 'Em Rota';

const formatDate = (timestamp: any) => {
    if(!timestamp) return '';
    return qDate.formatDate(timestamp.toDate(), 'HH:mm');
}

const copyToClipboard = (text: string, message: string) => {
  navigator.clipboard.writeText(text).then(() => {
    $q.notify({
      message,
      color: 'positive',
      icon: 'check',
      timeout: 1500,
      position: 'bottom'
    });
  }).catch(() => {
    $q.notify({
      message: 'Erro ao copiar',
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

<style scoped lang="scss">
// Make sure to inherit global page background if set, or set it here
.driver-dashboard {
  min-height: 100vh;
  // If no global background, uncomment:
  // background: linear-gradient(135deg, #1a0b2e 0%, #2d1b4e 100%);
}

.container {
  max-width: 600px; // Mobile friendly width
  margin: 0 auto;
}

.page-header {
    background: linear-gradient(to bottom, rgba(44, 17, 55, 0.95), transparent);
}

// Utility Classes for Theme
.glass-card {
    background: rgba(12, 34, 20, 0.85); // Green tint
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border: 1px solid rgba(255, 255, 255, 0.05);
}

.border-secondary {
    border: 1px solid rgba(211, 47, 47, 0.3);
}

.border-bottom-secondary-light {
    border-bottom: 1px solid rgba(211, 47, 47, 0.15);
}

.border-top-secondary-light {
    border-top: 1px solid rgba(211, 47, 47, 0.15);
}

.border-secondary-dashed {
    border: 1px dashed rgba(211, 47, 47, 0.4);
}

.text-secondary { color: #2c1137 !important; }
.bg-secondary { background: #2c1137 !important; }

.text-gold { color: #f1c207 !important; }

.text-white-70 { color: rgba(255, 255, 255, 0.7); }
.bg-white-05 { background: rgba(255, 255, 255, 0.05); }
.bg-white-10 { background: rgba(255, 255, 255, 0.1); }

.opacity-50 { opacity: 0.5; }

.stats-card {
    border-radius: 16px;
    transition: transform 0.2s;
    &:active { transform: scale(0.98); }
}

.order-card-mobile {
    border-radius: 20px;
    overflow: hidden;
}

// Custom specialized buttons for quick actions
.btn-glass-green {
    background: rgba(76, 175, 80, 0.2);
    color: #81c784;
    border: 1px solid rgba(76, 175, 80, 0.3);
}

.btn-glass-blue {
    background: rgba(33, 150, 243, 0.2);
    color: #64b5f6;
    border: 1px solid rgba(33, 150, 243, 0.3);
}

.hover-text-gold:hover {
    color: #f1c207 !important;
    .text-white-70 { color: #f1c207 !important; }
}
</style>
