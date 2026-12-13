# Aynalytics

[![Vibe Design](https://img.shields.io/badge/Vibe%20Design-1.5.2-0ea5e9)](https://github.com/AymericLeFeyer/vibe-design)

Analytics self-hosted, respectueux de la vie privée :

- **SDK** à intégrer sur tes sites : écrans (`screen`) et événements (`track`) avec des propriétés libres.
- **Collector** : serveur public qui reçoit les données, et uniquement depuis les sites autorisés.
- **Dashboard** : interface interne (protégée par Pangolin), au design [Vibe Design](https://github.com/AymericLeFeyer/vibe-design) (thème clair, sombre ou système) :
  - **Contrôle** : centre de contrôle avec un globe des visites (pays allumés, sites reliés, flux en direct), un résumé « En bref » (trafic, collecte, origine, engagement, clics sortants, acquisition) et des indices commentés ;
  - **Vue d’ensemble** : chiffres clés, répartition et courbes par site, top écrans et événements, acquisition, localisation, technologie, préférences ;
  - **Explorer** : explorateur d’événements, propriétés libres, regroupement multi-champs, flux brut détaillé ;
  - **Sites** : création, origines autorisées, clés, snippets d’intégration, état de la collecte.

Le logo est servi sans authentification sur `/logo.svg` par le dashboard et par le collector (pour un tableau de bord comme Glance).

Les deux images Docker partagent un dossier `data/` qui contient une base SQLite. Elles sont publiées par
[Pangolin](https://github.com/fosrl/pangolin) : aucun port n'est ouvert sur l'hôte.

```
 sites autorisés ──HTTPS──▶ Pangolin (ressource publique) ──▶ aynalytics-collector:8080 ─┐
                                                                                         ├─▶ ./data/aynalytics.db
 toi ──HTTPS──▶ Pangolin (ressource protégée SSO) ──▶ aynalytics-dashboard:8081 ─────────┘
```

## Déploiement sur le VPS

```bash
git clone <repo> aynalytics && cd aynalytics
cp .env.example .env            # BASIC_AUTH_PASSWORD, COLLECTOR_PUBLIC_URL, PROXY_NETWORK
docker compose pull && docker compose up -d
```

`PROXY_NETWORK` est le réseau Docker de Pangolin (`docker network ls`, `pangolin` par défaut). Dans Pangolin, sur le site **local** :

| Ressource | Sous-domaine              | Cible                              | Authentification                                     |
| --------- | ------------------------- | ---------------------------------- | ---------------------------------------------------- |
| Collector | `analytics.mondomaine.fr` | `http://aynalytics-collector:8080` | **désactivée** (les sites doivent pouvoir l'appeler) |
| Dashboard | `stats.mondomaine.fr`     | `http://aynalytics-dashboard:8081` | **activée** (SSO / utilisateurs autorisés)           |

Pour afficher le logo du dashboard ailleurs (Glance…), ajoute dans la ressource Dashboard une règle Pangolin qui laisse passer le chemin `/logo.svg` sans SSO (l’API le sert déjà sans basic auth), ou utilise celui du collector (`https://analytics.mondomaine.fr/logo.svg`).

`TRUST_PROXY` doit couvrir le sous-réseau du réseau Pangolin (`docker network inspect pangolin`). Les valeurs par défaut couvrent `172.16.0.0/12` et `10.0.0.0/8`.

## Intégration

1. Dans le dashboard, ouvre **Sites**, clique sur **Nouveau site** et ajoute les origines autorisées (`https://monsite.fr`, `https://*.monsite.fr`).
2. Ajoute le script sur le site :

```html
<script defer src="https://analytics.mondomaine.fr/sdk.js" data-site-key="ay_pk_..."></script>

<!-- Clic sur un lien d'achat : aucun JS à écrire -->
<a
  href="https://amzn.to/xxx"
  data-ay-event="purchase_click"
  data-ay-prop-product="Clavier"
  data-ay-prop-price="89.9"
  >Acheter</a
>

<script>
  window.aynalytics?.track('newsletter_signup', { plan: 'pro' });
</script>
```

Ou en module (React, Vite…) :

```ts
import aynalytics from '@aynalytics/sdk';

aynalytics.init({ siteKey: 'ay_pk_...', endpoint: 'https://analytics.mondomaine.fr' });
aynalytics.track('purchase_click', { product: 'Clavier', price: 89.9, partner: 'amazon' });
aynalytics.screen('Checkout', { step: 2 });
```

Ou côté serveur, avec la clé secrète (à ne jamais mettre dans du code front) :

```ts
import { createServerClient } from '@aynalytics/sdk/server';

const analytics = createServerClient({
  endpoint,
  siteKey: 'ay_pk_...',
  secretKey: process.env.AYNALYTICS_SECRET_KEY!,
});
await analytics.track('order_paid', { amount: 129 }, { userId: 'user-42' });
```

La source de chaque événement (`utm_source`, sinon le domaine référent, sinon `direct`) est déduite automatiquement et conservée pendant toute la session.

## Développement

```bash
npm install
npm test            # vitest (core, SDK, collector, API)
npm run dev:collector
BASIC_AUTH_USER=admin BASIC_AUTH_PASSWORD=motdepasse-local npm run dev:api
npm run dev:web     # http://localhost:5180
```

Voir `CLAUDE.md` pour l'architecture détaillée, les endpoints et les points d'attention.
