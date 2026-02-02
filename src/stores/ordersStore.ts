import { defineStore } from 'pinia';
import { db } from 'src/boot/firebase';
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
import { CartItem } from './productsStore';
import { useNotifications } from 'src/composables/useNotifications';

export type OrderStatus = 'pendente' | 'preparando' | 'saiu_para_entrega' | 'entregue' | 'cancelado';

export interface OrderItem {
    productId: string;
    productName: string;
    quantity: number;
    price: number;
    selectedAddons?: {
        id: string;
        name: string;
        price: number;
        quantity: number;
    }[];
}

export interface Order {
    id: string;
    userId: string;
    customerName: string;
    customerPhone: string;
    customerAddress: string;
    items: OrderItem[];
    total: number;
    status: OrderStatus;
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
            return state.orders.filter(order => order.status === 'pendente').length;
        },

        preparingOrdersCount: (state) => {
            return state.orders.filter(order => order.status === 'preparando').length;
        }
    },

    actions: {
        // Criar novo pedido
        async createOrder(
            userId: string,
            customerName: string,
            customerPhone: string,
            customerAddress: string,
            cartItems: CartItem[]
        ) {
            console.log('[OrdersStore] createOrder chamado para userId:', userId);
            this.loading = true;
            try {
                const items: OrderItem[] = cartItems.map(item => ({
                    productId: item.product.id,
                    productName: item.product.name,
                    quantity: item.quantity,
                    price: item.product.price,
                    selectedAddons: item.selectedAddons ? item.selectedAddons.map(addon => ({
                        id: addon.id,
                        name: addon.name,
                        price: addon.price,
                        quantity: addon.quantity
                    })) : []
                }));

                const total = items.reduce((sum, item) => {
                    const addonsTotal = (item.selectedAddons || []).reduce((acc, addon) => acc + (addon.price * addon.quantity), 0);
                    return sum + ((item.price + addonsTotal) * item.quantity);
                }, 0);

                const orderData = {
                    userId,
                    customerName,
                    customerPhone,
                    customerAddress,
                    items,
                    total,
                    status: 'pendente' as OrderStatus,
                    createdAt: Timestamp.now(),
                    updatedAt: Timestamp.now()
                };

                console.log('[OrdersStore] Tentando adicionar documento ao Firestore...', orderData);
                const docRef = await addDoc(collection(db, 'orders'), orderData);
                console.log('[OrdersStore] Documento criado com sucesso. ID:', docRef.id);

                return {
                    success: true,
                    orderId: docRef.id
                };
            } catch (error: any) {
                console.error('[OrdersStore] Erro FATAL ao criar pedido:', error);
                console.error('[OrdersStore] Detalhes do erro:', JSON.stringify(error, null, 2));
                if (error.code === 'permission-denied') {
                    console.error('[OrdersStore] ERRO DE PERMISSÃO: Verifique as regras do Firestore no Console do Firebase!');
                }
                return {
                    success: false,
                    error: error.message
                };
            } finally {
                this.loading = false;
                console.log('[OrdersStore] Finalizado createOrder');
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

        // Listener em tempo real para todos os pedidos (admin)
        startOrdersListener() {
            if (this.unsubscribeOrders) return;

            const { sendNotification } = useNotifications();
            // Use timestamp to filter out existing orders from triggering notifications
            const listenerStart = new Date();

            const ordersQuery = query(
                collection(db, 'orders'),
                orderBy('createdAt', 'desc')
            );

            this.unsubscribeOrders = onSnapshot(ordersQuery, (snapshot) => {
                this.orders = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                } as Order));

                snapshot.docChanges().forEach((change) => {
                    if (change.type === 'added') {
                        const newOrder = change.doc.data() as Order;
                        // Only notify if the order was created AFTER we started listening
                        // This prevents notifications for existing orders on page load
                        if (newOrder.createdAt && newOrder.createdAt.toDate() > listenerStart) {
                            sendNotification('Novo Pedido Recebido!', {
                                body: `Cliente: ${newOrder.customerName} - Total: R$ ${newOrder.total.toFixed(2)}`
                            });
                        }
                    }
                });

            }, (error) => {
                console.error('Erro no listener de pedidos:', error);
            });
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
                console.error('Erro no listener de pedidos do motoqueiro:', error);
            });
        },

        // Limpar todos os listeners
        cleanup() {
            this.stopOrdersListener();
            this.stopCurrentOrderListener();
        }
    }
});
