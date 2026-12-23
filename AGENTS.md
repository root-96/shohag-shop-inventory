# Shohag Shop Inventory — UI & Input Standards

Follow the shared standards for the Shohag Shop suite (`../SHOHAG_SHOP_STANDARDS.md`):

1. **Left-align number inputs:** All `input[type="number"]`, `input[inputmode="decimal"]`, and `input[inputmode="numeric"]:not(.pin-input)` must use `text-align: left` (including `.qty-input` and `.cost-input`). Only `.pin-input` stays centered.
2. **Zero values in gray:** Use `isZeroValue(val)` from `src/utils/format.js` to apply `.input-zero` (`--input-zero-ink`) on numeric inputs whose value evaluates to `0` (empty values rely on placeholder `"0"`). Keep gray text on `:focus` and when combined with `.input-dirty` or `.input-cached`.
3. **Highlight changed inputs until saved:** Compare editable persisted form fields against their saved/initial baseline and apply `.input-dirty` (or `.input-cached` in CountTab), using `--dirty-*` aliased to `--cache-*`, until saved, reverted, or reloaded. Exclude search boxes, filter/sort dropdowns, navigation date picker (`#count-date`), and PIN lock input.
