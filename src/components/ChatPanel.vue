<template>
  <div class="chat-panel column no-wrap">
    <div class="chat-panel__header row items-center q-pa-md">
      <div class="column">
        <div class="text-subtitle1 text-weight-bold text-white">{{ title }}</div>
        <div v-if="subtitle" class="text-caption text-white-70">{{ subtitle }}</div>
      </div>
      <q-space />
      <q-chip
        v-if="statusLabel"
        dense
        :color="statusColor"
        text-color="white"
        class="q-mr-sm"
      >
        {{ statusLabel }}
      </q-chip>
      <q-btn
        v-if="showStatusAction"
        flat
        dense
        round
        :icon="statusActionIcon"
        color="gold"
        @click="$emit('toggle-status')"
      />
      <q-btn
        v-if="showCloseButton"
        flat
        dense
        round
        icon="close"
        color="white"
        @click="$emit('close')"
      />
    </div>

    <q-separator color="white" dark class="opacity-20" />

    <div ref="messagesContainer" class="chat-panel__messages col q-pa-md">
      <div v-if="messages.length === 0" class="column flex-center full-height text-center text-white-70">
        <q-icon name="chat_bubble_outline" size="56px" color="gold" class="q-mb-sm" />
        <div class="text-subtitle2">Nenhuma mensagem ainda</div>
        <div class="text-caption">Envie a primeira mensagem para começar a conversa.</div>
      </div>

      <div v-else class="column q-gutter-sm">
        <div
          v-for="message in messages"
          :key="message.id"
          class="row"
          :class="message.senderType === currentSenderType ? 'justify-end' : 'justify-start'"
        >
          <div
            class="chat-bubble q-px-md q-py-sm"
            :class="message.senderType === currentSenderType ? 'chat-bubble--self' : 'chat-bubble--other'"
          >
            <div class="chat-bubble__content">
              <div class="text-body2 text-white pre-wrap chat-bubble__text">{{ message.text }}</div>
              <div class="text-caption chat-bubble__time" :class="message.senderType === currentSenderType ? 'text-white-80' : 'text-white-60'">
                {{ formatDate(message.createdAt) }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <q-separator color="white" dark class="opacity-20" />

    <div class="chat-panel__composer q-pa-md">
      <q-input
        v-model="draft"
        type="textarea"
        autogrow
        dark
        outlined
        color="gold"
        label-color="gold"
        maxlength="1000"
        :disable="disabled || sending"
        placeholder="Digite sua mensagem..."
        @keydown.enter.exact.prevent="handleSubmit"
      >
        <template #append>
          <q-btn
            round
            unelevated
            color="gold"
            text-color="white"
            icon="send"
            :disable="disabled || sending || !draft.trim()"
            :loading="sending"
            @click="handleSubmit"
          />
        </template>
      </q-input>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import type { ChatMessage, ChatSenderType, ChatStatus } from 'src/stores/chatStore';

const props = withDefaults(defineProps<{
  title: string;
  subtitle?: string;
  messages: ChatMessage[];
  currentSenderType: ChatSenderType;
  sending?: boolean;
  disabled?: boolean;
  showCloseButton?: boolean;
  showStatusAction?: boolean;
  status?: ChatStatus;
}>(), {
  subtitle: '',
  sending: false,
  disabled: false,
  showCloseButton: false,
  showStatusAction: false,
  status: 'open',
});

const emit = defineEmits<{
  (e: 'send', value: string): void;
  (e: 'close'): void;
  (e: 'toggle-status'): void;
}>();

const draft = ref('');
const messagesContainer = ref<HTMLElement | null>(null);

const statusLabel = computed(() => props.status === 'closed' ? 'Encerrado' : 'Aberto');
const statusColor = computed(() => props.status === 'closed' ? 'negative' : 'positive');
const statusActionIcon = computed(() => props.status === 'closed' ? 'lock_open' : 'task_alt');

const scrollToBottom = async () => {
  await nextTick();
  if (messagesContainer.value) {
    messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight;
  }
};

watch(() => props.messages, () => {
  void scrollToBottom();
}, { deep: true });

const handleSubmit = () => {
  const value = draft.value.trim();
  if (!value || props.disabled || props.sending) {
    return;
  }

  emit('send', value);
  draft.value = '';
};

const formatDate = (timestamp: ChatMessage['createdAt']) => {
  if (!timestamp?.toDate) {
    return 'agora';
  }

  return timestamp.toDate().toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
};
</script>

<style scoped lang="scss">
.chat-panel {
  height: 100%;
  background: rgba(44, 17, 55, 0.95);
}

.chat-panel__header {
  background: rgba(58, 30, 52, 0.98);
}

.chat-panel__messages {
  overflow-y: auto;
  background:
    radial-gradient(circle at top, rgba(241, 194, 7, 0.08), transparent 35%),
    rgba(24, 10, 30, 0.82);
}

.chat-panel__composer {
  background: rgba(58, 30, 52, 0.98);
}

.chat-bubble {
  max-width: min(80%, 420px);
  border-radius: 18px;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.2);
  display: inline-flex;
  width: fit-content;
  min-width: 0;
  padding-top: 10px;
  padding-bottom: 8px;
}

.chat-bubble__content {
  position: relative;
  display: block;
}

.chat-bubble__text {
  line-height: 1.35;
  padding-right: 0;
  padding-bottom: 0;
  min-width: 0;
}

.chat-bubble__time {
  position: absolute;
  right: 0;
  bottom: 0;
  line-height: 1;
  font-size: 0.82rem;
  margin-top: 0;
  white-space: nowrap;
}

.chat-bubble--self {
  background: linear-gradient(135deg, rgba(241, 194, 7, 0.95), rgba(255, 171, 0, 0.92));
}

.chat-bubble--other {
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.pre-wrap {
  white-space: pre-wrap;
  word-break: break-word;
}

.opacity-20 {
  opacity: 0.2;
}

.text-white-60 {
  color: rgba(255, 255, 255, 0.6);
}

.text-white-70 {
  color: rgba(255, 255, 255, 0.7);
}

.text-white-80 {
  color: rgba(255, 255, 255, 0.8);
}
</style>
