<template>
  <q-card class="product-card" @click="$emit('click')">
    <q-img
      :src="product.image"
      :ratio="16/9"
      class="product-image"
    >
      <div v-if="!product.available" class="absolute-full flex flex-center bg-black-50">
        <q-chip color="red" text-color="white" icon="block">
          Indisponível
        </q-chip>
      </div>
    </q-img>

    <q-card-section>
      <div class="text-h6 text-weight-bold">{{ product.name }}</div>
      <div class="text-caption text-grey-7 q-mt-xs">{{ product.description }}</div>
    </q-card-section>

    <q-card-section class="q-pt-none">
      <div class="row items-center justify-between">
        <div class="text-h5 text-primary text-weight-bold">
          R$ {{ product.price.toFixed(2) }}
        </div>
        <q-btn
          v-if="product.available"
          round
          color="primary"
          icon="add_shopping_cart"
          @click.stop="addToCart"
          class="add-btn"
        >
          <q-tooltip>Adicionar ao carrinho</q-tooltip>
        </q-btn>
      </div>
    </q-card-section>
  </q-card>
</template>

<script setup lang="ts">
import { Product } from 'src/stores/productsStore';

interface Props {
  product: Product;
}

const props = defineProps<Props>();
const emit = defineEmits(['click', 'add-to-cart']);

const addToCart = () => {
  emit('add-to-cart', props.product);
};
</script>

<style scoped lang="scss">
.product-card {
  cursor: pointer;
  transition: all 0.3s ease;
  border-radius: 16px;
  overflow: hidden;

  &:hover {
    transform: translateY(-8px);
    box-shadow: 0 12px 24px rgba(0, 0, 0, 0.15);

    .add-btn {
      transform: scale(1.1);
    }
  }

  .product-image {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  }

  .add-btn {
    transition: transform 0.2s ease;
  }
}

.bg-black-50 {
  background-color: rgba(0, 0, 0, 0.5);
}
</style>
