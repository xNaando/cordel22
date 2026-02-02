<template>
  <q-layout view="hHh lpR fFf">
    <q-header elevated class="bg-primary text-white">
      <q-toolbar>
        <q-btn
          flat
          round
          icon="arrow_back"
          @click="handleBack"
          class="q-mr-sm text-gold"
          :style="{ visibility: showBackButton ? 'visible' : 'hidden' }"
        />

        <q-toolbar-title class="row items-center text-gold">
          <q-avatar size="56px" class="q-mr-sm">
             <img src="/images/logo.png">
          </q-avatar>
          <span :class="$q.screen.gt.xs ? 'text-h5' : 'text-h6'" class="text-weight-bold">Admin Cordel Luzia</span>
        </q-toolbar-title>
      </q-toolbar>
    </q-header>

    <q-page-container>
      <router-view />
    </q-page-container>
  </q-layout>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useNotifications } from 'src/composables/useNotifications';

const route = useRoute();
const router = useRouter();
const { requestPermission } = useNotifications();

const showBackButton = computed(() => {
  return route.path !== '/admin/login' && route.path !== '/admin/dashboard';
});

const handleBack = () => {
  if (route.path === '/admin/dashboard') {
    router.push('/');
  } else {
    router.push('/admin/dashboard');
  }
};

onMounted(async () => {
  await requestPermission();
});
</script>
