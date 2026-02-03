<template>
  <q-page class="admin-categories-page">
    <div class="page-header q-mb-lg">
      <div class="container">
        <div :class="$q.screen.xs ? 'column items-center justify-center text-center q-gutter-y-sm' : 'row items-center justify-between'" class="q-py-md">
          <h1 class="text-h4 text-weight-bold q-my-none text-gold text-shadow">Gerenciar Categorias</h1>
          <q-btn icon="add" label="Nova Categoria" @click="openDialog()" class="btn-gold text-weight-bold" />
        </div>
      </div>
    </div>

    <div class="container q-px-md">
      <!-- Loading State -->
      <div v-if="loading" class="row justify-center q-pa-xl">
        <q-spinner color="primary" size="3em" />
      </div>

      <!-- Categories Grid -->
      <div v-else class="row q-col-gutter-md">
        <div v-for="category in categories" :key="category.id" class="col-6 col-sm-6 col-md-4 col-lg-3">
          <q-card class="category-card glass-purple border-gold">
            <q-img :src="category.image" :ratio="1">
              <div class="absolute-bottom row items-center justify-between q-pa-sm" style="background: rgba(44, 17, 55, 0.9)">
                <div class="text-subtitle2 text-gold text-weight-bold col-grow">{{ category.name }}</div>
                <div class="row q-gutter-x-xs navbar-actions items-center">
                    <q-toggle
                      :model-value="category.available ?? true"
                      checked-icon="check"
                      unchecked-icon="clear"
                      color="gold"
                      size="sm"
                      @update:model-value="(val) => toggleCategoryAvailability(category, val)"
                    >
                        <q-tooltip>
                            {{ (category.available ?? true) ? 'Ativo' : 'Inativo' }}
                        </q-tooltip>
                    </q-toggle>
                  <q-btn flat round dense size="sm" class="text-white hover-gold" icon="edit" @click="openDialog(category)">
                    <q-tooltip>Editar</q-tooltip>
                  </q-btn>
                  <q-btn flat round dense size="sm" color="negative" icon="delete" @click="confirmDelete(category)">
                    <q-tooltip>Excluir</q-tooltip>
                  </q-btn>
                </div>
              </div>
            </q-img>
          </q-card>
        </div>
      </div>
    </div>

    <!-- Category Dialog -->
    <q-dialog v-model="dialogVisible" persistent>
      <q-card :style="$q.screen.xs ? 'width: 90vw; max-width: 90vw' : 'min-width: 400px'" class="glass-purple border-gold">
        <q-card-section class="border-gold text-white" style="border-bottom: 1px solid rgba(241, 194, 7, 0.3)">
          <div class="text-h6 text-gold">{{ isEditing ? 'Editar Categoria' : 'Nova Categoria' }}</div>
        </q-card-section>

        <q-form @submit="handleSubmit">
          <q-card-section>
            <div class="row q-col-gutter-md">
              <div class="col-12">
                <q-input
                  v-model="form.name"
                  label="Nome da Categoria"
                  outlined
                  dark
                  label-color="gold"
                  :rules="[val => !!val || 'Obrigatório']"
                />
              </div>

              <!-- Image Upload -->
              <div class="col-12">
                <p class="text-subtitle2 q-mb-sm text-white">Imagem da Categoria</p>
                <div v-if="form.image" class="q-mb-sm text-center">
                  <q-avatar size="100px" rounded class="border-gold">
                    <img :src="form.image" style="object-fit: cover;">
                  </q-avatar>
                  <div class="q-mt-xs">
                    <q-btn flat size="sm" color="negative" label="Remover" @click="form.image = ''" />
                  </div>
                </div>

                <q-file
                  v-model="imageFile"
                  label="Carregar Imagem"
                  outlined
                  dark
                  label-color="gold"
                  accept="image/*"
                  @update:model-value="handleImageUpload"
                  :loading="uploadingImage"
                >
                  <template v-slot:prepend>
                    <q-icon name="cloud_upload" color="gold" />
                  </template>
                </q-file>
              </div>
            </div>
          </q-card-section>

          <q-card-actions align="right" class="q-pa-md">
            <q-btn push label="Voltar" v-close-popup :disable="submitting" class="shadow-3" color="white" text-color="dark" />
            <q-btn label="Salvar" type="submit" :loading="submitting" :disable="submitting || uploadingImage" push color="positive" text-color="white" class="shadow-3" />
          </q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>

    <!-- Confirm Delete Dialog -->
    <!-- Confirm Delete Dialog -->
    <q-dialog v-model="confirmDeleteVisible" persistent>
      <q-card class="glass-purple" style="width: 400px; max-width: 90vw; border-radius: 20px;">
        <q-card-section class="column items-center q-pt-lg q-pb-none">
          <q-avatar icon="delete_forever" color="red-5" text-color="white" size="80px" class="shadow-5 q-mb-md" />
          <div class="text-h6 text-white text-center text-weight-bold">Confirmar Exclusão</div>
          <div class="text-subtitle1 text-white-70 text-center q-mt-sm">
            Tem certeza que deseja excluir a categoria
          </div>
          <div class="text-h5 text-gold text-weight-bolder text-center q-my-sm text-shadow">
            "{{ categoryToDelete?.name }}"
          </div>
          <div class="text-caption text-grey-4 text-center">
            Esta ação não pode ser desfeita.
          </div>
        </q-card-section>

        <q-card-actions align="center" class="q-pa-md column q-gutter-y-sm">
          <q-btn
            push
            label="Excluir Categoria"
            class="full-width shadow-3 text-weight-bold"
            color="negative"
            text-color="white"
            @click="handleDelete"
          />
          <q-btn
            push
            label="Voltar"
            class="full-width text-weight-bold shadow-3"
            color="white"
            text-color="dark"
            v-close-popup
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, onUnmounted } from 'vue';
import { useQuasar } from 'quasar';
import { useCategoriesStore, Category } from 'src/stores/categoriesStore';
import { uploadImageToFirebase } from 'src/services/firebaseStorage';

const $q = useQuasar();
const categoriesStore = useCategoriesStore();

const loading = computed(() => categoriesStore.isLoading);
const categories = computed(() => categoriesStore.categories);

const dialogVisible = ref(false);
const confirmDeleteVisible = ref(false);
const submitting = ref(false);
const uploadingImage = ref(false);
const categoryToDelete = ref<Category | null>(null);
const imageFile = ref<File | null>(null);

const form = reactive<Omit<Category, 'id'>>({
  name: '',
  image: ''
});

const editingId = ref<string | null>(null);
const isEditing = computed(() => !!editingId.value);

onMounted(() => {
  categoriesStore.startCategoriesListener();
});

onUnmounted(() => {
  categoriesStore.stopCategoriesListener();
});

const resetForm = () => {
  form.name = '';
  form.image = '';
  editingId.value = null;
  imageFile.value = null;
};

const openDialog = (category?: Category) => {
  resetForm();
  if (category) {
    editingId.value = category.id;
    form.name = category.name;
    form.image = category.image;
  }
  dialogVisible.value = true;
};

const handleImageUpload = async (file: File) => {
  if (!file) return;

  uploadingImage.value = true;
  try {
    const url = await uploadImageToFirebase(file, 'categories');
    form.image = url;
    $q.notify({
      message: 'Imagem carregada com sucesso!',
      color: 'positive',
      icon: 'cloud_done'
    });
  } catch (error) {
    $q.notify({
      message: 'Erro ao fazer upload da imagem.',
      color: 'negative',
      icon: 'error'
    });
    imageFile.value = null;
  } finally {
    uploadingImage.value = false;
  }
};

const handleSubmit = async () => {
  submitting.value = true;
  try {
    let result;
    if (isEditing.value && editingId.value) {
      result = await categoriesStore.updateCategory(editingId.value, { ...form });
    } else {
      result = await categoriesStore.addCategory(form);
    }

    if (result.success) {
      $q.notify({
        message: isEditing.value ? 'Categoria atualizada!' : 'Categoria criada!',
        color: 'positive',
        icon: 'check_circle'
      });
      dialogVisible.value = false;
    } else {
        throw new Error('Falha na operação');
    }
  } catch (error) {
    $q.notify({
      message: 'Erro ao salvar categoria',
      color: 'negative',
      icon: 'error'
    });
  } finally {
    submitting.value = false;
  }
};

const confirmDelete = (category: Category) => {
  categoryToDelete.value = category;
  confirmDeleteVisible.value = true;
};

const handleDelete = async () => {
  if (!categoryToDelete.value) return;

  try {
    await categoriesStore.deleteCategory(categoryToDelete.value.id);
    $q.notify({
      message: 'Categoria excluída',
      color: 'positive',
      icon: 'delete'
    });
  } catch (error) {
    $q.notify({
      message: 'Erro ao excluir categoria',
      color: 'negative',
      icon: 'error'
    });
  } finally {
    confirmDeleteVisible.value = false;
    categoryToDelete.value = null;
  }
};

const toggleCategoryAvailability = async (category: Category, newValue: boolean) => {
  try {
    const result = await categoriesStore.updateCategory(category.id, { available: newValue });
    if (result.success) {
      $q.notify({
        message: `Categoria ${newValue ? 'ativada' : 'desativada'} com sucesso`,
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

<style scoped>
.container {
  max-width: 1200px;
  margin: 0 auto;
}
.category-card {
    height: 100%;
    display: flex;
    flex-direction: column;
}
</style>
