import { useState } from 'react';
import { Notice, Segmented } from 'vibe-design';
import { useAppConfig } from '../../application/config/usecases/useAppConfig';
import type { Site } from '../../domain/sites/entities/Site';
import { CopyButton } from './controls';

type Tab = 'script' | 'module' | 'server';

function Code({ code }: { code: string }) {
  return (
    <div className="overflow-hidden rounded-md border border-line-soft bg-panel-2">
      <div className="flex items-center border-b border-line-soft px-3 py-1.5">
        <span className="label !text-[9px]">Code</span>
        <CopyButton text={code} label="Copier le code" className="ml-auto" />
      </div>
      <pre className="overflow-x-auto p-3 font-mono text-[11.5px] leading-relaxed text-text/90">{code}</pre>
    </div>
  );
}

/** Extraits d'integration du SDK (balise, module, serveur) pour un site. */
export function IntegrationSnippet({ site, secretKey }: { site: Site; secretKey?: string }) {
  const { data: config } = useAppConfig();
  const [tab, setTab] = useState<Tab>('script');
  const endpoint = config?.collectorUrl ?? 'https://analytics.mondomaine.fr';

  const scriptTag = `<script defer src="${endpoint}/sdk.js" data-site-key="${site.publicKey}"></script>

<!-- Clic tracké sans JavaScript (envoi immédiat, même si le lien quitte la page) -->
<a href="https://boutique.exemple/produit"
   data-ay-event="purchase_click"
   data-ay-prop-product="Clavier"
   data-ay-prop-price="89.9">Acheter</a>

<script>
  // Événement libre depuis votre code
  window.aynalytics?.track('newsletter_signup', { plan: 'pro' });
</script>`;

  const moduleCode = `import aynalytics from '@aynalytics/sdk';

aynalytics.init({
  siteKey: '${site.publicKey}',
  endpoint: '${endpoint}',
  // autoScreens: true (défaut) -> un screen par changement de route
});

aynalytics.track('purchase_click', { product: 'Clavier', price: 89.9, partner: 'amazon' });
aynalytics.screen('Checkout', { step: 2 });
aynalytics.identify('user-42'); // optionnel`;

  const serverCode = `import { createServerClient } from '@aynalytics/sdk/server';

const analytics = createServerClient({
  endpoint: '${endpoint}',
  siteKey: '${site.publicKey}',
  secretKey: process.env.AYNALYTICS_SECRET_KEY!, // ${secretKey ? secretKey : 'ay_sk_... (cle secrete du site)'}
});

await analytics.track('order_paid', { amount: 129, currency: 'EUR' }, { userId: 'user-42' });`;

  return (
    <div className="space-y-3">
      {!config?.collectorUrl && (
        <Notice tone="warn">
          COLLECTOR_PUBLIC_URL n’est pas défini : remplace l’URL d’exemple par celle de ton collector.
        </Notice>
      )}
      {site.allowedOrigins.length === 0 && (
        <Notice>Aucune origine autorisée : seuls les envois serveur (clé secrète) seront acceptés.</Notice>
      )}
      <div className="overflow-x-auto">
        <Segmented<Tab>
          label="Intégration"
          size="md"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'script', label: 'Balise <script>' },
            { value: 'module', label: 'Module (React, Vite…)' },
            { value: 'server', label: 'Serveur (clé secrète)' },
          ]}
        />
      </div>
      <Code code={tab === 'script' ? scriptTag : tab === 'module' ? moduleCode : serverCode} />
    </div>
  );
}
