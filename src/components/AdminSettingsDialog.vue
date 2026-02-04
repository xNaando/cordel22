<template>
  <q-dialog v-model="isOpen" persistent>
    <q-card class="glass-purple bordered-gold" style="min-width: 350px; border-radius: 12px">
      <q-card-section>
        <div class="text-h6 text-gold text-weight-bold">Configurações</div>
      </q-card-section>

      <q-card-section class="q-pt-none">
        <p class="text-white q-mb-md">Mercado Pago</p>
        <q-input
          v-model="accessToken"
          label="Access Token (Produção)"
          outlined
          dark
          color="gold"
          class="input-premium q-mb-md"
          hint="Cole seu Access Token do Mercado Pago aqui"
          :rules="[val => !!val || 'Token obrigatório para pagamentos online']"
        >
          <template v-slot:prepend>
            <q-icon name="vpn_key" color="gold" />
          </template>
        </q-input>

        <q-input
          v-model="publicKey"
          label="Public Key (Chave Pública)"
          outlined
          dark
          color="gold"
          class="input-premium"
          hint="Cole sua Public Key do Mercado Pago aqui (Necessário para o Checkout Transparente)"
          :rules="[val => !!val || 'Public Key obrigatória']"
        >
          <template v-slot:prepend>
            <q-icon name="key" color="gold" />
          </template>
        </q-input>
      </q-card-section>

      <q-card-actions align="right" class="text-primary">
        <q-btn flat label="Cancelar" color="white" v-close-popup />
        <q-btn label="Salvar" class="btn-gold" @click="saveSettings" :loading="loading" />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue';
import { useSettingsStore } from 'src/stores/settingsStore';
import { useQuasar } from 'quasar';

const props = defineProps<{
  modelValue: boolean;
}>();

const emit = defineEmits(['update:modelValue']);

const $q = useQuasar();
const settingsStore = useSettingsStore();

const isOpen = ref(props.modelValue);
const accessToken = ref('');
const publicKey = ref('');
const loading = ref(false);

watch(() => props.modelValue, (val) => {
  isOpen.value = val;
  if (val) {
      accessToken.value = settingsStore.mercadoPagoAccessToken;
      publicKey.value = settingsStore.mercadoPagoPublicKey;
  }
});

watch(isOpen, (val) => {
  emit('update:modelValue', val);
});

const saveSettings = async () => {
    loading.value = true;
    const result = await settingsStore.updatePaymentSettings(accessToken.value, publicKey.value);
    loading.value = false;

    if (result.success) {
        $q.notify({
            message: 'Configurações salvas!',
            color: 'positive',
            icon: 'check_circle',
            classes: 'glass-positive'
        });
        isOpen.value = false;
    } else {
        $q.notify({
            message: 'Erro ao salvar: ' + result.error,
            color: 'negative'
        });
    }
};
</script>

<style scoped lang="scss">
.bordered-gold {
    border: 1px solid #f1c207;
}
</style>
