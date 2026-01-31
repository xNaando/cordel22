<template>
  <transition name="slide-down">
    <div v-if="!settingsStore.storeOpen" class="store-closed-banner full-width flex flex-center text-white relative-position">
       <div class="row items-center q-gutter-x-sm">
           <q-icon name="lock" size="sm" class="icon-pulse" />
           <div class="text-subtitle1 text-weight-bold">LOJA FECHADA</div>
           <div class="text-caption hidden-xs">- Não estamos aceitando pedidos no momento.</div>
       </div>
    </div>
  </transition>
</template>

<script setup lang="ts">
import { useSettingsStore } from 'src/stores/settingsStore';

const settingsStore = useSettingsStore();
</script>

<style scoped lang="scss">
.store-closed-banner {
  background: linear-gradient(90deg, #ff416c 0%, #ff4b2b 100%);
  padding: 12px;
  z-index: 9000; /* High z-index to stay on top of header if needed, but usually header is 2000. Let's make it very high */
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.2);
  border-bottom: 2px solid rgba(255, 255, 255, 0.2);
}

.icon-pulse {
  animation: pulse-animation 2s infinite;
}

@keyframes pulse-animation {
  0% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.1); opacity: 0.8; }
  100% { transform: scale(1); opacity: 1; }
}

/* Transition effects */
.slide-down-enter-active,
.slide-down-leave-active {
  transition: transform 0.3s ease, opacity 0.3s ease;
}

.slide-down-enter-from,
.slide-down-leave-to {
  transform: translateY(-100%);
  opacity: 0;
}
</style>
