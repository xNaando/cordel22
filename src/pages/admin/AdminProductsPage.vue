<template>
  <q-page class="q-pa-md admin-products-page">
    <div class="container">
      <div class="row items-center justify-between q-mb-lg">
        <h1 class="text-h4 text-weight-bold q-my-none text-gold text-shadow">Gerenciar Produtos</h1>
        <q-btn icon="add" label="Novo Produto" @click="openDialog()" class="btn-gold" />
      </div>

      <!-- Loading State -->
      <div v-if="loading" class="row justify-center q-pa-xl">
        <q-spinner color="primary" size="3em" />
      </div>

      <!-- Products Grid -->
      <div v-else class="row q-col-gutter-md">
        <div v-for="product in products" :key="product.id" class="col-12 col-sm-6 col-md-4 col-lg-3">
          <q-card class="product-card">
            <q-img :src="product.image" :ratio="4/3">
              <div class="absolute-bottom text-subtitle2 text-center text-gold text-weight-bold" style="background: rgba(0,0,0,0.5)">
                {{ formatCurrency(product.price) }}
              </div>
            </q-img>

            <q-card-section>
              <div class="row items-center no-wrap">
                <div class="col">
                  <div class="text-h6 ellipsis text-white">{{ product.name }}</div>
                  <div class="text-caption text-white-70 ellipsis-2-lines">{{ product.description }}</div>
                </div>
              </div>
            </q-card-section>

            <q-card-section class="q-pt-none">
              <q-chip size="sm" class="btn-gold">
                {{ getCategoryName(product.category) }}
              </q-chip>
              <q-chip size="sm" :color="product.available ? 'green' : 'red'" text-color="white">
                {{ product.available ? 'Disponível' : 'Indisponível' }}
              </q-chip>
            </q-card-section>

            <q-separator />

            <q-card-actions align="right">
              <q-btn flat round class="text-gold" icon="edit" @click="openDialog(product)" />
              <q-btn flat round color="negative" icon="delete" @click="confirmDelete(product)" />
            </q-card-actions>
          </q-card>
        </div>
      </div>
    </div>

    <!-- Product Dialog -->
    <q-dialog v-model="dialogVisible" persistent>
      <q-card style="min-width: 500px">
        <q-card-section class="border-gold">
          <div class="text-h6 text-gold">{{ isEditing ? 'Editar Produto' : 'Novo Produto' }}</div>
        </q-card-section>

        <q-form @submit="handleSubmit">
          <q-card-section class="q-pt-none">
            <div class="row q-col-gutter-md">
              <div class="col-12">
                <q-input v-model="form.name" label="Nome" outlined :rules="[val => !!val || 'Obrigatório']" />
              </div>
              <div class="col-12">
                <q-input v-model="form.description" label="Descrição" type="textarea" rows="3" outlined />
              </div>
              <div class="col-6">
                <q-input 
                  v-model.number="form.price" 
                  label="Preço" 
                  type="number" 
                  step="0.01" 
                  outlined 
                  :rules="[val => val > 0 || 'Preço inválido']"
                  prefix="R$"
                />
              </div>
              <div class="col-6">
                <q-select
                  v-model="form.category"
                  :options="categoryOptions"
                  label="Categoria"
                  outlined
                  emit-value
                  map-options
                  :rules="[val => !!val || 'Obrigatório']"
                />
              </div>
              <div class="col-12">
                <q-toggle v-model="form.available" label="Disponível para venda" />
              </div>
              
              <div class="col-12">
                <q-select
                  v-model="form.addonIds"
                  :options="addonOptions"
                  label="Acréscimos Disponíveis"
                  outlined
                  multiple
                  use-chips
                  stack-label
                  emit-value
                  map-options
                />
              </div>
              
              <!-- Image Upload -->
              <div class="col-12">
                <p class="text-subtitle2 q-mb-sm">Imagem do Produto</p>
                <div v-if="form.image" class="q-mb-sm">
                  <q-img :src="form.image" style="height: 200px; max-width: 100%" fit="cover" class="rounded-borders" />
                  <div class="text-center q-mt-xs">
                    <q-btn flat size="sm" color="negative" label="Remover Imagem" @click="form.image = ''" />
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
          <span class="q-ml-sm">Tem certeza que deseja excluir o produto "{{ productToDelete?.name }}"?</span>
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
import { useProductsStore, Product } from 'src/stores/productsStore';
import { useCategoriesStore } from 'src/stores/categoriesStore';
import { useAddonsStore } from 'src/stores/addonsStore';
import { uploadImageToImgBB } from 'src/services/imgbb';

const $q = useQuasar();
const productsStore = useProductsStore();
const categoriesStore = useCategoriesStore();
const addonsStore = useAddonsStore();

const loading = computed(() => productsStore.isLoading || categoriesStore.isLoading || addonsStore.isLoading);
const products = computed(() => productsStore.products);
const categories = computed(() => categoriesStore.categories);
const addons = computed(() => addonsStore.addons);

const dialogVisible = ref(false);
const confirmDeleteVisible = ref(false);
const submitting = ref(false);
const uploadingImage = ref(false);
const productToDelete = ref<Product | null>(null);
const imageFile = ref<File | null>(null);

const categoryOptions = computed(() => {
  return categories.value.map(cat => ({
    label: cat.name,
    value: cat.id 
  }));
});

const addonOptions = computed(() => {
  return addons.value.map(addon => ({
    label: `${addon.name} (+${formatCurrency(addon.price)})`,
    value: addon.id
  }));
});

const form = reactive<Omit<Product, 'id'>>({
  name: '',
  description: '',
  price: 0,
  category: '', 
  image: '',
  available: true,
  addonIds: []
});

const editingId = ref<string | null>(null);
const isEditing = computed(() => !!editingId.value);

onMounted(() => {
  productsStore.startProductsListener();
  categoriesStore.startCategoriesListener();
  addonsStore.startAddonsListener();
});

onUnmounted(() => {
  productsStore.stopProductsListener();
  categoriesStore.stopCategoriesListener();
  addonsStore.stopAddonsListener();
});

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

const getCategoryName = (categoryId: string) => {
  const cat = categories.value.find(c => c.id === categoryId);
  return cat ? cat.name : 'Desconhecida';
};

const resetForm = () => {
  form.name = '';
  form.description = '';
  form.price = 0;
  form.category = '';
  form.image = '';
  form.available = true;
  form.addonIds = [];
  editingId.value = null;
  imageFile.value = null;
};

const openDialog = (product?: Product) => {
  resetForm();
  if (product) {
    editingId.value = product.id;
    form.name = product.name;
    form.description = product.description;
    form.price = product.price;
    form.category = product.category;
    form.image = product.image;
    form.available = product.available;
    form.addonIds = product.addonIds || [];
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
      message: 'Erro ao fazer upload da imagem. Verifique a API Key nas configurações.',
      color: 'negative',
      icon: 'error'
    });
    imageFile.value = null; // Reset input
  } finally {
    uploadingImage.value = false;
  }
};

const handleSubmit = async () => {
  submitting.value = true;
  try {
    let result;
    if (isEditing.value && editingId.value) {
      result = await productsStore.updateProduct(editingId.value, { ...form });
    } else {
      result = await productsStore.addProduct(form);
    }

    if (result.success) {
      $q.notify({
        message: isEditing.value ? 'Produto atualizado!' : 'Produto criado!',
        color: 'positive',
        icon: 'check_circle'
      });
      dialogVisible.value = false;
    } else {
      throw new Error('Falha na operação');
    }
  } catch (error) {
    $q.notify({
      message: 'Erro ao salvar produto',
      color: 'negative',
      icon: 'error'
    });
  } finally {
    submitting.value = false;
  }
};

const confirmDelete = (product: Product) => {
  productToDelete.value = product;
  confirmDeleteVisible.value = true;
};

const handleDelete = async () => {
  if (!productToDelete.value) return;
  
  try {
    const result = await productsStore.deleteProduct(productToDelete.value.id);
    if (result.success) {
      $q.notify({
        message: 'Produto excluído',
        color: 'positive',
        icon: 'delete'
      });
    } else {
      throw new Error('Falha ao excluir');
    }
  } catch (error) {
    $q.notify({
      message: 'Erro ao excluir produto',
      color: 'negative',
      icon: 'error'
    });
  } finally {
    confirmDeleteVisible.value = false;
    productToDelete.value = null;
  }
};
</script>

<style scoped>
.container {
  max-width: 1200px;
  margin: 0 auto;
}
.product-card {
  height: 100%;
  display: flex;
  flex-direction: column;
}
</style>
