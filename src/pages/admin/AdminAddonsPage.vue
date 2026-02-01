<template>
  <q-page class="q-pa-md admin-addons-page">
    <div class="container">
      <div class="row items-center justify-between q-mb-lg">
        <h1 class="text-h4 text-weight-bold q-my-none text-gold text-shadow">Gerenciar Acréscimos</h1>
        <q-btn icon="add" label="Novo Acréscimo" @click="openDialog()" class="btn-gold" />
      </div>

      <!-- Loading State -->
      <div v-if="loading" class="row justify-center q-pa-xl">
        <q-spinner color="primary" size="3em" />
      </div>

      <!-- Addons List -->
      <div v-else class="row q-col-gutter-md">
        <div class="col-12">
          <q-card>
            <q-list separator>
              <q-item v-if="addons.length === 0" class="q-pa-md text-center">
                <q-item-section>Nenhum acréscimo cadastrado</q-item-section>
              </q-item>

              <q-item v-for="addon in addons" :key="addon.id">
                <q-item-section avatar>
                  <q-icon name="extension" class="text-gold" />
                </q-item-section>
                
                <q-item-section>
                  <q-item-label class="text-h6 text-white">{{ addon.name }}</q-item-label>
                  <q-item-label caption class="text-gold">
                     {{ formatCurrency(addon.price) }}
                  </q-item-label>
                </q-item-section>

                <q-item-section side>
                  <div class="row q-gutter-sm">
                    <q-btn flat round class="text-gold" icon="edit" @click="openDialog(addon)" />
                    <q-btn flat round color="negative" icon="delete" @click="confirmDelete(addon)" />
                  </div>
                </q-item-section>
              </q-item>
            </q-list>
          </q-card>
        </div>
      </div>
    </div>

    <!-- Addon Dialog -->
    <q-dialog v-model="dialogVisible" persistent>
      <q-card style="min-width: 400px">
        <q-card-section class="border-gold">
          <div class="text-h6 text-gold">{{ isEditing ? 'Editar Acréscimo' : 'Novo Acréscimo' }}</div>
        </q-card-section>

        <q-form @submit="handleSubmit">
          <q-card-section class="q-pt-none">
            <div class="row q-col-gutter-md">
              <div class="col-12">
                <q-input v-model="form.name" label="Nome do Acréscimo" outlined :rules="[val => !!val || 'Obrigatório']" />
              </div>
              <div class="col-12">
                <q-input 
                  v-model.number="form.price" 
                  label="Preço" 
                  type="number" 
                  step="0.01" 
                  outlined 
                  :rules="[val => val >= 0 || 'Preço inválido']"
                  prefix="R$"
                />
              </div>
              <div class="col-12">
                <q-toggle v-model="form.available" label="Disponível" />
              </div>
            </div>
          </q-card-section>

          <q-card-actions align="right">
            <q-btn flat label="Cancelar" v-close-popup :disable="submitting" class="text-white" />
            <q-btn label="Salvar" type="submit" :loading="submitting" class="btn-gold" />
          </q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>

    <!-- Confirm Delete Dialog -->
    <q-dialog v-model="confirmDeleteVisible" persistent>
      <q-card>
        <q-card-section class="row items-center">
          <q-avatar icon="warning" color="negative" text-color="white" />
          <span class="q-ml-sm">Tem certeza que deseja excluir o acréscimo "{{ addonToDelete?.name }}"?</span>
        </q-card-section>

        <q-card-actions align="right">
          <q-btn flat label="Cancelar" color="primary" v-close-popup />
          <q-btn flat label="Excluir" color="negative" @click="handleDelete" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, onUnmounted } from 'vue';
import { useQuasar } from 'quasar';
import { useAddonsStore, Addon } from 'src/stores/addonsStore';

const $q = useQuasar();
const addonsStore = useAddonsStore();

const loading = computed(() => addonsStore.isLoading);
const addons = computed(() => addonsStore.addons);

const dialogVisible = ref(false);
const confirmDeleteVisible = ref(false);
const submitting = ref(false);
const addonToDelete = ref<Addon | null>(null);

const form = reactive<Omit<Addon, 'id'>>({
  name: '',
  price: 0,
  available: true
});

const editingId = ref<string | null>(null);
const isEditing = computed(() => !!editingId.value);

onMounted(() => {
  addonsStore.startAddonsListener();
});

onUnmounted(() => {
  addonsStore.stopAddonsListener();
});

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

const resetForm = () => {
  form.name = '';
  form.price = 0;
  form.available = true;
  editingId.value = null;
};

const openDialog = (addon?: Addon) => {
  resetForm();
  if (addon) {
    editingId.value = addon.id;
    form.name = addon.name;
    form.price = addon.price;
    form.available = addon.available;
  }
  dialogVisible.value = true;
};

const handleSubmit = async () => {
  submitting.value = true;
  try {
    let result;
    if (isEditing.value && editingId.value) {
      result = await addonsStore.updateAddon(editingId.value, { ...form });
    } else {
      result = await addonsStore.addAddon(form);
    }

    if (result.success) {
      $q.notify({
        message: isEditing.value ? 'Acréscimo atualizado!' : 'Acréscimo criado!',
        color: 'positive',
        icon: 'check_circle'
      });
      dialogVisible.value = false;
    } else {
        throw new Error('Falha na operação');
    }
  } catch (error) {
    $q.notify({
      message: 'Erro ao salvar acréscimo',
      color: 'negative',
      icon: 'error'
    });
  } finally {
    submitting.value = false;
  }
};

const confirmDelete = (addon: Addon) => {
  addonToDelete.value = addon;
  confirmDeleteVisible.value = true;
};

const handleDelete = async () => {
  if (!addonToDelete.value) return;
  
  try {
    await addonsStore.deleteAddon(addonToDelete.value.id);
    $q.notify({
      message: 'Acréscimo excluído',
      color: 'positive',
      icon: 'delete'
    });
  } catch (error) {
    $q.notify({
      message: 'Erro ao excluir acréscimo',
      color: 'negative',
      icon: 'error'
    });
  } finally {
    confirmDeleteVisible.value = false;
    addonToDelete.value = null;
  }
};
</script>

<style scoped>
.container {
  max-width: 800px;
  margin: 0 auto;
}
</style>
