<template>
  <div class="order-timeline">
    <q-stepper
      v-model="currentStep"
      vertical
      color="primary"
      active-color="gold"
      done-color="positive"
      animated
      flat
      dark
      class="timeline-stepper"
    >
      <q-step
        :name="1"
        title="Pedido Recebido"
        icon="receipt"
        :done="stepDone(1)"
        :active="currentStep === 1"
      >
        <div class="text-caption text-grey-4">
          Seu pedido foi recebido e está aguardando confirmação
        </div>
      </q-step>

      <q-step
        :name="2"
        title="Em Preparação"
        icon="restaurant"
        :done="stepDone(2)"
        :active="currentStep === 2"
      >
        <div class="text-caption text-grey-4">
          Estamos preparando seu pedido com muito carinho
        </div>
      </q-step>

      <q-step
        :name="3"
        title="Saiu para Entrega"
        icon="delivery_dining"
        :done="stepDone(3)"
        :active="currentStep === 3"
      >
        <div class="text-caption text-grey-4">
          Seu pedido está a caminho!
        </div>
      </q-step>

      <q-step
        :name="4"
        title="Entregue"
        icon="check_circle"
        :done="stepDone(4)"
        :active="currentStep === 4"
      >
        <div class="text-caption text-grey-4">
          Pedido entregue com sucesso. Bom apetite! 🎉
          <div v-if="currentStep === 4 && formattedDate" class="text-weight-bold q-mt-xs text-gold">
            Entregue em: {{ formattedDate }}
          </div>
        </div>
      </q-step>
    </q-stepper>

    <div v-if="status === 'cancelado'" class="q-mt-md">
      <q-banner class="bg-red text-white" rounded>
        <template v-slot:avatar>
          <q-icon name="cancel" />
        </template>
        Pedido cancelado
      </q-banner>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { OrderStatus } from 'src/stores/ordersStore';
import { Timestamp } from 'firebase/firestore';

interface Props {
  status: OrderStatus;
  updatedAt?: Timestamp;
}

const props = defineProps<Props>();

const currentStep = computed(() => {
  const statusSteps: Record<OrderStatus, number> = {
    pendente: 1,
    preparando: 2,
    saiu_para_entrega: 3,
    entregue: 4,
    cancelado: 1
  };
  return statusSteps[props.status];
});

const stepDone = (step: number): boolean => {
  if (props.status === 'cancelado') return false;
  return currentStep.value > step;
};

const formattedDate = computed(() => {
  if (!props.updatedAt) return '';
  const date = props.updatedAt.toDate();
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
});
</script>

<style scoped lang="scss">
.order-timeline {
  .timeline-stepper {
    background: transparent;
  }
}
</style>
