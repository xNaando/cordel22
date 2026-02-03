<template>
  <q-page class="admin-addons-page">
    <div class="page-header q-mb-lg">
      <div class="container">
        <div :class="$q.screen.xs ? 'column items-center justify-center text-center q-gutter-y-sm' : 'row items-center justify-between'" class="q-py-md">
          <h1 class="text-h4 text-weight-bold q-my-none text-gold text-shadow">Gerenciar Acréscimos</h1>
          <q-btn icon="add" label="Novo Acréscimo" @click="openDialog()" class="btn-gold text-weight-bold" />
        </div>
      </div>
    </div>

    <div class="container q-px-md">
      <!-- Loading State -->
      <div v-if="loading" class="row justify-center q-pa-xl">
        <q-spinner color="primary" size="3em" />
      </div>

      <!-- Addons List -->
      <div v-else class="row q-col-gutter-md">
        <div class="col-12">
          <q-card class="glass-purple border-gold">
            <q-list separator dark>
              <q-item v-if="addons.length === 0" class="q-pa-md text-center">
                <q-item-section class="text-white-70">Nenhum acréscimo cadastrado</q-item-section>
              </q-item>

              <q-item v-for="addon in addons" :key="addon.id">
                <q-item-section avatar>
                  <q-icon name="extension" class="text-gold" />
                </q-item-section>

                <q-item-section>
                  <q-item-label class="text-h6 text-white">{{ addon.name }}</q-item-label>
                  <q-item-label caption class="text-gold text-weight-bold">
                     {{ formatCurrency(addon.price) }}
                  </q-item-label>
                </q-item-section>

                <q-item-section side>
                  <div class="row items-center q-gutter-sm">
                    <q-toggle
                      :model-value="addon.available"
                      checked-icon="check"
                      unchecked-icon="clear"
                      color="gold"
                      @update:model-value="(val) => toggleAddonAvailability(addon, val)"
                    >
                        <q-tooltip>
                            {{ addon.available ? 'Ativo' : 'Inativo' }}
                        </q-tooltip>
                    </q-toggle>
                    <q-separator vertical dark class="q-mx-sm" />
                    <q-btn flat round class="text-white hover-gold" icon="edit" @click="openDialog(addon)" />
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
      <q-card :style="$q.screen.xs ? 'width: 90vw; max-width: 90vw' : 'min-width: 400px'" class="glass-purple border-gold">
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
                  outlined
                  dark
                  label-color="gold"
                  :rules="[val => !!val || 'Obrigatório']"
                />
              </div>
              <div class="col-12">
                <q-input
                  v-model.number="form.price"
                  label="Preço"
                  type="number"
                  step="0.01"
                  outlined
                  dark
                  label-color="gold"
                  :rules="[val => val >= 0 || 'Preço inválido']"
                  prefix="R$"
                />
              </div>
              <div class="col-12">
                <q-toggle
                  v-model="form.available"
                  label="Disponível"
                  color="gold"
                  class="text-white"
                />
              </div>
            </div>
          </q-card-section>

          <q-card-actions align="right" class="q-pa-md">
            <q-btn push label="Voltar" v-close-popup :disable="submitting" class="shadow-3" color="white" text-color="dark" />
            <q-btn label="Salvar" type="submit" :loading="submitting" push color="positive" text-color="white" class="shadow-3" />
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
