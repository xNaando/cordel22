<template>
  <q-page class="login-page flex flex-center">
    <q-card class="login-card">
      <q-card-section class="text-center q-pb-none">
        <div class="logo-section">
          <q-icon name="store" size="80px" color="primary" />
          <h1 class="text-h4 text-weight-bold q-mt-md q-mb-none">Cordel Luzia</h1>
          <p class="text-subtitle1 text-grey-7">Área Administrativa</p>
        </div>
      </q-card-section>

      <q-card-section>
        <q-form @submit="handleLogin" class="q-gutter-md">
          <q-input
            v-model="email"
            type="email"
            label="Email"
            outlined
            :rules="[val => !!val || 'Email é obrigatório']"
          >
            <template v-slot:prepend>
              <q-icon name="email" />
            </template>
          </q-input>

          <q-input
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            label="Senha"
            outlined
            :rules="[val => !!val || 'Senha é obrigatória']"
          >
            <template v-slot:prepend>
              <q-icon name="lock" />
            </template>
            <template v-slot:append>
              <q-icon
                :name="showPassword ? 'visibility_off' : 'visibility'"
                class="cursor-pointer"
                @click="showPassword = !showPassword"
              />
            </template>
          </q-input>

          <div v-if="errorMessage" class="text-negative text-center">
            <q-icon name="error" /> {{ errorMessage }}
          </div>

          <q-btn
            type="submit"
            color="primary"
            label="Entrar"
            icon="login"
            size="lg"
            class="full-width"
            :loading="loading"
          />
        </q-form>
      </q-card-section>

      <q-card-section class="text-center q-pt-none">
        <q-btn
          flat
          color="primary"
          label="Voltar ao Cardápio"
          icon="arrow_back"
          @click="$router.push('/')"
        />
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
const showPassword = ref(false);
const loading = ref(false);
const errorMessage = ref('');

const handleLogin = async () => {
  loading.value = true;
  errorMessage.value = '';

  const result = await authStore.loginAdmin(email.value, password.value);

  loading.value = false;

  if (result.success) {
    $q.notify({
      message: 'Login realizado com sucesso!',
      color: 'positive',
      icon: 'check_circle',
      position: 'top'
    });
    router.push('/admin/dashboard');
  } else {
    errorMessage.value = result.error || 'Erro ao fazer login';
  }
};
</script>

<style scoped lang="scss">
.login-page {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  min-height: 100vh;
}

.login-card {
  width: 100%;
  max-width: 450px;
  border-radius: 20px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
}

.logo-section {
  padding: 20px 0;
}
</style>
