<template>
  <q-page class="admin-accompaniments-page">
    <div class="page-header q-mb-lg">
      <div class="container container-mobile">
        <div :class="$q.screen.xs ? 'column items-center justify-center text-center q-gutter-y-sm' : 'row items-center justify-between'" class="q-py-md">
           <h1 class="text-h4 text-weight-bold q-my-none text-gold text-shadow">Acompanhamentos</h1>
           <div class="row q-gutter-md items-center">
              <q-input
                v-model="searchTerm"
                placeholder="Buscar acompanhamento..."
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
              <q-btn icon="add" label="Novo Acompanhamento" @click="openDialog()" class="btn-gold text-weight-bold" />
           </div>
        </div>
      </div>
    </div>

    <div class="container container-mobile q-px-md">
      <!-- Loading State -->
      <div v-if="loading" class="row justify-center q-pa-xl">
        <q-spinner color="primary" size="3em" />
      </div>

      <!-- Accompaniments Data -->
      <div v-else>
        <div class="row q-col-gutter-md">
          <div
            v-for="accompaniment in filteredAccompaniments"
            :key="accompaniment.id"
            class="col-12 col-sm-6 col-md-4 col-lg-3"
          >
            <q-card class="accompaniment-card glass-purple border-gold">
              <q-card-section class="q-pa-md">
                <div class="row items-center justify-between q-mb-xs">
                  <div class="row items-center q-gutter-sm">
                    <q-icon name="restaurant_menu" color="gold" size="sm" />
                    <div class="text-subtitle1 text-gold text-weight-bold ellipsis col-grow block-limit">{{ accompaniment.name }}</div>
                  </div>
                </div>
                <div class="row items-center justify-end q-mt-sm">
                  <div class="row q-gutter-x-sm items-center">
                    <q-btn flat round dense size="sm" class="text-white hover-gold" icon="edit" @click="openDialog(accompaniment)">
                      <q-tooltip>Editar</q-tooltip>
                    </q-btn>
                    <q-btn flat round dense size="sm" color="negative" icon="delete" @click="confirmDelete(accompaniment)">
                      <q-tooltip>Excluir</q-tooltip>
                    </q-btn>
                  </div>
                </div>
              </q-card-section>
            </q-card>
          </div>
        </div>

        <div v-if="filteredAccompaniments.length === 0" class="text-center q-pa-xl">
            <h3 class="text-h6 text-grey-5">Nenhum acompanhamento encontrado.</h3>
        </div>
      </div>
    </div>

    <!-- Accompaniment Dialog -->
    <q-dialog v-model="dialogVisible" persistent>
      <q-card class="glass-purple border-gold" :style="$q.screen.xs ? 'width: 90vw; max-width: 90vw' : 'min-width: 400px'">
        <q-card-section class="border-gold text-white" style="border-bottom: 1px solid rgba(241, 194, 7, 0.3)">
          <div class="text-h6 text-gold">{{ isEditing ? 'Editar Acompanhamento' : 'Novo Acompanhamento' }}</div>
        </q-card-section>

        <q-form @submit="handleSubmit">
          <q-card-section>
            <div class="row q-col-gutter-md">
              <div class="col-12">
                <q-input
                    v-model="form.name"
                    label="Nome do Acompanhamento"
                    placeholder="Ex: Granola, Banana, Leite Condensado"
                    outlined
                    dark
                    dense
                    color="gold"
                    label-color="gold"
                    class="q-mb-sm input-premium"
                    :rules="[val => !!val || 'Obrigatório']"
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
            Tem certeza que deseja excluir o acompanhamento
          </div>
          <div class="text-h5 text-gold text-weight-bolder text-center q-my-sm text-shadow">
            "{{ accompanimentToDelete?.name }}"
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
import { useAccompanimentsStore, Accompaniment } from 'src/stores/accompanimentsStore';

const $q = useQuasar();
const accompanimentsStore = useAccompanimentsStore();

const loading = computed(() => accompanimentsStore.isLoading);
const accompaniments = computed(() => accompanimentsStore.accompaniments);

const searchTerm = ref('');

const filteredAccompaniments = computed(() => {
  const term = searchTerm.value.toLowerCase().trim();
  let filtered = term ? accompaniments.value.filter(a => a.name.toLowerCase().includes(term)) : accompaniments.value;
  return filtered.sort((a, b) => a.name.localeCompare(b.name));
});

const dialogVisible = ref(false);
const confirmDeleteVisible = ref(false);
const submitting = ref(false);
const accompanimentToDelete = ref<Accompaniment | null>(null);

const form = reactive<Omit<Accompaniment, 'id'>>({
  name: ''
});

const editingId = ref<string | null>(null);
const isEditing = computed(() => !!editingId.value);

onMounted(() => {
  accompanimentsStore.startAccompanimentsListener();
});

onUnmounted(() => {
  accompanimentsStore.stopAccompanimentsListener();
});

const resetForm = () => {
  form.name = '';
  editingId.value = null;
};

const openDialog = (accompaniment?: Accompaniment) => {
  resetForm();
  if (accompaniment) {
    editingId.value = accompaniment.id;
    form.name = accompaniment.name;
  }
  dialogVisible.value = true;
};

const handleSubmit = async () => {
  submitting.value = true;
  try {
    let result;
    if (isEditing.value && editingId.value) {
      result = await accompanimentsStore.updateAccompaniment(editingId.value, { ...form });
    } else {
      result = await accompanimentsStore.addAccompaniment(form);
    }

    if (result.success) {
      $q.notify({
        message: isEditing.value ? 'Acompanhamento atualizado!' : 'Acompanhamento criado!',
        color: 'positive',
        icon: 'check_circle'
      });
      dialogVisible.value = false;
    } else {
      throw new Error('Falha na operação');
    }
  } catch (error) {
    $q.notify({
      message: 'Erro ao salvar acompanhamento',
      color: 'negative',
      icon: 'error'
    });
  } finally {
    submitting.value = false;
  }
};

const confirmDelete = (accompaniment: Accompaniment) => {
  accompanimentToDelete.value = accompaniment;
  confirmDeleteVisible.value = true;
};

const handleDelete = async () => {
  if (!accompanimentToDelete.value) return;

  try {
    const result = await accompanimentsStore.deleteAccompaniment(accompanimentToDelete.value.id);
    if (result.success) {
      $q.notify({
        message: 'Acompanhamento excluído',
        color: 'positive',
        icon: 'delete'
      });
      confirmDeleteVisible.value = false;
    } else {
      throw new Error('Falha ao excluir');
    }
  } catch (error) {
    $q.notify({
      message: 'Erro ao excluir acompanhamento',
      color: 'negative',
      icon: 'error'
    });
  } finally {
    accompanimentToDelete.value = null;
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

.accompaniment-card {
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

:deep(.input-premium.q-field--outlined.q-field--focused .q-field__control:after) {
  border-color: #f1c207 !important;
}

:deep(.input-premium.q-field--outlined.q-field--focused .q-field__control:before) {
  border-color: #f1c207 !important;
}
</style>
