# Firebase - Guia de Uso

## Configuração Completa ✅

O Firebase foi configurado com sucesso no seu projeto Quasar!

### Serviços Disponíveis

- **Firebase App**: Aplicação principal do Firebase
- **Authentication**: Sistema de autenticação
- **Firestore**: Banco de dados NoSQL
- **Storage**: Armazenamento de arquivos

## Como Usar

### 1. Em Componentes Vue (Composition API)

```typescript
<script setup lang="ts">
import { ref } from 'vue';
import { auth, db, storage } from 'src/boot/firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword 
} from 'firebase/auth';
import { 
  collection, 
  addDoc, 
  getDocs, 
  query, 
  where 
} from 'firebase/firestore';
import { ref as storageRef, uploadBytes } from 'firebase/storage';

// Exemplo: Autenticação
const login = async (email: string, password: string) => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    console.log('Usuário logado:', userCredential.user);
  } catch (error) {
    console.error('Erro no login:', error);
  }
};

// Exemplo: Adicionar documento no Firestore
const addProduct = async (product: any) => {
  try {
    const docRef = await addDoc(collection(db, 'products'), product);
    console.log('Produto adicionado com ID:', docRef.id);
  } catch (error) {
    console.error('Erro ao adicionar produto:', error);
  }
};

// Exemplo: Buscar documentos
const getProducts = async () => {
  try {
    const querySnapshot = await getDocs(collection(db, 'products'));
    querySnapshot.forEach((doc) => {
      console.log(doc.id, ' => ', doc.data());
    });
  } catch (error) {
    console.error('Erro ao buscar produtos:', error);
  }
};

// Exemplo: Upload de arquivo
const uploadFile = async (file: File) => {
  try {
    const fileRef = storageRef(storage, `images/${file.name}`);
    await uploadBytes(fileRef, file);
    console.log('Arquivo enviado com sucesso!');
  } catch (error) {
    console.error('Erro no upload:', error);
  }
};
</script>
```

### 2. Em Componentes Vue (Options API)

```typescript
<script lang="ts">
import { defineComponent } from 'vue';
import { 
  signInWithEmailAndPassword 
} from 'firebase/auth';

export default defineComponent({
  name: 'MyComponent',
  
  methods: {
    async login(email: string, password: string) {
      try {
        const userCredential = await signInWithEmailAndPassword(
          this.$auth, 
          email, 
          password
        );
        console.log('Usuário logado:', userCredential.user);
      } catch (error) {
        console.error('Erro no login:', error);
      }
    }
  }
});
</script>
```

### 3. Em Stores (Pinia)

```typescript
import { defineStore } from 'pinia';
import { auth, db } from 'src/boot/firebase';
import { 
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User
} from 'firebase/auth';
import { 
  collection, 
  addDoc, 
  getDocs 
} from 'firebase/firestore';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null as User | null,
    loading: false
  }),

  actions: {
    async login(email: string, password: string) {
      this.loading = true;
      try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        this.user = userCredential.user;
      } catch (error) {
        console.error('Erro no login:', error);
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async logout() {
      try {
        await signOut(auth);
        this.user = null;
      } catch (error) {
        console.error('Erro no logout:', error);
        throw error;
      }
    },

    initAuthListener() {
      onAuthStateChanged(auth, (user) => {
        this.user = user;
      });
    }
  }
});
```

## Próximos Passos

1. **Configurar regras de segurança** no Firebase Console
2. **Habilitar métodos de autenticação** (Email/Password, Google, etc.)
3. **Criar coleções no Firestore** conforme necessário
4. **Configurar regras de Storage** para upload de arquivos

## Recursos Úteis

- [Documentação Firebase](https://firebase.google.com/docs)
- [Firebase Authentication](https://firebase.google.com/docs/auth)
- [Cloud Firestore](https://firebase.google.com/docs/firestore)
- [Cloud Storage](https://firebase.google.com/docs/storage)
