<template>
  <q-page class="q-pa-md">
    <div class="test-container">
      <h1 class="text-h4 q-mb-md">Configurações</h1>
      
      <q-card class="q-pa-md">
        <q-form @submit="saveSettings" class="q-gutter-md">
          <q-input
            v-model="imgbbApiKey"
            label="ImgBB API Key"
            hint="Chave de API para upload de imagens (imgbb.com)"
            filled
            :rules="[val => !!val || 'Campo obrigatório']"
          />

          <div class="row justify-end">
            <q-btn label="Salvar" type="submit" color="primary" :loading="saving" />
          </div>
        </q-form>
      </q-card>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { db } from 'src/boot/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { useQuasar } from 'quasar';

const $q = useQuasar();
const imgbbApiKey = ref('');
const saving = ref(false);

const loadSettings = async () => {
    try {
        const docRef = doc(db, 'settings', 'global');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            imgbbApiKey.value = docSnap.data().imgbbApiKey || '';
        }
    } catch (error) {
        console.error('Erro ao carregar configurações:', error);
        $q.notify({
            message: 'Erro ao carregar configurações',
            color: 'negative'
        });
    }
};

const saveSettings = async () => {
    saving.value = true;
    try {
        await setDoc(doc(db, 'settings', 'global'), {
            imgbbApiKey: imgbbApiKey.value
        }, { merge: true });
        
        $q.notify({
            message: 'Configurações salvas com sucesso!',
            color: 'positive',
            icon: 'check'
        });
    } catch (error) {
        console.error('Erro ao salvar configurações:', error);
        $q.notify({
            message: 'Erro ao salvar configurações',
            color: 'negative'
        });
    } finally {
        saving.value = false;
    }
};

onMounted(() => {
    loadSettings();
});
</script>

<style scoped>
.test-container {
  max-width: 600px;
  margin: 0 auto;
}
</style>
