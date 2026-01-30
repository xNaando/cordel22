import { defineStore } from 'pinia';
import { db } from 'src/boot/firebase';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, query, onSnapshot, Unsubscribe } from 'firebase/firestore';
import { Notify } from 'quasar';

export interface Product {
    id: string;
    name: string;
    description: string;
    price: number;
    category: 'acai' | 'suco' | 'adicional';
    image: string;
    available: boolean;
}

export interface CartItem {
    product: Product;
    quantity: number;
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
        return savedCart ? JSON.parse(savedCart) : [];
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
        unsubscribe: null as Unsubscribe | null
    }),

    getters: {
        cartTotal: (state) => {
            return state.cart.reduce((total, item) => {
                return total + (item.product.price * item.quantity);
            }, 0);
        },

        cartItemsCount: (state) => {
            return state.cart.reduce((count, item) => count + item.quantity, 0);
        },

        productsByCategory: (state) => {
            return (category: string) => {
                return state.products.filter(p => p.category === category && p.available);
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
                const newProduct = { id: docRef.id, ...product };
                this.products.push(newProduct);
                return { success: true, id: docRef.id };
            } catch (error) {
                console.error('Erro ao adicionar produto:', error);
                return { success: false, error };
            }
        },

        async updateProduct(id: string, updates: Partial<Product>) {
            try {
                const productRef = doc(db, 'products', id);
                await updateDoc(productRef, updates);

                const index = this.products.findIndex(p => p.id === id);
                if (index !== -1) {
                    this.products[index] = { ...this.products[index], ...updates } as Product;
                }
                return { success: true };
            } catch (error) {
                console.error('Erro ao atualizar produto:', error);
                return { success: false, error };
            }
        },

        async deleteProduct(id: string) {
            try {
                await deleteDoc(doc(db, 'products', id));
                this.products = this.products.filter(p => p.id !== id);
                return { success: true };
            } catch (error) {
                console.error('Erro ao excluir produto:', error);
                return { success: false, error };
            }
        },

        addToCart(product: Product, quantity: number = 1) {
            const existingItem = this.cart.find(item => item.product.id === product.id);

            if (existingItem) {
                existingItem.quantity += quantity;
            } else {
                this.cart.push({ product, quantity });
            }

            saveCartToStorage(this.cart);
        },

        removeFromCart(productId: string) {
            const index = this.cart.findIndex(item => item.product.id === productId);
            if (index > -1) {
                this.cart.splice(index, 1);
            }

            saveCartToStorage(this.cart);
        },

        updateQuantity(productId: string, quantity: number) {
            const item = this.cart.find(item => item.product.id === productId);
            if (item) {
                if (quantity <= 0) {
                    this.removeFromCart(productId);
                } else {
                    item.quantity = quantity;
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
