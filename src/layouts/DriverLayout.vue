<template>
  <q-layout view="hHh lpR fFf">
    <q-header elevated class="bg-secondary text-white">
      <q-toolbar>
        <q-toolbar-title class="row items-center">
          <q-icon name="delivery_dining" size="32px" class="q-mr-sm" />
          <span class="text-weight-bold">Entrega - Cordel Luzia</span>
        </q-toolbar-title>
        
        <q-btn v-if="authStore.isAuthenticated" flat round icon="logout" @click="handleLogout" />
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
    $q.notify({ message: 'Até logo!', color: 'info' });
    router.push('/driver/login');
  }
};
</script>
