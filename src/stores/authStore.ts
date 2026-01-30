import { defineStore } from 'pinia';
import { auth } from 'src/boot/firebase';
import {
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    signInAnonymously,
    User
} from 'firebase/auth';

interface AuthState {
    user: User | null;
    loading: boolean;
    isAdmin: boolean;
    initialized: boolean;
}

export const useAuthStore = defineStore('auth', {
    state: (): AuthState => ({
        user: null,
        loading: false,
        isAdmin: false,
        initialized: false
    }),

    getters: {
        isAuthenticated: (state) => !!state.user,
        isAnonymous: (state) => state.user?.isAnonymous ?? false,
        userId: (state) => state.user?.uid ?? null
    },

    actions: {
        // Login do admin com email e senha
        async loginAdmin(email: string, password: string) {
            this.loading = true;
            try {
                const userCredential = await signInWithEmailAndPassword(auth, email, password);
                this.user = userCredential.user;
                this.isAdmin = true;
                return { success: true };
            } catch (error: any) {
                console.error('Erro no login do admin:', error);
                return {
                    success: false,
                    error: this.getErrorMessage(error.code)
                };
            } finally {
                this.loading = false;
            }
        },

        // Login anônimo para clientes
        async loginAnonymous() {
            this.loading = true;
            try {
                const userCredential = await signInAnonymously(auth);
                this.user = userCredential.user;
                this.isAdmin = false;
                return { success: true };
            } catch (error: any) {
                console.error('Erro no login anônimo:', error);
                return { success: false, error: error.message };
            } finally {
                this.loading = false;
            }
        },

        // Logout
        async logout() {
            try {
                await signOut(auth);
                this.user = null;
                this.isAdmin = false;
                return { success: true };
            } catch (error: any) {
                console.error('Erro no logout:', error);
                return { success: false, error: error.message };
            }
        },

        // Inicializar listener de autenticação
        initAuthListener() {
            onAuthStateChanged(auth, (user) => {
                this.user = user;
                this.initialized = true;

                // Se não houver usuário e não for rota admin, fazer login anônimo
                if (!user && !window.location.pathname.startsWith('/admin')) {
                    this.loginAnonymous();
                }
            });
        },

        // Mensagens de erro em português
        getErrorMessage(errorCode: string): string {
            const errorMessages: Record<string, string> = {
                'auth/invalid-email': 'Email inválido',
                'auth/user-disabled': 'Usuário desabilitado',
                'auth/user-not-found': 'Usuário não encontrado',
                'auth/wrong-password': 'Senha incorreta',
                'auth/invalid-credential': 'Email ou senha incorretos',
                'auth/too-many-requests': 'Muitas tentativas. Tente novamente mais tarde',
                'auth/network-request-failed': 'Erro de conexão. Verifique sua internet'
            };
            return errorMessages[errorCode] || 'Erro ao fazer login. Tente novamente';
        }
    }
});
