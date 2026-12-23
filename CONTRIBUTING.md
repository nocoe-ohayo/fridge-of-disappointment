# Contributing to Fridge of Disappointment

English | [简体中文](#翻译校对)

Thanks for helping with Fridge of Disappointment. We welcome code, documentation, accessibility reports, and translations. No contribution is too small.

## Translation review

The app has 120 interface language and display options. Catalog translations for the next release are work in progress; a complete generated file is not equivalent to a human-reviewed translation.

- [Report a translation correction](https://github.com/nocoe-ohayo/fridge-of-disappointment/issues/new?template=translation-correction.yml): one specific source entry in one locale, with context, original text, current text, proposed correction, and evidence.
- [Volunteer to review a translation batch](https://github.com/nocoe-ohayo/fridge-of-disappointment/issues/new?template=translation-review.yml): choose a language and scope. Search existing issues first to avoid duplicate work. A maintainer can assign a small, source-linked slice.
- If submitting a pull request, state the locale, source version or recipe/ingredient IDs, the scope reviewed, and how the translations were checked. Use separate changes for separate languages when practical.

### Review rules

1. Keep the canonical recipe and ingredient IDs, source attribution, source text and ranking data unchanged.
2. Check culinary terms against the context, especially ingredients with multiple senses. Do not guess unknown amounts or omitted preparation steps.
3. Preserve ingredient identity, quantity, unit, time, temperature, order of steps, negation and allergen/safety meaning. Never add unsafe preparation claims.
4. Experimental language styles can be playful, but must preserve meaning and safety. Flag unsupported or ambiguous text instead of substituting a fabricated translation.
5. An AI-generated candidate or an automated validation result is not a human review. Mark the exact reviewed slice, record uncertainty and leave missing entries pending. Maintainers will verify metadata and merge reviewed changes; a single accepted correction does not approve an entire pack.

Do not commit unpublished candidate collections, credentials, personal information or other people's private data. Follow the source attribution and license requirements in [DATA-LICENSE.md](DATA-LICENSE.md). For unrelated issues, use the normal issue form.

## 翻译校对

欢迎参与 Fridge of Disappointment 的翻译与校对，尤其欢迎母语者、熟悉烹饪术语的贡献者。120 种界面语言及显示方式不代表所有菜谱译文已完成复核；生成条目数齐全也不等于可以正式发布。

- [提交翻译纠错](https://github.com/nocoe-ohayo/fridge-of-disappointment/issues/new?template=translation-correction.yml)：提供语言、原文位置、原文、现有译文、建议译文及依据。
- [认领翻译审核批次](https://github.com/nocoe-ohayo/fridge-of-disappointment/issues/new?template=translation-review.yml)：先查看已有 Issue，选择语言、审核范围和可承担的条数，等待维护者分配原文绑定的小批次，避免多人重复翻译。
- 提交 Pull Request 时注明语言、源版本或菜谱/食材 ID、实际审核范围与校对方式。不同语言尽量分开提交。

### 校对要求

- 不修改食材和菜谱 ID、原始来源、原文和推荐计算规则。
- 按烹饪上下文检查一词多义及食材身份。
- 保留数量、单位、温度、时间、配方、步骤顺序、否定词和过敏原警示；未知信息不要猜。
- 彩蛋语言可以有独立语气，但不能改变食材、剂量和食品安全信息。
- AI 译文与自动检查只能提供候选建议，不能替代人工语义复核。记录实际校对的范围和未确认项，不将整包自动标记为已批准。

不要上传未公开的完整候选翻译集、密钥、个人资料等。数据来源和许可证见 [DATA-LICENSE.md](DATA-LICENSE.md)。
