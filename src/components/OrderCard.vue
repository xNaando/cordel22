<template>
  <q-card class="order-card glass-purple">
    <q-card-section class="border-gold text-white" style="border-radius: 12px 12px 0 0;">
      <div class="row items-center justify-between">
        <div>
          <div class="text-h6 text-gold text-shadow">Pedido #{{ order.id.slice(-6).toUpperCase() }}</div>
          <div class="text-caption">{{ formatDate(order.createdAt) }}</div>
        </div>

        <div class="row items-center q-gutter-x-sm">
             <q-badge
                v-if="order.paymentStatus === 'approved' || order.paid === true"
                color="positive"
                text-color="white"
                class="q-py-xs q-px-sm text-weight-bold shadow-2"
                style="font-size: 0.8rem; border: 1px solid #fff;"
            >
                <q-icon name="verified" class="q-mr-xs" /> PAGO
            </q-badge>
             <q-chip
              :color="getStatusColor(order.status)"
              text-color="white"
              :icon="getStatusIcon(order.status)"
            >
              {{ getStatusLabel(order.status) }}
            </q-chip>
            <q-btn
              flat
              round
              dense
              icon="print"
              color="white"
              size="sm"
              @click.stop="printOrder"
            >
              <q-tooltip>Imprimir pedido</q-tooltip>
            </q-btn>
        </div>
      </div>
    </q-card-section>

    <q-card-section>
      <div class="text-subtitle2 text-weight-bold q-mb-sm text-gold">Cliente</div>
      <div class="q-mb-xs"><q-icon name="person" /> {{ order.customerName }}</div>
      <div class="q-mb-xs"><q-icon name="phone" /> {{ order.customerPhone }}</div>
      <div><q-icon name="location_on" /> {{ order.customerAddress }}</div>
    </q-card-section>

    <q-separator />

    <q-card-section>
      <div class="text-subtitle2 text-weight-bold q-mb-sm text-gold">Itens do Pedido</div>
      <q-list dense>
        <q-item v-for="item in order.items" :key="item.id" class="column items-start">
          <div class="row full-width justify-between items-center">
             <q-item-section>
                <q-item-label>{{ item.quantity }}x {{ item.productName }}</q-item-label>
             </q-item-section>
             <q-item-section side>
                <q-item-label>
                    R$ {{ ((item.price + (item.selectedAddons || []).reduce((a,b)=>a+(b.price*b.quantity),0)) * item.quantity).toFixed(2) }}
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

          <div v-if="item.observation" class="q-pl-md q-mt-xs text-caption text-italic text-white-70 full-width">
            <q-icon name="comment" size="12px" color="secondary" class="q-mr-xs" />
            {{ item.observation }}
          </div>
        </q-item>
      </q-list>
    </q-card-section>

    <q-separator />

    <q-card-section>
      <div class="row items-center justify-between">
        <div class="text-h6 text-weight-bold text-white text-shadow">Total</div>
        <div class="text-h6 text-gold text-weight-bold text-shadow">
          R$ {{ order.total.toFixed(2) }}
        </div>
      </div>
    </q-card-section>
    <q-card-section v-if="order.driverName" class="glass-purple border-gold q-ma-sm" style="border-radius: 10px;">
      <div class="row items-center">
        <q-icon name="two_wheeler" color="gold" size="24px" class="q-mr-sm" />
        <div class="text-subtitle2 text-white">Entregador: <span class="text-weight-bold text-gold">{{ order.driverName }}</span></div>
      </div>
    </q-card-section>

    <q-card-actions v-if="showActions" align="center" class="q-px-md q-pb-md column q-gutter-y-sm">
      <q-btn-dropdown
        label="Alterar Status"
        icon="update"
        class="full-width btn-gold"
        content-class="glass-purple"
        cover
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

      <q-btn
        v-if="order.driverId"
        color="negative"
        label="Desvincular Motoqueiro"
        icon="person_remove"
        text-color="white"
        class="full-width"
        @click="$emit('unassign-driver', order.id)"
      />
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

const emit = defineEmits(['update-status', 'unassign-driver']);

const driversStore = useDriversStore();
const activeDrivers = computed(() => driversStore.drivers.filter(d => d.active));

const availableStatuses = [
  { value: 'pendente', label: 'Pendente', icon: 'schedule', color: 'orange' },
  { value: 'preparando', label: 'Preparando', icon: 'restaurant', color: 'blue' },
  { value: 'saiu_para_entrega', label: 'Saiu para Entrega', icon: 'two_wheeler', color: 'purple' },
  { value: 'entregue', label: 'Entregue', icon: 'check_circle', color: 'green' },
  { value: 'cancelado', label: 'Cancelado', icon: 'cancel', color: 'red' }
];

const getStatusColor = (status: OrderStatus): string => {
  const colors: Record<OrderStatus, string> = {
    pendente: 'orange',
    preparando: 'blue',
    saiu_para_entrega: 'purple',
    entregue: 'green',
    cancelado: 'red',
    // English Mapping
    pending: 'orange',
    preparing: 'blue',
    ready: 'purple', // approximate
    delivery: 'purple',
    completed: 'green',
    cancelled: 'red',
    online_pending: 'orange'
  };
  return colors[status];
};

const getStatusIcon = (status: OrderStatus): string => {
  const icons: Record<OrderStatus, string> = {
    pendente: 'schedule',
    preparando: 'restaurant',
    saiu_para_entrega: 'two_wheeler',
    entregue: 'check_circle',
    cancelado: 'cancel',
    // English Mapping
    pending: 'schedule',
    preparing: 'restaurant',
    ready: 'two_wheeler',
    delivery: 'two_wheeler',
    completed: 'check_circle',
    cancelled: 'cancel',
    online_pending: 'schedule'
  };
  return icons[status];
};

const getStatusLabel = (status: OrderStatus): string => {
  const labels: Record<OrderStatus, string> = {
    pendente: 'Pendente',
    preparando: 'Preparando',
    saiu_para_entrega: 'Saiu para Entrega',
    entregue: 'Entregue',
    cancelado: 'Cancelado',
    // English Mapping
    pending: 'Pendente',
    preparing: 'Preparando',
    ready: 'Saiu para Entrega',
    delivery: 'Saiu para Entrega',
    completed: 'Entregue',
    cancelled: 'Cancelado',
    online_pending: 'Pendente'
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

const paymentLabels: Record<string, string> = {
  money: 'Dinheiro',
  pix: 'PIX',
  card: 'Cartão',
  online: 'Online',
  online_pix: 'PIX Online',
  online_credit_card: 'Cartão de Crédito',
  delivery_money: 'Dinheiro na Entrega',
  delivery: 'Entrega',
  online_payment: 'Pagamento Online'
};

const printOrder = () => {
  const order = props.order;
  const orderId = order.id.slice(-6).toUpperCase();

  let itemsHtml = '';
  let subtotal = 0;

  for (const item of order.items) {
    const addonsTotal = (item.selectedAddons || []).reduce((a, b) => a + (b.price * b.quantity), 0);
    const itemTotal = (item.price + addonsTotal) * item.quantity;
    subtotal += itemTotal;

    itemsHtml += `
      <div class="item-row">
        <span>${item.quantity}x ${item.productName}</span>
        <span>R$${itemTotal.toFixed(2).replace('.', ',')}</span>
      </div>`;

    for (const acc of (item.selectedAccompaniments || [])) {
      itemsHtml += `<div class="item-detail">&bull; ${acc.quantity}x ${acc.name}</div>`;
    }

    for (const addon of (item.selectedAddons || [])) {
      itemsHtml += `<div class="item-detail">+ ${addon.quantity}x ${addon.name} (R$${addon.price.toFixed(2).replace('.', ',')})</div>`;
    }

    if (item.observation) {
      itemsHtml += `<div class="item-obs">Obs: ${item.observation}</div>`;
    }
  }

  const deliveryFee = order.deliveryFee || 0;
  const paymentLabel = paymentLabels[order.paymentMethod] || order.paymentMethod;
  const isPaid = order.paymentStatus === 'approved' || order.paid === true;

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Pedido #${orderId}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Courier New', Courier, monospace;
      font-size: 15px;
      font-weight: bold;
      width: 100%;
      padding: 2mm 3mm;
      color: #000;
      background: #fff;
      word-break: break-word;
      overflow-wrap: break-word;
    }
    .center { text-align: center; }
    .right { text-align: right; }
    .bold { font-weight: bold; }
    .store-name { font-size: 17px; font-weight: bold; text-align: center; margin-bottom: 2px; }
    .order-id { font-size: 26px; font-weight: bold; text-align: center; margin: 6px 0; }
    .customer-name { font-size: 20px; font-weight: bold; text-align: center; margin-bottom: 2px; }
    .delivery-type { font-size: 15px; text-align: center; margin-bottom: 4px; }
    .divider { border: none; border-top: 1px dashed #000; margin: 6px 0; }
    .label-row { display: flex; justify-content: space-between; margin: 2px 0; }
    .address-block { margin: 2px 0; }
    .address-block .label { font-weight: bold; }
    .item-row { display: flex; justify-content: space-between; margin: 4px 0 1px 0; font-weight: bold; }
    .item-detail { padding-left: 12px; font-size: 15px; margin: 1px 0; }
    .item-obs { padding-left: 12px; font-size: 15px; font-style: italic; color: #000; margin: 1px 0; }
    .subtotal-row { display: flex; justify-content: space-between; margin: 2px 0; }
    .total-row { display: flex; justify-content: space-between; font-weight: bold; font-size: 18px; margin: 4px 0; }
    .footer { font-size: 15px; margin-top: 2px; }
    @media print {
      body { margin: 0; padding: 0; }
      @page { margin: 3mm 2mm; size: 58mm auto; }
    }
  </style>
</head>
<body>
  <div class="store-name">Açaí Cordel de Luzia</div>
  <hr class="divider">
  <div class="order-id">#${orderId}</div>
  <div class="customer-name">${order.customerName}</div>
  <div class="delivery-type">Entrega</div>
  <hr class="divider">
  <div class="address-block">
    <span class="label">Endereço  </span>${order.customerAddress}
  </div>
  ${order.customerPhone ? `<div class="address-block"><span class="label">Telefone  </span>${order.customerPhone}</div>` : ''}
  <hr class="divider">
  ${itemsHtml}
  <hr class="divider">
  <div class="subtotal-row"><span>Subtotal</span><span>R$${subtotal.toFixed(2).replace('.', ',')}</span></div>
  <div class="subtotal-row"><span>Taxa de entrega</span><span>R$${deliveryFee.toFixed(2).replace('.', ',')}</span></div>
  <hr class="divider">
  <div class="total-row"><span>Total do pedido</span><span>R$${order.total.toFixed(2).replace('.', ',')}</span></div>
  <div class="subtotal-row"><span>Pagamento via ${paymentLabel}</span><span>R$${order.total.toFixed(2).replace('.', ',')}</span></div>
  <div class="subtotal-row"><span>Cobrar do cliente</span><span>${isPaid ? 'R$0,00' : `R$${order.total.toFixed(2).replace('.', ',')}`}</span></div>
  <hr class="divider">
  <div class="footer">Horário do pedido: ${formatDate(order.createdAt)}</div>
  <div style="margin-top: 16px;"></div>
</body>
</html>`;

  const printWindow = window.open('', '_blank', 'width=400,height=700');
  if (printWindow) {
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 500);
  }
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
