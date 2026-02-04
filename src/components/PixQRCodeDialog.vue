<template>
  <q-dialog ref="dialogRef" persistent maximized transition-show="slide-up" transition-hide="slide-down">
    <q-card class="pix-dialog-card">
      <!-- Header -->
      <q-card-section class="pix-header row items-center q-pb-md">
        <div class="text-h5 text-weight-bold text-white">
          <q-icon name="pix" size="36px" class="q-mr-sm" />
          Pagamento PIX
        </div>
        <q-space />
        <div class="text-white text-subtitle2">
          <q-icon name="schedule" size="20px" class="q-mr-xs" />
          {{ timeRemaining }}
        </div>
      </q-card-section>

      <!-- Main Content -->
      <q-card-section class="column items-center q-pt-xl q-pb-xl pix-content">
        <div class="text-h6 text-white q-mb-lg text-center">
          Escaneie o QR Code com o app do seu banco
        </div>

        <!-- QR Code -->
        <div class="qr-code-container q-mb-md">
          <img
            :src="'data:image/png;base64,' + qrCodeBase64"
            class="qr-code-image"
            alt="QR Code PIX"
          />
        </div>

        <!-- PIX Code -->
        <div class="pix-code-section">
          <div class="text-subtitle1 text-weight-bold text-white q-mb-sm text-center">
            Ou copie o código PIX:
          </div>
          <div class="pix-code-box q-pa-md">
            {{ qrCode }}
          </div>
          <q-btn
            label="Copiar Código PIX"
            icon="content_copy"
            color="white"
            text-color="purple-9"
            class="q-mt-md full-width"
            @click="copyCode"
            unelevated
            rounded
            size="lg"
          />
        </div>

        <!-- Status -->
        <div class="status-section q-mt-md text-center">
          <q-spinner-puff color="white" size="56px" />
          <div class="text-subtitle1 text-white q-mt-md text-weight-medium">
            Aguardando confirmação do pagamento...
          </div>
          <div class="text-caption text-white q-mt-sm opacity-70">
            O pagamento será confirmado automaticamente
          </div>
        </div>
      </q-card-section>

      <!-- Footer -->
      <q-card-actions align="center" class="q-pb-md">
        <q-btn
          label="Cancelar Pagamento"
          icon="close"
          color="red-7"
          @click="onCancel"
          outline
          rounded
          size="md"
          class="cancel-btn"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import { useDialogPluginComponent, useQuasar } from 'quasar';

interface Props {
  qrCodeBase64: string;
  qrCode: string;
  orderId: string;
  timeoutSeconds?: number;
}

const props = withDefaults(defineProps<Props>(), {
  timeoutSeconds: 300 // 5 minutes default
});

const emit = defineEmits(['approved', 'cancelled', 'timeout']);

const { dialogRef, onDialogHide, onDialogCancel, onDialogOK } = useDialogPluginComponent();
const $q = useQuasar();

const qrCodeBase64 = ref(props.qrCodeBase64);
const qrCode = ref(props.qrCode);
const remainingSeconds = ref(props.timeoutSeconds);
const timeRemaining = ref('');

let countdownInterval: NodeJS.Timeout;

const formatTime = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

const copyCode = () => {
  navigator.clipboard.writeText(qrCode.value);
  $q.notify({
    message: 'Código PIX copiado!',
    color: 'positive',
    icon: 'check',
    timeout: 1500,
    position: 'bottom'
  });
};

const onCancel = () => {
  emit('cancelled');
  onDialogCancel();
};

const updateCountdown = () => {
  timeRemaining.value = formatTime(remainingSeconds.value);

  if (remainingSeconds.value <= 0) {
    clearInterval(countdownInterval);
    emit('timeout');
    // Return explicit timeout status instead of cancelling
    onDialogOK({ status: 'timeout' });
  } else {
    remainingSeconds.value--;
  }
};

onMounted(() => {
  timeRemaining.value = formatTime(remainingSeconds.value);
  countdownInterval = setInterval(updateCountdown, 1000);
});

onUnmounted(() => {
  if (countdownInterval) {
    clearInterval(countdownInterval);
  }
});

defineExpose({
  dialogRef,
  onDialogHide
});
</script>

<style scoped lang="scss">
.pix-dialog-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.pix-header {
  background: rgba(0, 0, 0, 0.2);
  backdrop-filter: blur(10px);
  padding: 12px 16px; /* Reduced padding */
  flex-shrink: 0;
}

.pix-content {
  flex: 1;
  overflow-y: auto; /* Still allow if screen is tiny */
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  padding-top: 16px; /* Reduced from q-pt-xl */
  padding-bottom: 16px; /* Reduced from q-pb-xl */
}

.qr-code-container {
  background: white;
  padding: 12px;
  border-radius: 16px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
  max-width: 250px; /* Smaller QR code */
  width: 100%;
}

.qr-code-image {
  width: 100%;
  height: auto;
  display: block;
  border-radius: 8px;
}

.pix-code-section {
  max-width: 400px;
  width: 100%;
  padding: 0 16px;
}

.pix-code-box {
  background: rgba(255, 255, 255, 0.15);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 12px;
  word-break: break-all;
  font-size: 11px;
  max-height: 60px; /* Reduced height */
  overflow-y: auto;
  color: white;
  font-family: 'Courier New', monospace;
  line-height: 1.3;
}

.status-section {
  animation: pulse 2s ease-in-out infinite;
  display: flex;
  flex-direction: column;
  align-items: center;
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.8;
  }
}

.cancel-btn {
  min-width: 200px;
  font-weight: 600;
}

.opacity-70 {
  opacity: 0.7;
}

/* Specific mobile query for very small screens */
@media (max-width: 380px), (max-height: 700px) {
  .qr-code-container {
      max-width: 200px;
  }
  .pix-code-box {
      max-height: 50px;
  }
  .pix-content {
      padding: 8px;
  }
}
</style>
