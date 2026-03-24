<template>
  <q-page class="admin-customers-page">
    <div class="page-header q-mb-lg">
      <div class="container">
        <div :class="$q.screen.xs ? 'column items-center justify-center text-center q-gutter-y-sm' : 'row items-center justify-between'" class="q-py-md">
          <h1 class="text-h3 text-weight-bold text-gold text-shadow q-my-none">Clientes</h1>
          <div :class="$q.screen.xs ? 'column items-center q-gutter-y-sm full-width' : 'row items-center q-gutter-sm'">
            <q-input
              v-model="search"
              placeholder="Buscar por nome ou telefone..."
              outlined dark dense
              color="gold" label-color="gold"
              :style="$q.screen.xs ? 'width: 100%' : 'min-width: 260px'"
            >
              <template #prepend><q-icon name="search" color="gold" /></template>
              <template #append>
                <q-icon v-if="search" name="close" color="gold" class="cursor-pointer" @click="search = ''" />
              </template>
            </q-input>
            <q-btn
              class="btn-gold"
              icon="person_add"
              label="Novo Cliente"
              :class="$q.screen.xs ? 'full-width' : ''"
              @click="openAdd"
            />
          </div>
        </div>
      </div>
    </div>

    <div class="container q-px-md">
      <!-- Loading -->
      <div v-if="loading" class="row justify-center q-py-xl">
        <q-spinner-orbit color="gold" size="60px" />
      </div>

      <!-- Empty -->
      <div v-else-if="filteredCustomers.length === 0" class="column items-center q-py-xl text-white-70">
        <q-icon name="people_outline" size="80px" color="gold" class="q-mb-md opacity-50" />
        <div class="text-h6">Nenhum cliente encontrado</div>
        <div class="text-caption">Cadastre manualmente ou aguarde um pagamento ser realizado</div>
      </div>

      <!-- Cards -->
      <div v-else class="row q-col-gutter-md">
        <div v-for="customer in filteredCustomers" :key="customer.id" class="col-12 col-sm-6 col-md-4">
          <q-card class="customer-card glass-purple border-gold">
            <q-card-section>
              <div class="row items-start no-wrap">
                <q-avatar color="transparent" text-color="gold" icon="person" font-size="44px" />
                <div class="q-ml-md full-width" style="min-width: 0">
                  <div class="text-h6 text-gold text-weight-bold ellipsis">{{ customer.name }}</div>
                  <div class="text-caption text-white-70">
                    <q-icon name="phone" size="12px" class="q-mr-xs" />{{ customer.phone }}
                  </div>
                  <div class="text-caption text-white-70 ellipsis">
                    <q-icon name="place" size="12px" class="q-mr-xs" />{{ customer.address || '—' }}
                  </div>
                </div>
              </div>
            </q-card-section>

            <q-separator color="gold" style="opacity: 0.3" />

            <q-card-section class="q-py-sm">
              <div class="row justify-between text-center">
                <div>
                  <div class="text-h6 text-gold text-weight-bold">{{ customer.totalOrders }}</div>
                  <div class="text-caption text-white-70">Pedidos</div>
                </div>
                <div>
                  <div class="text-h6 text-gold text-weight-bold">{{ formatCurrency(customer.totalSpent) }}</div>
                  <div class="text-caption text-white-70">Total gasto</div>
                </div>
                <div>
                  <div class="text-caption text-gold text-weight-bold">{{ formatDate(customer.lastOrderAt) }}</div>
                  <div class="text-caption text-white-70">Último pedido</div>
                </div>
              </div>
            </q-card-section>

            <q-separator color="gold" style="opacity: 0.3" />

            <q-card-actions align="right">
              <q-btn flat dense color="gold" icon="history" label="Pedidos" @click="openOrders(customer)" />
              <q-btn flat dense color="secondary" icon="edit" @click="openEdit(customer)" />
              <q-btn flat dense color="negative" icon="delete" @click="confirmDelete(customer)" />
            </q-card-actions>
          </q-card>
        </div>
      </div>
    </div>

    <!-- Dialog Adicionar/Editar -->
    <q-dialog v-model="showFormDialog" persistent backdrop-filter="blur(4px)">
      <q-card class="glass-purple border-gold" :style="$q.screen.xs ? 'width: 90vw; max-width: 90vw' : 'min-width: 500px'">
        <q-card-section class="border-gold text-white" style="border-bottom: 1px solid rgba(241, 194, 7, 0.3)">
          <div class="text-h6 text-gold">{{ isEditing ? 'Editar Cliente' : 'Novo Cliente' }}</div>
        </q-card-section>

        <q-form @submit="submitForm">
          <q-card-section>
            <div class="row q-col-gutter-md">
              <div class="col-12">
                <q-input
                  v-model="form.name"
                  label="Nome Completo"
                  outlined dark dense color="gold" label-color="gold"
                  :rules="[val => !!val || 'Obrigatório']"
                >
                  <template #prepend><q-icon name="person" color="gold" /></template>
                </q-input>
              </div>
              <div class="col-12">
                <q-input
                  v-model="form.phone"
                  label="Telefone / WhatsApp"
                  outlined dark dense color="gold" label-color="gold"
                  mask="(##) #####-####"
                  :rules="[val => !!val || 'Obrigatório']"
                >
                  <template #prepend><q-icon name="phone" color="gold" /></template>
                </q-input>
              </div>

              <div class="col-12">
                <q-input
                  v-model="form.email"
                  label="Email (para pagamento online)"
                  outlined dark dense color="gold" label-color="gold"
                  type="email"
                >
                  <template #prepend><q-icon name="email" color="gold" /></template>
                </q-input>
              </div>

              <div class="col-12 text-subtitle2 text-gold text-weight-bold q-mt-sm">Endereço</div>

              <div class="col-12 col-md-6">
                <q-input
                  v-model="form.cep"
                  label="CEP"
                  outlined dark dense color="gold" label-color="gold"
                  mask="#####-###" unmasked-value
                  :rules="[val => !val || val.length === 8 || 'Inválido']"
                >
                  <template #prepend><q-icon name="pin_drop" color="gold" /></template>
                  <template #append>
                    <q-btn flat dense round icon="search" color="gold" :loading="searchingCep" @click.stop="fetchCep" />
                  </template>
                </q-input>
              </div>
              <div class="col-12 col-md-6">
                <q-input
                  v-model="form.number"
                  label="Número"
                  outlined dark dense color="gold" label-color="gold"
                  :rules="[val => !!val || 'Obrigatório']"
                />
              </div>

              <div class="col-12">
                <q-input
                  v-model="form.street"
                  label="Rua"
                  outlined dark dense color="gold" label-color="gold"
                  :rules="[val => !!val || 'Obrigatório']"
                />
              </div>
              <div class="col-12">
                <q-input
                  v-model="form.neighborhood"
                  label="Bairro"
                  outlined dark dense color="gold" label-color="gold"
                  :rules="[val => !!val || 'Obrigatório']"
                />
              </div>

              <div class="col-12">
                <q-input
                  v-model="form.complement"
                  label="Complemento / Referência"
                  outlined dark dense color="gold" label-color="gold"
                />
              </div>
            </div>
          </q-card-section>

          <q-card-actions align="right" class="q-pa-md q-gutter-x-sm">
            <q-btn
              push
              label="Voltar"
              v-close-popup
              :disable="saving"
              class="shadow-3"
              color="white"
              text-color="dark"
            />
            <q-btn
              type="submit"
              :label="isEditing ? 'Salvar' : 'Cadastrar'"
              :loading="saving"
              :disable="saving"
              push
              color="gold"
              text-color="white"
              class="shadow-3 btn-gold text-weight-bold"
            />
          </q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>

    <!-- Dialog Confirmar Delete -->
    <q-dialog v-model="showDeleteDialog" persistent backdrop-filter="blur(4px)">
      <q-card class="glass-purple border-gold" style="min-width: 320px">
        <q-card-section class="column items-center q-pt-lg">
          <q-avatar icon="warning" color="negative" text-color="white" size="56px" class="q-mb-md" />
          <div class="text-h6 text-white text-center">Excluir cliente?</div>
          <div class="text-caption text-white-70 text-center q-mt-xs">
            <strong class="text-gold">{{ customerToDelete?.name }}</strong> será removido. Os pedidos não serão afetados.
          </div>
        </q-card-section>
        <q-card-actions align="center" class="q-pb-lg">
          <q-btn push label="Cancelar" color="white" text-color="dark" v-close-popup />
          <q-btn push label="Excluir" color="negative" text-color="white" :loading="deleting" @click="deleteCustomer" />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- Dialog Pedidos do Cliente -->
    <q-dialog v-model="showOrdersDialog" backdrop-filter="blur(4px)">
      <q-card class="glass-purple" style="display: flex; flex-direction: column; width: 90vw; max-width: 900px; max-height: 80vh;">
        <q-card-section class="row items-center border-bottom-secondary q-py-md">
          <div>
            <div class="text-h5 text-gold text-weight-bold">{{ selectedCustomer?.name }}</div>
            <div class="text-caption text-white-70">
              {{ selectedCustomer?.phone }} · {{ selectedCustomer?.totalOrders }} pedidos · {{ formatCurrency(selectedCustomer?.totalSpent) }} total
            </div>
          </div>
          <q-space />
          <q-btn icon="close" flat round dense color="white" v-close-popup />
        </q-card-section>

        <q-card-section style="flex: 1; overflow-y: auto;" class="q-pa-md">
          <div v-if="loadingOrders" class="column items-center q-py-xl">
            <q-spinner-orbit color="gold" size="50px" />
          </div>
          <div v-else-if="customerOrders.length === 0" class="column items-center q-py-xl text-white-70">
            <q-icon name="receipt_long" size="60px" color="gold" class="opacity-50 q-mb-sm" />
            <div>Nenhum pedido encontrado</div>
          </div>
          <div v-else class="row q-col-gutter-md">
            <div v-for="order in customerOrders" :key="order.id" class="col-12 col-sm-6 col-md-4">
              <q-card class="glass-card border-gold">
                <q-card-section class="q-pb-sm">
                  <div class="row items-center justify-between q-mb-xs">
                    <div class="text-weight-bold text-gold">#{{ order.id.slice(-6).toUpperCase() }}</div>
                    <q-chip dense :color="getStatusColor(order.status)" text-color="white" size="sm">
                      {{ getStatusLabel(order.status) }}
                    </q-chip>
                  </div>
                  <div class="text-caption text-white-70 q-mb-xs">{{ formatFullDate(order.createdAt) }}</div>

                  <q-separator color="gold" style="opacity: 0.2" class="q-my-sm" />

                  <div v-for="item in order.items" :key="item.id" class="text-caption text-white q-mb-xs">
                    <span class="text-gold text-weight-bold">{{ item.quantity }}x</span> {{ item.productName }}
                    <div v-if="item.selectedAccompaniments?.length" class="text-purple-3 q-ml-md">
                      <q-icon name="restaurant_menu" size="10px" /> {{ item.selectedAccompaniments.map((a: any) => a.name).join(', ') }}
                    </div>
                    <div v-if="item.selectedAddons?.length" class="text-white-70 q-ml-md">
                      + {{ item.selectedAddons.map((a: any) => a.name).join(', ') }}
                    </div>
                  </div>

                  <q-separator color="gold" style="opacity: 0.2" class="q-my-sm" />

                  <div class="row justify-between text-caption">
                    <span class="text-white-70">Entrega</span>
                    <span class="text-white">{{ formatCurrency(order.deliveryFee) }}</span>
                  </div>
                  <div class="row justify-between text-weight-bold">
                    <span class="text-gold">Total</span>
                    <span class="text-gold">{{ formatCurrency(order.total) }}</span>
                  </div>
                </q-card-section>
              </q-card>
            </div>
          </div>
        </q-card-section>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useQuasar } from 'quasar';
import { collection, getDocs, doc, setDoc, updateDoc, deleteDoc, query, where, orderBy, onSnapshot, Timestamp } from 'firebase/firestore';
import axios from 'axios';
import { db } from 'src/boot/firebase';

const $q = useQuasar();

interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  cep?: string;
  number?: string;
  street?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  complement?: string;
  address: string;
  totalOrders: number;
  totalSpent: number;
  firstOrderAt: Timestamp | null;
  lastOrderAt: Timestamp | null;
}

interface CustomerForm {
  name: string;
  phone: string;
  email: string;
  cep: string;
  number: string;
  street: string;
  neighborhood: string;
  city: string;
  state: string;
  complement: string;
}

const customers = ref<Customer[]>([]);
const customerOrders = ref<any[]>([]);
const loading = ref(false);
const loadingOrders = ref(false);
const saving = ref(false);
const deleting = ref(false);
const searchingCep = ref(false);
const search = ref('');

const showFormDialog = ref(false);
const showDeleteDialog = ref(false);
const showOrdersDialog = ref(false);
const isEditing = ref(false);

const selectedCustomer = ref<Customer | null>(null);
const customerToDelete = ref<Customer | null>(null);
const form = ref<CustomerForm>({
  name: '',
  phone: '',
  email: '',
  cep: '',
  number: '',
  street: '',
  neighborhood: '',
  city: '',
  state: '',
  complement: ''
});

const buildAddress = (payload: CustomerForm) => {
  const parts = [] as string[];
  if (payload.street) parts.push(`${payload.street}${payload.number ? ", " + payload.number : ''}`);
  if (payload.neighborhood) parts.push(payload.neighborhood);
  const cityState = [payload.city, payload.state].filter(Boolean).join(' - ');
  if (cityState) parts.push(cityState);
  if (payload.complement) parts.push(payload.complement);
  return parts.filter(Boolean).join(' · ');
};

const filteredCustomers = computed(() => {
  if (!search.value.trim()) return customers.value;
  const q = search.value.toLowerCase();
  return customers.value.filter(c =>
    c.name.toLowerCase().includes(q) || c.phone.includes(q)
  );
});

let unsubscribeCustomers: (() => void) | null = null;

const loadCustomers = () => {
  loading.value = true;
  unsubscribeCustomers = onSnapshot(
    query(collection(db, 'customers'), orderBy('lastOrderAt', 'desc')),
    (snap) => {
      customers.value = snap.docs.map(d => ({ id: d.id, ...d.data() } as Customer));
      loading.value = false;
    },
    () => {
      customers.value = [];
      loading.value = false;
    }
  );
};

const openAdd = () => {
  isEditing.value = false;
  selectedCustomer.value = null;
  form.value = { name: '', phone: '', email: '', cep: '', number: '', street: '', neighborhood: '', city: '', state: '', complement: '' };
  showFormDialog.value = true;
};

const openEdit = (customer: Customer) => {
  isEditing.value = true;
  selectedCustomer.value = customer;
  form.value = {
    name: customer.name,
    phone: customer.phone,
    email: customer.email || '',
    cep: customer.cep || '',
    number: customer.number || '',
    street: customer.street || '',
    neighborhood: customer.neighborhood || '',
    city: customer.city || '',
    state: customer.state || '',
    complement: customer.complement || ''
  };
  showFormDialog.value = true;
};

const fetchCep = async () => {
  if (!form.value.cep || form.value.cep.length !== 8) {
    $q.notify({ message: 'Digite um CEP válido', color: 'warning', position: 'bottom' });
    return;
  }

  searchingCep.value = true;
  try {
    const { data } = await axios.get(`https://viacep.com.br/ws/${form.value.cep}/json/`);
    if (data.erro) {
      $q.notify({ message: 'CEP não encontrado', color: 'negative', position: 'bottom' });
    } else {
      form.value.street = data.logradouro || form.value.street;
      form.value.neighborhood = data.bairro || form.value.neighborhood;
      form.value.city = data.localidade || form.value.city;
      form.value.state = data.uf || form.value.state;
    }
  } catch (error) {
    $q.notify({ message: 'Erro ao buscar CEP', color: 'negative', position: 'bottom' });
  } finally {
    searchingCep.value = false;
  }
};

const submitForm = async () => {
  if (!form.value.name.trim() || !form.value.phone.trim() || !form.value.street.trim() || !form.value.number.trim() || !form.value.neighborhood.trim()) {
    $q.notify({ message: 'Preencha nome, telefone e endereço completo', color: 'warning', position: 'bottom' });
    return;
  }

  saving.value = true;
  try {
    const phoneDigits = form.value.phone.replace(/\D/g, '');

    if (isEditing.value && selectedCustomer.value) {
      const address = buildAddress(form.value);
      await updateDoc(doc(db, 'customers', selectedCustomer.value.id), {
        name: form.value.name,
        phone: form.value.phone,
        email: form.value.email,
        cep: form.value.cep,
        number: form.value.number,
        street: form.value.street,
        neighborhood: form.value.neighborhood,
        city: form.value.city,
        state: form.value.state,
        complement: form.value.complement,
        address
      });
      const idx = customers.value.findIndex(c => c.id === selectedCustomer.value!.id);
      if (idx !== -1) customers.value[idx] = { ...customers.value[idx], ...form.value, address } as Customer;
      $q.notify({ message: 'Cliente atualizado!', color: 'positive', icon: 'check_circle', position: 'bottom' });
    } else {
      const address = buildAddress(form.value);
      const newCustomer: any = {
        name: form.value.name,
        phone: form.value.phone,
        email: form.value.email,
        cep: form.value.cep,
        number: form.value.number,
        street: form.value.street,
        neighborhood: form.value.neighborhood,
        city: form.value.city,
        state: form.value.state,
        complement: form.value.complement,
        address,
        totalOrders: 0,
        totalSpent: 0,
        firstOrderAt: null,
        lastOrderAt: null,
        createdAt: new Date()
      };
      await setDoc(doc(db, 'customers', phoneDigits), newCustomer);
      customers.value.unshift({ id: phoneDigits, ...newCustomer });
      $q.notify({ message: 'Cliente cadastrado!', color: 'positive', icon: 'check_circle', position: 'bottom' });
    }
    showFormDialog.value = false;
  } catch {
    $q.notify({ message: 'Erro ao salvar cliente', color: 'negative', position: 'bottom' });
  } finally {
    saving.value = false;
  }
};

const confirmDelete = (customer: Customer) => {
  customerToDelete.value = customer;
  showDeleteDialog.value = true;
};

const deleteCustomer = async () => {
  if (!customerToDelete.value) return;
  deleting.value = true;
  try {
    await deleteDoc(doc(db, 'customers', customerToDelete.value.id));
    customers.value = customers.value.filter(c => c.id !== customerToDelete.value!.id);
    showDeleteDialog.value = false;
    $q.notify({ message: 'Cliente removido!', color: 'positive', icon: 'check_circle', position: 'bottom' });
  } catch {
    $q.notify({ message: 'Erro ao excluir', color: 'negative', position: 'bottom' });
  } finally {
    deleting.value = false;
  }
};

const openOrders = async (customer: Customer) => {
  selectedCustomer.value = customer;
  showOrdersDialog.value = true;
  loadingOrders.value = true;
  customerOrders.value = [];
  try {
    const snap = await getDocs(
      query(collection(db, 'orders'), where('customerPhone', '==', customer.phone))
    );
    customerOrders.value = snap.docs
      .map(d => ({ id: d.id, ...d.data() as any }))
      .sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
  } catch (err) {
    console.error('[openOrders] Erro ao buscar pedidos:', err);
    $q.notify({ message: 'Erro ao carregar pedidos', color: 'negative', position: 'bottom' });
  } finally {
    loadingOrders.value = false;
  }
};

const formatCurrency = (value: number = 0) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

const formatDate = (ts: Timestamp | null) => {
  if (!ts) return '—';
  return ts.toDate().toLocaleDateString('pt-BR');
};

const formatFullDate = (ts: Timestamp | null) => {
  if (!ts) return '—';
  return ts.toDate().toLocaleString('pt-BR');
};

const getStatusColor = (status: string) => {
  const map: Record<string, string> = {
    pendente: 'orange', preparando: 'blue', saiu_para_entrega: 'purple',
    entregue: 'positive', cancelado: 'negative'
  };
  return map[status] || 'grey';
};

const getStatusLabel = (status: string) => {
  const map: Record<string, string> = {
    pendente: 'Pendente', preparando: 'Preparando', saiu_para_entrega: 'Saiu p/ Entrega',
    entregue: 'Entregue', cancelado: 'Cancelado'
  };
  return map[status] || status;
};

onMounted(loadCustomers);
onUnmounted(() => { if (unsubscribeCustomers) unsubscribeCustomers(); });
</script>

<style scoped lang="scss">
.container {
  max-width: 1400px;
  margin: 0 auto;
}

.customer-card {
  transition: transform 0.2s;
  &:hover {
    transform: translateY(-4px);
    box-shadow: 0 4px 15px rgba(241, 194, 7, 0.2);
  }
}

.border-bottom-secondary {
  border-bottom: 1px solid rgba(241, 194, 7, 0.3);
}

.input-premium {
  font-size: 1.1em;
}
</style>
