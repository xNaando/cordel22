<template>
  <q-page class="admin-chats-page q-pa-md">
    <div class="page-header q-mb-lg">
      <div class="row items-center justify-between q-col-gutter-md">
        <div class="col-12 col-md-auto">
          <h1 class="text-h4 text-gold text-weight-bold q-my-none">Conversas</h1>
          <div class="text-caption text-white-70">Atendimento em tempo real com os clientes</div>
        </div>
        <div class="col-12 col-md-4">
          <q-input
            v-model="search"
            outlined
            dark
            dense
            color="gold"
            label-color="gold"
            placeholder="Buscar por nome, telefone ou última mensagem"
          >
            <template #prepend>
              <q-icon name="search" color="gold" />
            </template>
          </q-input>
        </div>
      </div>
    </div>

    <div class="row q-col-gutter-lg">
      <div class="col-12 col-md-4">
        <q-card class="glass-purple border-gold chats-list-card">
          <q-card-section class="q-pb-sm">
            <div class="row items-center justify-between">
              <div class="text-subtitle1 text-gold text-weight-bold">Fila de conversas</div>
              <q-chip dense color="negative" text-color="white">
                {{ chatStore.adminUnreadTotal }} não lidas
              </q-chip>
            </div>
          </q-card-section>

          <q-separator color="gold" style="opacity: 0.25" />

          <q-list separator dark class="chats-list-scroll">
            <q-item
              v-for="chat in filteredChats"
              :key="chat.id"
              clickable
              :active="chatStore.activeAdminChat?.id === chat.id"
              active-class="chat-list-item-active"
              @click="openChat(chat)"
            >
              <q-item-section avatar>
                <q-avatar color="purple-9" text-color="gold" icon="person" />
              </q-item-section>
              <q-item-section>
                <q-item-label class="text-white text-weight-bold">{{ chat.customerName || 'Cliente' }}</q-item-label>
                <q-item-label caption class="text-white-70 ellipsis">{{ chat.customerPhone || 'Sem telefone' }}</q-item-label>
                <q-item-label caption class="text-white-60 ellipsis">{{ chat.lastMessage || 'Sem mensagens ainda' }}</q-item-label>
              </q-item-section>
              <q-item-section side top>
                <div class="column items-end q-gutter-y-xs">
                  <q-badge v-if="chat.unreadByAdmin > 0" color="negative" rounded>
                    {{ chat.unreadByAdmin }}
                  </q-badge>
                  <q-chip dense :color="chat.status === 'closed' ? 'negative' : 'positive'" text-color="white" size="sm">
                    {{ chat.status === 'closed' ? 'Encerrado' : 'Aberto' }}
                  </q-chip>
                </div>
              </q-item-section>
            </q-item>

            <div v-if="!chatStore.loading && filteredChats.length === 0" class="column items-center q-pa-xl text-white-70">
              <q-icon name="forum" size="56px" color="gold" class="q-mb-sm" />
              <div class="text-subtitle2">Nenhuma conversa encontrada</div>
            </div>
          </q-list>
        </q-card>
      </div>

      <div class="col-12 col-md-8">
        <q-card class="glass-purple border-gold chat-detail-card">
          <div v-if="!chatStore.activeAdminChat" class="column flex-center full-height text-center text-white-70 q-pa-xl">
            <q-icon name="mark_chat_unread" size="72px" color="gold" class="q-mb-md" />
            <div class="text-h6">Selecione uma conversa</div>
            <div class="text-caption">Abra um atendimento para visualizar e responder mensagens.</div>
          </div>

          <ChatPanel
            v-else
            :title="chatStore.activeAdminChat.customerName || 'Cliente'"
            :subtitle="chatSubtitle"
            :messages="chatStore.messages"
            current-sender-type="admin"
            :sending="chatStore.sending"
            :disabled="chatStore.activeAdminChat.status === 'closed'"
            :show-status-action="true"
            :status="chatStore.activeAdminChat.status"
            @send="handleSend"
            @toggle-status="toggleStatus"
          />
        </q-card>
      </div>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useQuasar } from 'quasar';
import ChatPanel from 'src/components/ChatPanel.vue';
import { useAuthStore } from 'src/stores/authStore';
import { useChatStore, type ChatConversation } from 'src/stores/chatStore';

const $q = useQuasar();
const authStore = useAuthStore();
const chatStore = useChatStore();
const search = ref('');

const filteredChats = computed(() => {
  const term = search.value.trim().toLowerCase();
  if (!term) {
    return chatStore.adminChats;
  }

  return chatStore.adminChats.filter((chat) => {
    return (
      chat.customerName?.toLowerCase().includes(term) ||
      chat.customerPhone?.includes(term) ||
      chat.lastMessage?.toLowerCase().includes(term)
    );
  });
});

const chatSubtitle = computed(() => {
  const chat = chatStore.activeAdminChat;
  if (!chat) {
    return '';
  }

  const parts = [chat.customerPhone, chat.customerEmail].filter(Boolean);
  return parts.join(' · ');
});

const openChat = async (chat: ChatConversation) => {
  try {
    await chatStore.selectAdminChat(chat);
  } catch {
    $q.notify({
      message: 'Erro ao abrir a conversa.',
      color: 'negative',
      position: 'bottom',
    });
  }
};

const handleSend = async (text: string) => {
  if (!chatStore.activeAdminChat || !authStore.userId) {
    return;
  }

  try {
    await chatStore.sendAdminMessage(chatStore.activeAdminChat.id, text, authStore.userId);
  } catch {
    $q.notify({
      message: 'Erro ao enviar resposta.',
      color: 'negative',
      position: 'bottom',
    });
  }
};

const toggleStatus = async () => {
  if (!chatStore.activeAdminChat) {
    return;
  }

  const nextStatus = chatStore.activeAdminChat.status === 'closed' ? 'open' : 'closed';

  try {
    await chatStore.updateChatStatus(chatStore.activeAdminChat.id, nextStatus);
    $q.notify({
      message: nextStatus === 'closed' ? 'Conversa encerrada.' : 'Conversa reaberta.',
      color: nextStatus === 'closed' ? 'warning' : 'positive',
      position: 'bottom',
    });
  } catch {
    $q.notify({
      message: 'Erro ao atualizar o status da conversa.',
      color: 'negative',
      position: 'bottom',
    });
  }
};

onMounted(() => {
  chatStore.startAdminChatsListener();
});

onUnmounted(() => {
  chatStore.cleanupAdminChat();
});
</script>

<style scoped lang="scss">
.admin-chats-page {
  min-height: 100vh;
}

.text-white-60 {
  color: rgba(255, 255, 255, 0.6);
}

.text-white-70 {
  color: rgba(255, 255, 255, 0.7);
}

.chats-list-card,
.chat-detail-card {
  min-height: calc(100vh - 180px);
  overflow: hidden;
}

.chats-list-scroll {
  max-height: calc(100vh - 280px);
  overflow-y: auto;
}

.chat-detail-card {
  display: flex;
  flex-direction: column;
}

.chat-list-item-active {
  background: rgba(241, 194, 7, 0.14) !important;
  border-left: 3px solid #f1c207;
}

.ellipsis {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
