# Sliding glass controls and localization

Reference-driven change: the user identified the ranking selector and bottom navigation as needing a movable optical capsule, rather than a static grey block. Both controls now move a CSS glass surface continuously with pointer drag or click and support keyboard arrows. The edge highlights, translucent backdrop and SVG vector displacement map are actual CSS/SVG effects. The distortion layer is transient, non-interactive, and progressive enhancement: browsers without SVG backdrop filters retain a translucent moving capsule. Reduced motion and reduced transparency disable the transient effect. No proprietary Apple rendering engine, Apple brand asset, screenshot, bitmap or new UI route is used.

The offline interface offers 120 language and display options, with 72 interface strings each. First launch defaults to English. The searchable picker keeps English first, followed by System default, and Simplified/Traditional Chinese at the end. The remaining options are shuffled once at each launch and remain in that order for the session. Country labels use Intl.DisplayNames where supported. Recipe and ingredient names retain source catalog data, with optional localized aliases. No network translation service or additional permission is used.

Tests: the dictionary unit test checks key completeness and interpolation tokens; renderer checks actual drag selection, all 120 language options, Arabic RTL direction, local language persistence and viewport overflow. Physical optics, system accessibility and Android WebView compatibility must still be inspected on device.

An optional locale, **Ciallo语（∠・ω< ）⌒★** (`zh-Hans-x-ciallo`), is an anime-style Simplified Chinese easter egg. It is only selected deliberately through the language picker, includes the same 72 functional strings and does not alter recipe scoring or source data.


A second novelty locale, **嘉豪语** (`zh-Hans-x-jiahao`), is a deliberately theatrical, self-deprecating variation of the interface. All options share the searchable language picker. English remains the first-run default; no novelty locale is selected automatically.


Two more opt-in variations: **tlhIngan Hol (Klingon)** is an experimental original localization, drawing on [KLI vocabulary](https://www.kli.org/about-klingon/new-klingon-words/all/) (for instance, recipe and ingredient terminology). It has not been reviewed by a fluent Klingon speaker. **Upside-down English** algorithmically maps and reverses English text using Unicode glyphs; placeholder names and numeric runs are preserved, and canonical source recipe and ingredient names are not transformed. All locales share one language list, without separate sections.

The picker always shows locale autonyms, including the inverted title itself. System default is the only localized non-language list entry.


**文言** (`lzh-x-classic`) uses original classical-style Chinese phrasing. The UI remains navigable, with ordinary source recipe/ingredient names and contemporary country labels unchanged. Its position is randomized at launch.


**Esperanto** (`eo`) and **la lojban** (`jbo`) appear alongside the other language options. Lojban terms follow [jbovlaste](https://jbovlaste.lojban.org/) and the [reference grammar](https://lojban.org/publications/cll/cll_v1.1_xhtml-section-chunks/chapter-about.html); the original translation is experimental and has not been reviewed by a fluent speaker. Esperanto is also not professionally reviewed. Both contain the full functional dictionary rather than copied game translations.


**粵語** (`yue`) is an original colloquial Cantonese interface, not a mechanical conversion from Mandarin. Its position is randomized like other regional languages. System language selection also recognizes `yue-*`.


**LOLCAT** (`en-x-lolcat`) is the meme-English cat voice (intentionally misspelled vocabulary and grammar). These are original UI strings, not copied Minecraft language assets. It appears in the same list.


**Pirate Speak (Th’ Seven Seas)** (`en-x-pirate`) is an original nautical-styled English interface, carrying through all functional messages without changing recipe logic or ingredient data.


**Shakespearean English** (`en-x-bard`) uses original Early Modern English-inspired phrasing (not copied literary passages). It retains the same functional interface and appears in the same language picker.


**Ænglisc** (`ang-x-lab`) and **Anglish** (`en-x-anglish`) are distinct: an experimental Old English-inspired rendering (see [Bosworth–Toller](https://bosworthtoller.com/55312) for food vocabulary) and a puristic modern English interface, respectively. **SUPER AMERICA** and **超级中国** are optional fictional cultural parodies with original non-derogatory phrasing. Each requires an explicit bilingual disclaimer confirmation before language changes; Cancel retains the prior choice. They are not selected automatically. None of these translations has been professionally or academically reviewed.


**李白语** (`zh-Hans-x-libai`) is a poetic Chinese interface with original imagery and verse-inspired phrasing. It is distinct from the concise Literary Chinese option; no poems are presented as authentic works of Li Bai.


**Standard Galactic Alphabet** (`en-x-sga`, written in approximated glyphs in the picker) is a reversible-style letter-by-letter substitution of the English UI with Unicode lookalikes. Its alphabet is not encoded as a Unicode script and some glyphs are approximations. Original Minecraft/Commander Keen font assets are not distributed; placeholder tokens, numbers, and real catalog data are unchanged. No affiliation is implied.


**😀🗣️**, **Morse**, **吙煋攵** and **废话语（就是废话）** are original novelty interface options. Emoji is translated text, not a replacement for functional SVG icons; Morse uses standard text-only code with no sound, and Martian text mechanically stylizes Mandarin characters. These modes retain placeholder values and canonical catalog names. Symbolic modes provide English accessible names for primary navigation and controls. The tautological language intentionally describes obvious meanings redundantly without changing actions.


## Expanded locale collection
120 menu options are available. New original variants include Corporate Speak, Brainrot, Leetspeak, literal UTF-8 binary, Hex, Base64, Zalgo, Braille, AI/JSON display, project-local Token ID, service-chat style, non-sequitur replies, exaggerated headlines, text-silent, Python/C/SQL display. They are presentation only, not code execution or network protocols. Egyptian hieroglyphs and Sumerian cuneiform use explicitly approximate sign substitutions, not authentic historical translation, and depend on available Unicode fonts; no commercial font is distributed. Classical Greek, Latin, Old Norse, Middle English, Late Modern English, Scots, Tok Pisin, Singlish, Patwa, Hawaiian Pidgin, Polari, Cockney, Australian slang, and toki pona drafts are experimental; the Quenya, Sindarin, Dothraki and Na’vi options contain verified lexical hints with English fallback when no dependable term is available, not complete fluent translations. Sources: [Eldamo Quenya](https://eldamo.org/intro-quenya/eldamo-intro-quenya-04.html), [Eldamo Sindarin](https://eldamo.org/content/words/word-2481269349.html), [David J. Peterson Dothraki vocabulary](https://dothraki.com/wp-content/uploads/2011/12/dothraki_swadesh.pdf), [Learn Na’vi dictionary](https://eanaeltu.learnnavi.org/dicts/DictionaryNavi.pdf), [Unicode hieroglyphs](https://www.unicode.org/reports/tr57/). Native speaker review remains outstanding.

A permanent SVG globe marks language selection, including in symbolic and silent modes. English stays in the first slot, before System default. Token mode displays a readable link to the fixed vocabulary on GitHub, both on the workspace and in About. Only the exact user-requested external link was added to desktop/Android allowlists; no permission changed and no network is initiated automatically.


The additional regional options include Tsugaru-ben, Kansai-ben, Uchinaaguchi, Wenzhou, Hokkien, Hakka, Teochew, Shanghainese, Sichuanese, Northeastern Mandarin, Swiss German, Bavarian, Quebec French, Lunfardo, Basque, and Irish. Regional drafts with incomplete vocabulary use readable parent-language fallback rather than invented words; they are **not comprehensive native-reviewed dialect translations**. Additional original opt-in speech parodies: nonsexual teasing in Chinese, English and Japanese; fictional CCTV/BBC/CNN/NHK news, web-novel, rally, and Chinese/US/Japanese/UK sports commentary; Taiwanese Mandarin slang. Media and public-figure style modes require the same explicit non-affiliation and fictional-parody notice as cultural humor. Only Simplified and Traditional Chinese are fixed at the end of the picker; all other regional varieties are shuffled. The UI never executes text presented in a novelty mode.


**xQc Speak** (`en-x-xqc`) is original, fictional, streamer-style Vibe Coding text parody, not actual quotes or instructions for an AI to execute. Its explicit confirmation notice also warns about mild profanity and exaggerated urgent demands. It does not use a voice, audio recording or identity claim and is not affiliated with xQc.


Four pronunciation display options: **Hànyǔ Pīnyīn** with tone marks; **ふりがな（ひらがな）** uses kana-only Japanese readings rather than Chinese Zhuyin; UK and US English **IPA** use separate offline, isolated-word pronunciation tables covering all English interface words. These are display modes, not audio speech or a professionally reviewed phonetic transcript. Numeric values and source catalog names stay unchanged.


## Simplified Chinese chicken/Kun display easter egg
When the user explicitly chooses Simplified Chinese, a real accessible confirmation asks whether to replace 鸡 with 坤. Yes and No both enter Simplified Chinese; yes enables an optional presentation-only substitution and shows an original fan-style basketball celebration card, while no retains 鸡 and shows a fictional humorous exile card. Neither outcome restricts the user. The choice persists locally and can be changed in About. Relevant chicken and egg ingredient/recipe presentation aliases support searching with both 鸡 and 坤; original source data and canonical ranking IDs are unchanged. No external celebrity photos, logos, audio, or third-party memes are bundled. The illustrations are original vectors, not claims of affiliation or real events.

The search UI uses a genuine translucent capsule with a real text input, in-field clear action and separate circular cancel control. Active selection glass uses neutral SVG displacement and a subtle rim highlight. A semantic-free clipped ink layer tints only the icons and labels covered by the movable lens. The dock capsule grows on press and contracts after release; its settled width is independent of the larger button hit area. Reduced motion/transparency disables the optical overlay. No microphone permission or browser chrome is reproduced.

Chinese 中二语 and Japanese 厨二病語 are original fantasy-themed interface styles, separate from 嘉豪语.

Chinese 中国梗语 and Internet Meme English use original internet vernacular while preserving every action and template value.

Three fictional maid-café styles (女仆语, Maid Cafe English, メイド語) offer polite, nonsexual service phrasing in Chinese, English and Japanese.

Three independent Nachoneko-inspired text styles (甘城语言 ♡, Nachoneko-style English ♡, なちょ猫風（日本語） ♡) use original relaxed, sleepy gaming-chat language in Chinese, English and Japanese. They are fictional, opt-in fan parodies, not official translations, quotations, audio or identity claims. Selecting any requires the non-affiliation notice. No likeness, recordings, or branded assets are bundled. These three labels include a heart and use an accessible pink color where native select option styling is supported, with a pink selected label and a heart as a text fallback.

The dock uses a compact two-tab layout so the expanded lens covers neighboring icons during a drag. The inward-sampling vector field magnifies contents and curves the rim; the base selection label disappears during the press. A separate backdrop material allows the optical surface to extend outside the dock. The continuous light-theme dock recording exercises actual repeated pointer drags.

The lens magnifies real vector/text ink by 20% around the moving center; an inverse capsule mask hides the underlying duplicate ink while pressed. The neutral backdrop displacement is deliberately small to avoid jagged glyphs. This is progressive enhancement using SVG masks and real DOM, not a raster screen effect.

## Real-time optics
The field generator uses a WebGL fragment shader (analytic ray-tracing CPU fallback) to compute refraction vectors, wavelength dispersion and Fresnel reflection coefficients. The resulting data textures contain optical values only; they contain no UI images. The browser applies those fields to the live backdrop each frame as the lens moves. The dock material remains intact. An additional translucent underlay below the foreground ink blurs the live page at the expanded lens boundary, suppressing readable background text while allowing color and light through. The optical filter still refracts real foreground icons and the prefiltered live backdrop. No screenshots, bitmap control skins, network, permission changes or Apple rendering code are used. The runtime reports the actual field backend; device-specific GPU support and performance remain subject to real-device testing.

Selection shape uses a requestAnimationFrame-driven damped spring rather than preset keyframes: horizontal stretching and vertical compression depend on actual pointer velocity, masks track the animated shape, and the capsule rebounds on release. Reduced-motion preferences bypass this animation.
