<template>
  <q-layout view="hHh lpR fFf" class="driver-layout-bg">
    <q-header elevated class="text-white" style="background: #3a1e34; border-bottom: 2px solid #f1c207;">
      <q-toolbar>
        <q-toolbar-title class="row items-center">
          <div class="bg-white rounded-borders q-mr-sm flex flex-center" style="border-radius: 50%; border: 2px solid #2c1137; width: 56px; height: 56px; overflow: hidden;">
              <img src="/images/logo.png" style="width: 100%; height: 100%; object-fit: contain; transform: scale(1.5);">
          </div>
          <span v-if="isMobile" class="text-weight-bold text-secondary text-shadow">Motoqueiros</span>
          <span v-else class="text-weight-bold text-secondary text-shadow">Motoqueiros Cordel Luzia</span>
        </q-toolbar-title>

        <q-btn v-if="authStore.isAuthenticated" flat round icon="logout" color="secondary" @click="handleLogout" />
      </q-toolbar>
    </q-header>

    <q-page-container>
      <router-view />
    </q-page-container>

  </q-layout>
</template>

<script setup lang="ts">
import { useAuthStore } from 'src/stores/authStore';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import { computed } from 'vue';

const authStore = useAuthStore();
const router = useRouter();
const $q = useQuasar();

const isMobile = computed(() => $q.screen.lt.sm);

const handleLogout = async () => {
  const result = await authStore.logout();
  if (result.success) {
    $q.notify({ message: 'Até logo!', color: 'secondary', textColor: 'white', classes: 'glass-positive' });
    router.push('/driver/login');
  }
};
</script>

<style scoped lang="scss">
.driver-layout-bg {
    background: transparent; /* Fallback */
    /* background-image: url('/images/fundo.png'); */
    background-color: transparent;
    background-size: cover;
    background-attachment: fixed;
}

.glass-header {
    background: transparent;
    border-bottom: 2px solid #2c1137;
}

.text-gold {
    color: #2c1137 !important;
}

.text-shadow {
    text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.5);
}
</style>
