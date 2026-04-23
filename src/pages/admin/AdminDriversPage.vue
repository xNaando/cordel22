<template>
  <q-page class="admin-drivers-page">
    <div class="page-header q-mb-lg">
      <div class="container">
        <div :class="$q.screen.xs ? 'column items-center justify-center text-center q-gutter-y-sm' : 'row items-center justify-between'" class="q-py-md">
           <h1 class="text-h3 text-weight-bold text-gold text-shadow q-my-none">Motoqueiros</h1>
           <q-btn
             class="btn-gold"
             icon="add"
             label="Novo Motoqueiro"
             @click="showAddDialog = true"
           />
        </div>
      </div>
    </div>

    <div class="container q-px-md">
      <div class="row q-col-gutter-md">
        <div v-for="driver in drivers" :key="driver.id" class="col-12 col-sm-6 col-md-4">
          <q-card class="driver-card glass-purple border-gold">
            <q-card-section>
              <div class="row items-center no-wrap">
                <q-avatar color="transparent" text-color="gold" icon="two_wheeler" font-size="50px" />
                <div class="q-ml-md">
                  <div class="text-h6 text-gold">{{ driver.name }}</div>
                  <div class="text-caption text-white-70">{{ driver.email }}</div>
                  <div class="text-caption text-white-70">{{ driver.phone }}</div>
                </div>
                <q-space />
                <q-toggle
                  v-model="driver.active"
                  @update:model-value="toggleDriverStatus(driver)"
                  color="gold"
                  keep-color
                  icon="check"
                  checked-icon="check"
                  unchecked-icon="block"
                />
              </div>
            </q-card-section>
            <q-separator color="gold" style="opacity: 0.3" />
            <q-card-actions align="right">
              <q-btn
                label="Editar"
                @click="editDriver(driver)"
                color="gold"
                text-color="white"
                class="btn-gold text-weight-bold q-mr-sm"
                push
              />
              <q-btn
                label="Excluir"
                @click="confirmDelete(driver)"
                color="negative"
                text-color="white"
                class="text-weight-bold"
                push
              />
            </q-card-actions>
          </q-card>
        </div>
      </div>
    </div>

    <!-- Dialog para Adicionar/Editar -->
    <q-dialog v-model="showAddDialog" persistent backdrop-filter="blur(4px)">
      <q-card class="glass-purple border-gold" :style="$q.screen.xs ? 'width: 90vw; max-width: 90vw' : 'min-width: 400px'">
        <q-card-section>
          <div class="text-h5 text-gold text-weight-bold">{{ isEditing ? 'Editar Motoqueiro' : 'Novo Motoqueiro' }}</div>
        </q-card-section>

        <q-card-section class="q-pt-none">
          <q-input
            v-model="form.name"
            label="Nome Completo"
            outlined
            dark
            color="gold"
            label-color="gold"
            class="q-mb-md input-premium"
            autofocus
          />
          <q-input
            v-model="form.email"
            label="Email"
            outlined
            dark
            color="gold"
            label-color="gold"
            class="q-mb-md input-premium"
            :disable="isEditing"
          />
          <q-input
            v-model="form.password"
            :label="isEditing ? 'Nova Senha (deixe vazio para não alterar)' : 'Senha Inicial'"
            type="password"
            outlined
            dark
            color="gold"
            label-color="gold"
            class="q-mb-md input-premium"
          />
          <q-input
            v-model="form.phone"
            label="Telefone"
            outlined
            dark
            color="gold"
            label-color="gold"
            mask="(##) #####-####"
            class="input-premium"
          />
        </q-card-section>

        <q-card-actions align="right" class="q-pa-md">
          <q-btn push label="Voltar" class="shadow-3" color="white" text-color="dark" v-close-popup @click="resetForm" />
          <q-btn
            push
            :label="isEditing ? 'Salvar' : 'Criar'"
            @click="handleSave"
            color="gold"
            text-color="white"
            class="shadow-3 btn-gold text-weight-bold"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- Dialog de Confirmação de Exclusão -->
    <q-dialog v-model="showDeleteDialog" persistent backdrop-filter="blur(4px)">
      <q-card class="glass-purple" style="width: 400px; max-width: 90vw; border-radius: 20px;">
        <q-card-section class="column items-center q-pt-lg q-pb-none">
          <q-avatar icon="delete_forever" color="red-5" text-color="white" size="80px" class="shadow-5 q-mb-md" />
          <div class="text-h6 text-white text-center text-weight-bold">Confirmar Exclusão</div>
          <div class="text-subtitle1 text-white-70 text-center q-mt-sm">
            Você está prestes a remover o motoqueiro
          </div>
          <div class="text-h5 text-gold text-weight-bolder text-center q-my-sm text-shadow">
            "{{ driverToDelete?.name }}"
          </div>
          <div class="text-caption text-grey-4 text-center">
            Esta ação é irreversível.
          </div>
        </q-card-section>

        <q-card-actions align="right" class="q-pa-md q-gutter-x-sm">
          <q-btn
            push
            label="Voltar"
            class="text-weight-bold shadow-3"
            color="white"
            text-color="dark"
            v-close-popup
          />
          <q-btn
            push
            label="Excluir"
            class="shadow-3 text-weight-bold"
            color="negative"
            text-color="white"
            @click="executeDelete"
          />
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

const $q = useQuasar();
const driversStore = useDriversStore();

const showAddDialog = ref(false);
const showDeleteDialog = ref(false);
const driverToDelete = ref<Driver | null>(null);
const isEditing = ref(false);
const editingId = ref<string | null>(null);
const editingUid = ref<string | null>(null);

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
  editingUid.value = null;
};

const handleSave = async () => {
  if (!form.value.name || !form.value.email || (!isEditing.value && !form.value.password)) {
    $q.notify({ message: 'Preencha todos os campos obrigatórios', color: 'warning' });
    return;
  }

  $q.loading.show();
  try {
    if (isEditing.value && editingId.value) {
      // Update driver info
      await driversStore.updateDriver(editingId.value, {
        name: form.value.name,
        phone: form.value.phone
      });

      // Update password if provided
      if (form.value.password && form.value.password.length > 0) {
        const driver = drivers.value.find(d => d.id === editingId.value);
        if (driver) {
          const result = await driversStore.updateDriverPassword(driver.uid, form.value.password);
          if (!result.success) {
            $q.notify({ message: 'Erro ao atualizar senha: ' + result.error, color: 'negative' });
            $q.loading.hide();
            return;
          }
        }
      }

      $q.notify({ message: 'Motoqueiro atualizado!', color: 'positive' });
    } else {
      // 1. Criar usuário no Firebase Auth usando uma instância secundária
      const { initializeApp, deleteApp } = await import('firebase/app');
      const { getAuth, createUserWithEmailAndPassword } = await import('firebase/auth');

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

        await driversStore.addDriver(userCredential.user.uid, {
          uid: userCredential.user.uid,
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
  editingUid.value = driver.uid;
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
    driverToDelete.value = driver;
    showDeleteDialog.value = true;
};

const executeDelete = async () => {
    if (!driverToDelete.value) return;

    const result = await driversStore.deleteDriverWithAuth(driverToDelete.value.id, driverToDelete.value.uid);
    if (result.success) {
      $q.notify({ message: 'Motoqueiro excluído completamente', color: 'positive' });
    } else {
      $q.notify({ message: 'Erro ao excluir: ' + result.error, color: 'negative' });
    }
    showDeleteDialog.value = false;
    driverToDelete.value = null;
};

onMounted(() => {
  driversStore.startDriversListener();
});

onUnmounted(() => {
  driversStore.stopDriversListener();
});
</script>

<style scoped lang="scss">
.container {
  max-width: 1400px;
  margin: 0 auto;
}

.driver-card {
  transition: transform 0.2s;
  &:hover {
    transform: translateY(-4px);
    box-shadow: 0 4px 15px rgba(241, 194, 7, 0.2);
  }
}

.input-premium {
    font-size: 1.1em;
}

/* Fix Chrome Autofill White Background - Robust Hack */
:deep(input:-webkit-autofill),
:deep(input:-webkit-autofill:hover),
:deep(input:-webkit-autofill:focus),
:deep(input:-webkit-autofill:active) {
    /* Match the solid background color above exactly */
    -webkit-box-shadow: 0 0 0 1000px #000000 inset !important;
    -webkit-text-fill-color: #FFFFFF !important;
    caret-color: #f1c207 !important;
    transition: background-color 5000s ease-in-out 0s;
}
</style>
