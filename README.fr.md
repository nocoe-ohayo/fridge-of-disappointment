# Fridge of Disappointment

[English](README.md) | [简体中文](README.zh-CN.md) | [日本語](README.ja.md) | [Español](README.es.md) | [Português](README.pt.md) | Français | [Deutsch](README.de.md) | [Русский](README.ru.md) | [العربية](README.ar.md) | [한국어](README.ko.md) | [हिन्दी](README.hi.md)

> 🎄 **Joyeux Noël et bonne année !**
>
> Que votre frigo soit bien rempli, votre foyer chaleureux et vos fêtes sans déception. Merci de faire partie de ce petit projet. Nous vous souhaitons, à vous et à vos proches, une bonne santé, beaucoup de rires et une merveilleuse année 2027 !

Fridge of Disappointment est une application multiplateforme de recommandation de recettes fondée sur l’incompatibilité des ingrédients. Elle compare le contenu du garde-manger aux ingrédients nécessaires à chaque recette et classe en priorité celles dont la proportion d’ingrédients manquants est la plus élevée.

Le catalogue contient 3 332 recettes, 21 239 étapes de préparation assorties d'une source et 6 086 identifiants d’ingrédients normalisés. 130 pays ou régions d’origine sont identifiés ; les origines inconnues sont signalées. Les 120 options de langue et d’affichage, la consultation, le classement et le stockage fonctionnent localement. Seuls les liens externes et la recherche de vidéos nécessitent Internet.

## Plateformes prises en charge

- **Windows x64 **: application de bureau Electron.
- **Android 6.0 ou ultérieur **: application distribuée au format APK signé.
- iOS 17 ou ultérieur : application SwiftUI native ; Liquid Glass natif à partir d’iOS 26. [Instructions de compilation](ios/README.md).

Les trois versions partagent le catalogue, les règles de classement et le vocabulaire d’interface.

## Téléchargements

Version du code source : v1.3.0. Les fichiers de distribution et leurs sommes de contrôle sont disponibles sur GitHub Releases.

[Dernière version publiée](https://github.com/nocoe-ohayo/fridge-of-disappointment/releases/latest)

| Plateforme | Distribution |
| --- | --- |
| Windows x64 | ZIP portable ; extraire et lancer Fridge of Disappointment.exe. |
| Android 6.0+ | APK signé. |
| iOS 17+ | Projet Xcode natif, ZIP pour simulateur et IPA non signé à signer soi-même. Pas de distribution App Store ou TestFlight. |
| Vérification | Sommes SHA-256 dans release.json. |

La version Windows n’est pas signée Authenticode. Android emploie un certificat stable et des codes de version croissants. Windows et Android se mettent à jour manuellement depuis GitHub Releases ; iOS nécessite la signature d’une équipe de développement Apple autorisée.

## Modèle de recommandation

```text
compatibility(P, R)   = |P ∩ R| / |R|
incompatibility(P, R) = 1 - compatibility(P, R)
```

P désigne l’ensemble des identifiants disponibles et R ceux requis par la recette. Le mode par défaut maximise l’incompatibilité ; le mode normal maximise la compatibilité. Les égalités sont départagées par nombre décroissant d’ingrédients manquants, puis par identifiant de recette croissant. La comparaison utilise des produits en croix entiers, l’arrondi intervenant uniquement à l’affichage. Le modèle n’évalue ni quantités, ni substitutions, ni nutrition, ni allergies.

## Implémentation

- Recherche d’ingrédients, synonymes, inventaire local et filtres.
- Quantités et étapes de préparation attribuées ; traductions automatiques signalées.
- Recherches de vidéos sur YouTube, TikTok, Douyin, Bilibili et Google lancées par l’utilisateur ; quelques liens sélectionnés.
- Conseils officiels américains de manipulation, température et allergènes possibles. Le repérage par nom ne garantit pas l’absence d’allergènes.
- Electron sur Windows, Java WebView sur Android, SwiftUI sur iOS ; classement Swift équivalent.
- Contrôles translucides, thèmes clair et sombre, alternatives accessibles ; aucun compte, serveur ni télémétrie.

## Langues

Anglais au premier lancement. La liste permet la recherche ; anglais en tête, chinois simplifié et traditionnel en fin, autres entrées mélangées au lancement. Les noms et étapes conservent généralement leur langue d’origine. Certains modes expérimentaux utilisent des approximations. Voir les [notes de localisation](docs/GLASS-I18N.md).

## Traductions par IA

> Les prochaines versions pourront inclure des traductions de recettes générées par IA et non relues par une personne. Elles seront clairement signalées et pourront contenir des erreurs. Les quantités, unités, températures, temps de cuisson et informations sur les allergènes doivent être vérifiés dans le texte original ; les contenus présentant des doutes non résolus ou des risques de sécurité seront écartés. La version v1.4.1 conserve sa politique de diffusion des traductions relues. Les corrections humaines sont les bienvenues.

## Contribuer aux traductions

Vos contributions aux traductions sont les bienvenues ! Nous invitons notamment les locuteurs natifs à relire l’interface, les noms de plats et d’ingrédients, les quantités et les instructions de préparation. Ouvrez une [issue](https://github.com/nocoe-ohayo/fridge-of-disappointment/issues/new/choose) ou une pull request avec la langue, le texte original et votre proposition. Respectez les quantités, températures, temps de cuisson et informations sur les allergènes.

## Développement

Node.js 20+ et Python 3 pour l’aperçu de développement. Pour iOS, Mac avec Xcode 26+. Voir [compilation et signature](docs/RELEASING.md) et le [rapport QA](docs/QA.md). Les mesures de performance utilisent des inventaires synthétiques.

```sh
npm run prepare-data
npm test
npm run benchmark
npm start
```

## Licence

Code MIT. Données CC BY-SA 4.0 issues de UniTools World Recipes, Wikibooks Cookbook en anglais et du sous-ensemble d’Open recipe corpus provenant de Wikibooks en polonais. Voir [attribution et reproduction](DATA-LICENSE.md).
