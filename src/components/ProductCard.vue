<template>
  <q-card class="product-card glass-purple shadow-10" @click="$emit('click')">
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
      <div class="text-h6 text-weight-bolder text-white text-shadow">{{ product.name }}</div>
      <div class="text-caption text-white-70 q-mt-xs line-clamp-2">{{ product.description }}</div>
    </q-card-section>

    <q-card-section class="q-pt-none">
      <div class="row items-center justify-between">
        <div class="text-h5 text-gold text-weight-bolder text-shadow">
          R$ {{ product.price.toFixed(2) }}
        </div>
        <q-btn
          v-if="product.available"
          round
          icon="add_shopping_cart"
          @click.stop="addToCart"
          class="add-btn btn-gold"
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
  transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
  border-radius: 20px;
  overflow: hidden;
  position: relative;
  height: 100%;
  display: flex;
  flex-direction: column;

  &:hover {
    transform: translateY(-10px) scale(1.02);
    box-shadow: 0 15px 35px rgba(0, 0, 0, 0.4), 0 0 15px rgba(241, 194, 7, 0.3);
    border-color: rgba(241, 194, 7, 0.6) !important;

    .add-btn {
      transform: rotate(360deg) scale(1.1);
      box-shadow: 0 0 15px rgba(241, 194, 7, 0.5);
    }
    
    .product-image {
        filter: brightness(1.1);
    }
  }

  .product-image {
    transition: all 0.4s ease;
  }

  .add-btn {
    transition: all 0.5s cubic-bezier(0.4, 0, 0.2, 1);
  }
}

.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.bg-black-50 {
  background-color: rgba(0, 0, 0, 0.5);
}
</style>
