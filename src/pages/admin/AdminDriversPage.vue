<template>
  <q-page class="q-pa-md admin-drivers-page">
    <div class="row items-center justify-between q-mb-lg">
      <h1 class="text-h4 text-weight-bold">Motoqueiros</h1>
      <q-btn
        color="primary"
        icon="add"
        label="Novo Motoqueiro"
        @click="showAddDialog = true"
      />
    </div>

    <div class="row q-col-gutter-md">
      <div v-for="driver in drivers" :key="driver.id" class="col-12 col-sm-6 col-md-4">
        <q-card class="driver-card">
          <q-card-section>
            <div class="row items-center no-wrap">
              <q-avatar color="primary" text-color="white" icon="delivery_dining" />
              <div class="q-ml-md">
                <div class="text-subtitle1 text-weight-bold">{{ driver.name }}</div>
                <div class="text-caption text-grey-7">{{ driver.email }}</div>
                <div class="text-caption text-grey-7">{{ driver.phone }}</div>
              </div>
              <q-space />
              <q-toggle
                v-model="driver.active"
                @update:model-value="toggleDriverStatus(driver)"
                color="green"
              />
            </div>
          </q-card-section>
          <q-separator />
          <q-card-actions align="right">
            <q-btn flat color="primary" label="Editar" @click="editDriver(driver)" />
            <q-btn flat color="negative" label="Excluir" @click="confirmDelete(driver)" />
          </q-card-actions>
        </q-card>
      </div>
    </div>

    <!-- Dialog para Adicionar/Editar -->
    <q-dialog v-model="showAddDialog" persistent>
      <q-card style="min-width: 350px">
        <q-card-section>
          <div class="text-h6">{{ isEditing ? 'Editar Motoqueiro' : 'Novo Motoqueiro' }}</div>
        </q-card-section>

        <q-card-section class="q-pt-none">
          <q-input v-model="form.name" label="Nome Completo" dense autofocus />
          <q-input v-model="form.email" label="Email" dense class="q-mt-sm" :disable="isEditing" />
          <q-input
            v-if="!isEditing"
            v-model="form.password"
            label="Senha Inicial"
            type="password"
            dense
            class="q-mt-sm"
          />
          <q-input v-model="form.phone" label="Telefone" dense class="q-mt-sm" mask="(##) #####-####" />
        </q-card-section>

        <q-card-actions align="right" class="text-primary">
          <q-btn flat label="Cancelar" v-close-popup @click="resetForm" />
          <q-btn flat :label="isEditing ? 'Salvar' : 'Criar'" @click="handleSave" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useQuasar } from 'quasar';
import { useDriversStore, Driver } from 'src/stores/driversStore';
import { auth } from 'src/boot/firebase';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';

const $q = useQuasar();
const driversStore = useDriversStore();

const showAddDialog = ref(false);
const isEditing = ref(false);
const editingId = ref<string | null>(null);

const drivers = computed(() => driversStore.drivers);

const form = ref({
  name: '',
  email: '',
  phone: '',
  password: ''
});

const resetForm = () => {
  form.value = { name: '', email: '', phone: '', password: '' };
  isEditing.value = false;
  editingId.value = null;
};

const handleSave = async () => {
  if (!form.value.name || !form.value.email || (!isEditing.value && !form.value.password)) {
    $q.notify({ message: 'Preencha todos os campos obrigatórios', color: 'warning' });
    return;
  }

  $q.loading.show();
  try {
    if (isEditing.value && editingId.value) {
      await driversStore.updateDriver(editingId.value, {
        name: form.value.name,
        phone: form.value.phone
      });
      $q.notify({ message: 'Motoqueiro atualizado!', color: 'positive' });
    } else {
      // 1. Criar usuário no Firebase Auth usando uma instância secundária para não deslogar o admin
      const { initializeApp, deleteApp } = await import('firebase/app');
      const { getAuth, createUserWithEmailAndPassword } = await import('firebase/auth');
      
      // Configuração necessária para a instância secundária (reutilizando do boot/firebase)
      const firebaseConfig = {
          apiKey: "AIzaSyB8z25yWG0M2IWcvNfDPpy5oi_ENWPs9s8",
          authDomain: "cordel-luzia-acai.firebaseapp.com",
          projectId: "cordel-luzia-acai",
          storageBucket: "cordel-luzia-acai.firebasestorage.app",
          messagingSenderId: "570465321750",
          appId: "1:570465321750:web:54c86237a1b872a6e50637"
      };

      const secondaryApp = initializeApp(firebaseConfig, 'Secondary');
      const secondaryAuth = getAuth(secondaryApp);
      
      try {
        const userCredential = await createUserWithEmailAndPassword(secondaryAuth, form.value.email, form.value.password);
        
        // 2. Adicionar ao drivers collection com o mesmo UID
        await driversStore.addDriver(userCredential.user.uid, {
          name: form.value.name,
          email: form.value.email,
          phone: form.value.phone,
          active: true
        });

        $q.notify({ message: 'Motoqueiro cadastrado com sucesso!', color: 'positive' });
      } finally {
        await deleteApp(secondaryApp);
      }
    }
    showAddDialog.value = false;
    resetForm();
  } catch (error: any) {
    $q.notify({ message: 'Erro: ' + error.message, color: 'negative' });
  } finally {
    $q.loading.hide();
  }
};

const editDriver = (driver: Driver) => {
  isEditing.value = true;
  editingId.value = driver.id;
  form.value = {
    name: driver.name,
    email: driver.email,
    phone: driver.phone,
    password: ''
  };
  showAddDialog.value = true;
};

const toggleDriverStatus = async (driver: Driver) => {
  const result = await driversStore.updateDriver(driver.id, { active: driver.active });
  if (!result.success) {
    driver.active = !driver.active;
    $q.notify({ message: 'Erro ao alterar status', color: 'negative' });
  }
};

const confirmDelete = (driver: Driver) => {
  $q.dialog({
    title: 'Confirmar Exclusão',
    message: `Deseja realmente excluir ${driver.name}?`,
    cancel: true,
    persistent: true
  }).onOk(async () => {
    const result = await driversStore.deleteDriver(driver.id);
    if (result.success) {
      $q.notify({ message: 'Motoqueiro excluído', color: 'positive' });
    } else {
      $q.notify({ message: 'Erro ao excluir', color: 'negative' });
    }
  });
};

onMounted(() => {
  driversStore.startDriversListener();
});

onUnmounted(() => {
  driversStore.stopDriversListener();
});
</script>

<style scoped>
.driver-card {
  border-radius: 12px;
  transition: transform 0.2s;
}
.driver-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 4px 15px rgba(0,0,0,0.1);
}
</style>
