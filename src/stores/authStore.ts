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
    isDriver: boolean;
    driverData: any | null;
    initialized: boolean;
}

export const useAuthStore = defineStore('auth', {
    state: (): AuthState => ({
        user: null,
        loading: false,
        isAdmin: false,
        isDriver: false,
        driverData: null,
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

                // Verificar se o usuário é um motoqueiro
                const { doc, getDoc } = await import('firebase/firestore');
                const { db } = await import('src/boot/firebase');
                const driverDoc = await getDoc(doc(db, 'drivers', userCredential.user.uid));

                if (driverDoc.exists()) {
                    // É um motoqueiro tentando entrar no admin
                    await signOut(auth);
                    return { success: false, error: 'Acesso negado: Este login é restrito para administradores' };
                }

                this.user = userCredential.user;
                this.isAdmin = true;
                this.isDriver = false;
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
            onAuthStateChanged(auth, async (user) => {
                this.user = user;

                if (user) {
                    const { doc, getDoc } = await import('firebase/firestore');
                    const { db } = await import('src/boot/firebase');

                    // 1. Tentar verificar se é motoqueiro
                    const driverDoc = await getDoc(doc(db, 'drivers', user.uid));
                    if (driverDoc.exists() && driverDoc.data().active) {
                        this.isDriver = true;
                        this.driverData = { id: driverDoc.id, ...driverDoc.data() };
                        this.isAdmin = false;
                    }
                    // 2. Se não for motoqueiro, verificar se é admin
                    // (Aqui assumimos que se o email for o do admin, ele é admin)
                    // Num sistema real, usaríamos Custom Claims ou uma coleção admin
                    else if (user.email === 'admin@admin.com') { // Ajuste conforme o email real do admin
                        this.isAdmin = true;
                        this.isDriver = false;
                    }
                } else {
                    this.isAdmin = false;
                    this.isDriver = false;
                    this.driverData = null;
                }

                this.initialized = true;

                // Se não houver usuário e não for rota admin/driver, fazer login anônimo
                const path = window.location.pathname;
                if (!user && !path.startsWith('/admin') && !path.startsWith('/driver')) {
                    this.loginAnonymous();
                }
            });
        },

        // Login do motoqueiro
        async loginDriver(email: string, password: string) {
            this.loading = true;
            try {
                const userCredential = await signInWithEmailAndPassword(auth, email, password);

                // Verificar se é um motoqueiro no Firestore
                const { doc, getDoc } = await import('firebase/firestore');
                const { db } = await import('src/boot/firebase');
                const driverDoc = await getDoc(doc(db, 'drivers', userCredential.user.uid));

                if (driverDoc.exists() && driverDoc.data().active) {
                    this.user = userCredential.user;
                    this.isDriver = true;
                    this.isAdmin = false;
                    this.driverData = { id: driverDoc.id, ...driverDoc.data() };
                    return { success: true };
                } else {
                    await signOut(auth);
                    return { success: false, error: 'Usuário não autorizado ou inativo' };
                }
            } catch (error: any) {
                console.error('Erro no login do motoqueiro:', error);
                return { success: false, error: this.getErrorMessage(error.code) };
            } finally {
                this.loading = false;
            }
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
