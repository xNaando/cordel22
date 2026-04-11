import { defineStore } from 'pinia';
import { db } from 'src/boot/firebase';
import { useAuthStore } from './authStore';
import {
  Timestamp,
  Unsubscribe,
  collection,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';

export type ChatStatus = 'open' | 'closed';
export type ChatSenderType = 'customer' | 'admin';

export interface ChatMessage {
  id: string;
  senderType: ChatSenderType;
  senderId: string;
  text: string;
  createdAt: Timestamp | null;
  readAt?: Timestamp | null;
}

export interface ChatConversation {
  id: string;
  customerUserId: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  status: ChatStatus;
  lastMessage: string;
  lastMessageAt: Timestamp | null;
  lastMessageSender: ChatSenderType;
  unreadByAdmin: number;
  unreadByCustomer: number;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

interface PersistedCustomerData {
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  addressStreet?: string;
  addressNumber?: string;
  addressNeighborhood?: string;
  addressCity?: string;
  addressState?: string;
  addressComplement?: string;
}

interface ChatState {
  customerChat: ChatConversation | null;
  adminChats: ChatConversation[];
  activeAdminChat: ChatConversation | null;
  messages: ChatMessage[];
  loading: boolean;
  sending: boolean;
  customerUnreadCount: number;
  adminUnreadTotal: number;
  unsubscribeCustomerChat: Unsubscribe | null;
  unsubscribeAdminChats: Unsubscribe | null;
  unsubscribeMessages: Unsubscribe | null;
}

const CUSTOMER_STORAGE_KEY = 'cart_user_data';

const emptyConversation = (uid: string, profile: PersistedCustomerData): Omit<ChatConversation, 'id'> => ({
  customerUserId: uid,
  customerId: normalizePhone(profile.customerPhone || '') || uid,
  customerName: (profile.customerName || 'Cliente').trim(),
  customerPhone: profile.customerPhone || '',
  customerEmail: profile.customerEmail || '',
  status: 'open',
  lastMessage: '',
  lastMessageAt: null,
  lastMessageSender: 'customer',
  unreadByAdmin: 0,
  unreadByCustomer: 0,
  createdAt: null,
  updatedAt: null,
});

function normalizePhone(phone: string) {
  return phone.replace(/\D/g, '');
}

function loadPersistedCustomerData(): PersistedCustomerData {
  try {
    const raw = localStorage.getItem(CUSTOMER_STORAGE_KEY);
    if (!raw) {
      return {};
    }
    return JSON.parse(raw) as PersistedCustomerData;
  } catch {
    return {};
  }
}

function sanitizeText(text: string) {
  return text.trim().replace(/\s+/g, ' ').slice(0, 1000);
}

export const useChatStore = defineStore('chat', {
  state: (): ChatState => ({
    customerChat: null,
    adminChats: [],
    activeAdminChat: null,
    messages: [],
    loading: false,
    sending: false,
    customerUnreadCount: 0,
    adminUnreadTotal: 0,
    unsubscribeCustomerChat: null,
    unsubscribeAdminChats: null,
    unsubscribeMessages: null,
  }),

  getters: {
    activeChatId: (state) => state.activeAdminChat?.id || state.customerChat?.id || null,
  },

  actions: {
    async ensureCustomerChat() {
      const authStore = useAuthStore();
      let uid = authStore.userId;

      if (!uid) {
        const authResult = await authStore.loginAnonymous();
        if (!authResult.success) {
          throw new Error('Usuário não autenticado para iniciar chat');
        }
        uid = authStore.userId;
      }

      if (!uid) {
        throw new Error('Usuário não autenticado para iniciar chat');
      }

      const chatRef = doc(db, 'chats', uid);
      const chatSnap = await getDoc(chatRef);
      const profile = loadPersistedCustomerData();

      if (!chatSnap.exists()) {
        const baseConversation = emptyConversation(uid, profile);
        await setDoc(chatRef, {
          ...baseConversation,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          lastMessageAt: serverTimestamp(),
        });
      } else {
        const existing = chatSnap.data() as Partial<ChatConversation>;
        const payload: Record<string, unknown> = {
          updatedAt: serverTimestamp(),
        };

        if (profile.customerName && profile.customerName !== existing.customerName) {
          payload.customerName = profile.customerName.trim();
        }
        if (profile.customerPhone && profile.customerPhone !== existing.customerPhone) {
          payload.customerPhone = profile.customerPhone;
          payload.customerId = normalizePhone(profile.customerPhone) || uid;
        }
        if (profile.customerEmail && profile.customerEmail !== existing.customerEmail) {
          payload.customerEmail = profile.customerEmail;
        }

        if (Object.keys(payload).length > 1) {
          await updateDoc(chatRef, payload);
        }
      }

      return uid;
    },

    startCustomerChatListener() {
      const authStore = useAuthStore();
      const uid = authStore.userId;

      if (!uid || this.unsubscribeCustomerChat) {
        return;
      }

      this.loading = true;
      const chatRef = doc(db, 'chats', uid);
      this.unsubscribeCustomerChat = onSnapshot(chatRef, (snapshot) => {
        if (snapshot.exists()) {
          this.customerChat = {
            id: snapshot.id,
            ...snapshot.data(),
          } as ChatConversation;
          this.customerUnreadCount = this.customerChat.unreadByCustomer || 0;
        } else {
          this.customerChat = null;
          this.customerUnreadCount = 0;
        }
        this.loading = false;
      }, () => {
        this.loading = false;
      });
    },

    startAdminChatsListener() {
      if (this.unsubscribeAdminChats) {
        return;
      }

      this.loading = true;
      const chatsQuery = query(collection(db, 'chats'), orderBy('lastMessageAt', 'desc'));
      this.unsubscribeAdminChats = onSnapshot(chatsQuery, (snapshot) => {
        this.adminChats = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        } as ChatConversation));
        this.adminUnreadTotal = this.adminChats.reduce((total, chat) => total + (chat.unreadByAdmin || 0), 0);

        if (this.activeAdminChat) {
          const updatedActiveChat = this.adminChats.find((chat) => chat.id === this.activeAdminChat?.id) || null;
          this.activeAdminChat = updatedActiveChat;
        }

        this.loading = false;
      }, () => {
        this.loading = false;
      });
    },

    stopCustomerChatListener() {
      if (this.unsubscribeCustomerChat) {
        this.unsubscribeCustomerChat();
        this.unsubscribeCustomerChat = null;
      }
      this.customerChat = null;
      this.customerUnreadCount = 0;
    },

    stopAdminChatsListener() {
      if (this.unsubscribeAdminChats) {
        this.unsubscribeAdminChats();
        this.unsubscribeAdminChats = null;
      }
      this.adminChats = [];
      this.adminUnreadTotal = 0;
      this.activeAdminChat = null;
    },

    startMessagesListener(chatId: string) {
      if (this.unsubscribeMessages) {
        this.unsubscribeMessages();
        this.unsubscribeMessages = null;
      }

      this.messages = [];
      const messagesQuery = query(
        collection(db, 'chats', chatId, 'messages'),
        orderBy('createdAt', 'asc'),
        limit(200)
      );

      this.unsubscribeMessages = onSnapshot(messagesQuery, (snapshot) => {
        this.messages = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        } as ChatMessage));
      });
    },

    stopMessagesListener() {
      if (this.unsubscribeMessages) {
        this.unsubscribeMessages();
        this.unsubscribeMessages = null;
      }
      this.messages = [];
    },

    async openCustomerChat() {
      const chatId = await this.ensureCustomerChat();
      this.startCustomerChatListener();
      this.startMessagesListener(chatId);
      await this.markCustomerChatAsRead(chatId);
    },

    closeCustomerChat() {
      this.stopMessagesListener();
    },

    async selectAdminChat(chat: ChatConversation) {
      this.activeAdminChat = chat;
      this.startMessagesListener(chat.id);
      await this.markAdminChatAsRead(chat.id);
    },

    async sendCustomerMessage(text: string) {
      const authStore = useAuthStore();
      const uid = authStore.userId;
      const cleanedText = sanitizeText(text);

      if (!uid || !cleanedText) {
        return;
      }

      this.sending = true;
      try {
        const chatId = await this.ensureCustomerChat();
        const chatRef = doc(db, 'chats', chatId);
        const messagesRef = collection(db, 'chats', chatId, 'messages');
        const batch = writeBatch(db);

        batch.set(doc(messagesRef), {
          senderType: 'customer',
          senderId: uid,
          text: cleanedText,
          createdAt: serverTimestamp(),
          readAt: null,
        });

        batch.update(chatRef, {
          lastMessage: cleanedText,
          lastMessageAt: serverTimestamp(),
          lastMessageSender: 'customer',
          unreadByAdmin: increment(1),
          unreadByCustomer: 0,
          updatedAt: serverTimestamp(),
          status: 'open',
        });

        await batch.commit();
      } finally {
        this.sending = false;
      }
    },

    async sendAdminMessage(chatId: string, text: string, adminId: string) {
      const cleanedText = sanitizeText(text);
      if (!chatId || !cleanedText || !adminId) {
        return;
      }

      this.sending = true;
      try {
        const chatRef = doc(db, 'chats', chatId);
        const messagesRef = collection(db, 'chats', chatId, 'messages');
        const batch = writeBatch(db);

        batch.set(doc(messagesRef), {
          senderType: 'admin',
          senderId: adminId,
          text: cleanedText,
          createdAt: serverTimestamp(),
          readAt: null,
        });

        batch.update(chatRef, {
          lastMessage: cleanedText,
          lastMessageAt: serverTimestamp(),
          lastMessageSender: 'admin',
          unreadByAdmin: 0,
          unreadByCustomer: increment(1),
          updatedAt: serverTimestamp(),
          status: 'open',
        });

        await batch.commit();
      } finally {
        this.sending = false;
      }
    },

    async markCustomerChatAsRead(chatId?: string) {
      const targetId = chatId || this.customerChat?.id;
      if (!targetId) {
        return;
      }

      await updateDoc(doc(db, 'chats', targetId), {
        unreadByCustomer: 0,
        updatedAt: serverTimestamp(),
      });
    },

    async markAdminChatAsRead(chatId: string) {
      if (!chatId) {
        return;
      }

      await updateDoc(doc(db, 'chats', chatId), {
        unreadByAdmin: 0,
        updatedAt: serverTimestamp(),
      });
    },

    async updateChatStatus(chatId: string, status: ChatStatus) {
      if (!chatId) {
        return;
      }

      await updateDoc(doc(db, 'chats', chatId), {
        status,
        updatedAt: serverTimestamp(),
      });
    },

    cleanupCustomerChat() {
      this.closeCustomerChat();
      this.stopCustomerChatListener();
    },

    cleanupAdminChat() {
      this.stopMessagesListener();
      this.stopAdminChatsListener();
    },
  },
});
