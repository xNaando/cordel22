<template>
  <q-page class="admin-addons-page">
    <div class="page-header q-mb-lg">
      <div class="container container-mobile">
        <div :class="$q.screen.xs ? 'column items-center justify-center text-center q-gutter-y-sm' : 'row items-center justify-between'" class="q-py-md">
           <h1 class="text-h4 text-weight-bold q-my-none text-gold text-shadow">Acréscimos</h1>
           <div class="row q-gutter-md items-center">
              <q-input
                v-model="searchTerm"
                placeholder="Buscar acréscimo..."
                dense
                outlined
                color="gold"
                class="input-premium"
                style="min-width: 250px"
              >
                <template v-slot:prepend>
                  <q-icon name="search" color="gold" />
                </template>
              </q-input>
              <q-btn icon="add" label="Novo Acréscimo" @click="openDialog()" class="btn-gold text-weight-bold" />
           </div>
        </div>
      </div>
    </div>

    <div class="container container-mobile q-px-md">
      <!-- Loading State -->
      <div v-if="loading" class="row justify-center q-pa-xl">
        <q-spinner color="primary" size="3em" />
      </div>

      <!-- Addons Data -->
      <div v-else>
        <div class="row q-col-gutter-md">
          <div
            v-for="addon in filteredAddons"
            :key="addon.id"
            class="col-12 col-sm-6 col-md-4 col-lg-3"
          >
            <!-- Desktop/Mobile Layout -->
            <q-card class="product-card glass-purple border-gold">
              <q-card-section class="q-pa-md">
                <div class="row items-center justify-between q-mb-xs">
                  <div class="text-subtitle1 text-gold text-weight-bold ellipsis col-grow block-limit">{{ addon.name }}</div>
                  <div class="text-subtitle2 text-white text-weight-bold">{{ formatCurrency(addon.price) }}</div>
                </div>
                <div class="row items-center justify-end q-mt-sm">
                  <div class="row q-gutter-x-sm items-center">
                    <q-toggle
                      :model-value="addon.available"
                      checked-icon="check"
                      unchecked-icon="clear"
                      color="gold"
                      size="sm"
                      @update:model-value="(val) => toggleAddonAvailability(addon, val)"
                    >
                      <q-tooltip>
                        {{ addon.available ? 'Ativo' : 'Inativo' }}
                      </q-tooltip>
                    </q-toggle>
                    <q-btn flat round dense size="sm" class="text-white hover-gold" icon="edit" @click="openDialog(addon)">
                      <q-tooltip>Editar</q-tooltip>
                    </q-btn>
                    <q-btn flat round dense size="sm" color="negative" icon="delete" @click="confirmDelete(addon)">
                      <q-tooltip>Excluir</q-tooltip>
                    </q-btn>
                  </div>
                </div>
              </q-card-section>
            </q-card>
          </div>
        </div>

        <div v-if="filteredAddons.length === 0" class="text-center q-pa-xl">
            <h3 class="text-h6 text-grey-5">Nenhum acréscimo encontrado.</h3>
        </div>
      </div>
    </div>

    <!-- Addon Dialog -->
    <q-dialog v-model="dialogVisible" persistent>
      <q-card class="glass-purple border-gold" :style="$q.screen.xs ? 'width: 90vw; max-width: 90vw' : 'min-width: 400px'">
        <q-card-section class="border-gold text-white" style="border-bottom: 1px solid rgba(241, 194, 7, 0.3)">
          <div class="text-h6 text-gold">{{ isEditing ? 'Editar Acréscimo' : 'Novo Acréscimo' }}</div>
        </q-card-section>

        <q-form @submit="handleSubmit">
          <q-card-section>
            <div class="row q-col-gutter-md">
              <div class="col-12">
                <q-input
                    v-model="form.name"
                    label="Nome do Acréscimo"
                    placeholder="Ex: Bacon Extra"
                    outlined
                    dark
                    dense
                    color="gold"
                    label-color="gold"
                    class="q-mb-sm input-premium"
                    :rules="[val => !!val || 'Obrigatório']"
                />
              </div>

              <div class="col-12 col-md-6">
                <q-input
                  v-model.number="form.price"
                  label="Preço"
                  type="number"
                  step="0.01"
                  outlined
                  dark
                  dense
                  color="gold"
                  label-color="gold"
                  class="input-premium"
                  :rules="[val => val >= 0 || 'Preço inválido']"
                  prefix="R$"
                />
              </div>

              <div class="col-12 col-md-6 row items-center">
                <q-toggle
                    v-model="form.available"
                    label="Habilitado"
                    color="gold"
                    keep-color
                    class="text-weight-medium text-white"
                />
              </div>
            </div>
          </q-card-section>

          <q-card-actions align="right" class="q-pa-md">
            <q-btn push label="Voltar" v-close-popup :disable="submitting" class="shadow-3" color="white" text-color="dark" />
            <q-btn label="Salvar" type="submit" :loading="submitting" :disable="submitting" push color="gold" text-color="white" class="shadow-3 btn-gold text-weight-bold" />
          </q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>

    <!-- Confirm Delete Dialog -->
    <q-dialog v-model="confirmDeleteVisible" persistent>
      <q-card class="glass-purple" style="width: 400px; max-width: 90vw; border-radius: 20px;">
        <q-card-section class="column items-center q-pt-lg q-pb-none">
          <q-avatar icon="delete_forever" color="red-5" text-color="white" size="80px" class="shadow-5 q-mb-md" />
          <div class="text-h6 text-white text-center text-weight-bold">Confirmar Exclusão</div>
          <div class="text-subtitle1 text-white-70 text-center q-mt-sm">
            Tem certeza que deseja excluir o acréscimo
          </div>
          <div class="text-h5 text-gold text-weight-bolder text-center q-my-sm text-shadow">
            "{{ addonToDelete?.name }}"
          </div>
          <div class="text-caption text-grey-4 text-center">
            Esta ação não pode ser desfeita.
          </div>
        </q-card-section>

        <q-card-actions align="right" class="q-pa-md q-gutter-x-sm">
          <q-btn
            push
            label="Voltar"
            class="text-weight-bold shadow-3"
            color="white"
            text-color="dark"
            v-close-popup
          />
          <q-btn
            push
            label="Excluir"
            class="shadow-3 text-weight-bold"
            color="negative"
            text-color="white"
            @click="handleDelete"
          />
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

// Search Logic
const searchTerm = ref('');

const filteredAddons = computed(() => {
  const term = searchTerm.value.toLowerCase().trim();
  let filtered = term ? addons.value.filter(a => a.name.toLowerCase().includes(term)) : addons.value;

  // Sort alphabetically
  return filtered.sort((a, b) => a.name.localeCompare(b.name));
});


// Dialog State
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
    const result = await addonsStore.deleteAddon(addonToDelete.value.id);
    if (result.success) {
      $q.notify({
        message: 'Acréscimo excluído',
        color: 'positive',
        icon: 'delete'
      });
      confirmDeleteVisible.value = false; // Close the dialog
    } else {
      throw new Error('Falha ao excluir');
    }
  } catch (error) {
    $q.notify({
      message: 'Erro ao excluir acréscimo',
      color: 'negative',
      icon: 'error'
    });
  } finally {
    addonToDelete.value = null;
  }
};

const toggleAddonAvailability = async (addon: Addon, newValue: boolean) => {
  try {
    const result = await addonsStore.updateAddon(addon.id, { available: newValue });
    if (result.success) {
      $q.notify({
        message: `Acréscimo ${newValue ? 'ativado' : 'desativado'} com sucesso`,
        color: 'positive',
        icon: 'check_circle',
        timeout: 1000
      });
    } else {
       throw new Error('Falha ao atualizar');
    }
  } catch (error) {
    $q.notify({
      message: 'Erro ao atualizar status',
      color: 'negative',
      icon: 'error'
    });
  }
};
</script>

<style scoped lang="scss">
.container {
  max-width: 1200px;
  margin: 0 auto;

  @media (max-width: 599px) {
    padding-left: 16px;
    padding-right: 16px;
  }
}

.container-mobile {
  @media (max-width: 599px) {
    padding-left: 16px;
    padding-right: 16px;
  }
}

.product-card {
  height: 100%;
  border-radius: 16px;
  overflow: hidden;
  transition: transform 0.2s;

  &:hover {
    transform: translateY(-4px);
  }
}

.block-limit {
    max-width: 100%;
    overflow: hidden;
}

.hover-gold:hover {
  color: #f1c207 !important;
}

/* Estilo para campos em foco ficarem dourados ao invés de vermelhos */
:deep(.input-premium.q-field--outlined.q-field--focused .q-field__control:after) {
  border-color: #f1c207 !important;
}

:deep(.input-premium.q-field--outlined.q-field--focused .q-field__control:before) {
  border-color: #f1c207 !important;
}
</style>
