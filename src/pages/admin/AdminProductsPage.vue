<template>
  <q-page class="admin-products-page">
    <div class="page-header q-mb-lg">
      <div class="container container-mobile">
        <div :class="$q.screen.xs ? 'column items-center justify-center text-center q-gutter-y-sm' : 'row items-center justify-between'" class="q-py-md">
           <h1 class="text-h4 text-weight-bold q-my-none text-gold text-shadow">Gerenciar Produtos</h1>
           <div class="row q-gutter-md items-center">
              <q-select
                v-model="selectedCategory"
                :options="categoryOptions"
                label="Categoria"
                dense
                outlined
                color="gold"
                class="input-premium category-select"
                style="min-width: 200px"
                popup-content-class="glass-purple category-select-popup"
                options-selected-class="text-gold text-weight-bold"
                transition-show="scale"
                transition-hide="scale"
              >
                <template v-slot:prepend>
                  <q-icon name="category" color="gold" />
                </template>
              </q-select>
              <q-input
                v-model="searchTerm"
                placeholder="Buscar produto..."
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
              <q-btn icon="add" label="Novo Produto" @click="openDialog()" class="btn-gold text-weight-bold" />
           </div>
        </div>
      </div>
    </div>

    <div class="container container-mobile q-px-md">
      <!-- Loading State -->
      <div v-if="loading" class="row justify-center q-pa-xl">
        <q-spinner color="primary" size="3em" />
      </div>

      <!-- Products by Category -->
      <div v-else>
        <div v-for="category in displayedCategories" :key="category.id" class="q-mb-xl">
          <!-- Category Header -->
          <div class="category-header q-mb-md">
            <div class="category-line" />
            <q-chip color="purple-8" text-color="white" class="text-weight-bold text-subtitle1 category-chip q-mx-md">
              <q-icon name="restaurant_menu" size="sm" class="q-mr-xs" />
              {{ category.name }}
            </q-chip>
            <div class="category-line" />
          </div>

          <!-- Products Grid for this Category -->
          <div class="row q-col-gutter-md">
            <div
              v-for="(product, index) in getProductsByCategory(category.id)"
              :key="product.id"
              class="col-6 col-sm-6 col-md-4 col-lg-3"
              draggable="true"
              @dragstart="onDragStart($event, index, category.id)"
              @dragover.prevent="onDragOver($event, index)"
              @drop="onDrop($event, index, category.id)"
              @dragend="onDragEnd"
              :class="{ 'dragging': draggedIndex === index && draggedCategory === category.id }"
            >
              <!-- Desktop Layout: Imagem com descrição sobreposta -->
              <q-card class="product-card glass-purple border-gold product-card-desktop" style="cursor: move;">
                <q-img :src="product.image" :ratio="1">
                  <div class="absolute-bottom q-pa-sm" style="background: #000000">
                    <div class="row items-center justify-between">
                       <div class="text-subtitle2 text-gold text-weight-bold ellipsis col-grow">{{ product.name }}</div>
                       <div class="text-caption text-white text-weight-bold">{{ formatCurrency(product.price) }}</div>
                    </div>
                    <div class="row items-center justify-between q-mt-xs">
                       <div class="text-caption text-white-70 ellipsis" style="max-width: 120px">{{ category.name }}</div>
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

              <!-- Mobile Layout: Imagem em cima, descrição embaixo -->
              <q-card class="product-card glass-purple border-gold product-card-mobile" style="cursor: move;">
                <q-img :src="product.image" :ratio="16/9" class="product-image-mobile">
                </q-img>
                <q-card-section class="q-pa-sm product-info-mobile">
                  <div class="row items-center justify-between q-mb-xs">
                    <div class="text-subtitle2 text-gold text-weight-bold ellipsis col-grow">{{ product.name }}</div>
                    <div class="text-caption text-white text-weight-bold">{{ formatCurrency(product.price) }}</div>
                  </div>
                  <div class="row items-center justify-between">
                    <div class="text-caption text-white-70 ellipsis">{{ category.name }}</div>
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
                </q-card-section>
              </q-card>
            </div>
          </div>
        </div>
      </div>>>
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
                  :options="formCategoryOptions"
                  label="Categoria"
                  outlined
                  dark
                  dense
                  color="gold"
                  label-color="gold"
                  popup-content-class="glass-purple text-white"
                  options-selected-class="text-gold text-weight-bold"
                  behavior="menu"
                  transition-show="scale"
                  transition-hide="scale"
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
                <q-select
                    v-model="form.accompanimentIds"
                    :options="accompanimentOptions"
                    label="Acompanhamentos (Opcional)"
                    multiple
                    outlined
                    dark
                    dense
                    color="gold"
                    label-color="gold"
                    class="input-premium"
                    popup-content-class="glass-purple text-white"
                    options-selected-class="text-gold text-weight-bold"
                    behavior="menu"
                    emit-value
                    map-options
                    use-chips
                >
                  <template v-slot:selected-item="scope">
                    <q-chip
                      removable
                      dense
                      @remove="scope.removeAtIndex(scope.index)"
                      :tabindex="scope.tabindex"
                      color="purple-8"
                      text-color="white"
                      class="text-weight-bold"
                    >
                      {{ scope.opt.label }}
                    </q-chip>
                  </template>
                </q-select>
              </div>

              <div v-if="form.accompanimentIds && form.accompanimentIds.length > 0" class="col-12">
                <q-input
                  v-model.number="form.accompanimentLimit"
                  label="Nº máximo de acompanhamentos"
                  type="number"
                  min="1"
                  outlined
                  dark
                  dense
                  color="gold"
                  label-color="gold"
                  class="input-premium"
                  hint="Quantos acompanhamentos o cliente pode escolher"
                />
              </div>

              <div class="col-12">
                <q-select
                    v-model="form.addonIds"
                    :options="addonOptions"
                    label="Acréscimos (Opcional)"
                    multiple
                    outlined
                    dark
                    dense
                    color="gold"
                    label-color="gold"
                    class="input-premium"
                    popup-content-class="glass-purple text-white"
                    options-selected-class="text-gold text-weight-bold"
                    behavior="menu"
                    emit-value
                    map-options
                    use-chips
                >
                  <template v-slot:selected-item="scope">
                    <q-chip
                      removable
                      dense
                      @remove="scope.removeAtIndex(scope.index)"
                      :tabindex="scope.tabindex"
                      color="gold"
                      text-color="dark"
                      class="text-weight-bold"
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
            <q-btn label="Salvar" type="submit" :loading="submitting" :disable="submitting || uploadingImage" push color="gold" text-color="white" class="shadow-3 btn-gold text-weight-bold" />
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
import { ref, reactive, computed, onMounted, onUnmounted, watch } from 'vue';
import { useQuasar } from 'quasar';
import { useProductsStore, Product } from 'src/stores/productsStore';
import { useCategoriesStore } from 'src/stores/categoriesStore';
import { useAddonsStore } from 'src/stores/addonsStore';
import { useAccompanimentsStore } from 'src/stores/accompanimentsStore';
import { uploadImageToFirebase } from 'src/services/firebaseStorage';

const $q = useQuasar();
const productsStore = useProductsStore();
const categoriesStore = useCategoriesStore();
const addonsStore = useAddonsStore();
const accompanimentsStore = useAccompanimentsStore();

const loading = computed(() => productsStore.isLoading || categoriesStore.isLoading || addonsStore.isLoading || accompanimentsStore.isLoading);
const products = computed(() => productsStore.products);
const categories = computed(() => categoriesStore.categories);
const addons = computed(() => addonsStore.addons);
const accompaniments = computed(() => accompanimentsStore.accompaniments);

// Category Filter & Search Logic
const searchTerm = ref('');
const selectedCategory = ref<{ label: string; value: string } | null>(null);

const categoryOptions = computed(() => {
  return [
    { label: 'Todas as Categorias', value: 'all' },
    ...categories.value.map(cat => ({ label: cat.name, value: cat.id }))
  ];
});

// Opções de categoria para o formulário (sem "Todas as Categorias")
const formCategoryOptions = computed(() => {
  return categories.value.map(cat => ({ label: cat.name, value: cat.id }));
});

// Set default category on mount
watch(categoryOptions, (newOptions) => {
  if (!selectedCategory.value && newOptions.length > 0) {
    selectedCategory.value = newOptions[0];
  }
}, { immediate: true });

const filteredProducts = computed(() => {
  const term = searchTerm.value.toLowerCase().trim();
  let filtered = term ? products.value.filter(p => p.name.toLowerCase().includes(term)) : products.value;

  // Sort by displayOrder (products without displayOrder go to the end)
  return filtered.sort((a, b) => {
    const orderA = a.displayOrder ?? 999999;
    const orderB = b.displayOrder ?? 999999;
    return orderA - orderB;
  });
});

const displayedCategories = computed(() => {
  if (!selectedCategory.value || selectedCategory.value.value === 'all') {
    return categories.value;
  }
  return categories.value.filter(cat => cat.id === selectedCategory.value?.value);
});

const getProductsByCategory = (categoryId: string) => {
  return filteredProducts.value.filter(p => p.category === categoryId);
};

// Drag and Drop State
const draggedIndex = ref<number | null>(null);
const dragOverIndex = ref<number | null>(null);
const draggedCategory = ref<string | null>(null);

const startDrag = () => {
  // Optional: could add visual feedback when drag mode is active
};

const onDragStart = (event: DragEvent, index: number, categoryId: string) => {
  draggedIndex.value = index;
  draggedCategory.value = categoryId;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move';
  }
};

const onDragOver = (event: DragEvent, index: number) => {
  event.preventDefault();
  dragOverIndex.value = index;
};

const onDrop = async (event: DragEvent, dropIndex: number, categoryId: string) => {
  event.preventDefault();

  // Only allow drop within same category
  if (draggedCategory.value !== categoryId) {
    draggedIndex.value = null;
    dragOverIndex.value = null;
    draggedCategory.value = null;
    return;
  }

  if (draggedIndex.value === null || draggedIndex.value === dropIndex) {
    draggedIndex.value = null;
    dragOverIndex.value = null;
    draggedCategory.value = null;
    return;
  }

  // Get products in this category
  const items = [...getProductsByCategory(categoryId)];
  const draggedItem = items[draggedIndex.value];

  if (!draggedItem) return;

  // Remove from old position and insert at new position
  items.splice(draggedIndex.value, 1);
  items.splice(dropIndex, 0, draggedItem);

  // Calculate new display orders for this category only
  const productOrders = items.map((product, index) => ({
    id: product.id,
    displayOrder: index
  }));

  // Update in Firestore
  const result = await productsStore.updateProductsOrder(productOrders);

  if (result.success) {
    $q.notify({
      message: 'Ordem atualizada',
      color: 'positive',
      icon: 'check',
      timeout: 1000
    });
  } else {
    $q.notify({
      message: 'Erro ao atualizar ordem',
      color: 'negative',
      icon: 'error'
    });
  }

  draggedIndex.value = null;
  dragOverIndex.value = null;
  draggedCategory.value = null;
};

const onDragEnd = () => {
  draggedIndex.value = null;
  dragOverIndex.value = null;
  draggedCategory.value = null;
};

const dialogVisible = ref(false);
const confirmDeleteVisible = ref(false);
const submitting = ref(false);
const uploadingImage = ref(false);
const productToDelete = ref<Product | null>(null);
const imageFile = ref<File | null>(null);

const addonOptions = computed(() => {
  return addons.value.map(addon => ({
    label: `${addon.name} (+${formatCurrency(addon.price)})`,
    value: addon.id
  }));
});

const accompanimentOptions = computed(() => {
  return accompaniments.value.map(acc => ({
    label: acc.name,
    value: acc.id
  }));
});

const form = reactive<Omit<Product, 'id'>>({
  name: '',
  description: '',
  price: 0,
  category: '',
  image: '',
  available: true,
  accompanimentIds: [],
  accompanimentLimit: undefined as number | undefined,
  addonIds: []
});

const editingId = ref<string | null>(null);
const isEditing = computed(() => !!editingId.value);

onMounted(() => {
  productsStore.startProductsListener();
  categoriesStore.startCategoriesListener();
  addonsStore.startAddonsListener();
  accompanimentsStore.startAccompanimentsListener();
});

onUnmounted(() => {
  productsStore.stopProductsListener();
  categoriesStore.stopCategoriesListener();
  addonsStore.stopAddonsListener();
  accompanimentsStore.stopAccompanimentsListener();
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
  form.accompanimentIds = [];
  form.accompanimentLimit = undefined;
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
    form.accompanimentIds = product.accompanimentIds || [];
    form.accompanimentLimit = product.accompanimentLimit;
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
      confirmDeleteVisible.value = false; // Close the dialog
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
  border-radius: 24px;
  overflow: hidden;
}

// Desktop: Layout original (imagem com descrição sobreposta)
.product-card-desktop {
  @media (max-width: 599px) {
    display: none;
  }
}

// Mobile: Layout novo (imagem em cima, descrição embaixo)
.product-card-mobile {
  display: none;

  @media (max-width: 599px) {
    display: block;
    height: auto;
  }
}

.product-image-mobile {
  width: 100%;
  border-radius: 16px 16px 0 0;
}

.product-info-mobile {
  background: rgba(0, 0, 0, 0.8);
  border-radius: 0 0 16px 16px;
}

.hover-gold:hover {
  color: #f1c207 !important;
}

.dragging {
  opacity: 0.5;
  transform: scale(0.95);
  transition: all 0.2s ease;
}

.category-header {
  display: flex;
  align-items: center;
  padding: 12px 0;

  @media (max-width: 599px) {
    padding-left: 0;
    padding-right: 0;
  }
}

.category-chip {
  font-size: 1rem;
  padding: 6px 14px;
  height: auto;
  border-radius: 16px;
}

.category-line {
  flex: 1;
  height: 3px;
  background: linear-gradient(90deg, transparent, #7B1FA2, transparent);
  border-radius: 2px;
}

/* Estilo para opções não selecionadas do select de categorias */
:deep(.category-select-popup.glass-purple) {
  color: #000000 !important;
}

:deep(.category-select-popup .q-item) {
  color: #000000 !important;
}

:deep(.category-select-popup .q-item__label) {
  color: #000000 !important;
}

:deep(.category-select-popup .q-item:not(.text-gold) .q-item__label) {
  color: #000000 !important;
}

/* Garantir que todas as opções não selecionadas tenham texto preto */
:deep(.category-select-popup .q-item:not(.text-gold)) {
  color: #000000 !important;
}

:deep(.category-select-popup .q-item:not(.text-gold) *) {
  color: #000000 !important;
}

/* Estilo para campos em foco ficarem dourados ao invés de vermelhos */
:deep(.input-premium.q-field--outlined.q-field--focused .q-field__control:after) {
  border-color: #f1c207 !important; /* Dourado ao invés de vermelho */
}

:deep(.input-premium.q-field--outlined.q-field--focused .q-field__control:before) {
  border-color: #f1c207 !important; /* Dourado ao invés de vermelho */
}
</style>
