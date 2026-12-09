import { useEffect, useState } from 'react';
import { Button } from '../../shared/components/Button';
import { Notice } from '../../shared/components/Notice';
import {
  persistenceStatus,
  requestPersistence,
  type PersistenceStatus,
} from '../../shared/storage/persistentStorage';

const texts: Record<PersistenceStatus, string> = {
  granted:
    'Protegido: o navegador não vai apagar os dados deste sistema para liberar espaço.',
  'not-granted':
    'Sem proteção: se o aparelho ficar sem espaço, o navegador pode apagar os dados. Peça a proteção abaixo; instalar o sistema na tela inicial também ajuda.',
  unsupported:
    'Este navegador não informa se protege os dados. Mantenha backups em dia.',
};

/** Estado e pedido de armazenamento persistente. */
export function StorageProtection() {
  const [status, setStatus] = useState<PersistenceStatus | null>(null);
  const [asked, setAsked] = useState(false);

  useEffect(() => {
    let active = true;
    void persistenceStatus().then((current) => {
      if (active) setStatus(current);
    });
    return () => {
      active = false;
    };
  }, []);

  if (status === null) return <p className="text-muted">Verificando…</p>;
  return (
    <>
      <Notice tone={status === 'granted' ? 'success' : 'warning'} live={asked}>
        {texts[status]}
        {asked && status === 'not-granted' && (
          <span>
            O navegador recusou o pedido agora. Ele costuma aceitar depois que o
            sistema é instalado ou usado com frequência.
          </span>
        )}
      </Notice>
      {status === 'not-granted' && (
        <div className="card__actions">
          <Button
            icon="shield"
            onClick={() => {
              setAsked(true);
              void requestPersistence().then(setStatus);
            }}
          >
            Proteger dados
          </Button>
        </div>
      )}
    </>
  );
}
