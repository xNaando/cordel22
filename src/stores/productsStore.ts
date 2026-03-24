import { defineStore } from 'pinia';
import { db } from 'src/boot/firebase';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, query, onSnapshot, Unsubscribe, deleteField } from 'firebase/firestore';
import { Notify } from 'quasar';
import { Addon } from './addonsStore';

export interface Product {
    id: string;
    name: string;
    description: string;
    price: number;
    category: string;
    image: string;
    available: boolean;
    addonIds?: string[];
    accompanimentIds?: string[];
    accompanimentLimit?: number;
    displayOrder?: number;
}

export interface CartAddon extends Addon {
    quantity: number;
}

export interface CartAccompaniment {
    id: string;
    name: string;
    quantity: number;
}

export interface CartItem {
    product: Product;
    quantity: number;
    selectedAccompaniments: CartAccompaniment[];
    selectedAddons: CartAddon[];
    observation?: string;
}

interface ProductsState {
    products: Product[];
    cart: CartItem[];
    isLoading: boolean;
    unsubscribe: Unsubscribe | null;
}

// Helper para carregar carrinho do localStorage
const loadCartFromStorage = (): CartItem[] => {
    try {
        const savedCart = localStorage.getItem('cordel-luzia-cart');
        if (!savedCart) return [];

        const parsedCart = JSON.parse(savedCart);
        // Sanitize cart items to ensure selectedAccompaniments and selectedAddons exist
        return parsedCart.map((item: any) => ({
            ...item,
            selectedAccompaniments: Array.isArray(item.selectedAccompaniments) ? item.selectedAccompaniments : [],
            selectedAddons: Array.isArray(item.selectedAddons) ? item.selectedAddons : [],
            observation: typeof item.observation === 'string' ? item.observation : ''
        }));
    } catch (error) {
        console.error('Erro ao carregar carrinho:', error);
        return [];
    }
};

// Helper para salvar carrinho no localStorage
const saveCartToStorage = (cart: CartItem[]) => {
    try {
        localStorage.setItem('cordel-luzia-cart', JSON.stringify(cart));
    } catch (error) {
        console.error('Erro ao salvar carrinho:', error);
    }
};

export const useProductsStore = defineStore('products', {
    state: (): ProductsState => ({
        products: [],
        cart: loadCartFromStorage(),
        isLoading: false,
        unsubscribe: null as Unsubscribe | null
    }),

    getters: {
        cartTotal: (state) => {
            return state.cart.reduce((total, item) => {
                const addons = item.selectedAddons || [];
                const addonsTotal = addons.reduce((acc, addon) => acc + (addon.price * addon.quantity), 0);
                return total + ((item.product.price + addonsTotal) * item.quantity);
            }, 0);
        },

        cartItemsCount: (state) => {
            return state.cart.reduce((count, item) => count + item.quantity, 0);
        },

        productsByCategory: (state) => {
            return (category: string) => {
                return state.products
                    .filter(p => p.category === category && p.available)
                    .sort((a, b) => {
                        const orderA = a.displayOrder ?? 999999;
                        const orderB = b.displayOrder ?? 999999;
                        return orderA - orderB;
                    });
            };
        }
    },

    actions: {
        startProductsListener() {
            if (this.unsubscribe) return;

            this.isLoading = true;
            try {
                const q = query(collection(db, 'products'));

                this.unsubscribe = onSnapshot(q, (snapshot) => {
                    this.products = snapshot.docs.map(doc => ({
                        id: doc.id,
                        ...doc.data()
                    })) as Product[];
                    this.isLoading = false;
                }, (error) => {
                    console.error('Erro no listener de produtos:', error);
                    Notify.create({
                        message: 'Erro ao sincronizar produtos',
                        color: 'negative'
                    });
                    this.isLoading = false;
                });
            } catch (error) {
                console.error('Erro ao iniciar listener:', error);
                this.isLoading = false;
            }
        },

        stopProductsListener() {
            if (this.unsubscribe) {
                this.unsubscribe();
                this.unsubscribe = null;
            }
        },

        async addProduct(product: Omit<Product, 'id'>) {
            try {
                const docRef = await addDoc(collection(db, 'products'), product);
                // Listener handles state update
                return { success: true, id: docRef.id };
            } catch (error) {
                console.error('Erro ao adicionar produto:', error);
                return { success: false, error };
            }
        },

        async updateProduct(id: string, updates: Partial<Product>) {
            try {
                const productRef = doc(db, 'products', id);
                const cleanUpdates = Object.fromEntries(
                    Object.entries(updates).map(([k, v]) => [k, v === undefined ? deleteField() : v])
                );
                await updateDoc(productRef, cleanUpdates);
                // Listener handles state update
                return { success: true };
            } catch (error) {
                console.error('Erro ao atualizar produto:', error);
                return { success: false, error };
            }
        },

        async deleteProduct(id: string) {
            try {
                await deleteDoc(doc(db, 'products', id));
                // Listener handles state update
                return { success: true };
            } catch (error) {
                console.error('Erro ao excluir produto:', error);
                return { success: false, error };
            }
        },

        async updateProductsOrder(productOrders: { id: string; displayOrder: number }[]) {
            try {
                const updatePromises = productOrders.map(({ id, displayOrder }) => {
                    const productRef = doc(db, 'products', id);
                    return updateDoc(productRef, { displayOrder });
                });

                await Promise.all(updatePromises);
                return { success: true };
            } catch (error) {
                console.error('Erro ao atualizar ordem dos produtos:', error);
                return { success: false, error };
            }
        },

        addToCart(product: Product, quantity: number = 1, selectedAccompaniments: CartAccompaniment[] = [], selectedAddons: CartAddon[] = [], observation: string = '') {
            // Check for existing item with SAME product ID AND SAME accompaniments AND SAME addons
            const existingItem = this.cart.find(item => {
                if (item.product.id !== product.id) return false;

                // Compare accompaniments: same length
                if ((item.selectedAccompaniments || []).length !== selectedAccompaniments.length) return false;

                // Compare addons: same length
                if (item.selectedAddons.length !== selectedAddons.length) return false;

                // Observation must match to merge
                const currentObservation = item.observation || '';
                const newObservation = observation || '';
                if (currentObservation !== newObservation) return false;

                // Sort and compare each accompaniment
                const itemAccomps = [...(item.selectedAccompaniments || [])].sort((a, b) => a.id.localeCompare(b.id));
                const newAccomps = [...selectedAccompaniments].sort((a, b) => a.id.localeCompare(b.id));
                const accompsMatch = itemAccomps.every((acc, index) => {
                    const newAcc = newAccomps[index];
                    return newAcc && acc.id === newAcc.id && acc.quantity === newAcc.quantity;
                });
                if (!accompsMatch) return false;

                // Sort and compare each addon
                const itemAddons = [...item.selectedAddons].sort((a, b) => a.id.localeCompare(b.id));
                const newAddons = [...selectedAddons].sort((a, b) => a.id.localeCompare(b.id));

                return itemAddons.every((addon, index) => {
                    const newAddon = newAddons[index];
                    return newAddon && addon.id === newAddon.id && addon.quantity === newAddon.quantity;
                });
            });

            if (existingItem) {
                existingItem.quantity += quantity;
            } else {
                this.cart.push({ product, quantity, selectedAccompaniments, selectedAddons, observation });
            }

            saveCartToStorage(this.cart);
        },

        removeFromCart(index: number) {
            if (index > -1 && index < this.cart.length) {
                this.cart.splice(index, 1);
            }

            saveCartToStorage(this.cart);
        },

        updateQuantity(index: number, quantity: number) {
            if (index > -1 && index < this.cart.length) {
                if (quantity <= 0) {
                    this.removeFromCart(index);
                } else {
                    const item = this.cart[index];
                    if (item) {
                        item.quantity = quantity;
                    }
                }
            }

            saveCartToStorage(this.cart);
        },

        updateObservation(index: number, observation: string) {
            if (index > -1 && index < this.cart.length) {
                const item = this.cart[index];
                if (item) {
                    item.observation = observation;
                }
            }

            saveCartToStorage(this.cart);
        },

        clearCart() {
            this.cart = [];
            saveCartToStorage(this.cart);
        }
    }
});
