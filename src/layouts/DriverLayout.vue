<template>
  <q-layout view="hHh lpR fFf" class="driver-layout-bg">
    <q-header elevated class="glass-header text-white">
      <q-toolbar>
        <q-toolbar-title class="row items-center">
          <q-avatar size="40px" class="q-mr-sm" style="border: 2px solid #f1c207;">
             <q-icon name="two_wheeler" color="gold" size="24px" />
          </q-avatar>
          <span class="text-weight-bold text-gold text-shadow">Motoqueiros Cordel Açai</span>
        </q-toolbar-title>
        
        <q-btn v-if="authStore.isAuthenticated" flat round icon="logout" color="gold" @click="handleLogout" />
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

const authStore = useAuthStore();
const router = useRouter();
const $q = useQuasar();

const handleLogout = async () => {
  const result = await authStore.logout();
  if (result.success) {
    $q.notify({ message: 'Até logo!', color: 'gold', textColor: 'dark', classes: 'glass-positive' });
    router.push('/driver/login');
  }
};
</script>

<style scoped lang="scss">
.driver-layout-bg {
    background: #1a0b2e; /* Fallback */
    background-image: url('/images/fundo.png');
    background-size: cover;
    background-attachment: fixed;
}

.glass-header {
    background: rgba(44, 17, 55, 0.95);
    backdrop-filter: blur(10px);
    border-bottom: 1px solid rgba(241, 194, 7, 0.3);
}

.text-gold {
    color: #f1c207 !important;
}

.text-shadow {
    text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.5);
}
</style>
