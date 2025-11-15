import { useEffect } from 'react';

const useElectronIntegration = (onMenuAction) => {
  useEffect(() => {
    // Verificar si estamos ejecutándose en Electron
    const isElectron = window.electronAPI;
    
    if (isElectron) {
      // Configurar listener para acciones del menú
      const handleMenuAction = (action) => {
        if (onMenuAction) {
          onMenuAction(action);
        }
      };

      // Registrar el listener
      window.electronAPI.onMenuAction(handleMenuAction);

      // Limpiar listener al desmontar
      return () => {
        window.electronAPI.removeAllListeners('menu-action');
      };
    }
  }, [onMenuAction]);

  // Función para mostrar notificaciones nativas
  const showNotification = (title, message) => {
    if (window.electronAPI) {
      window.electronAPI.showNotification(title, message);
    } else {
      // Fallback para navegador web
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(title, { body: message });
      }
    }
  };

  // Función para obtener información de la app
  const getAppInfo = async () => {
    if (window.electronAPI) {
      const [name, version] = await Promise.all([
        window.electronAPI.getAppName(),
        window.electronAPI.getAppVersion()
      ]);
      return { name, version };
    }
    return { name: 'WordBank Web', version: '1.0.0' };
  };

  return {
    isElectron: !!window.electronAPI,
    showNotification,
    getAppInfo,
    platform: window.electronAPI?.platform || 'web'
  };
};

export default useElectronIntegration;