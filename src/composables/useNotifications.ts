import { Notify } from 'quasar';

export function useNotifications() {

    const requestPermission = async () => {
        if (!('Notification' in window)) {
            console.warn('Este navegador não suporta notificações de sistema.');
            return false;
        }

        if (Notification.permission === 'granted') {
            return true;
        }

        if (Notification.permission !== 'denied') {
            const permission = await Notification.requestPermission();
            return permission === 'granted';
        }

        return false;
    };

    const sendNotification = (title: string, options?: NotificationOptions & { color?: string }) => {
        const notificationColor = options?.color || 'primary';
        
        // 1. Browser Native Notification
        if ('Notification' in window && Notification.permission === 'granted') {
            try {
                const n = new Notification(title, {
                    icon: '/icons/icon-128x128.png', // Default app icon
                    ...options
                });

                n.onclick = () => {
                    window.focus();
                    n.close();
                };
            } catch (e) {
                console.error('Erro ao enviar notificação nativa:', e);
            }
        }

        // 2. In-App Notification (Quasar) - Redundancy/Fallback
        Notify.create({
            message: `${title}: ${options?.body || ''}`,
            color: notificationColor,
            position: 'bottom',
            icon: 'notifications_active',
            timeout: 5000,
            actions: [{ icon: 'close', color: 'white' }]
        });
    };

    return {
        requestPermission,
        sendNotification
    };
}
