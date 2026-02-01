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
          <q-icon name="manage_accounts" size="32px" class="q-mr-sm" />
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
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';

const route = useRoute();
const router = useRouter();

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
</script>
