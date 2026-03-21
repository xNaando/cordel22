import { boot } from 'quasar/wrappers';

export default boot(() => {
  // Observer para adicionar handlers em inputs dinamicamente criados
  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (node.nodeType === 1) { // Element node
          const element = node as HTMLElement;
          // Encontrar todos os inputs dentro do elemento adicionado
          const inputs = element.querySelectorAll?.('input[type="text"], input:not([type]), textarea') || [];
          inputs.forEach((input) => {
            setupUppercaseHandler(input as HTMLInputElement | HTMLTextAreaElement);
          });
        }
      });
    });
  });

  // Função para configurar handler de maiúsculas em um input
  function setupUppercaseHandler(input: HTMLInputElement | HTMLTextAreaElement) {
    // Verificar se já tem handler
    if ((input as any).__uppercaseHandler) {
      return;
    }

    // Excluir campos que não devem ser transformados
    const excludeTypes = ['email', 'password', 'number', 'tel', 'url', 'search'];
    const inputType = (input.type || '').toLowerCase();
    
    // Verificar se tem máscara
    const hasMask = input.hasAttribute('mask') || input.hasAttribute('unmasked-value');
    
    // Aplicar apenas em campos de texto sem máscara
    if (!excludeTypes.includes(inputType) && !hasMask) {
      const handler = (e: Event) => {
        const target = e.target as HTMLInputElement | HTMLTextAreaElement;
        if (target.value) {
          const cursorPosition = target.selectionStart || 0;
          const upperValue = target.value.toUpperCase();
          
          if (target.value !== upperValue) {
            target.value = upperValue;
            // Restaurar posição do cursor
            setTimeout(() => {
              const newPosition = Math.min(cursorPosition, upperValue.length);
              target.setSelectionRange(newPosition, newPosition);
            }, 0);
            
            // Disparar evento para atualizar v-model
            target.dispatchEvent(new Event('input', { bubbles: true }));
          }
        }
      };
      
      input.addEventListener('input', handler);
      (input as any).__uppercaseHandler = handler;
    }
  }

  // Configurar handlers em inputs existentes
  document.addEventListener('DOMContentLoaded', () => {
    const inputs = document.querySelectorAll('input[type="text"], input:not([type]), textarea');
    inputs.forEach((input) => {
      setupUppercaseHandler(input as HTMLInputElement | HTMLTextAreaElement);
    });
  });

  // Observar mudanças no DOM para inputs adicionados dinamicamente
  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
});
