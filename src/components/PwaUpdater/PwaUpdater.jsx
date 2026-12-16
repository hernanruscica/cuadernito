import { useContext, useEffect, useRef } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { DataContext } from '../../context/DataContext';
import './PwaUpdater.css';

const PwaUpdater = () => {
  const { translations, addToast } = useContext(DataContext);
  const offlineNotified = useRef(false);

  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisterError(error) {
      console.error('No se pudo registrar el service worker:', error);
    },
  });

  useEffect(() => {
    if (offlineReady && !offlineNotified.current) {
      offlineNotified.current = true;
      addToast({ message: translations.pwaOfflineReady, duration: 4000 });
      setOfflineReady(false);
    }
  }, [offlineReady, addToast, setOfflineReady, translations.pwaOfflineReady]);

  if (!needRefresh) return null;

  return (
    <div className="pwa-update-banner" role="status" aria-live="polite">
      <span className="pwa-update-message">{translations.pwaUpdateAvailable}</span>
      <div className="pwa-update-actions">
        <button
          type="button"
          className="pwa-update-reload"
          onClick={() => updateServiceWorker(true)}
        >
          {translations.pwaReload}
        </button>
        <button
          type="button"
          className="pwa-update-later"
          onClick={() => setNeedRefresh(false)}
        >
          {translations.pwaLater}
        </button>
      </div>
    </div>
  );
};

export default PwaUpdater;
