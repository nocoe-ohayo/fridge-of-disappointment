# Fridge of Disappointment

[English](README.md) | [简体中文](README.zh-CN.md) | [日本語](README.ja.md) | [Español](README.es.md) | Português | [Français](README.fr.md) | [Deutsch](README.de.md) | [Русский](README.ru.md) | [العربية](README.ar.md) | [한국어](README.ko.md) | [हिन्दी](README.hi.md)

> 🎄 **Feliz Natal e feliz Ano Novo!**
>
> Que a sua geladeira esteja sempre cheia, o seu lar seja acolhedor e as festas sejam livres de decepções. Obrigado por fazer parte deste pequeno projeto. Desejamos muita saúde, risadas e um maravilhoso 2027 a você e às pessoas que ama!

Fridge of Disappointment é uma aplicação multiplataforma de recomendação de receitas baseada na incompatibilidade dos ingredientes. Compara os ingredientes disponíveis com os exigidos por cada receita e dá prioridade àquelas com a maior proporção de ingredientes em falta.

O catálogo reúne 3.332 receitas, 21.239 etapas de preparo com fonte e 6.086 identificadores de ingredientes normalizados. Há 130 países ou regiões de origem identificados; quando a origem não consta, isso é indicado. As 120 opções de idioma e exibição, a consulta das receitas, a classificação e o armazenamento funcionam localmente. Apenas links externos e pesquisas de vídeos exigem internet.

## Plataformas compatíveis

- **Windows x64**: aplicativo de desktop Electron.
- **Android 6.0 ou posterior**: aplicativo Android distribuído como APK assinado.
- iOS 17 ou posterior: aplicativo nativo SwiftUI; Liquid Glass nativo a partir do iOS 26. [Instruções de compilação](ios/README.md).

As três versões utilizam os mesmos dados, regras de classificação e vocabulário da interface.

## Downloads

Versão do código-fonte: v1.3.0. Os pacotes e as somas de verificação estão no GitHub Releases.

[Versão publicada mais recente](https://github.com/nocoe-ohayo/fridge-of-disappointment/releases/latest)

| Plataforma | Distribuição |
| --- | --- |
| Windows x64 | ZIP portátil; extraia e execute Fridge of Disappointment.exe. |
| Android 6.0+ | APK assinado. |
| iOS 17+ | Projeto Xcode nativo, ZIP para simulador e IPA sem assinatura para assinatura pessoal. Sem distribuição pela App Store ou TestFlight. |
| Verificação | Checksums SHA-256 em release.json. |

O Windows não possui assinatura Authenticode. O Android usa um certificado de assinatura estável e códigos de versão crescentes. Atualizações para Windows e Android são obtidas manualmente no GitHub Releases; iOS exige assinatura de uma equipe de desenvolvimento Apple autorizada.

## Modelo de recomendação

```text
compatibility(P, R)   = |P ∩ R| / |R|
incompatibility(P, R) = 1 - compatibility(P, R)
```

P é o conjunto de IDs dos ingredientes disponíveis e R o conjunto exigido por uma receita. O modo padrão maximiza a incompatibilidade; o modo normal maximiza a compatibilidade. Empates são resolvidos pelo número de ingredientes ausentes em ordem decrescente e pelo ID da receita em ordem crescente. A comparação utiliza produtos cruzados inteiros; o arredondamento só ocorre na exibição. O modelo não avalia quantidades, substituições, nutrição ou alergias.

## Implementação

- Busca por ingredientes, aliases, inventário local e filtros.
- Quantidades e etapas de preparo com atribuição; traduções automáticas são identificadas.
- Pesquisas de vídeos no YouTube, TikTok, Douyin, Bilibili e Google iniciadas pelo usuário; alguns links selecionados.
- Orientações oficiais dos EUA sobre manipulação, temperaturas e possíveis alérgenos. A verificação por nome de ingrediente não garante segurança para pessoas alérgicas.
- Electron no Windows, Java WebView no Android e SwiftUI no iOS; implementação equivalente em Swift.
- Controles de vidro, temas claro e escuro e alternativas acessíveis; sem conta, backend ou telemetria.

## Idiomas

Inglês na primeira abertura. A lista pesquisável mantém o inglês no início e chinês simplificado e tradicional no fim; as demais opções são embaralhadas ao iniciar. Nomes e etapas permanecem, em geral, no idioma de origem; alguns modos experimentais usam aproximações. Consulte as [notas de localização](docs/GLASS-I18N.md).

## Traduções com IA

> Versões futuras poderão incluir traduções de receitas geradas por IA e não revisadas por pessoas. Elas serão claramente identificadas e podem conter erros. Quantidades, unidades, temperaturas, tempos de preparo e informações sobre alergênicos devem ser conferidos com o original; conteúdos com dúvidas pendentes ou riscos à segurança serão omitidos. A versão v1.4.1 mantém a política anterior de distribuir apenas traduções revisadas. Correções humanas são bem-vindas.

## Contribua com as traduções

Contribuições para as traduções são muito bem-vindas! Convidamos especialmente falantes nativos a revisar a interface, os nomes de pratos e ingredientes, as quantidades e as instruções de preparo. Abra uma [issue](https://github.com/nocoe-ohayo/fridge-of-disappointment/issues/new/choose) ou um pull request com o idioma, o texto original e a tradução proposta. Preserve as quantidades, temperaturas, tempos de preparo e informações sobre alergênicos.

## Desenvolvimento

Node.js 20+ e Python 3 para a prévia de desenvolvimento. iOS exige Mac com Xcode 26+. Consulte [compilação e assinatura](docs/RELEASING.md) e [QA](docs/QA.md). O benchmark utiliza inventários sintéticos.

```sh
npm run prepare-data
npm test
npm run benchmark
npm start
```

## Licença

Código MIT. Dados CC BY-SA 4.0 provenientes de UniTools World Recipes, Wikibooks Cookbook em inglês e o subconjunto do Open recipe corpus derivado do Wikibooks em polonês. Consulte [atribuição e reprodução](DATA-LICENSE.md).
