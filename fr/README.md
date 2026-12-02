# Party Maker — éditeur d’infobox de parti politique

Un éditeur d’**infobox de partis politiques** dans le style classique de Wikipédia, avec aperçu en direct et export en **PNG haute résolution**, wikicode, HTML, JSON et lien de partage. Petit frère de [wikiboxmileditor](https://github.com/RegulusAnon/wikiboxmileditor) (conflits militaires), inspiré de [PartyBox](https://theameliamay.github.io/PartyBox/), avec beaucoup plus de champs et d’options.

**Site :** https://regulusanon.github.io/PartyMaker/fr/

**Langues :** [Português](../README.md) · [English](../en/README.md) · [Español](../es/README.md) · Français · [Русский](../ru/README.md)

**Powered by Patheon Team**

---

## Utilisation

1. Ouvrez le site (ou `fr/index.html` directement depuis le disque : ni serveur ni installation nécessaires).
2. Choisissez un exemple dans **Exemples…** ou partez de zéro avec **Effacer**.
3. Modifiez les champs à gauche ; l’infobox à droite se met à jour à chaque frappe.
4. Cliquez sur une ligne de l’infobox pour aller directement au champ correspondant.
5. Cliquez sur **Exporter PNG** et choisissez la résolution (2×, 3× ou 4×) et la marge.

Le projet est enregistré automatiquement dans le navigateur (`localStorage`). Pour le transférer sur un autre ordinateur, utilisez **Enregistrer JSON** / **Ouvrir** ou **Lien**.

### Mise en forme dans les champs

| Vous tapez | Résultat dans l’infobox |
|---|---|
| `[[Social-démocratie]]` | lien bleu |
| `[[Parti X\|PX]]` | lien bleu avec le texte « PX » |
| `'''gras'''` / `''italique''` | **gras** / *italique* |
| `<br />` ou Entrée (dans les zones de texte) | saut de ligne |

## Fonctionnalités

- **Aperçu en direct** sur une page d’article (avec un paragraphe d’introduction généré automatiquement) ou en mode **Infobox seule** ; zoom à 150 %.
- **Rendu fidèle à Wikipédia :** bordures `#a2a9b1`, fond `#f8f9fa`, texte `#202122`, liens `#3366cc`, `border-spacing` de 3 px, largeur en `em`, police sans-serif (`-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Lato, Helvetica, Arial, sans-serif`), tailles Vector 2022 (14,08 px) ou Vector classique (12,32 px). Sans couleur de parti, l’en-tête reste transparent, comme un `colorcode` vide sur Wikipédia.
- **En-tête à la couleur du parti** en trois styles (rempli, bande, neutre), avec contraste du texte automatique ou manuel.
- **Informations de base :** nom, nom d’origine, sigle, pays, slogan, hymne, fondation, dissolution, site web.
- **Images :** logo, drapeau du parti et symbole électoral, par envoi local (avec miniature) ou URL, avec largeur réglable, pleine largeur et légende.
- **Couleurs officielles et de facto illimitées** (sélecteur + hex + nom) ; la première couleur officielle remplit l’en-tête.
- **Listes dynamiques** (ajouter, retirer, glisser ou déplacer avec les flèches) : fonctions et dirigeants, filiation (scission, fusion, prédécesseur, successeur), idéologies, affiliations, organisations associées, chambres, champs personnalisés (ligne, en-tête ou texte large).
- **Positionnement politique** en texte, avec **spectre visuel** facultatif et champs **social/économique** séparés. Également facultative : une **boussole politique** à deux axes (économique gauche/droite × social libertaire/autoritaire, de −10 à +10) avec quadrants colorés. Faites glisser le point ou utilisez les curseurs. Elle apparaît dans l’infobox, dans le PNG et, en commentaire, dans le wikicode.
- **Organisation :** siège, journal, think tank, adhérents + année, religion.
- **Représentation :** chambres avec une barre de composition « sièges / total » (couleur de la barre réglable).
- **Résultats électoraux :** tableau modifiable (lignes et colonnes libres) dans l’infobox.
- **Ordre des sections** par glisser-déposer, avec la possibilité de masquer chaque section ou de lui donner un en-tête coloré.
- **Notes (facultatif) :** une note par ligne, numérotées en bas de l’infobox et exportées comme `footnotes` dans le wikicode.
- **Branche paramilitaire / branche armée** parmi les suggestions d’organisations, pour des partis réels ou hypothétiques.
- **Afficher/masquer les champs vides.**
- **Annuler/rétablir** (Ctrl+Z / Ctrl+Y) et **Effacer**.
- **Exports :**
  - **PNG** en 2×/3×/4×, infobox seule, fond blanc, marge facultative ; téléchargement ou copie dans le presse-papiers.
  - **HTML** autonome avec CSS intégré.
  - **Wikicode** pour `{{Infobox political party}}` (+ tableau `wikitable` des résultats).
  - **JSON** du projet (images incluses) pour enregistrer/ouvrir.
  - **Lien de partage :** le projet est compressé dans le lien lui-même (`#p=…`), sans serveur.
- **Exemples fictifs :** Parti de l’Aube démocratique, Union libérale-conservatrice, Alliance verte fédérale.
- **Exemples réels**, à partir des infobox de la Wikipédia en anglais (décembre 2026) : Parti communiste de l’Union soviétique, Parti national fasciste, Parti d’action populaire (Singapour), Parti libéral-démocrate (Japon) et MPLA (Angola). Ils utilisent toutes les fonctionnalités : couleurs, sièges, résultats électoraux, organisations associées, spectre, boussole et notes. Les positions sur la boussole sont des estimations éditoriales, pas des données de Wikipédia.
- **Cinq langues :** portugais, anglais, espagnol, français et russe, chacune avec sa page (`/`, `/en/`, `/es/`, `/fr/`, `/ru/`) et son README. Le sélecteur de langue change de page sans perdre le projet, et les libellés de l’infobox peuvent être dans une autre langue que l’interface.
- **Thème clair/sombre**, mise en page adaptative (onglets Éditeur/Aperçu sur mobile), navigation au clavier, libellés accessibles et focus visible.
- **Fonctionne hors ligne** : aucun CDN ; `html2canvas` se trouve dans `vendor/`.

## Comment le PNG est généré

L’infobox est dessinée hors écran avec le même CSS que l’aperçu, puis rastérisée par [html2canvas](https://html2canvas.hertzen.com/) (copie locale dans `vendor/`). Les logos SVG sont d’abord convertis en bitmap à la résolution choisie pour éviter toute déformation. Si html2canvas échoue, un moteur de secours par SVG `foreignObject` prend le relais.

Les images chargées par **URL** n’apparaissent dans le PNG que si le site source autorise CORS ; sinon l’éditeur vous prévient. Pour être sûr, téléchargez l’image et utilisez **Envoyer un fichier**.

## Structure

```text
index.html                 page en portugais (source unique du HTML)
en/ es/ fr/ ru/            page et README de chaque langue (index.html généré)
tools/gen-langs.py         génère en/ es/ fr/ ru/index.html à partir de index.html
style.css                  styles de l’interface
script.js                  état, éditeur, infobox (CSS dans BOX_CSS), exports, traductions (I18N)
vendor/html2canvas.min.js  html2canvas 1.4.1 (MIT)
```

Le CSS de l’infobox se trouve dans `script.js` (constante `BOX_CSS`) afin que l’aperçu, le PNG et le HTML exporté utilisent exactement les mêmes règles.

Les pages de langue utilisent les mêmes `style.css`, `script.js` et `vendor/` que la racine. Après avoir modifié `index.html`, lancez `python3 tools/gen-langs.py` pour les mettre à jour .

## Crédits

- Développement : **Patheon Team**.
- Inspiration : [PartyBox](https://theameliamay.github.io/PartyBox/) et [wikiboxmileditor](https://github.com/RegulusAnon/wikiboxmileditor).
- [html2canvas](https://github.com/niklasvh/html2canvas) © Niklas von Hertzen, licence MIT (`vendor/html2canvas.LICENSE`).
- Style visuel inspiré des infobox de Wikipédia. Projet indépendant, sans lien avec Wikipédia ni avec la Wikimedia Foundation ; aucun de leurs logos n’est utilisé. Les exemples sont fictifs.

Licence MIT — voir `LICENSE`.

---

**Powered by Patheon Team**
