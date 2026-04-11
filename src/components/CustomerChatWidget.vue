<template>
  <div v-if="shouldShowWidget">
    <q-page-sticky position="bottom-right" :offset="[18, 18]" style="z-index: 3000">
      <q-btn
        round
        unelevated
        color="gold"
        text-color="white"
        icon="chat"
        size="lg"
        class="chat-fab shadow-10"
        @click="toggleDialog"
      >
        <q-badge
          v-if="chatStore.customerUnreadCount > 0"
          color="negative"
          floating
          rounded
        >
          {{ chatStore.customerUnreadCount }}
        </q-badge>
      </q-btn>
    </q-page-sticky>

    <q-dialog v-model="dialogOpen" position="right" :maximized="false">
      <q-card class="chat-widget-card">
        <ChatPanel
          title="Fale com a loja"
          :subtitle="customerSubtitle"
          :messages="chatStore.messages"
          current-sender-type="customer"
          :sending="chatStore.sending"
          :disabled="chatStore.customerChat?.status === 'closed'"
          :show-close-button="true"
          :status="chatStore.customerChat?.status || 'open'"
          @send="handleSend"
          @close="dialogOpen = false"
        />
      </q-card>
    </q-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useQuasar } from 'quasar';
import ChatPanel from 'src/components/ChatPanel.vue';
import { useChatStore } from 'src/stores/chatStore';

const route = useRoute();
const $q = useQuasar();
const chatStore = useChatStore();
const dialogOpen = ref(false);

const shouldShowWidget = computed(() => !route.path.startsWith('/admin') && !route.path.startsWith('/driver'));
const customerSubtitle = computed(() => {
  if (chatStore.customerChat?.status === 'closed') {
    return 'Esta conversa foi encerrada pela loja.';
  }
  return 'Atendimento em tempo real por texto';
});

const toggleDialog = async () => {
  dialogOpen.value = !dialogOpen.value;
};

const handleSend = async (text: string) => {
  try {
    await chatStore.sendCustomerMessage(text);
  } catch {
    $q.notify({
      message: 'Erro ao enviar mensagem.',
      color: 'negative',
      position: 'bottom',
    });
  }
};

watch(dialogOpen, async (opened) => {
  if (opened) {
    try {
      await chatStore.openCustomerChat();
    } catch {
      dialogOpen.value = false;
      $q.notify({
        message: 'Não foi possível abrir o chat agora.',
        color: 'negative',
        position: 'bottom',
      });
    }
  } else {
    chatStore.closeCustomerChat();
  }
});

onUnmounted(() => {
  chatStore.cleanupCustomerChat();
});
</script>

<style scoped lang="scss">
.chat-fab {
  width: 62px;
  height: 62px;
  background: linear-gradient(135deg, #f1c207, #ff9800) !important;
}

.chat-widget-card {
  width: min(420px, calc(100vw - 24px));
  height: min(78vh, 680px);
  border-radius: 22px;
  overflow: hidden;
  background: rgba(44, 17, 55, 0.98);
  border: 1px solid rgba(241, 194, 7, 0.25);
}
</style>
