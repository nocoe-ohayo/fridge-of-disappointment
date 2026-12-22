# Sliding glass controls and localization

Reference-driven change: the user identified the ranking selector and bottom navigation as needing a movable optical capsule, rather than a static grey block. Both controls now move a CSS glass surface continuously with pointer drag or click and support keyboard arrows. The edge highlights, translucent backdrop and SVG vector displacement map are actual CSS/SVG effects. The distortion layer is transient, non-interactive, and progressive enhancement: browsers without SVG backdrop filters retain a translucent moving capsule. Reduced motion and reduced transparency disable the transient effect. No proprietary Apple rendering engine, Apple brand asset, screenshot, bitmap or new UI route is used.

The offline interface ships 20 standard and constructed language options: English, Simplified and Traditional Chinese, Japanese, Korean, Spanish, French, German, Portuguese, Russian, Arabic, Hindi, Indonesian, Italian, Turkish, Vietnamese and Thai, Esperanto, Lojban and Cantonese. There are 72 keys per locale, including category labels, status text, filter labels, error messages, live counts and accessible button names. The first launch defaults to English, regardless of system locale. The user can select System default or another language in the existing About dialog, where the chosen language persists locally. Arabic uses RTL direction. Country labels use Intl.DisplayNames where supported. Recipe and ingredient names preserve the source catalog rather than inventing translations or changing ingredient IDs. Search uses the source data, so non-English ingredient names are not universally searchable. No network translation service or additional permission is used.

Tests: the dictionary unit test checks key completeness and interpolation tokens; renderer checks actual drag selection, all 38 language options, Arabic RTL direction, local language persistence and viewport overflow. Physical optics, system accessibility and Android WebView compatibility must still be inspected on device.

An optional eighteenth locale, **Ciallo语（∠・ω< ）⌒★** (`zh-Hans-x-ciallo`), is an anime-style Simplified Chinese easter egg. It is only selected deliberately through the language picker, includes the same 72 functional strings and does not alter recipe scoring or source data.


A second novelty locale, **嘉豪语** (`zh-Hans-x-jiahao`), is a deliberately theatrical, self-deprecating variation of the interface. All eighteen optional variants are listed immediately before Simplified and Traditional Chinese at the bottom of the About language picker. English remains the first-run default; no novelty locale is selected automatically.


Two more opt-in variations: **tlhIngan Hol (Klingon)** is an experimental original localization, drawing on [KLI vocabulary](https://www.kli.org/about-klingon/new-klingon-words/all/) (for instance, recipe and ingredient terminology). It has not been reviewed by a fluent Klingon speaker. **Upside-down English** algorithmically maps and reverses English text using Unicode glyphs; placeholder names and numeric runs are preserved, and canonical source recipe and ingredient names are not transformed. All locales share one language list, without separate sections.

The picker always shows locale autonyms, including the inverted title itself. System default is the only localized non-language list entry.


**文言** (`lzh-x-classic`) uses original classical-style Chinese phrasing. The UI remains navigable, with ordinary source recipe/ingredient names and contemporary country labels unchanged. The option is immediately above Simplified and Traditional Chinese.


**Esperanto** (`eo`) and **la lojban** (`jbo`) appear in the ordinary language sequence, before the eighteen optional variants. Lojban terms follow [jbovlaste](https://jbovlaste.lojban.org/) and the [reference grammar](https://lojban.org/publications/cll/cll_v1.1_xhtml-section-chunks/chapter-about.html); the original translation is experimental and has not been reviewed by a fluent speaker. Esperanto is also not professionally reviewed. Both contain the full functional dictionary rather than copied game translations.


**粵語** (`yue`) is an original colloquial Cantonese interface, not a mechanical conversion from Mandarin. It appears immediately before Simplified and Traditional Chinese, retaining the three Chinese language options at the end. System language selection also recognizes `yue-*`.


**LOLCAT** (`en-x-lolcat`) is the meme-English cat voice (intentionally misspelled vocabulary and grammar). These are original UI strings, not copied Minecraft language assets. It appears before the three Chinese options in the same list.


**Pirate Speak (Th’ Seven Seas)** (`en-x-pirate`) is an original nautical-styled English interface, carrying through all functional messages without changing recipe logic or ingredient data.


**Shakespearean English** (`en-x-bard`) uses original Early Modern English-inspired phrasing (not copied literary passages). It retains the same functional interface and appears in the same language picker.


**Ænglisc** (`ang-x-lab`) and **Anglish** (`en-x-anglish`) are distinct: an experimental Old English-inspired rendering (see [Bosworth–Toller](https://bosworthtoller.com/55312) for food vocabulary) and a puristic modern English interface, respectively. **SUPER AMERICA** and **超级中国** are optional fictional cultural parodies with original non-derogatory phrasing. Each requires an explicit bilingual disclaimer confirmation before language changes; Cancel retains the prior choice. They are not selected automatically. None of these translations has been professionally or academically reviewed.


**李白语** (`zh-Hans-x-libai`) is a poetic Chinese interface with original imagery and verse-inspired phrasing. It is distinct from the concise Literary Chinese option; no poems are presented as authentic works of Li Bai.


**Standard Galactic Alphabet** (`en-x-sga`, written in approximated glyphs in the picker) is a reversible-style letter-by-letter substitution of the English UI with Unicode lookalikes. Its alphabet is not encoded as a Unicode script and some glyphs are approximations. Original Minecraft/Commander Keen font assets are not distributed; placeholder tokens, numbers, and real catalog data are unchanged. No affiliation is implied.


**😀🗣️**, **Morse**, **吙煋攵** and **废话语（就是废话）** are original novelty interface options. Emoji is translated text, not a replacement for functional SVG icons; Morse uses standard text-only code with no sound, and Martian text mechanically stylizes Mandarin characters. These modes retain placeholder values and canonical catalog names. Symbolic modes provide English accessible names for primary navigation and controls. The tautological language intentionally describes obvious meanings redundantly without changing actions.
