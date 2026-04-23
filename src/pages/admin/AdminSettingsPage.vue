<template>
  <q-page class="settings-page">
    <div class="page-header q-mb-lg">
      <div class="container">
        <div :class="$q.screen.xs ? 'column items-center justify-center text-center q-gutter-y-sm' : 'row items-center justify-between'" class="q-py-md">
          <h1 class="text-h4 text-weight-bold q-my-none text-gold text-shadow">Configurações</h1>
        </div>
      </div>
    </div>

    <div class="container q-px-md">

      <div class="glass-purple q-pa-lg shadow-10" style="border-radius: 20px">
        <h2 class="text-h6 text-white q-mt-none q-mb-md">Taxa de Entrega</h2>

        <!-- Delivery Fee Settings -->
        <div class="row q-col-gutter-md q-mb-md">
          <div class="col-12 col-md-4">
            <q-input
              v-model.number="minFee"
              label="Taxa Mínima"
              outlined dark color="gold"
              class="input-premium"
              type="number"
              prefix="R$"
              step="0.50"
            />
          </div>
          <div class="col-12 col-md-4">
            <q-input
              v-model.number="pricePerKm"
              label="Preço / Km"
              outlined dark color="gold"
              class="input-premium"
              type="number"
              prefix="R$"
              step="0.50"
            />
          </div>
          <div class="col-12 col-md-4">
            <q-input
              v-model.number="maxDistanceKm"
              label="Distância máxima (Km)"
              outlined dark color="gold"
              class="input-premium"
              type="number"
              suffix="km"
              min="0"
              step="0.1"
            />
          </div>
        </div>

        <p class="text-white text-subtitle1 q-mt-md q-mb-sm text-weight-bold">Endereço da Loja</p>
        <div class="row q-col-gutter-sm q-mb-sm">
          <div class="col-5">
            <q-input
              v-model="addressCep"
              label="CEP"
              outlined dark color="gold"
              class="input-premium"
              mask="########" unmasked-value
              autocomplete="postal-code"
            >
              <template v-slot:append>
                <q-btn round dense flat icon="search" color="gold" @click="fetchAddress" :loading="searchingCep" />
              </template>
            </q-input>
          </div>
          <div class="col-7">
            <q-input v-model="addressCity" label="Cidade" outlined dark color="gold" class="input-premium" readonly autocomplete="address-level2" />
          </div>
        </div>

        <div class="row q-col-gutter-sm q-mb-sm">
          <div class="col-8">
            <q-input v-model="addressStreet" label="Rua / Logradouro" outlined dark color="gold" class="input-premium" autocomplete="street-address" />
          </div>
          <div class="col-4">
            <q-input v-model="addressNumber" label="Número" outlined dark color="gold" class="input-premium" autocomplete="off" />
          </div>
        </div>

        <div class="row q-col-gutter-sm q-mb-lg">
          <div class="col-6">
            <q-input v-model="addressNeighborhood" label="Bairro" outlined dark color="gold" class="input-premium" autocomplete="off" />
          </div>
          <div class="col-6">
            <q-input v-model="addressComplement" label="Complemento" outlined dark color="gold" class="input-premium" autocomplete="off" />
          </div>

          <div class="col-12 q-mt-sm">
            <q-btn
              icon="my_location"
              color="gold"
              text-color="white"
              label="Confirmar Localização (Coordenadas)"
              class="full-width shadow-2 btn-gold"
              push
              :loading="searchingLocation"
              @click="findLocation"
              style="display: none;"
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

        <div class="row justify-end q-mt-lg">
          <q-btn
            label="Salvar Delivery"
            color="gold"
            text-color="white"
            push
            class="text-weight-bold btn-gold"
            :loading="savingDelivery"
            @click="saveDeliverySettings"
          />
        </div>

      </div>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import { useSettingsStore } from 'src/stores/settingsStore';
import { useQuasar } from 'quasar';
import { geocodeAddress } from 'src/utils/geo';
import axios from 'axios';

const settingsStore = useSettingsStore();
const $q = useQuasar();

// Delivery Settings
const minFee = ref(0);
const pricePerKm = ref(0);
const maxDistanceKm = ref(0);
const storeAddress = ref('');

// Structured Address
const addressCep = ref('');
const addressStreet = ref('');
const addressNumber = ref('');
const addressNeighborhood = ref('');
const addressComplement = ref('');
const addressCity = ref('');
const addressState = ref('');

const storeLat = ref<number | null>(null);
const storeLng = ref<number | null>(null);
const searchingLocation = ref(false);
const searchingCep = ref(false);
const savingDelivery = ref(false);

onMounted(() => {
    // Garantir que o listener está iniciado
    if (!settingsStore.unsubscribe) {
        settingsStore.startSettingsListener();
    }
    // Aguardar um pouco para os dados carregarem antes de sincronizar
    setTimeout(() => {
        syncState();
    }, 500);

});

// Watch for store changes (if loaded late)
watch(() => settingsStore.loading, (loading) => {
    if (!loading) syncState();
});

// Also watch specific fields if they update in background
watch(() => settingsStore.deliveryMinFee, (val) => minFee.value = val);
watch(() => settingsStore.deliveryPricePerKm, (val) => pricePerKm.value = val);
watch(() => settingsStore.deliveryMaxDistanceKm, (val) => maxDistanceKm.value = val);
watch(() => settingsStore.storeAddress, (val) => storeAddress.value = val);
watch(() => settingsStore.storeLat, (val) => storeLat.value = val);
watch(() => settingsStore.storeLng, (val) => storeLng.value = val);

watch(() => settingsStore.addressCep, (val) => addressCep.value = val);
watch(() => settingsStore.addressStreet, (val) => addressStreet.value = val);
watch(() => settingsStore.addressNumber, (val) => addressNumber.value = val);
watch(() => settingsStore.addressNeighborhood, (val) => addressNeighborhood.value = val);
watch(() => settingsStore.addressCity, (val) => addressCity.value = val);
watch(() => settingsStore.addressState, (val) => addressState.value = val);
watch(() => settingsStore.addressComplement, (val) => addressComplement.value = val);

const syncState = () => {
    minFee.value = settingsStore.deliveryMinFee;
    pricePerKm.value = settingsStore.deliveryPricePerKm;
    maxDistanceKm.value = settingsStore.deliveryMaxDistanceKm;
    storeAddress.value = settingsStore.storeAddress;
    storeLat.value = settingsStore.storeLat;
    storeLng.value = settingsStore.storeLng;

    addressCep.value = settingsStore.addressCep;
    addressStreet.value = settingsStore.addressStreet;
    addressNumber.value = settingsStore.addressNumber;
    addressNeighborhood.value = settingsStore.addressNeighborhood;
    addressCity.value = settingsStore.addressCity;
    addressState.value = settingsStore.addressState;
    addressComplement.value = settingsStore.addressComplement;

};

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

const saveDeliverySettings = async () => {
    savingDelivery.value = true;

    try {
        // Construct composite address for backward compatibility / display
        if (addressStreet.value) {
             storeAddress.value = `${addressStreet.value}, ${addressNumber.value} - ${addressNeighborhood.value}, ${addressCity.value} - ${addressState.value}`;
        }

        // Find location coordinates before saving
        if (addressStreet.value && addressNumber.value && addressCity.value && (!storeLat.value || !storeLng.value)) {
            searchingLocation.value = true;
            const coords = await geocodeAddress(storeAddress.value);
            searchingLocation.value = false;

            if (coords) {
                storeLat.value = coords.lat;
                storeLng.value = coords.lng;
                $q.notify({ message: 'Coordenadas encontradas!', color: 'positive', icon: 'check', timeout: 1500 });
            } else {
                $q.notify({ message: 'Endereço não encontrado. Verifique os dados.', color: 'negative' });
                savingDelivery.value = false;
                return;
            }
        }

        const res = await settingsStore.updateDeliverySettings(
            minFee.value,
            pricePerKm.value,
            Math.max(0, maxDistanceKm.value || 0),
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

        if (res.success) {
            $q.notify({
                message: 'Configurações de entrega salvas com sucesso!',
                color: 'positive',
                icon: 'check_circle',
                classes: 'glass-positive',
                timeout: 3000
            });
        } else {
            console.error('Erro ao salvar delivery settings:', res.error);
            $q.notify({
                message: `Erro ao salvar configurações: ${res.error || 'Erro desconhecido'}`,
                color: 'negative',
                icon: 'error',
                timeout: 5000
            });
        }
    } catch (error: any) {
        console.error('Erro ao salvar delivery settings:', error);
        $q.notify({
            message: `Erro ao salvar configurações: ${error.message || 'Erro desconhecido'}`,
            color: 'negative',
            icon: 'error',
            timeout: 5000
        });
    } finally {
        savingDelivery.value = false;
    }
};

</script>

<style scoped lang="scss">
.settings-page {
  min-height: 100vh;
}

.container {
  max-width: 1000px;
  margin: 0 auto;
}

/* Fix Chrome Autofill White Background - Robust Hack */
:deep(input:-webkit-autofill),
:deep(input:-webkit-autofill:hover),
:deep(input:-webkit-autofill:focus),
:deep(input:-webkit-autofill:active) {
    /* Match the solid background color above exactly */
    -webkit-box-shadow: 0 0 0 1000px #000000 inset !important;
    -webkit-text-fill-color: #FFFFFF !important;
    caret-color: #f1c207 !important;
    transition: background-color 5000s ease-in-out 0s;
}

/* Desabilitar autofill do navegador */
:deep(input[autocomplete="off"]) {
    -webkit-autocomplete: off !important;
    autocomplete: off !important;
}

/* Para campos de senha/chaves - desabilitar completamente autofill */
:deep(input[type="password"]) {
    -webkit-autocomplete: off !important;
}

/* Garantir que campos com autocomplete="new-password" não sejam preenchidos */
:deep(input[autocomplete="new-password"]) {
    -webkit-autocomplete: off !important;
}

/* Prevenir autofill em campos específicos */
:deep(.no-autofill input),
:deep(.no-autofill input[type="password"]) {
    -webkit-autocomplete: off !important;
    autocomplete: new-password !important;
}

/* Desabilitar autofill para gerenciadores de senha */
:deep(.no-autofill input[data-lpignore="true"]) {
    -webkit-autocomplete: off !important;
}

/* Prevenir que gerenciadores de senha reconheçam os campos */
:deep(.no-autofill) {
    data-lpignore: true;
    data-1p-ignore: true;
}
</style>
