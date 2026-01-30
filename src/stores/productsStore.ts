import { defineStore } from 'pinia';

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
        products: [
            // Açaí
            {
                id: '1',
                name: 'Açaí 300ml',
                description: 'Açaí puro batido na hora',
                price: 12.00,
                category: 'acai',
                image: '/images/acai-300.jpg',
                available: true
            },
            {
                id: '2',
                name: 'Açaí 500ml',
                description: 'Açaí puro batido na hora',
                price: 18.00,
                category: 'acai',
                image: '/images/acai-500.jpg',
                available: true
            },
            {
                id: '3',
                name: 'Açaí 700ml',
                description: 'Açaí puro batido na hora',
                price: 24.00,
                category: 'acai',
                image: '/images/acai-700.jpg',
                available: true
            },
            // Sucos
            {
                id: '4',
                name: 'Suco de Laranja 500ml',
                description: 'Suco natural de laranja',
                price: 8.00,
                category: 'suco',
                image: '/images/suco-laranja.jpg',
                available: true
            },
            {
                id: '5',
                name: 'Suco de Morango 500ml',
                description: 'Suco natural de morango',
                price: 10.00,
                category: 'suco',
                image: '/images/suco-morango.jpg',
                available: true
            },
            {
                id: '6',
                name: 'Suco de Abacaxi 500ml',
                description: 'Suco natural de abacaxi',
                price: 8.00,
                category: 'suco',
                image: '/images/suco-abacaxi.jpg',
                available: true
            },
            // Adicionais
            {
                id: '7',
                name: 'Granola',
                description: 'Porção de granola crocante',
                price: 3.00,
                category: 'adicional',
                image: '/images/granola.jpg',
                available: true
            },
            {
                id: '8',
                name: 'Leite em Pó',
                description: 'Leite em pó Ninho',
                price: 2.50,
                category: 'adicional',
                image: '/images/leite-po.jpg',
                available: true
            },
            {
                id: '9',
                name: 'Banana',
                description: 'Banana fatiada',
                price: 2.00,
                category: 'adicional',
                image: '/images/banana.jpg',
                available: true
            },
            {
                id: '10',
                name: 'Morango',
                description: 'Morangos frescos',
                price: 4.00,
                category: 'adicional',
                image: '/images/morango.jpg',
                available: true
            }
        ],
        cart: loadCartFromStorage()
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
