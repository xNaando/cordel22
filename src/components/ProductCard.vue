<template>
  <q-card class="product-card glass-purple shadow-10" @click="$emit('click')">
    <div class="product-image-wrapper">
      <img
        :src="product.image"
        :alt="product.name"
        class="product-image"
        loading="eager"
        decoding="sync"
        draggable="false"
      />
      <div v-if="!product.available" class="absolute-full flex flex-center bg-black-50">
        <q-chip color="red" text-color="white" icon="block">
          Indisponível
        </q-chip>
      </div>
    </div>

    <q-card-section class="q-pa-sm"> <!-- Reduced padding -->
      <div class="column">

        <!-- Title -->
        <div class="text-subtitle2 text-weight-bolder text-white text-shadow line-clamp-1 product-title" style="line-height: 1.2;">
          {{ product.name }}
        </div>

        <!-- Description (Expanded) -->
        <div class="product-description text-white-70 line-clamp-2 q-mt-xs" style="min-height: 2.4em;">
          {{ product.description }}
        </div>

        <!-- Price & Action Row -->
        <div class="row items-center justify-between q-mt-sm">
          <div class="text-subtitle1 text-secondary text-weight-bolder text-shadow">
            R$ {{ product.price.toFixed(2) }}
          </div>

          <div v-if="product.available">
            <q-btn
              round
              dense
              flat
              size="sm"
              icon="add_shopping_cart"
              @click.stop="addToCart"
              class="add-btn btn-gold shadow-3"
              style="font-size: 10px; padding: 6px;"
            >
             <!-- Reduced size significantly -->
            </q-btn>
          </div>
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
  transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
  border-radius: 20px;
  overflow: hidden;
  position: relative;
  height: 100%;
  display: flex;
  flex-direction: column;

  &:hover {
    transform: translateY(-10px) scale(1.02);
    box-shadow: 0 15px 35px rgba(0, 0, 0, 0.4), 0 0 15px rgba(255, 193, 7, 0.3); // Gold Glow
    border-color: rgba(255, 193, 7, 0.6) !important; // Gold Border

    .add-btn {
      transform: rotate(360deg) scale(1.1);
      box-shadow: 0 0 15px rgba(255, 193, 7, 0.5); // Gold Glow
    }

    .product-image {
        filter: brightness(1.1);
    }
  }

  .product-image {
    transition: filter 0.25s ease;
  }

  .add-btn {
    transition: transform 0.25s ease, box-shadow 0.25s ease;
  }
}

.product-image-wrapper {
  position: relative;
  width: 100%;
  aspect-ratio: 1 / 1;
  overflow: hidden;
}

.product-image {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;
  background: rgba(255, 255, 255, 0.04);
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

.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.bg-black-50 {
  background-color: rgba(0, 0, 0, 0.5);
}

@media (min-width: 1024px) {
  .product-title {
    font-size: 0.95rem !important; /* Smaller, more compact title on desktop */
  }
}

@media (max-width: 600px) {
  .product-card {
    transition: none;

    &:hover {
      transform: none;
      box-shadow: none;

      .add-btn {
        transform: none;
        box-shadow: none;
      }

      .product-image {
        filter: none;
      }
    }

    .product-image,
    .add-btn {
      transition: none;
    }
  }
}
</style>
