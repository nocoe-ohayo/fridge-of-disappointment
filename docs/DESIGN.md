# Appliance journal — approved direction

A restrained, functional kitchen companion with one physical object as the focal artwork. No decorative neon gradients, no nested cards used as ornaments, no invented information. The interaction model is the approved V14 frost prototype: independent left/right doors and freezer drawer, first tap to focus, second tap to open, live condensation and actual pantry inventory.

## Screen grammar

- Canvas: warm paper (#f6f5f1) in light, charcoal (#191b1a) in dark. System text and accessible semantic blue for links; ink-colored primary buttons. Do not force a color scheme over the user's selection.
- Pantry: a single bundled scene, real inventory from canonical IDs, localized labels, search and quick actions. Scene is a view of data, not a second pantry.
- Recipes: one lead score, followed by a readable ranked list; details retain ingredients, source, preparation and safety guidance.
- Settings: grouped native-style controls, quiet separators, real language search and back/done actions. Preserve reduced motion/transparency, high-contrast and RTL support.
- Share: paper-and-ink report generated from actual recipe scores. No automatic publishing.
- Achievements, atlas, shopping list, favorites and community score use the same semantic tokens. Community connection/opt-in behavior is unchanged.

## Implementation references

The approved V14 prototype supplies original appliance geometry and physics. Apple DESIGN.md reference informs hierarchy, spacing and restrained chrome; the native iOS application remains SwiftUI with its system Liquid Glass. The local appliance scene alone runs in WebKit to share the verified interactive renderer. Windows and Android keep their existing installed shells. Keep the OpenUI component guidance as a reference for coherent controls; do not add a generative model, gateway, network dependency or subscription to an offline recipe app simply because a tool is installed. Diagram Design and finesse-term inform the information hierarchy and precise interaction terminology. External reference code and brand artwork are not copied into the app.

## Safety and acceptance

No release metadata or translation approval is changed. Do not bundle unapproved language candidates, external demo URLs or personal keys in release artifacts. No change to recipe ranking, data licenses, update, feedback or publishing consent. Native device builds and iPhone physical rendering require separate acceptance.

### Settings presentation refinement

The second pass adopts familiar platform sheet behavior after reviewing the public
Sharkode settings architecture (upstream revision 9580c26): an elevated tall
sheet, a compact grab handle, grouped interactive controls and no oversized
root navigation heading. Fridge's implementation is independently authored;
no Sharkode code, assets, account features, or branding are included. Native
iOS uses its own system presentation material; other shells use a live CSS
backdrop with the opaque accessibility fallback.

For the web-based shells, the settings lens is independently composited at the
live modal bounds behind the top layer, to avoid crisp background glyphs leaking
through on browser renderers. Its material follows panel resize, keyboard
viewport changes and dismiss motion, is noninteractive, and is removed on close.
Native iOS continues to use system presentation material.

### V24 interaction and community refinement

The physical appliance preserves first-tap focus and second-tap opening.
Finger-driven doors and drawer settle at their independent states. Food buttons
expose actual canonical pantry items; tapping/dragging to the explicit remove
target changes the active fridge, and the add affordance focuses real ingredient
search. Revision/origin checks protect the local scene bridge. Native iOS uses
UIKit feedback; browsers only vibrate where permitted by platform support.

The export is a receipt-styled disappointment report displaying actual matched
and missing counts. Local contribution history and the seven-day UTC community
trend are derived from real records; daily low-volume values stay hidden, and
no user location is collected. The personal cuisine-origin map remains distinct
from any hypothetical community geographic map. Old servers omit trends rather
than display synthetic values. Public production approval is unchanged.

The vapor renderer now initializes lazily, stops when outside the visible area,
reuses unchanged collision masks and respects motion preferences. The optical
spring also idles when settled. The smoke checks cover real door gestures,
actual inventory add/remove, glass state, responsive 320/390px and desktop,
dark and forced colors. New localized community labels have authored base
translations and explicit inherited locale coverage.
