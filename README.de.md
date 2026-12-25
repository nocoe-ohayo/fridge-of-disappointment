# Fridge of Disappointment

[English](README.md) | [简体中文](README.zh-CN.md) | [日本語](README.ja.md) | [Español](README.es.md) | [Português](README.pt.md) | [Français](README.fr.md) | Deutsch | [Русский](README.ru.md) | [العربية](README.ar.md) | [한국어](README.ko.md) | [हिन्दी](README.hi.md)

> 🎄 **Frohe Weihnachten und ein gutes neues Jahr!**
>
> Möge euer Kühlschrank voll, euer Zuhause warm und eure Feiertage frei von Enttäuschungen sein. Danke, dass ihr Teil dieses kleinen Projekts seid. Euch und euren Liebsten wünschen wir Gesundheit, viel Freude und ein wunderbares Jahr 2027!

Fridge of Disappointment ist eine plattformübergreifende Rezeptempfehlungs-App, die nach der Nichtübereinstimmung von Zutaten sortiert. Sie vergleicht die vorhandenen Zutaten mit den Anforderungen jedes Rezepts und bevorzugt Rezepte mit dem höchsten Anteil fehlender Zutaten.

Der Katalog umfasst 3.332 Rezepte, 21.239 Zubereitungsschritte mit Quellenangabe und 6.086 normalisierte Zutaten-IDs. 130 Herkunftsländer oder -regionen sind bekannt; nicht angegebene Herkunft wird entsprechend gekennzeichnet. 120 Sprach- und Anzeigeoptionen, Rezeptanzeige, Rangfolge und Speicherung funktionieren lokal. Nur externe Links und Videosuchen benötigen Internet.

## Unterstützte Plattformen

- **Windows x64**: Electron-Desktopanwendung.
- **Android 6.0 oder neuer**: Android-Anwendung als signierte APK.
- iOS 17 oder neuer: native SwiftUI-Anwendung; natives Liquid Glass ab iOS 26. [Build-Anleitung](ios/README.md).

Alle drei Versionen verwenden denselben Katalog, dieselben Sortierregeln und dasselbe Oberflächenvokabular.

## Downloads

Quellcodeversion: v1.3.0. Installationspakete und Prüfsummen finden sich unter GitHub Releases.

[Neueste veröffentlichte Version](https://github.com/nocoe-ohayo/fridge-of-disappointment/releases/latest)

| Plattform | Verteilung |
| --- | --- |
| Windows x64 | Portables ZIP; entpacken und Fridge of Disappointment.exe ausführen. |
| Android 6.0+ | Signierte APK. |
| iOS 17+ | Natives Xcode-Projekt, Simulator-ZIP und unsignierte IPA zur eigenen Signierung. Keine Verteilung über App Store oder TestFlight. |
| Prüfung | SHA-256-Prüfsummen in release.json. |

Die Windows-Anwendung ist nicht Authenticode-signiert. Android verwendet ein gleichbleibendes Signaturzertifikat und steigende Versionscodes. Windows und Android werden manuell über GitHub Releases aktualisiert; iOS erfordert die Signierung durch ein autorisiertes Apple-Entwicklerteam.

## Empfehlungsmodell

```text
compatibility(P, R)   = |P ∩ R| / |R|
incompatibility(P, R) = 1 - compatibility(P, R)
```

P ist die Menge der vorhandenen Zutaten-IDs und R die für ein Rezept erforderliche Menge. Der Standardmodus maximiert die Nichtübereinstimmung, der Normalmodus die Übereinstimmung. Bei Gleichstand wird nach absteigender Anzahl fehlender Zutaten und anschließend nach aufsteigender Rezept-ID sortiert. Der Vergleich erfolgt mit ganzzahligen Kreuzprodukten; gerundet wird nur bei der Anzeige. Mengen, Ersatzprodukte, Nährwerte und Allergien werden nicht bewertet.

## Implementierung

- Zutatensuche, Aliasnamen, lokaler Vorrat und Rezeptfilter.
- Mengen und Zubereitungsschritte mit Quellenangaben; maschinelle Übersetzungen werden gekennzeichnet.
- Vom Nutzer gestartete Videosuchen bei YouTube, TikTok, Douyin, Bilibili und Google; ausgewählte Videolinks.
- Offizielle US-Hinweise zur Küchenhygiene, Gartemperatur und möglichen Allergenen. Eine Prüfung nach Zutatennamen garantiert keine Allergenfreiheit.
- Electron für Windows, Java WebView für Android und SwiftUI für iOS; gleichwertige Sortierung in Swift.
- Glasartige Steuerelemente, helle/dunkle Darstellung und barrierearme Alternativen; kein Konto, Backend oder Telemetrie.

## Sprachen

Beim ersten Start Englisch. Die durchsuchbare Liste hält Englisch oben und vereinfachtes sowie traditionelles Chinesisch unten; übrige Einträge werden beim Start gemischt. Namen und Zubereitungsschritte bleiben in der Regel in der Quellsprache. Experimentelle Modi können Annäherungen verwenden. Siehe [Lokalisierung](docs/GLASS-I18N.md).

## KI-Übersetzungen

> Künftige Versionen können KI-generierte Rezeptübersetzungen ohne menschliche Prüfung enthalten. Diese werden deutlich gekennzeichnet und können Fehler enthalten. Mengen, Einheiten, Temperaturen, Garzeiten und Allergeninformationen müssen mit dem Original abgeglichen werden; ungeklärte oder sicherheitskritische Inhalte werden nicht veröffentlicht. Version v1.4.1 behält die bisherige Verteilung ausschließlich geprüfter Übersetzungen bei. Menschliche Korrekturen sind willkommen.

## Übersetzungen beitragen

Beiträge zu den Übersetzungen sind sehr willkommen! Besonders Muttersprachlerinnen und Muttersprachler können die Oberfläche, Gerichte, Zutaten, Mengenangaben und Zubereitungsschritte überprüfen. Erstellt ein [Issue](https://github.com/nocoe-ohayo/fridge-of-disappointment/issues/new/choose) oder einen Pull Request mit Sprache, Originaltext und Übersetzungsvorschlag. Mengen, Temperaturen, Garzeiten und Allergeninformationen müssen korrekt erhalten bleiben.

## Entwicklung

Node.js 20+ und Python 3 für die Entwicklungsvorschau. Für iOS ist ein Mac mit Xcode 26+ erforderlich. Siehe [Build und Signierung](docs/RELEASING.md) sowie [QA-Bericht](docs/QA.md). Benchmarks verwenden synthetische Vorräte.

```sh
npm run prepare-data
npm test
npm run benchmark
npm start
```

## Lizenz

Code: MIT. Daten: CC BY-SA 4.0 aus UniTools World Recipes, dem englischen Wikibooks Cookbook und dem polnischen Wikibooks-Teil von Open recipe corpus. Siehe [Quellen und Reproduktion](DATA-LICENSE.md).
