# Fridge of Disappointment

[English](README.md) | [简体中文](README.zh-CN.md) | [日本語](README.ja.md) | Español | [Português](README.pt.md) | [Français](README.fr.md) | [Deutsch](README.de.md) | [Русский](README.ru.md) | [العربية](README.ar.md) | [한국어](README.ko.md) | [हिन्दी](README.hi.md)

> 🎄 **¡Feliz Navidad y próspero Año Nuevo!**
>
> Que nunca falte comida en tu nevera, calor en tu hogar ni alegría en estas fiestas. Gracias por formar parte de este pequeño proyecto. Te deseamos a ti y a tus seres queridos salud, muchas risas y un maravilloso 2027.

Fridge of Disappointment es una aplicación multiplataforma que recomienda recetas según su incompatibilidad con los ingredientes disponibles. Compara los ingredientes registrados por el usuario con los que requiere cada receta y prioriza las que tienen la mayor proporción de ingredientes ausentes.

El catálogo incluye 3.332 recetas, 21.239 pasos de preparación con fuente identificada y 6.086 identificadores de ingredientes normalizados. Se han identificado 130 países o regiones de origen; las recetas cuyo origen no consta se etiquetan como tales. Las 120 opciones de idioma y presentación, la consulta del catálogo, la clasificación y el almacenamiento funcionan localmente. Solo las búsquedas de vídeos y los enlaces externos requieren conexión.

## Plataformas compatibles

- **Windows x64**: aplicación de escritorio Electron.
- **Android 6.0 o posterior**: aplicación Android distribuida como APK firmado.
- iOS 17 o posterior: aplicación nativa SwiftUI; Liquid Glass nativo a partir de iOS 26. [Instrucciones de compilación](ios/README.md).

Las tres versiones comparten catálogo, reglas de clasificación y vocabulario de interfaz.

## Descargas

Versión del código fuente: v1.3.0. Los paquetes y las sumas de verificación se publican en GitHub Releases.

[Última versión publicada](https://github.com/nocoe-ohayo/fridge-of-disappointment/releases/latest)

| Plataforma | Distribución |
| --- | --- |
| Windows x64 | ZIP portátil; extraer y ejecutar Fridge of Disappointment.exe. |
| Android 6.0+ | APK firmado. |
| iOS 17+ | Proyecto Xcode nativo, ZIP para simulador e IPA sin firmar para firma personal. Sin distribución en App Store o TestFlight. |
| Verificación | Checksums SHA-256 en release.json. |

Windows no dispone de firma Authenticode. Android utiliza un certificado de firma estable y códigos de versión crecientes. Las actualizaciones de Windows y Android se descargan manualmente de GitHub Releases; iOS requiere la firma de un equipo de desarrollo de Apple autorizado.

## Modelo de recomendación

```text
compatibility(P, R)   = |P ∩ R| / |R|
incompatibility(P, R) = 1 - compatibility(P, R)
```

Sea P el conjunto de ID de ingredientes disponibles y R el conjunto requerido por una receta. El modo predeterminado maximiza la incompatibilidad; el modo normal maximiza la compatibilidad. Los empates se resuelven por número de ingredientes ausentes descendente y después por ID de receta ascendente. La comparación utiliza productos cruzados enteros; solo se redondea al mostrar el resultado. No se evalúan cantidades, sustituciones, nutrición ni alergias.

## Implementación

- Búsqueda de ingredientes, alias, inventario local y filtros de recetas.
- Cantidades y pasos de elaboración con atribución; las traducciones automáticas se identifican.
- Búsquedas de vídeos en YouTube, TikTok, Douyin, Bilibili y Google iniciadas por el usuario; algunos enlaces seleccionados.
- Orientaciones oficiales de EE. UU. sobre manipulación, cocción y posibles alérgenos. La detección por nombres no garantiza ausencia de alérgenos.
- Electron en Windows, Java WebView en Android y SwiftUI en iOS; modelo de clasificación equivalente en Swift.
- Controles de cristal, temas claro y oscuro y alternativas accesibles; sin cuenta, backend ni telemetría.

## Idiomas

Inglés al iniciar por primera vez; lista de idiomas con búsqueda, inglés al principio y chino simplificado y tradicional al final. Los demás se ordenan aleatoriamente al iniciar. Los nombres y pasos conservan generalmente el idioma de origen; los modos experimentales pueden usar aproximaciones. Véanse las [notas de localización](docs/GLASS-I18N.md).

## Traducciones con IA

> Las próximas versiones podrán incluir traducciones de recetas generadas por IA y no revisadas por personas. Se identificarán claramente y pueden contener errores. Las cantidades, unidades, temperaturas, tiempos de cocción y datos sobre alérgenos deben comprobarse con el original; se excluirá el contenido con dudas pendientes o riesgos de seguridad. La versión v1.4.1 conserva la política anterior de distribución de traducciones revisadas. Agradecemos las correcciones humanas.

## Colabora con las traducciones

¡Se agradecen todas las contribuciones a las traducciones! Invitamos especialmente a hablantes nativos a revisar la interfaz, los nombres de platos e ingredientes, las cantidades y las instrucciones. Abre una [incidencia](https://github.com/nocoe-ohayo/fridge-of-disappointment/issues/new/choose) o un pull request con el idioma, el texto original y la traducción propuesta. Mantén fielmente las cantidades, temperaturas, tiempos de cocción e información sobre alérgenos.

## Desarrollo

Se requiere Node.js 20+ y Python 3 para la vista de desarrollo. Para iOS, Mac con Xcode 26+. Véanse [compilación y firma](docs/RELEASING.md) y el [informe de pruebas](docs/QA.md). Las pruebas de rendimiento utilizan inventarios sintéticos.

```sh
npm run prepare-data
npm test
npm run benchmark
npm start
```

## Licencia

Código MIT. Datos CC BY-SA 4.0, procedentes de UniTools World Recipes, Wikibooks Cookbook en inglés y el subconjunto de Open recipe corpus derivado de Wikibooks en polaco. Véanse [atribución y reproducción](DATA-LICENSE.md).
