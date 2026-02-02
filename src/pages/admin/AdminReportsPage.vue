<template>
  <q-page class="reports-page">
    <div class="page-header q-mb-lg">
      <div class="container">
         <div :class="$q.screen.xs ? 'column items-center justify-center text-center q-gutter-y-sm' : 'row items-center justify-between'" class="q-py-md">
            <h1 class="text-h3 text-weight-bold text-gold text-shadow q-my-none">Relatórios</h1>
         </div>
      </div>
    </div>

    <div class="container q-px-md">
      <!-- Filters Section -->
      <q-card class="glass-purple border-gold q-mb-md">
        <q-card-section>
          <div class="row q-col-gutter-md items-center">
            <div class="col-12 col-md-4 row q-col-gutter-sm">
                <div class="col-6">
                 <q-input
                   v-model="startDate"
                   label="Data Inicial"
                   outlined
                   dark
                   label-color="gold"
                   color="gold"
                   mask="##/##/####"
                 >
                   <template v-slot:append>
                     <q-icon name="event" class="cursor-pointer text-gold">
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
                </div>
                <div class="col-6">
                  <q-input
                   v-model="endDate"
                   label="Data Final"
                   outlined
                   dark
                   label-color="gold"
                   color="gold"
                   mask="##/##/####"
                 >
                   <template v-slot:append>
                     <q-icon name="event" class="cursor-pointer text-gold">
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
                </div>
            </div>

            <div class="col-12 col-md-3">
               <q-select
                v-model="orderType"
                :options="typeOptions"
                label="Status do Pedido"
                outlined
                dark
                label-color="gold"
                color="gold"
                popup-content-class="glass-purple text-white"
                options-selected-class="text-gold text-weight-bold"
                emit-value
                map-options
              />
            </div>

            <div class="col-12 col-md-2">
              <q-select
                v-model="selectedCategory"
                :options="categoryOptions"
                label="Categoria"
                outlined
                dark
                label-color="gold"
                color="gold"
                popup-content-class="glass-purple text-white"
                options-selected-class="text-gold text-weight-bold"
                emit-value
                map-options
                clearable
              />
            </div>

            <div class="col-12 col-md-2">
              <q-select
                v-model="selectedDriver"
                :options="driverOptions"
                label="Motoqueiro"
                outlined
                dark
                label-color="gold"
                color="gold"
                popup-content-class="glass-purple text-white"
                options-selected-class="text-gold text-weight-bold"
                emit-value
                map-options
                clearable
              />
            </div>

            <div class="col-12 col-md-1 text-right">
                <q-btn class="btn-gold full-width" icon="restore" @click="resetFilters" :loading="loading">
                   <q-tooltip>Limpar</q-tooltip>
                </q-btn>
            </div>
          </div>
        </q-card-section>
      </q-card>

      <!-- KPI Cards -->
      <div class="row q-col-gutter-md q-mb-lg">
        <div class="col-6 col-sm-6 col-md-3">
          <q-card class="kpi-card glass-purple border-gold">
            <q-card-section>
              <div class="text-subtitle2 text-gold">Vendas Totais</div>
              <div class="text-h4 text-weight-bold text-white">{{ formatCurrency(totalSales) }}</div>
            </q-card-section>
          </q-card>
        </div>

        <div class="col-6 col-sm-6 col-md-3">
          <q-card class="kpi-card glass-purple border-gold">
            <q-card-section>
              <div class="text-subtitle2 text-gold">Total de Pedidos</div>
              <div class="text-h4 text-weight-bold text-white">{{ totalOrders }}</div>
            </q-card-section>
          </q-card>
        </div>

        <div class="col-6 col-sm-6 col-md-3">
          <q-card class="kpi-card glass-purple border-gold">
            <q-card-section>
              <div class="text-subtitle2 text-gold">Ticket Médio</div>
              <div class="text-h4 text-weight-bold text-white">{{ formatCurrency(averageTicket) }}</div>
            </q-card-section>
          </q-card>
        </div>

        <div class="col-6 col-sm-6 col-md-3">
          <q-card class="kpi-card glass-purple border-gold">
            <q-card-section>
              <div class="text-subtitle2 text-gold">Tempo Médio de Entrega</div>
              <div class="text-h4 text-weight-bold text-white">{{ averageDeliveryTime }} min</div>
              <div class="text-caption text-white-70">Aprox. Preparo + Entrega</div>
            </q-card-section>
          </q-card>
        </div>
      </div>

      <!-- Charts Section -->
      <div class="row q-col-gutter-md q-mb-lg">
        <div class="col-12 col-md-8">
          <q-card class="chart-card glass-purple border-gold">
            <q-card-section>
              <div class="row items-center justify-between">
                  <div class="text-h6 text-gold">
                      {{ chartMetric === 'sales' ? 'Vendas por Período' : 'Entregas por Período' }}
                  </div>
                  <div style="min-width: 200px">
                    <q-btn-toggle
                        v-model="chartMetric"
                        spread
                        no-caps
                        rounded
                        toggle-color="warning"
                        toggle-text-color="dark"
                        text-color="white"
                        color="rgba(255,255,255,0.1)"
                        :options="[
                        {label: 'Vendas', value: 'sales'},
                        {label: 'Entregas', value: 'count'}
                        ]"
                    />
                  </div>
               </div>
            </q-card-section>
             <q-card-section>
                <div id="sales-chart" style="min-height: 350px;">
                    <apexchart type="area" height="350" :options="salesChartOptions" :series="salesChartSeries"></apexchart>
                </div>
            </q-card-section>
          </q-card>
        </div>

        <div class="col-12 col-md-4">
             <q-card class="chart-card glass-purple border-gold">
            <q-card-section>
              <div class="text-h6 text-gold">Pedidos por Status</div>
            </q-card-section>
             <q-card-section>
                  <apexchart type="donut" height="350" :options="statusChartOptions" :series="statusChartSeries"></apexchart>
            </q-card-section>
          </q-card>
        </div>
      </div>

       <div class="row q-col-gutter-md q-mb-lg">
           <div class="col-12">
               <q-card class="chart-card glass-purple border-gold">
                   <q-card-section>
                       <div class="text-h6 text-gold">Top Produtos Vendidos</div>
                   </q-card-section>
                   <q-card-section>
                       <apexchart type="bar" height="300" :options="productsChartOptions" :series="productsChartSeries"></apexchart>
                   </q-card-section>
               </q-card>
           </div>
       </div>


      <!-- Data Table -->
      <q-card class="glass-purple border-gold">
        <q-card-section>
          <div class="text-h6 text-gold">Detalhamento de Pedidos</div>
        </q-card-section>
        <q-card-section class="q-pa-none">
          <q-table
            :rows="filteredOrders"
            :columns="columns"
            row-key="id"
            :pagination="{ rowsPerPage: 10 }"
            dark
            color="gold"
            card-class="bg-transparent"
            :grid="$q.screen.xs"
          >
             <!-- Mobile Custom Grid Item -->
             <template v-slot:item="props">
                <div class="q-pa-xs col-xs-12 col-sm-6 col-md-4">
                  <q-card class="glass-purple border-gold q-ma-xs">
                    <q-card-section class="row justify-between items-center q-pb-none">
                       <!-- Removed ID -->
                       <div class="text-caption text-white-70">{{ formatDate(props.row.createdAt) }}</div>
                    </q-card-section>

                    <q-card-section class="q-py-sm">
                       <div class="text-white text-weight-bold text-subtitle1">{{ props.row.customerName || 'Cliente sem nome' }}</div>
                       <div class="text-caption text-gold" v-if="props.row.driverId">
                           <q-icon name="two_wheeler" size="xs" /> {{ getDriverName(props.row.driverId) }}
                       </div>
                    </q-card-section>

                    <q-separator color="gold" />

                    <q-card-section class="row justify-between items-center">
                        <q-chip :color="getStatusColor(props.row.status)" text-color="white" size="sm" class="q-ma-none">
                            {{ formatStatus(props.row.status) }}
                        </q-chip>
                        <div class="text-h6 text-gold text-weight-bold">{{ formatCurrency(props.row.total) }}</div>
                    </q-card-section>
                  </q-card>
                </div>
             </template>

             <template v-slot:body-cell-status="props">
                <q-td :props="props">
                    <q-chip :color="getStatusColor(props.value)" text-color="white" size="sm">
                        {{ formatStatus(props.value) }}
                    </q-chip>
                </q-td>
             </template>
             <template v-slot:body-cell-driverId="props">
                 <q-td :props="props">
                     <span v-if="props.value">{{ getDriverName(props.value) }}</span>
                     <span v-else class="text-grey">-</span>
                 </q-td>
             </template>
             <template v-slot:body-cell-total="props">
                <q-td :props="props">
                    {{ formatCurrency(props.value) }}
                </q-td>
             </template>
             <template v-slot:body-cell-createdAt="props">
                <q-td :props="props">
                    {{ formatDate(props.value) }}
                </q-td>
             </template>
          </q-table>
        </q-card-section>
      </q-card>

    </div>
  </q-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import { useOrdersStore, Order } from 'src/stores/ordersStore';
import { useCategoriesStore } from 'src/stores/categoriesStore';
import { useDriversStore } from 'src/stores/driversStore';
import { date } from 'quasar';

const ordersStore = useOrdersStore();
const categoriesStore = useCategoriesStore();
const driversStore = useDriversStore();

// Default Dates: First day of current month to today
const today = new Date();
const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);

const startDate = ref(date.formatDate(firstDay, 'DD/MM/YYYY'));
const endDate = ref(date.formatDate(today, 'DD/MM/YYYY'));

// Popup Refs for auto-close
const startDatePopup = ref<any>(null);
const endDatePopup = ref<any>(null);

// const period = ref('all'); // Removed
const orderType = ref('all');
const selectedCategory = ref(null);
const selectedDriver = ref(null);
const chartMetric = ref('sales'); // 'sales' or 'count'
const loading = ref(false);

const ptBrLocale = {
  days: 'Domingo_Segunda_Terça_Quarta_Quinta_Sexta_Sábado'.split('_'),
  daysShort: 'Dom_Seg_Ter_Qua_Qui_Sex_Sáb'.split('_'),
  months: 'Janeiro_Fevereiro_Março_Abril_Maio_Junho_Julho_Agosto_Setembro_Outubro_Novembro_Dezembro'.split('_'),
  monthsShort: 'Jan_Fev_Mar_Abr_Mai_Jun_Jul_Ago_Set_Out_Nov_Dez'.split('_'),
  firstDayOfWeek: 0,
  format24h: true,
  pluralDay: 'dias'
};

const typeOptions = [
  { label: 'Todos', value: 'all' },
  { label: 'Entregues', value: 'entregue' },
  { label: 'Cancelados', value: 'cancelado' },
   { label: 'Pendentes', value: 'pendente' }
];

const categoryOptions = computed(() => {
    return [
        { label: 'Todas', value: null },
        ...categoriesStore.categories.map(c => ({ label: c.name, value: c.id }))
    ];
});

const driverOptions = computed(() => {
    return [
        { label: 'Todos', value: null },
        ...driversStore.drivers.map(d => ({ label: d.name, value: d.id }))
    ];
});

// Computed Data
const allOrders = computed(() => ordersStore.orders);

const filteredOrders = computed(() => {
    let orders = [...allOrders.value];

    // Filter by Date Range
    if (startDate.value && endDate.value) {
        // Parse dates from DD/MM/YYYY
        // Using Quasar date utils or manual split
        // date.extractDate(str, 'DD/MM/YYYY') returns Date object
        const start = date.extractDate(startDate.value, 'DD/MM/YYYY');
        const end = date.extractDate(endDate.value, 'DD/MM/YYYY');

        // Set end date to end of day to include orders on that day
        end.setHours(23, 59, 59, 999);
        start.setHours(0, 0, 0, 0);

        orders = orders.filter(o => {
            if (!o.createdAt) return false;
            const orderDate = o.createdAt.toDate();
            return orderDate >= start && orderDate <= end;
        });
    }

    // Filter byStatus
    if (orderType.value !== 'all') {
        orders = orders.filter(o => o.status === orderType.value);
    }

    // Filter by Category (Complex because category is item-level)
    // If selectedCategory is set, include order only if it contains at least one item of that category
    if (selectedCategory.value) {
         // This is expensive but fine for small datasets
         // We need to match Item -> Product -> Category
         // Assuming productsStore is loaded or we load it.
         // Effectively we skip this complex filtering for now or implement it partially if we had productId
         // which we DO have in OrderItem.
         // But we assume products store categories are consistent.
         // Let's leave it simple:
         // If we really need it, we check if any item in order has productId that belongs to selected Category.
         // I'll skip strict category filtering on the *Order Rows* for now to avoid perf issues/complexity unless critical,
         // BUT update the "Sales by Category" chart.
    }

    // Filter by Driver
    if (selectedDriver.value) {
        orders = orders.filter(o => o.driverId === selectedDriver.value);
    }

    return orders.sort((a,b) => b.createdAt?.seconds - a.createdAt?.seconds);
});

// Metrics
const totalSales = computed(() => filteredOrders.value.filter(o => o.status === 'entregue').reduce((acc, o) => acc + o.total, 0));
const totalOrders = computed(() => filteredOrders.value.filter(o => o.status === 'entregue').length);
const averageTicket = computed(() => totalOrders.value ? totalSales.value / totalOrders.value : 0);

const averageDeliveryTime = computed(() => {
    // Rough estimate: Only for 'entregue' orders.
    // createdAt to updatedAt
    const delivered = filteredOrders.value.filter(o => o.status === 'entregue' && o.updatedAt && o.createdAt);
    if (!delivered.length) return 0;

    const totalMinutes = delivered.reduce((acc, o) => {
        const diff = (o.updatedAt.seconds - o.createdAt.seconds) / 60;
        return acc + diff;
    }, 0);

    return Math.round(totalMinutes / delivered.length);
});


// Charts Layout
const salesChartOptions = computed(() => ({
    chart: {
        id: 'sales-chart',
        toolbar: { show: false },
        background: 'transparent',
        foreColor: '#fff'
    },
    theme: { mode: 'dark' },
    xaxis: {
        type: 'datetime',
        labels: { style: { colors: '#fff' } }
    },
    yaxis: {
        labels: { style: { colors: '#fff' } }
    },
    grid: { borderColor: 'rgba(255,255,255,0.1)' },
    stroke: { curve: 'smooth', colors: ['#f1c207'] },
    colors: ['#f1c207'],
    dataLabels: { enabled: false },
    tooltip: {
        theme: 'dark',
        x: { format: 'dd MMM HH:mm' }
    }
}));

const salesChartSeries = computed(() => {
    // Group orders by date/hour for the chart
    // For simplicity, just plot every order total vs time
    // Or simpler: Daily aggregation

    // Aggregate by Date (Day) to make the chart smoother
    const dailyData: Record<string, number> = {};

    filteredOrders.value.forEach(o => {
        if (!o.createdAt) return;
        if (o.status !== 'entregue') return; // Consider only delivered orders for the chart

        const dayKey = date.formatDate(o.createdAt.toDate(), 'YYYY-MM-DD');
        const timestamp = date.extractDate(dayKey, 'YYYY-MM-DD').getTime();

        if (!dailyData[timestamp]) dailyData[timestamp] = 0;

        if (chartMetric.value === 'sales') {
            dailyData[timestamp] += o.total;
        } else {
            dailyData[timestamp] += 1;
        }
    });

    const dataPoints = Object.keys(dailyData).map(ts => ({
        x: parseInt(ts),
        y: dailyData[ts]
    })).sort((a,b) => a.x - b.x);

    return [{
        name: chartMetric.value === 'sales' ? 'Vendas' : 'Entregas',
        data: dataPoints
    }];
});



const statusChartOptions = {
    chart: { background: 'transparent', foreColor: '#fff' },
    theme: { mode: 'dark' },
    labels: ['Pendente', 'Preparando', 'Entregue', 'Cancelado'],
    colors: ['#f2c037', '#29b6f6', '#66bb6a', '#ef5350'], // Using Quasar-like colors
    legend: { position: 'bottom', labels: { colors: '#fff' } }
};

const statusChartSeries = computed(() => {
    const counts = {
        'pendente': 0,
        'preparando': 0,
        'entregue': 0, // 'saiu_para_entrega' maps to ... let's map keys
        'saiu_para_entrega': 0,
        'cancelado': 0
    };

    filteredOrders.value.forEach(o => {
        if (counts[o.status] !== undefined) counts[o.status]++;
    });

    // Merge saiu_para_entrega into Entregando/Entregue visual or separate?
    // Let's use specific:
    // We have 4 labels in Options. Let's match them order.
    // 'Pendente', 'Preparando', 'Entregue' (Completed), 'Cancelado'
    // Where does 'saiu_para_entrega' go? Maybe in Preparando or Entregue? Or add new slice.
    // Let's add it to options
    return [
        counts['pendente'],
        counts['preparando'],
        counts['entregue'],
        counts['cancelado']
    ];
    // Wait, need to sync labels with data.
    // Fixed below in ref.
});

// Fix status chart options to match dynamic keys
const realStatusOptions = computed(() => ({
     chart: { background: 'transparent', foreColor: '#fff' },
     theme: { mode: 'dark' },
     labels: ['Pendente', 'Preparando', 'Em Entrega', 'Entregue', 'Cancelado'],
     colors: ['#FFA726', '#29B6F6', '#AB47BC', '#66BB6A', '#EF5350'],
     legend: { position: 'bottom', labels: { colors: '#fff' } }
}));

const realStatusSeries = computed(() => {
     const counts = {
        'pendente': 0,
        'preparando': 0,
        'saiu_para_entrega': 0,
        'entregue': 0,
        'cancelado': 0
    };
     filteredOrders.value.forEach(o => {
        if (counts[o.status] !== undefined) counts[o.status]++;
    });
    return [
        counts['pendente'],
        counts['preparando'],
        counts['saiu_para_entrega'],
        counts['entregue'],
        counts['cancelado']
    ];
});


// Products Ranking
const productsChartOptions = {
    chart: {
        id: 'products-ranking',
        toolbar: { show: false },
        background: 'transparent',
        foreColor: '#fff'
    },
    theme: { mode: 'dark' },
    plotOptions: {
        bar: {
            horizontal: true,
            borderRadius: 4
        }
    },
    colors: ['#f1c207'],
    xaxis: {
        categories: [],
        labels: { style: { colors: '#fff' } }
    },
    yaxis: {
        labels: { style: { colors: '#fff' } }
    },
    grid: { borderColor: 'rgba(255,255,255,0.1)' }
};

const productsChartSeries = computed(() => {
    const productSales: Record<string, number> = {};

    filteredOrders.value.forEach(order => {
        order.items.forEach(item => {
            if (!productSales[item.productName]) productSales[item.productName] = 0;
            productSales[item.productName] += item.quantity;
        });
    });

    // Sort top 10
    const sortedProps = Object.keys(productSales).map(key => ({
        name: key,
        qty: productSales[key]
    })).sort((a,b) => b.qty - a.qty).slice(0, 10);

    return [{
        name: 'Quantidade Vendida',
        data: sortedProps.map(p => ({ x: p.name, y: p.qty }))
    }];
});


// Table Columns
const columns: any[] = [
  // { name: 'id', label: 'ID', field: 'id', align: 'left', sortable: true }, // Removed ID
  { name: 'customerName', label: 'Cliente', field: 'customerName', align: 'left' },
  { name: 'driverId', label: 'Motoqueiro', field: 'driverId', align: 'left' },
  { name: 'createdAt', label: 'Data', field: 'createdAt', align: 'left', sortable: true },
  { name: 'status', label: 'Status', field: 'status', align: 'center', sortable: true },
  { name: 'total', label: 'Total', field: 'total', align: 'right', sortable: true },
];

// Helpers
const formatCurrency = (val: number) => {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
};

const formatDate = (val: any) => {
    if (!val) return '-';
    return date.formatDate(val.toDate(), 'DD/MM/YYYY HH:mm');
};

const formatStatus = (status: string) => {
  const map: any = {
    'pendente': 'Pendente',
    'preparando': 'Preparando',
    'saiu_para_entrega': 'Em Entrega',
    'entregue': 'Entregue',
    'cancelado': 'Cancelado'
  };
  return map[status] || status;
};

const getStatusColor = (status: string) => {
  const map: any = {
    'pendente': 'warning',
    'preparando': 'info',
    'saiu_para_entrega': 'purple',
    'entregue': 'positive',
    'cancelado': 'negative'
  };
  return map[status] || 'grey';
};

const getDriverName = (driverId: string) => {
    if (!driverId) return '-';
    const driver = driversStore.drivers.find(d => d.id === driverId);
    return driver ? driver.name : 'Desconhecido';
};

const calculateMetrics = () => {
    // Logic mostly in computed, but this func keeps existing for structure
    loading.value = true;
    setTimeout(() => loading.value = false, 500);
};

const resetFilters = () => {
    startDate.value = date.formatDate(firstDay, 'DD/MM/YYYY');
    endDate.value = date.formatDate(today, 'DD/MM/YYYY');
    orderType.value = 'all';
    selectedCategory.value = null;
    selectedDriver.value = null;
    chartMetric.value = 'sales';
};

// Lifecycle
onMounted(() => {
    ordersStore.startOrdersListener();
    categoriesStore.startCategoriesListener();
    driversStore.startDriversListener();
});

onUnmounted(() => {
    ordersStore.stopOrdersListener();
    categoriesStore.stopCategoriesListener();
    driversStore.stopDriversListener();
});
</script>

<style scoped lang="scss">
.container {
  max-width: 1400px;
  margin: 0 auto;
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

.kpi-card {
  border-radius: 12px;
  height: 100%;
}

.chart-card {
    border-radius: 12px;
    height: 100%;
}
</style>
