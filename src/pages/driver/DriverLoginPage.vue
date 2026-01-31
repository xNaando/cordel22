<template>
  <q-page class="flex flex-center bg-grey-2">
    <q-card class="login-card shadow-12">
      <q-card-section class="bg-secondary text-white text-center q-pa-lg">
        <q-icon name="delivery_dining" size="64px" class="q-mb-sm" />
        <div class="text-h5 text-weight-bold">Acesso Motoqueiro</div>
        <div class="text-subtitle2">Cordel Luzia Açai</div>
      </q-card-section>

      <q-card-section class="q-pa-lg">
        <q-form @submit="onSubmit" class="q-gutter-md">
          <q-input
            v-model="email"
            label="Seu Email"
            type="email"
            rounded
            outlined
            lazy-rules
            :rules="[val => val && val.length > 0 || 'Por favor informe o email']"
          >
            <template v-slot:prepend>
              <q-icon name="email" color="secondary" />
            </template>
          </q-input>

          <q-input
            v-model="password"
            label="Sua Senha"
            type="password"
            rounded
            outlined
            lazy-rules
            :rules="[val => val && val.length > 0 || 'Por favor informe a senha']"
          >
            <template v-slot:prepend>
              <q-icon name="lock" color="secondary" />
            </template>
          </q-input>

          <div class="q-mt-xl">
            <q-btn
              label="Entrar"
              type="submit"
              color="secondary"
              rounded
              class="full-width text-weight-bold"
              size="lg"
              :loading="loading"
            />
          </div>
        </q-form>
      </q-card-section>
    </q-card>
  </q-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import { useAuthStore } from 'src/stores/authStore';

const router = useRouter();
const $q = useQuasar();
const authStore = useAuthStore();

const email = ref('');
const password = ref('');
const loading = ref(false);

const onSubmit = async () => {
  loading.value = true;
  const result = await authStore.loginDriver(email.value, password.value);
  loading.value = false;

  if (result.success) {
    $q.notify({
      message: 'Bem-vindo ao sistema de entregas!',
      color: 'positive',
      icon: 'check_circle',
      position: 'top'
    });
    router.push('/driver/dashboard');
  } else {
    $q.notify({
      message: result.error || 'Erro ao entrar no sistema',
      color: 'negative',
      icon: 'error'
    });
  }
};
</script>

<style scoped>
.login-card {
  width: 100%;
  max-width: 400px;
  border-radius: 24px;
  overflow: hidden;
}
</style>
