<template>
  <q-page class="q-pa-md admin-categories-page">
    <div class="container">
      <div class="row items-center justify-between q-mb-lg">
        <h1 class="text-h4 text-weight-bold q-my-none text-gold text-shadow">Gerenciar Categorias</h1>
        <q-btn icon="add" label="Nova Categoria" @click="openDialog()" class="btn-gold" />
      </div>

      <!-- Loading State -->
      <div v-if="loading" class="row justify-center q-pa-xl">
        <q-spinner color="primary" size="3em" />
      </div>

      <!-- Categories Grid -->
      <div v-else class="row q-col-gutter-md">
        <div v-for="category in categories" :key="category.id" class="col-12 col-sm-6 col-md-4 col-lg-3">
          <q-card class="category-card">
            <q-img :src="category.image" :ratio="1">
              <div class="absolute-bottom text-subtitle2 text-center text-gold text-weight-bold" style="background: rgba(0,0,0,0.5)">
                {{ category.name }}
              </div>
            </q-img>

            <q-card-actions align="right">
              <q-btn flat round class="text-gold" icon="edit" @click="openDialog(category)" />
              <q-btn flat round color="negative" icon="delete" @click="confirmDelete(category)" />
            </q-card-actions>
          </q-card>
        </div>
      </div>
    </div>

    <!-- Category Dialog -->
    <q-dialog v-model="dialogVisible" persistent>
      <q-card style="min-width: 400px">
        <q-card-section class="border-gold">
          <div class="text-h6 text-gold">{{ isEditing ? 'Editar Categoria' : 'Nova Categoria' }}</div>
        </q-card-section>

        <q-form @submit="handleSubmit">
          <q-card-section class="q-pt-none">
            <div class="row q-col-gutter-md">
              <div class="col-12">
                <q-input v-model="form.name" label="Nome da Categoria" outlined :rules="[val => !!val || 'Obrigatório']" />
              </div>
              
              <!-- Image Upload -->
              <div class="col-12">
                <p class="text-subtitle2 q-mb-sm">Imagem da Categoria</p>
                <div v-if="form.image" class="q-mb-sm text-center">
                  <q-avatar size="100px" rounded>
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
                  accept="image/*"
                  @update:model-value="handleImageUpload"
                  :loading="uploadingImage"
                >
                  <template v-slot:prepend>
                    <q-icon name="cloud_upload" />
                  </template>
                </q-file>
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
          <span class="q-ml-sm">Tem certeza que deseja excluir a categoria "{{ categoryToDelete?.name }}"?</span>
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
import { useCategoriesStore, Category } from 'src/stores/categoriesStore';
import { uploadImageToImgBB } from 'src/services/imgbb';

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
    const url = await uploadImageToImgBB(file);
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
