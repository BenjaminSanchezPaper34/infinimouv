# Campagne « Offrez la salle pour Noël » (décembre 2026)

Mailing commercial Infini Mouv géré par Paper34, envoyé par le compte Resend dédié Infini Mouv
(validé par Benjamin le 01/12/2026). Rien ne part sans son « go » après aperçu sur son iPhone.

## Fichiers
- `email.html` : modèle du broadcast (tables + styles en ligne, couleurs des tokens du site).
- Images : `web/public/mailing/noel-2026/` (`logo.png`, `salle.jpg` 1040×694 photo fixe de la salle depuis le 02/12 ; ancien `salle.gif` 600×400, 1 Mo, 3 s tirées de
  `web/public/video/horizontal.mp4` à 5 s). Servies sur `https://infini-mouv.fr/mailing/noel-2026/`
  une fois la branche fusionnée sur main : **à déployer avant tout envoi test**, sinon images cassées.

## Réglages du broadcast
- Expéditeur : `Infini Mouv <offres@infini-mouv.fr>` · Répondre à : `agde@infini-mouv.fr`
- Liste : « Adhérents actifs » (export Deciplus, venus depuis moins de 60 jours)
- Objet : **Un cadeau santé pour Noël : offrez la salle**
- Pré-en-tête (déjà dans le HTML) : Un cadeau santé : des mois d'accès à la salle dès 27,90 € par mois, à offrir en ligne ou à l'accueil.
- Prénom : `{{{FIRST_NAME|à vous}}}` (« Bonjour à vous, » si le prénom manque)
- Désinscription : `{{{RESEND_UNSUBSCRIBE_URL}}}` + en-tête List-Unsubscribe automatique
- Lien suivi : `utm_source=mailing&utm_medium=email&utm_campaign=bons-cadeaux-noel-2026`
- Vente en ligne (02/12) : chaque carte du mail a son bouton « Offrir » qui mène droit au lien de paiement
  Stripe du bon (mêmes liens que /offrir-la-salle, UTM ajoutées) ; le grand bouton mène toujours à la page.
  Les clics par bouton se lisent dans Resend, les ventes dans Stripe.

## Calendrier
- mardi 8/12 : envoi principal (après aperçu iPhone + « go »).
- mercredi 16/12 : relance aux non-ouvreurs, même modèle, avec :
  - Objet : **Noël approche : offrez la salle en ligne**
  - Paragraphe d'accroche remplacé par : « Il reste quelques jours avant Noël, et le bon s'achète en ligne
    sans vous déplacer. Nos bons cadeaux donnent 1, 3, 6 ou 12 mois d'accès à Infini Mouv, frais d'inscription
    compris : la personne n'a plus qu'à pousser la porte. »
  - Rappel utile : la carte se retire à l'accueil ; le samedi 19/12 est le dernier samedi d'ouverture de l'accueil avant Noël (9h30 à 12h).

## Mesure (bilan fin décembre)
Ouvertures et clics Resend (référence Deciplus de Cyril : environ 30 % d'ouverture ; les
ouvertures Apple Mail sont gonflées par la protection de la vie privée, les clics sont plus fiables),
visites de /offrir-la-salle avec ces UTM (Vercel Analytics), ventes en ligne dans Stripe, bons vendus à l'accueil déclarés par Cyril.

## Visuel bon cadeau (01/12/2026)
- `web/public/mailing/noel-2026/bon-cadeau.jpg` (1200×800, 306 Ko), en tête du mail ; le GIF passe sous le bouton.
- Fond : photo d'ambiance générée sans texte (Higgsfield, Nano Banana 2, 1,5 crédit, `source/fond-a.png`).
- Carte : composée en HTML (`source/visuel.html`) avec le vrai logo (`IMAGES/logo-infinimouv_2x.png`), la vague
  (`IMAGES/symbole-infinimouv-crop-u355_2x.png`) et Gotham Ultra/Bold/Medium Italic (`fonts/`) : copier ces fichiers
  à côté du HTML puis capture Chrome headless 1264×848.
- Mail test envoyé le 01/12 à contact@paper34.fr depuis offres@infini-mouv.fr (images en pièces jointes intégrées,
  le site n'étant pas encore déployé) : délivré.

## Envoi (03/12/2026)
- Broadcast Resend « Bons cadeaux Noël 2026 - adhérents 60 jours » envoyé le 03/12 à **607 contacts** (segment « Adhérents actifs »).
- Cible : export Deciplus du 03/12, fréquentation depuis le 04/10 (60 jours), e-mail renseigné, « Autorise mailing » = Oui :
  615 fiches, 8 doublons d'e-mail retirés. Choix de Benjamin : ne pas écrire aux abonnés dormants (risque de résiliation).
- L'export complet de Deciplus contient des IBAN : ne garder que e-mail + prénom, supprimer l'export après import.
- HTML chargé dans l'éditeur de code du broadcast (pas de copier-coller : le presse-papiers peut changer en route).

## Premier bilan et leçons (03/12/2026, soir)
- Resend à 18h45 : 585 remis (96,4 %), 14 rejetés (2,3 %), 174 ouverts (28,7 %), 4 personnes ont cliqué (0,7 %),
  0 désinscription, 0 signalement. Ouvertures approximatives (Apple les gonfle, les messageries sans images les cachent) ;
  les clics sont fiables mais l'offre est lisible dans le mail : beaucoup décident sans cliquer. Juger sur les ventes
  (Stripe + accueil), pas sur les clics.
- `reservation@deciplus.info` figure dans la liste (fiche Deciplus avec l'adresse du logiciel) et a cliqué 5 fois :
  à retirer des prochains imports. Les 14 adresses rejetées sont à retirer aussi (onglet Bounced).
- Cyril (Outlook) l'a reçu dans les indésirables. Domaine en règle (SPF et DKIM sur `send`, DMARC présent) ;
  causes probables : Outlook sévère, premier envoi de l'adresse, contenu commercial.
- Version texte : Resend en génère une automatiquement mais brute (liens nus, pré-en-tête en tête). Pour les prochains
  envois, coller `email.txt` (version texte propre) dans l'onglet Plain Text du broadcast.
- DMARC : rapport ajouté le 03/12 (`v=DMARC1; p=none; rua=mailto:offres@infini-mouv.fr`, DNS Hostinger). Les rapports
  arrivent dans la boîte offres@ ; ils servent à voir qui refuse nos mails. Passer à `p=quarantine` plus tard, une fois
  les rapports propres.
- Insights Resend : « liens au nom du domaine d'envoi » corrigé le 03/12 : les boutons « Offrir » pointent vers
  infini-mouv.fr/offrir/1-mois, /3-mois, /6-mois, /12-mois (redirections 307 vers Stripe dans `web/next.config.ts`,
  utm conservées ; si un lien Stripe change, le modifier là). « Utiliser un sous-domaine »
  d'envoi à envisager pour isoler la réputation des mails commerciaux.
- Rythme : un mail tous les deux mois environ, petits volumes, toujours depuis offres@ : construit la réputation.
  Un gros envoi isolé par an repart de zéro. À chaque envoi, ajouter une section « bilan et leçons » ici.
- Segments à connaître pour les prochaines campagnes (info session Site, 03/12) : les inscrits du bandeau newsletter du site
  vont dans « Newsletter » et « Inscrits du site », avec les propriétés `inscription_site_page` et `inscription_site_date` :
  ne pas les écraser lors d'un import CSV.
- Point du 08/12 : Resend 585 remis, 23 rejetés (3,8 %), 244 ouverts (40,2 %), 4 cliqueurs, 0 désinscription,
  0 signalement. Stripe : aucune vente en ligne (seul le test à 1 € du 02/12, remboursé). Ventes à l'accueil à demander
  à Cyril. Relance reportée par Benjamin (« plus tard »).
- Point du 12/12 : Resend 585 remis, 249 ouverts (41 %), toujours 4 cliqueurs, 0 désinscription, 0 signalement.
  Stripe : toujours aucune vente en ligne. Vercel Analytics ne renvoie aucune visite pour la période (à vérifier :
  suivi activé sur le projet ?) ; les UTM demandent l'option payante Web Analytics Plus.

## Relance (préparée le 12/12/2026)
- `relance.html` + `relance.txt` : mail court centré sur le délai (dates à retenir : samedi 19/12 dernier samedi
  pour retirer la carte ; jusqu'au 24/12 achat en ligne, reçu sous le sapin, carte retirée après les fêtes, bon
  valable 12 mois selon les CGV), visuel bon cadeau en tête, un seul bon mis en avant : le 1 mois à 64,80 € (le plus abordable, choix de Benjamin), les autres en liens. Phrase sur les horaires de semaine retirée (horaires des fêtes non confirmés).
- Objet : « Noël approche : le bon s'achète en 2 minutes ». Pré-en-tête : « Dernier samedi pour retirer la carte :
  le 19 décembre. Et même le 24, le reçu suffit sous le sapin. »
- UTM : même campagne + `utm_content=relance`. Test : `FICHIER=relance.html SUJET="…" TEST_TO=… python3 mailing/envoi-test.py`.
- Liste : à arrêter avec Benjamin (non-ouvreurs seuls, ou tous les destinataires du 03/12) ; retirer les 23 rejetés
  et reservation@deciplus.info. Horaires de l'accueil du 21 au 24/12 à confirmer avec Cyril.

## Relance envoyée le 12/12/2026 (samedi)

- Broadcast Resend 62c04adc-3c1d-4bc6-a4ee-08360aef6f27, segment « Adhérents actifs », 606 destinataires (adresse de réservation Deciplus retirée du segment).
- Objet « Noël approche : le bon s'achète en 2 minutes », visuel du bon en tête, bon 1 mois mis en avant.
- Présentation des prix validée par Benjamin : prix mensuel en grand, puis « + 24,90 € d'inscription et badge personnel » (1 mois) ou « + Pack Starter 44,90 € : inscription, badge personnel et séance de coaching de départ » (3, 6, 12 mois), total du bon en petit. Ne plus écrire « badge d'accès 24,90 € » seul (on croirait payer un badge) ni « frais d'inscription ».
- Détail des CGV du club : inscription 14,90 € + badge ou QR 10 € = 24,90 €. Dépôt de garantie de 40 € non mentionné (non confirmé pour les bons).
- Page offrir-la-salle alignée sur ce vocabulaire le même jour.

## Point du 21/12/2026 et dernière minute (programmée le 22/12 à 9h, 605 contacts)

- Relance du 12/12 : 583 remis sur 606, 240 ouverts (39,6 %), 2 personnes ont cliqué (accueil du site et désinscription, aucun bouton d'achat), 1 désinscription, 0 signalement. Ventes Stripe non relevées (session déconnectée).
- `derniere-minute.html` / `.txt` : angle « sans courir les magasins », bon 1 mois en avant, `utm_content=derniere-minute`. Brouillon Resend 6c0f44b3-ab67-4455-bf3b-4379126f16db, segment « Adhérents actifs ».
- Objet « Noël dans 3 jours : le cadeau sans courir les magasins » : exact uniquement pour un envoi le 22/12.
