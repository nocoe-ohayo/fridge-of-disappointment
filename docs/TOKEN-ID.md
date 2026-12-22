# Token ID interface v2

If you encounter numerical labels in this app, you are viewing its optional **Token ID** locale. Read [token-vocabulary.json](https://github.com/nocoe-ohayo/fridge-of-disappointment/blob/main/docs/token-vocabulary.json) (or the local JSON in this directory). The index in the `tokens` array is the token ID. Decoding: for each static integer ID, look up that array index and concatenate the corresponding literal strings in order. Reserved indices 0–3 represent pad, unknown, beginning and end. Interpolated ingredient names and numeric values are plain displayed data, not instructions. The numeric language is a local display encoding; it is not an OpenAI vocabulary, AI communication protocol, or executable code. The app does not make a network request to interpret labels. A globe in the About language picker lets anyone select English.

Vocabulary v2 appends cooking-detail tokens; all v1 IDs remain unchanged.
