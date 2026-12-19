<div align="center">

<img src="apps/dashboard-web/public/logo.svg" alt="" width="72" />

# Aynalytics

**L’analytics de tes sites, chez toi.**<br/>
Un SDK léger, un collector public qui n’accepte que tes sites, un dashboard interne : visites, pages, événements à propriétés libres et clics sortants, sans cookie ni IP stockée.

[![CI](https://github.com/AymericLeFeyer/aynalytics/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/AymericLeFeyer/aynalytics/actions/workflows/ci.yml)
![Node ≥ 24](https://img.shields.io/badge/node-%E2%89%A5%2024-417e38?logo=nodedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-2b4593?logo=typescript&logoColor=white)
![Auto-hébergé](https://img.shields.io/badge/auto--h%C3%A9berg%C3%A9-SQLite%20%2B%20Docker-2f7a4d?logo=docker&logoColor=white)
[![Vibe Design](https://img.shields.io/badge/Vibe%20Design-1.9.0-0ea5e9)](https://github.com/AymericLeFeyer/vibe-design)

<br/>

<img src=".github/assets/controle.png" alt="Centre de contrôle : globe des visites, pays et sites en étiquettes, flux en direct, En bref et indices" width="900" />

</div>

## Ce que ça fait

- **SDK** à intégrer sur tes sites : écrans (`screen`) et événements (`track`) avec des propriétés libres, clics sortants détectés tout seuls, envoi côté serveur avec une clé secrète.
- **Collector** : serveur public qui reçoit les données, et uniquement depuis les sites autorisés.
- **Dashboard** : interface interne (protégée par Pangolin), au design [Vibe Design](https://github.com/AymericLeFeyer/vibe-design) (thème clair, sombre ou système) :
  - **Contrôle** : le [centre de contrôle](#le-centre-de-contrôle) ;
  - **Vue d’ensemble** : chiffres clés, répartition et courbes par site, top écrans et événements, acquisition, localisation, technologie, préférences ;
  - **Explorer** : explorateur d’événements, propriétés libres, regroupement multi-champs, flux brut détaillé ;
  - **Sites** : création, origines autorisées, clés, snippets d’intégration, état de la collecte.

## Le centre de contrôle

**Le scan géographique.** Un globe en points où s’allument les villes des visiteurs de la période. À gauche, les cinq premiers pays (visiteurs, part, nombre de villes) ; à droite, chaque site avec ses visiteurs et l’heure du dernier événement reçu. Les étiquettes sont reliées au globe ; un clic ouvre une fenêtre HUD avec le détail (villes, répartition par site). En bas, le flux en direct : les derniers événements reçus, relus toutes les 15 s.

**« En bref »**, une pastille par sujet, avec son état :

| Pastille           | Ce qu’elle dit                                                                       | État                                                                                            |
| ------------------ | ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| **Trafic**         | visiteurs de la période, variation par rapport à la période précédente de même durée | en hausse dès +10 %, stable jusqu’à −10 %, en baisse jusqu’à −35 %, chute au-delà               |
| **Collecte**       | les sites actifs muets                                                               | orange si un site n’a rien envoyé depuis 48 h, rouge après 7 jours ou s’il n’a jamais rien reçu |
| **Origine**        | premier et deuxième pays, en part des visiteurs                                      | nombre de pays localisés                                                                        |
| **Engagement**     | part des visites à 2 pages ou plus, pages par visite                                 | bien dès 40 %, correct dès 25 %, faible en dessous                                              |
| **Clics sortants** | clics vers d’autres sites, part des visites qui en font, destination principale      | variation sur la période précédente ; orange à −30 % ou pire                                    |
| **Acquisition**    | part des visiteurs venus d’ailleurs (référent ou campagne) et première source        | bien dès 30 %, correct dès 10 %                                                                 |

Sur ordinateur, survoler une pastille allume la zone correspondante du scan (pays, site muet) et un clic l’ouvre ; les autres pastilles s’ouvrent sur place.

**Les indices**, de 0 à 100 ; un clic sur un cadran affiche la carte qui détaille le calcul avec les chiffres de la période :

- **Tendance** : 50 + 50 × (visiteurs − visiteurs avant) ÷ visiteurs avant, borné à 0–100. 50 = autant que la période précédente, 100 = le double ou plus, 0 = plus personne.
- **Lecture** : part des visites qui ne rebondissent pas, c’est-à-dire avec au moins 2 pages vues dans la même session (30 min d’inactivité). Les envois serveur ne comptent pas.
- **Action** : part des visites qui déclenchent au moins un événement (clic sortant, `track`, `data-ay-event`).

Dessous, quatre tuiles de tendance (visiteurs, pages vues, événements, clics sortants) avec leur variation et leur mini-courbe.

## En images

<table>
<tr>
<td width="50%" valign="top"><img src=".github/assets/hud-pays.png" alt="Fenêtre HUD ouverte sur la France : visiteurs, part, villes et répartition par site" /><br/><sub>Clic sur un pays du scan : visiteurs, part, villes principales et répartition par site.</sub></td>
<td width="50%" valign="top"><img src=".github/assets/indice.png" alt="En bref et carte de l’indice de lecture" /><br/><sub>« En bref » et la carte d’un indice, qui explique son calcul.</sub></td>
</tr>
<tr>
<td valign="top"><img src=".github/assets/apercu.png" alt="Vue d’ensemble : chiffres clés, répartition par site, courbes par site et tous sites" /><br/><sub><b>Vue d’ensemble</b> : chiffres clés, part de chaque site, une courbe par site.</sub></td>
<td valign="top"><img src=".github/assets/explorer.png" alt="Explorer : clics sortants, valeurs de la propriété host, répartition par site" /><br/><sub><b>Explorer</b> : un événement, ses propriétés libres et sa répartition par site.</sub></td>
</tr>
<tr>
<td valign="top"><img src=".github/assets/sites.png" alt="Sites autorisés : clés publiques, origines, dernier événement reçu" /><br/><sub><b>Sites</b> : clé publique, origines autorisées, état de la collecte, snippets d’intégration.</sub></td>
<td valign="top"><img src=".github/assets/controle-clair.png" alt="Centre de contrôle en thème clair" /><br/><sub>Le centre de contrôle en <b>thème clair</b>.</sub></td>
</tr>
</table>

<p align="center"><img src=".github/assets/mobile-controle.png" alt="Centre de contrôle sur téléphone" width="300" /></p>

Sur téléphone, la navigation passe en bas de l’écran. Les captures sont faites sur des sites et des visites inventés.

## Architecture

Les deux images Docker partagent un dossier `data/` qui contient une base SQLite. Elles sont publiées par
[Pangolin](https://github.com/fosrl/pangolin) : aucun port n’est ouvert sur l’hôte.

```
 sites autorisés ──HTTPS──▶ Pangolin (ressource publique) ──▶ aynalytics-collector:8080 ─┐
                                                                                         ├─▶ ./data/aynalytics.db
 toi ──HTTPS──▶ Pangolin (ressource protégée SSO) ──▶ aynalytics-dashboard:8081 ─────────┘
```

Le logo est servi sans authentification sur `/logo.svg` par le dashboard et par le collector (pour un tableau de bord comme Glance).

## Déploiement sur le VPS

```bash
git clone <repo> aynalytics && cd aynalytics
cp .env.example .env            # BASIC_AUTH_PASSWORD, COLLECTOR_PUBLIC_URL, PROXY_NETWORK
docker compose pull && docker compose up -d
```

`PROXY_NETWORK` est le réseau Docker de Pangolin (`docker network ls`, `pangolin` par défaut). Dans Pangolin, sur le site **local** :

| Ressource | Sous-domaine              | Cible                              | Authentification                                     |
| --------- | ------------------------- | ---------------------------------- | ---------------------------------------------------- |
| Collector | `analytics.mondomaine.fr` | `http://aynalytics-collector:8080` | **désactivée** (les sites doivent pouvoir l’appeler) |
| Dashboard | `stats.mondomaine.fr`     | `http://aynalytics-dashboard:8081` | **activée** (SSO / utilisateurs autorisés)           |

Pour afficher le logo du dashboard ailleurs (Glance…), ajoute dans la ressource Dashboard une règle Pangolin qui laisse passer le chemin `/logo.svg` sans SSO (l’API le sert déjà sans basic auth), ou utilise celui du collector (`https://analytics.mondomaine.fr/logo.svg`).

`TRUST_PROXY` doit couvrir le sous-réseau du réseau Pangolin (`docker network inspect pangolin`). Les valeurs par défaut couvrent `172.16.0.0/12` et `10.0.0.0/8`.

### Variables d’environnement

Toutes sont décrites dans [`.env.example`](.env.example) :

| Variable                                 | Rôle                                                                                                                              |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `DATA_PATH`                              | dossier hôte de la base ; vide = volume Docker nommé `aynalytics_data` (recommandé). Un dossier hôte doit appartenir à l’uid 1000 |
| `TAG`, `LOG_LEVEL`                       | version des images, niveau de log                                                                                                 |
| `PROXY_NETWORK`                          | réseau Docker de Pangolin                                                                                                         |
| `TRUST_PROXY`                            | proxies de confiance pour lire `X-Forwarded-For` (jamais `true`)                                                                  |
| `RATE_LIMIT_PER_MINUTE`                  | limite d’envois par IP sur le collector (240 par défaut)                                                                          |
| `RETENTION_DAYS`                         | conservation des événements en jours, 0 = illimitée                                                                               |
| `GEOIP`                                  | géolocalisation DB-IP Lite : `city` (~120 Mo de RAM), `country` (~10 Mo) ou `off`                                                 |
| `BASIC_AUTH_USER`, `BASIC_AUTH_PASSWORD` | basic auth du dashboard (mot de passe de 12 caractères minimum)                                                                   |
| `COLLECTOR_PUBLIC_URL`                   | URL publique du collector, pour les snippets d’intégration                                                                        |
| `READ_TOKEN`                             | jeton en lecture seule (`Authorization: Bearer`) : `GET` sur `/api/stats/*` et `/api/sites` seulement ; vide = désactivé          |

La base DB-IP est téléchargée au démarrage dans le volume puis vérifiée chaque jour ; sans réseau, la collecte continue sans localisation. L’attribution « IP Geolocation by DB-IP » est affichée dans la barre latérale du dashboard.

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

La source de chaque événement (`utm_source`, sinon le domaine référent, sinon `direct`) est déduite automatiquement et conservée pendant toute la session. Les clics vers un autre site (`mailto:` et `tel:` compris) deviennent des événements `outbound_click` avec `url`, `host`, `text` et `section`.

## Vie privée et sécurité

- Aucune IP ni user-agent brut n’est stocké : un visiteur est un hash journalier (sel tournant, site, IP, UA), ou l’identifiant anonyme du SDK avec `persistence: 'local'` (qui peut demander un consentement).
- Collector : site actif et origine autorisée, ou clé secrète en `Bearer` ; payload borné (64 Ko, propriétés limitées en nombre, taille et profondeur), rate limit par IP, filtre des robots.
- Dashboard : aucun port publié, accessible seulement par Pangolin (SSO), basic auth en plus, anti-CSRF et CSP stricte. Seuls `/logo.svg` et `/api/health` sont publics.
- Conteneurs non root, système de fichiers en lecture seule, `cap_drop: ALL`, `no-new-privileges`.

## Développement

```bash
npm install
npm test            # vitest (core, SDK, collector, API) ; sous Node 26 : NODE_OPTIONS=--no-experimental-webstorage npm test
npm run lint && npm run format:check && npm run typecheck && npm run build
npm run dev:collector
BASIC_AUTH_USER=admin BASIC_AUTH_PASSWORD=motdepasse-local npm run dev:api
npm run dev:web     # http://localhost:5180
```

La CI (`.github/workflows/ci.yml`) lance lint, format, typecheck, tests et build, puis publie les images `ghcr.io/aymericlefeyer/aynalytics-collector` et `ghcr.io/aymericlefeyer/aynalytics-dashboard` à chaque push sur `main`.

Voir [`CLAUDE.md`](CLAUDE.md) pour l’architecture détaillée, les endpoints de l’API et les points d’attention.
