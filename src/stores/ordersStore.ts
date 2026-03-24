import { defineStore } from 'pinia';
import { db, functions } from 'src/boot/firebase';
import {
  collection,
  addDoc,
  updateDoc,
  doc,
  onSnapshot,
  query,
  orderBy,
  Timestamp,
  Unsubscribe,
  where
} from 'firebase/firestore';
import { useAuthStore } from './authStore';
import { httpsCallable } from 'firebase/functions';
import { CartItem } from './productsStore';
import { useNotifications } from 'src/composables/useNotifications';

export type OrderStatus = 'pendente' | 'preparando' | 'saiu_para_entrega' | 'entregue' | 'cancelado' | 'pending' | 'preparing' | 'ready' | 'delivery' | 'completed' | 'cancelled' | 'online_pending';
export type PaymentMethod = 'money' | 'pix' | 'card' | 'online' | 'online_pix' | 'online_credit_card' | 'delivery_money' | 'delivery' | 'online_payment';
export type PaymentStatus = 'pending' | 'approved' | 'rejected';

export interface OrderItem {
  id: string;
  productName: string;
  quantity: number;
  price: number;
  selectedAccompaniments?: {
    id: string;
    name: string;
    quantity: number;
  }[];
  selectedAddons?: {
    id: string;
    name: string;
    price: number;
    quantity: number;
  }[];
  observation?: string;
}

export interface Order {
  id: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  items: OrderItem[];
  total: number;
  // Delivery Info
  deliveryFee: number;
  distance: number;

  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paid?: boolean;
  mercadopagoReference?: string;
  driverId?: string;
  driverName?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

interface OrdersState {
  orders: Order[];
  currentOrder: Order | null;
  loading: boolean;
  unsubscribeOrders: Unsubscribe | null;
  unsubscribeCurrentOrder: Unsubscribe | null;
}

export const useOrdersStore = defineStore('orders', {
  state: (): OrdersState => ({
    orders: [],
    currentOrder: null,
    loading: false,
    unsubscribeOrders: null,
    unsubscribeCurrentOrder: null
  }),

  getters: {
    ordersByStatus: (state) => {
      return (status: OrderStatus) => {
        return state.orders.filter(order => order.status === status);
      };
    },

    pendingOrdersCount: (state) => {
      return state.orders.filter(order => order.status === 'pending').length;
    },

    preparingOrdersCount: (state) => {
      return state.orders.filter(order => order.status === 'preparing').length;
    },
  },

  actions: {
    // Criar novo pedido via Cloud Function (SEGURO)
    // A Cloud Function sempre cria com paid: false e valida todos os dados
    async createOrder(
      userId: string,
      customerName: string,
      customerPhone: string,
      customerAddress: string,
      cartItems: CartItem[],
      paymentMethod: PaymentMethod = 'delivery_money',
      total: number,
      deliveryFee: number = 0,
      distance: number = 0
    ) {
      this.loading = true;
      try {
        const items: OrderItem[] = cartItems.map(item => ({
          id: item.product.id,
          productName: item.product.name,
          quantity: item.quantity,
          price: item.product.price,
          observation: item.observation || '',
          selectedAccompaniments: item.selectedAccompaniments ? item.selectedAccompaniments.map(acc => ({
            id: acc.id,
            name: acc.name,
            quantity: acc.quantity
          })) : [],
          selectedAddons: item.selectedAddons ? item.selectedAddons.map(addon => ({
            id: addon.id,
            name: addon.name,
            price: addon.price,
            quantity: addon.quantity
          })) : []
        }));

        // Chamar Cloud Function para criar pedido com segurança
        // A função sempre cria com paid: false e valida todos os dados
        const createOrderFn = httpsCallable(functions, 'createOrder');

        const result: any = await createOrderFn({
          userId,
          customerName,
          customerPhone,
          customerAddress,
          items,
          total,
          deliveryFee,
          distance,
          paymentMethod
        });

        const response = result.data;

        if (!response.success || !response.orderId) {
          throw new Error(response.error || 'Falha ao criar pedido');
        }

        return {
          success: true,
          orderId: response.orderId
        };
      } catch (error: any) {
        console.error('[OrdersStore] Erro ao criar pedido:', error);
        console.error('[OrdersStore] Detalhes do erro:', error.message);

        // Extrair mensagem de erro da Cloud Function se disponível
        const errorMessage = error.message || 'Erro desconhecido ao criar pedido';

        return {
          success: false,
          error: errorMessage
        };
      } finally {
        this.loading = false;
      }
    },

    // Atualizar status do pedido (admin ou motoqueiro)
    async updateOrderStatus(orderId: string, newStatus: OrderStatus) {
      try {
        const orderRef = doc(db, 'orders', orderId);
        await updateDoc(orderRef, {
          status: newStatus,
          updatedAt: Timestamp.now()
        });
        return { success: true };
      } catch (error: any) {
        console.error('Erro ao atualizar status:', error);
        return { success: false, error: error.message };
      }
    },

    // Atribuir motoqueiro ao pedido
    async assignDriver(orderId: string, driverId: string, driverName: string) {
      try {
        const orderRef = doc(db, 'orders', orderId);
        await updateDoc(orderRef, {
          driverId,
          driverName,
          status: 'saiu_para_entrega' as OrderStatus,
          updatedAt: Timestamp.now()
        });
        return { success: true };
      } catch (error: any) {
        console.error('Erro ao atribuir motoqueiro:', error);
        return { success: false, error: error.message };
      }
    },

    async unassignDriver(orderId: string) {
      try {
        const { deleteField } = await import('firebase/firestore');
        const orderRef = doc(db, 'orders', orderId);
        await updateDoc(orderRef, {
          driverId: deleteField(),
          driverName: deleteField(),
          // Voltamos para preparando se desvincular?
          // O usuário não especificou, mas geralmente faz sentido se não saiu ainda.
          // Vamos manter o status atual e apenas remover o vínculo por enquanto.
          updatedAt: Timestamp.now()
        });
        return { success: true };
      } catch (error: any) {
        console.error('Erro ao desvincular motoqueiro:', error);
        return { success: false, error: error.message };
      }
    },

    // Delete order (for cancelled payments)
    async deleteOrder(orderId: string) {
      try {
        const { deleteDoc } = await import('firebase/firestore');
        const orderRef = doc(db, 'orders', orderId);
        await deleteDoc(orderRef);
        return { success: true };
      } catch (error: any) {
        console.error('Erro ao deletar pedido:', error);
        return { success: false, error: error.message };
      }
    },

    // Listener em tempo real para todos os pedidos (admin) ou próprios pedidos (cliente)
    startOrdersListener() {
      if (this.unsubscribeOrders) return;

      const { sendNotification } = useNotifications();
      const authStore = useAuthStore();

      // Use timestamp to filter out existing orders from triggering notifications
      const listenerStart = new Date();

      // Função auxiliar para ordenar pedidos no cliente
      const sortOrdersByCreatedAt = (orders: Order[]): Order[] => {
        return [...orders].sort((a, b) => {
          const aTime = a.createdAt?.toDate?.()?.getTime() || 0;
          const bTime = b.createdAt?.toDate?.()?.getTime() || 0;
          return bTime - aTime; // Descendente (mais recente primeiro)
        });
      };

      // Função para criar listener com fallback se índice não estiver pronto
      const createListener = (useOrderBy: boolean = true) => {
        // Se for admin, pode ler todos os pedidos. Se não, filtra por userId
        let ordersQuery;
        if (authStore.isAdmin) {
          if (useOrderBy) {
            ordersQuery = query(
              collection(db, 'orders'),
              orderBy('createdAt', 'desc')
            );
          } else {
            // Query sem orderBy (fallback enquanto índice está sendo construído)
            ordersQuery = query(collection(db, 'orders'));
          }
        } else {
          // Cliente: apenas seus próprios pedidos
          // Validar que userId existe antes de criar a query
          if (!authStore.userId) {
            console.error('userId não disponível para criar listener de pedidos');
            return;
          }
          if (useOrderBy) {
            ordersQuery = query(
              collection(db, 'orders'),
              where('userId', '==', authStore.userId),
              orderBy('createdAt', 'desc')
            );
          } else {
            // Query sem orderBy (fallback enquanto índice está sendo construído)
            ordersQuery = query(
              collection(db, 'orders'),
              where('userId', '==', authStore.userId)
            );
          }
        }

        this.unsubscribeOrders = onSnapshot(ordersQuery, (snapshot) => {
          let orders = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          } as Order));

          // Se não usamos orderBy na query, ordenar no cliente
          if (!useOrderBy) {
            orders = sortOrdersByCreatedAt(orders);
          }

          this.orders = orders;

          snapshot.docChanges().forEach((change) => {
            if (change.type === 'added') {
              const newOrder = change.doc.data() as Order;
              // Only notify if the order was created AFTER we started listening
              // This prevents notifications for existing orders on page load
              if (newOrder.createdAt && newOrder.createdAt.toDate() > listenerStart) {
                if (window.location.hash.includes('/admin')) {
                  sendNotification('Novo Pedido Recebido!', {
                    body: `Cliente: ${newOrder.customerName} - Total: R$ ${newOrder.total.toFixed(2)}`,
                    color: 'positive' // Fundo verde
                  });
                }
              }
            }
          });

        }, (error) => {
          console.error('Erro no listener de pedidos:', error);

          // Se for erro de índice em construção, tentar sem orderBy
          if (error.code === 'failed-precondition' && useOrderBy) {
            console.warn('Índice composto ainda está sendo construído. Usando fallback sem orderBy...');
            // Limpar listener anterior antes de criar novo
            if (this.unsubscribeOrders) {
              this.unsubscribeOrders();
              this.unsubscribeOrders = null;
            }
            // Tentar novamente sem orderBy
            setTimeout(() => {
              createListener(false);
            }, 1000);
          } else if (error.code === 'failed-precondition') {
            console.error('Índice composto necessário. O Firebase criará automaticamente ou você pode criar manualmente.');
          }
        });
      };

      // Tentar primeiro com orderBy
      createListener(true);
    },

    // Parar listener de todos os pedidos
    stopOrdersListener() {
      if (this.unsubscribeOrders) {
        this.unsubscribeOrders();
        this.unsubscribeOrders = null;
      }
    },

    // Listener em tempo real para um pedido específico (cliente)
    startCurrentOrderListener(orderId: string) {
      // Se já existe um listener, parar primeiro
      if (this.unsubscribeCurrentOrder) {
        this.stopCurrentOrderListener();
      }

      const orderRef = doc(db, 'orders', orderId);

      this.unsubscribeCurrentOrder = onSnapshot(orderRef, (snapshot) => {
        if (snapshot.exists()) {
          this.currentOrder = {
            id: snapshot.id,
            ...snapshot.data()
          } as Order;
        }
      }, (error) => {
        console.error('Erro no listener do pedido:', error);
      });
    },

    // Parar listener do pedido atual
    stopCurrentOrderListener() {
      if (this.unsubscribeCurrentOrder) {
        this.unsubscribeCurrentOrder();
        this.unsubscribeCurrentOrder = null;
      }
      this.currentOrder = null;
    },

    // Listener em tempo real para pedidos de um motoqueiro específico
    startDriverOrdersListener(driverId: string) {
      if (this.unsubscribeOrders) return;

      const ordersQuery = query(
        collection(db, 'orders'),
        where('driverId', '==', driverId)
      );

      this.unsubscribeOrders = onSnapshot(ordersQuery, (snapshot) => {
        this.orders = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        } as Order));
      }, (error) => {
        // Se for erro de permissões, pode ser que as regras ainda não foram atualizadas
        // ou que o usuário não tem permissão (não é motoqueiro válido)
        if (error.code === 'permission-denied') {
          console.warn('Permissão negada para ler pedidos do motoqueiro. Verifique as regras do Firestore.');
        } else {
          console.error('Erro no listener de pedidos do motoqueiro:', error);
        }
      });
    },

    // Limpar todos os listeners
    cleanup() {
      this.stopOrdersListener();
      this.stopCurrentOrderListener();
    }
  }
});
