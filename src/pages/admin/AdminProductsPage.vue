<template>
  <q-page class="admin-products-page">
    <div class="page-header q-mb-lg">
      <div class="container">
        <div :class="$q.screen.xs ? 'column items-center justify-center text-center q-gutter-y-sm' : 'row items-center justify-between'" class="q-py-md">
          <h1 class="text-h4 text-weight-bold q-my-none text-gold text-shadow">Gerenciar Produtos</h1>
          <q-btn icon="add" label="Novo Produto" @click="openDialog()" class="btn-gold text-weight-bold" />
        </div>
      </div>
    </div>

    <div class="container q-px-md">
      <!-- Loading State -->
      <div v-if="loading" class="row justify-center q-pa-xl">
        <q-spinner color="primary" size="3em" />
      </div>

      <!-- Products Grid -->
      <div v-else class="row q-col-gutter-md">
        <div v-for="product in products" :key="product.id" class="col-6 col-sm-6 col-md-4 col-lg-3">
          <q-card class="product-card glass-purple border-gold">
            <q-img :src="product.image" :ratio="1">


              <div class="absolute-bottom q-pa-sm" style="background: rgba(44, 17, 55, 0.9)">
                <div class="row items-center justify-between">
                   <div class="text-subtitle2 text-gold text-weight-bold ellipsis col-grow">{{ product.name }}</div>
                   <div class="text-caption text-white text-weight-bold">{{ formatCurrency(product.price) }}</div>
                </div>
                <div class="row items-center justify-between q-mt-xs">
                   <div class="text-caption text-white-70 ellipsis" style="max-width: 120px">{{ getCategoryName(product.category) }}</div>
                   <div class="row q-gutter-x-xs items-center">
                      <q-toggle
                        :model-value="product.available"
                        checked-icon="check"
                        unchecked-icon="clear"
                        color="gold"
                        size="sm"
                        @update:model-value="(val) => toggleProductAvailability(product, val)"
                      >
                          <q-tooltip>
                              {{ product.available ? 'Ativo' : 'Inativo' }}
                          </q-tooltip>
                      </q-toggle>
                      <q-btn flat round dense size="sm" class="text-white hover-gold" icon="edit" @click="openDialog(product)">
                        <q-tooltip>Editar</q-tooltip>
                      </q-btn>
                      <q-btn flat round dense size="sm" color="negative" icon="delete" @click="confirmDelete(product)">
                        <q-tooltip>Excluir</q-tooltip>
                      </q-btn>
                   </div>
                </div>
              </div>
            </q-img>
          </q-card>
        </div>
      </div>
    </div>

    <!-- Product Dialog -->
    <q-dialog v-model="dialogVisible" persistent>
      <q-card class="glass-purple border-gold" :style="$q.screen.xs ? 'width: 90vw; max-width: 90vw' : 'min-width: 500px'">
        <q-card-section class="border-gold text-white" style="border-bottom: 1px solid rgba(241, 194, 7, 0.3)">
          <div class="text-h6 text-gold">{{ isEditing ? 'Editar Produto' : 'Novo Produto' }}</div>
        </q-card-section>

        <q-form @submit="handleSubmit">
          <q-card-section>
            <div class="row q-col-gutter-md">
              <div class="col-12 col-md-8">
                <q-input
                    v-model="form.name"
                    label="Nome do Produto"
                    placeholder="Ex: Açaí Turbinado"
                    outlined
                    dark
                    dense
                    color="gold"
                    label-color="gold"
                    class="q-mb-sm"
                    :rules="[val => !!val || 'Obrigatório']"
                />
              </div>
               <div class="col-12 col-md-4">
                 <q-select
                  v-model="form.category"
                  :options="categoryOptions"
                  label="Categoria"
                  outlined
                  dark
                  dense
                  color="gold"
                  label-color="gold"
                  popup-content-class="glass-purple text-white"
                  options-selected-class="text-gold text-weight-bold"
                  emit-value
                  map-options
                  :rules="[val => !!val || 'Obrigatório']"
                />
              </div>

              <div class="col-12">
                <q-input
                    v-model="form.description"
                    label="Descrição Detalhada"
                    type="textarea"
                    rows="3"
                    outlined
                    dark
                    color="gold"
                    label-color="gold"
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
                  :rules="[val => val >= 0 || 'Preço inválido']"
                  prefix="R$"
                />
              </div>

              <div class="col-12 col-md-6 row items-center">
                <q-toggle
                    v-model="form.available"
                    label="Disponível para Venda"
                    color="gold"
                    keep-color
                    class="text-weight-medium"
                />
              </div>

              <div class="col-12">
                <div class="text-subtitle2 text-gold q-mb-sm">Acréscimos Permitidos</div>
                <q-select
                  v-model="form.addonIds"
                  :options="addonOptions"
                  label="Selecione os acréscimos"
                  outlined
                  dark
                  multiple
                  use-chips
                  color="gold"
                  label-color="gold"
                  popup-content-class="glass-purple text-white"
                  emit-value
                  map-options
                >
                    <template v-slot:selected-item="scope">
                        <q-chip
                            removable
                            @remove="scope.removeAtIndex(scope.index)"
                            :tabindex="scope.tabindex"
                            color="gold"
                            text-color="black"
                            class="q-ma-none q-mr-xs"
                        >
                            {{ scope.opt.label }}
                        </q-chip>
                    </template>
                </q-select>
              </div>

              <!-- Image Upload -->
              <div class="col-12">
                <div class="text-subtitle2 text-gold q-mb-sm">Imagem do Produto</div>
                <div class="row items-start q-col-gutter-md">
                    <div class="col-12 col-sm-4" v-if="form.image">
                         <q-img :src="form.image" class="rounded-borders border-gold shadow-3" style="height: 140px; width: 100%; object-fit: cover;">
                            <div class="absolute-top-right">
                                <q-btn round dense color="negative" icon="delete" size="sm" @click="form.image = ''">
                                    <q-tooltip>Remover</q-tooltip>
                                </q-btn>
                            </div>
                         </q-img>
                    </div>
                    <div class="col-12" :class="form.image ? 'col-sm-8' : ''">
                         <q-file
                            v-model="imageFile"
                            label="Clique para carregar nova imagem"
                            outlined
                            dark
                            dense
                            color="gold"
                            label-color="gold"
                            accept="image/*"
                            @update:model-value="handleImageUpload"
                            :loading="uploadingImage"
                            class="full-width"
                        >
                        <template v-slot:prepend>
                            <q-icon name="cloud_upload" color="gold" />
                        </template>
                        </q-file>
                        <div class="text-caption text-white-70 q-mt-sm">
                            Formatos: JPG, PNG, WEBP. Tamanho máx: 5MB.
                        </div>
                    </div>
                </div>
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
    <q-dialog v-model="confirmDeleteVisible" persistent>
      <q-card class="glass-purple" style="width: 400px; max-width: 90vw; border-radius: 20px;">
        <q-card-section class="column items-center q-pt-lg q-pb-none">
          <q-avatar icon="delete_forever" color="red-5" text-color="white" size="80px" class="shadow-5 q-mb-md" />
          <div class="text-h6 text-white text-center text-weight-bold">Confirmar Exclusão</div>
          <div class="text-subtitle1 text-white-70 text-center q-mt-sm">
            Tem certeza que deseja excluir o produto
          </div>
          <div class="text-h5 text-gold text-weight-bolder text-center q-my-sm text-shadow">
            "{{ productToDelete?.name }}"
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
import { useProductsStore, Product } from 'src/stores/productsStore';
import { useCategoriesStore } from 'src/stores/categoriesStore';
import { useAddonsStore } from 'src/stores/addonsStore';
import { uploadImageToFirebase } from 'src/services/firebaseStorage';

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
    const fileToUpload = imageFile.value; // Use imageFile.value as per instruction
    if (!fileToUpload) { // Add a check for null fileToUpload
      throw new Error('No file selected for upload.');
    }
    const url = await uploadImageToFirebase(fileToUpload, 'products');
    form.image = url; // Changed from productForm.value.image to form.image to match existing code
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
    productToDelete.value = null;
  }
};

const toggleProductAvailability = async (product: Product, newValue: boolean) => {
  try {
    const result = await productsStore.updateProduct(product.id, { available: newValue });
    if (result.success) {
      $q.notify({
        message: `Produto ${newValue ? 'ativado' : 'desativado'} com sucesso`,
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
.product-card {
  height: 100%;
  border-radius: 24px;
  overflow: hidden;
}
.hover-gold:hover {
  color: #f1c207 !important;
}
</style>
