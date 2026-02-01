<template>
  <q-page class="login-page flex flex-center">
    <div class="overlay"></div>
    
    <q-card class="login-card glass-purple border-gold">
      <q-card-section class="text-center q-pb-none relative-position">
        <div class="logo-section column items-center">
             <q-avatar size="100px" class="q-mb-md shadow-3" style="background: rgba(44, 17, 55, 0.8); border: 2px solid #f1c207;">
                <q-icon name="two_wheeler" size="60px" color="gold" />
            </q-avatar>
          <h1 class="text-h4 text-weight-bold text-gold text-shadow q-my-sm">Cordel Luzia</h1>
          <p class="text-subtitle1 text-white-70 text-uppercase tracking-wider">Acesso Motoqueiro</p>
        </div>
      </q-card-section>

      <q-card-section>
        <q-form @submit="handleLogin" class="q-gutter-md">
          <q-input
            v-model="email"
            type="email"
            label="Email"
            filled
            dark
            color="gold"
            label-color="gold"
            class="input-premium"
            :rules="[val => !!val || 'Email é obrigatório']"
          >
            <template v-slot:prepend>
              <q-icon name="email" color="gold" />
            </template>
          </q-input>

          <q-input
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            label="Senha"
            filled
            dark
            color="gold"
            label-color="gold"
            class="input-premium"
            :rules="[val => !!val || 'Senha é obrigatória']"
          >
            <template v-slot:prepend>
              <q-icon name="lock" color="gold" />
            </template>
            <template v-slot:append>
              <q-icon
                :name="showPassword ? 'visibility_off' : 'visibility'"
                class="cursor-pointer"
                color="gold"
                @click="showPassword = !showPassword"
              />
            </template>
          </q-input>

          <div v-if="errorMessage" class="error-box glass-error q-pa-sm text-center rounded-borders q-my-sm">
             <div class="row items-center justify-center text-negative text-weight-bold">
                 <q-icon name="error" class="q-mr-sm" size="sm" /> 
                 {{ errorMessage }}
             </div>
          </div>

          <div class="row justify-center">
            <q-btn
              type="submit"
              label="Entrar"
              icon="login"
              size="lg"
              class="btn-gold shadow-3 q-px-xl"
              :loading="loading"
              unelevated
            />
          </div>
        </q-form>
      </q-card-section>

      <q-card-section class="text-center q-pt-md">
        <q-btn
          flat
          color="white"
          label="Voltar para a Loja"
          icon="arrow_back"
          class="opacity-70 hover-opacity-100"
          no-caps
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

  const result = await authStore.loginDriver(email.value, password.value);

  loading.value = false;

  if (result.success) {
    $q.notify({
      message: 'Bem-vindo ao sistema de entregas!',
      color: 'positive',
      icon: 'two_wheeler',
      position: 'top',
      classes: 'glass-positive'
    });
    router.push('/driver/dashboard');
  } else {
    errorMessage.value = result.error || 'Erro ao entrar no sistema';
  }
};
</script>

<style scoped lang="scss">
.login-page {
  background-image: url('/images/fundo.png');
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  min-height: 100vh;
  position: relative;
}

.overlay {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.4); // Darken the background slightly for readability
    backdrop-filter: blur(3px);
}

.login-card {
  width: 100%;
  max-width: 420px;
  border-radius: 20px;
  box-shadow: 0 8px 32px 0 rgba(31, 38, 135, 0.37);
  z-index: 1; // Above overlay
}

.logo-section {
  padding: 30px 0 10px;
}

.input-premium {
    font-size: 1.1em;
}

// Custom Glass Enhancements
.glass-error {
    background: rgba(255, 0, 0, 0.1);
    border: 1px solid rgba(255, 0, 0, 0.2);
    backdrop-filter: blur(5px);
}

.text-white-70 {
    color: rgba(255, 255, 255, 0.7);
}

.tracking-wider {
    letter-spacing: 2px;
}

.opacity-70 {
    opacity: 0.7;
    transition: opacity 0.3s;
}

.hover-opacity-100:hover {
    opacity: 1;
}

/* Override Quasar inputs for consistent premium dark look - FORCE NO HOVER/FOCUS CHANGE */
:deep(.q-field--filled .q-field__control) {
    background: #1F0C27 !important;
}

/* Remove Quasar's default hover overlay */
:deep(.q-field--filled .q-field__control:before) {
    background: transparent !important;
    opacity: 0 !important;
}

/* Ensure background stays solid on hover/focus */
:deep(.q-field--filled .q-field__control:hover),
:deep(.q-field--filled.q-field--focused .q-field__control) {
    background: #1F0C27 !important;
}

/* Fix Chrome Autofill White Background - Robust Hack */
:deep(input:-webkit-autofill),
:deep(input:-webkit-autofill:hover),
:deep(input:-webkit-autofill:focus),
:deep(input:-webkit-autofill:active) {
    /* Match the solid background color above exactly */
    -webkit-box-shadow: 0 0 0 1000px #1F0C27 inset !important;
    -webkit-text-fill-color: #f1c207 !important;
    caret-color: #f1c207 !important;
    transition: background-color 5000s ease-in-out 0s;
}
</style>
