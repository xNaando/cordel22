<template>
  <q-layout view="hHh lpR fFf">
    <q-header elevated class="bg-primary text-white">
      <q-toolbar>
        <q-toolbar-title class="row items-center">
          <q-icon name="admin_panel_settings" size="32px" class="q-mr-sm" />
          <span class="text-h5 text-weight-bold">Admin - Cordel Luzia</span>
        </q-toolbar-title>
      </q-toolbar>
    </q-header>

    <q-page-container>
      <router-view />
    </q-page-container>
  </q-layout>
</template>

<script setup lang="ts">
// Admin layout - simple and clean
</script>
