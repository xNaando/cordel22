<template>
  <q-dialog v-model="isOpen" persistent>
    <q-card class="glass-card bordered-secondary" style="min-width: 350px; border-radius: 12px">
      <q-card-section>
        <div class="text-h6 text-secondary text-weight-bold">Configurações</div>
      </q-card-section>

      <q-card-section class="q-pt-none" style="max-height: 70vh; overflow-y: auto;">

        <!-- Delivery Settings Section -->
        <p class="text-white text-subtitle1 q-mb-sm text-weight-bold">Taxa de Entrega</p>
        <div class="row q-col-gutter-md q-mb-md">
            <div class="col-6">
                <q-input
                    v-model.number="minFee"
                    label="Taxa Mínima"
                    outlined dark color="secondary"
                    class="input-premium"
                    type="number"
                    prefix="R$"
                    step="0.50"
                />
            </div>
            <div class="col-6">
                <q-input
                    v-model.number="pricePerKm"
                    label="Preço / Km"
                    outlined dark color="secondary"
                    class="input-premium"
                    type="number"
                    prefix="R$"
                    step="0.50"
                />
            </div>
        </div>

        <p class="text-white text-subtitle1 q-mt-md q-mb-sm text-weight-bold">Endereço da Loja</p>
        <div class="row q-col-gutter-sm q-mb-sm">
             <div class="col-5">
                 <q-input
                     v-model="addressCep"
                     label="CEP"
                     outlined dark color="secondary"
                     class="input-premium"
                     mask="########" unmasked-value
                 >
                    <template v-slot:append>
                        <q-btn round dense flat icon="search" color="secondary" @click="fetchAddress" :loading="searchingCep" />
                    </template>
                 </q-input>
             </div>
             <div class="col-7">
                  <q-input v-model="addressCity" label="Cidade" outlined dark color="secondary" class="input-premium" readonly />
             </div>
        </div>

        <div class="row q-col-gutter-sm q-mb-sm">
             <div class="col-8">
                 <q-input v-model="addressStreet" label="Rua / Logradouro" outlined dark color="secondary" class="input-premium" />
             </div>
             <div class="col-4">
                 <q-input v-model="addressNumber" label="Número" outlined dark color="secondary" class="input-premium" />
             </div>
        </div>

        <div class="row q-col-gutter-sm q-mb-lg">
             <div class="col-6">
                 <q-input v-model="addressNeighborhood" label="Bairro" outlined dark color="secondary" class="input-premium" />
             </div>
             <div class="col-6">
                 <q-input v-model="addressComplement" label="Complemento" outlined dark color="secondary" class="input-premium" />
             </div>

             <div class="col-12 q-mt-sm">
                 <q-btn
                     icon="my_location"
                     color="secondary"
                     text-color="dark"
                     label="Confirmar Localização (Coordenadas)"
                     class="full-width shadow-2"
                     push
                     :loading="searchingLocation"
                     @click="findLocation"
                 />
             </div>

             <!-- Coordinates Status -->
             <div class="col-12">
                 <div v-if="storeLat && storeLng" class="row items-center q-mt-xs text-positive text-caption">
                     <q-icon name="check_circle" class="q-mr-xs" />
                     Localização confirmada: {{ storeLat }}, {{ storeLng }}
                 </div>
                 <div v-else class="row items-center q-mt-xs text-warning text-caption">
                     <q-icon name="warning" class="q-mr-xs" />
                     Necessário buscar coordenadas para ativar entrega.
                 </div>
             </div>
        </div>

      </q-card-section>

      <q-card-actions align="right" class="text-primary">
        <q-btn flat label="Cancelar" color="white" v-close-popup />
        <q-btn label="Salvar" class="btn-gold" @click="saveSettings" :loading="loading" />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue';
import { useSettingsStore } from 'src/stores/settingsStore';
import { useQuasar } from 'quasar';
import { geocodeAddress } from 'src/utils/geo';
import axios from 'axios';

const props = defineProps<{
  modelValue: boolean;
}>();

const emit = defineEmits(['update:modelValue']);

const $q = useQuasar();
const settingsStore = useSettingsStore();

const isOpen = ref(props.modelValue);
// Delivery Settings
const minFee = ref(0);
const pricePerKm = ref(0);

// Structured Address
const addressCep = ref('');
const addressStreet = ref('');
const addressNumber = ref('');
const addressNeighborhood = ref('');
const addressComplement = ref('');
const addressCity = ref('');
const addressState = ref('');

const storeAddress = ref(''); // Keep for full string display/logic
const storeLat = ref<number | null>(null);
const storeLng = ref<number | null>(null);
const searchingLocation = ref(false);
const searchingCep = ref(false);

const loading = ref(false);

watch(() => props.modelValue, (val) => {
  isOpen.value = val;
  if (val) {
      minFee.value = settingsStore.deliveryMinFee;
      pricePerKm.value = settingsStore.deliveryPricePerKm;
      storeAddress.value = settingsStore.storeAddress;

      // Load structured address
      addressCep.value = settingsStore.addressCep;
      addressStreet.value = settingsStore.addressStreet;
      addressNumber.value = settingsStore.addressNumber;
      addressNeighborhood.value = settingsStore.addressNeighborhood;
      addressCity.value = settingsStore.addressCity;
      addressState.value = settingsStore.addressState;
      addressComplement.value = settingsStore.addressComplement;

      storeLat.value = settingsStore.storeLat;
      storeLng.value = settingsStore.storeLng;
  }
});

watch(isOpen, (val) => {
  emit('update:modelValue', val);
});

const fetchAddress = async () => {
  if (!addressCep.value || addressCep.value.length !== 8) {
      $q.notify({ message: 'Digite um CEP válido (8 números)', color: 'warning' });
      return;
  }

  searchingCep.value = true;
  try {
    const { data } = await axios.get(`https://viacep.com.br/ws/${addressCep.value}/json/`);
    if (data.erro) {
       $q.notify({ message: 'CEP não encontrado', color: 'negative' });
    } else {
       addressStreet.value = data.logradouro;
       addressNeighborhood.value = data.bairro;
       addressCity.value = data.localidade;
       addressState.value = data.uf;
       $q.notify({ message: 'Endereço encontrado!', color: 'positive', icon: 'check', timeout: 1000 });
    }
  } catch (error) {
    $q.notify({ message: 'Erro ao buscar CEP', color: 'negative' });
  } finally {
    searchingCep.value = false;
  }
};

const findLocation = async () => {
    // Construct full address from fields if available
    let queryAddress = storeAddress.value;

    if (addressStreet.value && addressNumber.value && addressCity.value) {
        queryAddress = `${addressStreet.value}, ${addressNumber.value} - ${addressCity.value}, ${addressState.value}`;
        storeAddress.value = queryAddress; // Update the composite string
    }

    if (!queryAddress) {
        $q.notify({ message: 'Preencha o endereço para buscar a localização', color: 'warning' });
        return;
    }

    searchingLocation.value = true;
    const coords = await geocodeAddress(queryAddress);
    searchingLocation.value = false;

    if (coords) {
        storeLat.value = coords.lat;
        storeLng.value = coords.lng;
        $q.notify({ message: 'Coordenadas encontradas!', color: 'positive', icon: 'check' });
    } else {
        $q.notify({ message: 'Endereço não encontrado. Verifique os dados.', color: 'negative' });
        storeLat.value = null;
        storeLng.value = null;
    }
};

const saveSettings = async () => {
    loading.value = true;

    // Construct composite address for backward compatibility / display
    if (addressStreet.value) {
         storeAddress.value = `${addressStreet.value}, ${addressNumber.value} - ${addressNeighborhood.value}, ${addressCity.value} - ${addressState.value}`;
    }

    const deliveryRes = await settingsStore.updateDeliverySettings(
        minFee.value,
        pricePerKm.value,
        storeAddress.value,
        storeLat.value,
        storeLng.value,
        {
            cep: addressCep.value,
            street: addressStreet.value,
            number: addressNumber.value,
            neighborhood: addressNeighborhood.value,
            city: addressCity.value,
            state: addressState.value,
            complement: addressComplement.value
        }
    );

    loading.value = false;

    if (deliveryRes.success) {
        $q.notify({
            message: 'Configurações salvas!',
            color: 'positive',
            icon: 'check_circle',
            classes: 'glass-positive'
        });
        isOpen.value = false;
    } else {
        $q.notify({
            message: 'Erro ao salvar configurações de entrega.',
            color: 'negative'
        });
    }
};
</script>

<style scoped lang="scss">
.bordered-secondary {
    border: 1px solid #2c1137;
}
.glass-card {
    background: rgba(12, 34, 20, 0.95);
    backdrop-filter: blur(8px);
}
</style>
