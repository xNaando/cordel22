<template>
  <q-card class="product-card glass-purple shadow-10" @click="$emit('click')">
    <q-img
      :src="product.image"
      :ratio="1"
      class="product-image"
    >
      <div v-if="!product.available" class="absolute-full flex flex-center bg-black-50">
        <q-chip color="red" text-color="white" icon="block">
          Indisponível
        </q-chip>
      </div>
    </q-img>

    <q-card-section class="q-pa-none" style="padding: 12px 16px 16px;">
      <div class="row no-wrap items-center">
        <!-- Info Column -->
        <div class="column col justify-center">
          <div class="text-subtitle1 text-weight-bolder text-white text-shadow line-clamp-1" style="line-height: 1.2;">
            {{ product.name }}
          </div>
          <div class="product-description text-white-70 line-clamp-1">
            {{ product.description }}
          </div>
          <div class="text-h6 text-gold text-weight-bolder text-shadow q-mt-xs">
            R$ {{ product.price.toFixed(2) }}
          </div>
        </div>

        <div class="column q-ml-md flex-center" v-if="product.available">
          <q-btn
            round
            size="22px"
            icon="shopping_cart"
            @click.stop="addToCart"
            class="add-btn btn-gold shadow-5"
          >
            <q-tooltip anchor="center left" self="center right">Adicionar ao carrinho</q-tooltip>
          </q-btn>
        </div>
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

.product-description {
  font-size: 0.85rem;
  line-height: 1.2;
  opacity: 0.9;
}

.line-clamp-1 {
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.bg-black-50 {
  background-color: rgba(0, 0, 0, 0.5);
}
</style>
