# PF2e Digital GM Screen — JSON Schemas (Draft 2020-12)

Copy this `schemas/` directory into your PDF-to-JSON scanner project to validate extracted rulebook and Adventure Path data before importing into the GM Screen.

## Files
- `creatures.schema.json` → `creatures.json`
- `hazards.schema.json` → `hazards.json`
- `spells.schema.json` → `spells.json`
- `feats.schema.json` → `feats.json`
- `equipment.schema.json` → `equipment.json`
- `rules.schema.json` → `rules.json`
- `tables.schema.json` → `tables.json`
- `encounters.schema.json` → `encounters.json`
- `pf2e-bundle.schema.json` → Combined Adventure Path / rulebook chapter extraction envelope (split each key out to `<key>.json` for import)

## Scanner Output Rules
1. **IDs**: Unique kebab-case slugs (`^[a-z0-9]+(?:-[a-z0-9]+)*$`). Encounter `creatures[].id` and `hazards[].id` must match the extracted `Creature.id` / `Hazard.id`.
2. **Inline Tooltip Links**: Wrap referenced conditions, actions, traits, spells, feats, or items in `[[Term]]` or `[[Target Term|Display Text]]` (e.g., `[[Off-Guard]]`, `[[Frightened 1]]`, `[[Step|Steps]]`).
3. **Clean Text Only**: Use `\n\n` for paragraph breaks. Never emit raw HTML (`<p>`, `<strong>`) or Foundry markup (`@UUID[...]`, `@Check[...]`, `@Damage[...]`).
4. **Traits**: Lowercase strings (e.g., `"agile"`, `"manipulate"`, `"humanoid"`).
5. **Remaster Terminology**: Normalize legacy terms (`Flat-Footed` → `Off-Guard`, `Attack of Opportunity` → `Reactive Strike`, `Spell Level` → `rank`, `Positive/Negative` → `Vitality/Void`).

## Quick Validation Examples

### Node.js (`ajv`)
```js
import Ajv2020 from 'ajv/dist/2020.js';
import creaturesSchema from './schemas/creatures.schema.json' with { type: 'json' };

const ajv = new Ajv2020({ allErrors: true });
const validate = ajv.compile(creaturesSchema);
if (!validate(extractedCreatures)) {
  console.error(validate.errors);
}
```

### Python (`jsonschema`)
```python
import json
from jsonschema import Draft202012Validator

with open("schemas/creatures.schema.json") as f:
    schema = json.load(f)

Draft202012Validator(schema).validate(extracted_creatures)
```
