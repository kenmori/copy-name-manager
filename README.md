# CopyNameManager

`CopyNameManager` is a lightweight JavaScript/TypeScript library that helps manage unique copy names in applications. This is particularly useful when you need to create multiple copies of items with distinct names and want to ensure that each copy has a unique name, even after some copies are deleted.

## Features

- Automatically generates unique copy names in the format `name`, `nameのコピー`, `nameのコピー(2)`, etc.
- Handles deletion of copies and reuses deleted copy numbers when new copies are added.
- Supports renaming copies while preserving their position.
- Supports custom copy suffixes.
- Provides easy integration with frontend frameworks like React.

## Installation

```bash
npm install @kenmori/copy-name-manager
```

This package is ESM-only. It can also be loaded with `require()` from CommonJS on Node.js `^20.19.0 || >=22.12.0`, which support `require()` of ES modules natively:

```js
const { getUniqueName } = require("@kenmori/copy-name-manager");
```

## Quick Start

Need a non-colliding name for a duplicated item? Use `getUniqueName`:

```ts
import { getUniqueName, presets } from "@kenmori/copy-name-manager";

getUniqueName("Document", ["Document"], presets.en);
// "Document copy"

getUniqueName("Document", ["Document", "Document copy"], presets.en);
// "Document copy (2)"

getUniqueName(
  "Document",
  ["Document", "Document copy", "Document copy (3)"],
  presets.en,
);
// "Document copy (2)"  (the smallest free number is reused)
```

## Usage

### Basic Example

```ts
import { CopyNameManager } from "@kenmori/copy-name-manager";

const manager = new CopyNameManager();

const first = manager.addCopy("Document");
console.log(first); // "Document"

const second = manager.addCopy("Document");
console.log(second); // "Documentのコピー"

const third = manager.addCopy("Document");
console.log(third); // "Documentのコピー(2)"

manager.removeCopy("Documentのコピー");
console.log(manager.getCopies()); // ["Document", "Documentのコピー(2)"]

const reused = manager.addCopy("Document");
console.log(reused); // "Documentのコピー"
```

### Initial Names

You can pre-seed the manager with existing names:

```ts
const manager = new CopyNameManager(["Document", "Document", "Document"]);
console.log(manager.getCopies());
// ["Document", "Documentのコピー", "Documentのコピー(2)"]
```

### English Preset

```ts
import { CopyNameManager, presets } from "@kenmori/copy-name-manager";

const manager = new CopyNameManager([], presets.en);

manager.addCopy("Document");
manager.addCopy("Document");
manager.addCopy("Document");
console.log(manager.getCopies());
// ["Document", "Document copy", "Document copy (2)"]
```

| Preset       | Output                                                |
| ------------ | ----------------------------------------------------- |
| `presets.ja` | `Document`, `Documentのコピー`, `Documentのコピー(2)` |
| `presets.en` | `Document`, `Document copy`, `Document copy (2)`      |

### macOS Finder Style

`presets.macos.ja` and `presets.macos.en` follow the naming of Finder's "Duplicate": the number has no parentheses, and the suffix goes before the file extension.

```ts
import { getUniqueName, presets } from "@kenmori/copy-name-manager";

getUniqueName("Document.txt", ["Document.txt"], presets.macos.ja);
// "Documentのコピー.txt"
getUniqueName(
  "Document.txt",
  ["Document.txt", "Documentのコピー.txt"],
  presets.macos.ja,
);
// "Documentのコピー2.txt"

// Duplicating a copy continues from its own number, as Finder does
getUniqueName(
  "Documentのコピー3.txt",
  ["Documentのコピー3.txt"],
  presets.macos.ja,
);
// "Documentのコピー4.txt"

getUniqueName(
  "Document.txt",
  ["Document.txt", "Document copy.txt"],
  presets.macos.en,
);
// "Document copy 2.txt"
```

Limitations:

- `presets.macos.ja` was checked against Finder on Japanese macOS. `presets.macos.en` uses the same rules with the English suffix and has not been checked against English Finder.
- Finder only treats extensions registered on the Mac as extensions. This library approximates that: an extension is 1 to 8 letters or digits including at least one letter, plus `.tar.gz`, `.tar.bz2` and `.tar.xz`. For example, Finder names a copy of `y.tar.zst` `y.tar.zstのコピー`, while this library returns `y.tarのコピー.zst`.

### Custom Suffix

```ts
const manager = new CopyNameManager([], " copy");

manager.addCopy("Document");
manager.addCopy("Document");
manager.addCopy("Document");
console.log(manager.getCopies());
// ["Document", "Document copy", "Document copy(2)"]

console.log(manager.getCopySuffix()); // " copy"
```

> **Note:** With an empty suffix (`""`), names that already end with `(N)` (e.g. `"Report(2)"`) are treated as numbered copies of the base name (`"Report"`).

### React Example

```tsx
import React, { useState } from "react";
import { CopyNameManager } from "@kenmori/copy-name-manager";

const CopyNameManagerComponent = () => {
  // Create the manager only once (not on every render)
  const [manager] = useState(() => new CopyNameManager());
  const [copies, setCopies] = useState<string[]>([]);

  const handleAddCopy = () => {
    manager.addCopy("Document");
    setCopies(manager.getCopies());
  };

  const handleRemoveCopy = (name: string) => {
    manager.removeCopy(name);
    setCopies(manager.getCopies());
  };

  return (
    <div>
      <button onClick={handleAddCopy}>コピー</button>
      <ul>
        {/* Copy names are unique, so use them as keys (not the index) */}
        {copies.map((copy) => (
          <li key={copy}>
            {copy} <button onClick={() => handleRemoveCopy(copy)}>削除</button>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default CopyNameManagerComponent;
```

## Visualization

<img src="https://kenjimorita.jp/wp-content/uploads/2024/11/dev.gif" alt="" width="1101" height="718" class="size-full wp-image-26085" />

- [stackblitz](https://stackblitz.com/edit/vitejs-vite-fu6pe5?embed=1&file=package.json&view=preview)

## API

### `getUniqueName(name, existingNames, options?): string`

Stateless helper. Returns `name` if it is not in `existingNames`, otherwise the first free copy name, following the same rules as `addCopy`. `existingNames` accepts any iterable (`string[]`, `Set<string>`, ...) and is not modified.

### `new CopyNameManager(initialNames?, options?)`

| Parameter      | Type                        | Default      | Description                                       |
| -------------- | --------------------------- | ------------ | ------------------------------------------------- |
| `initialNames` | `string[]`                  | `[]`         | Pre-existing names to initialize the manager with |
| `options`      | `string \| CopyNameOptions` | `presets.ja` | A suffix string, or naming options                |

`CopyNameOptions`:

| Field             | Type      | Default      | Description                                                               |
| ----------------- | --------- | ------------ | ------------------------------------------------------------------------- |
| `suffix`          | `string`  | `"のコピー"` | Suffix appended when generating copies                                    |
| `numberSeparator` | `string`  | `""`         | Inserted between the suffix and the number                                |
| `numberParens`    | `boolean` | `true`       | Wrap the number in parentheses, as in `(2)`                               |
| `keepExtension`   | `boolean` | `false`      | Insert the suffix before the file extension                               |
| `resolveCopyBase` | `boolean` | `false`      | When `name` is already a copy, continue from its original name and number |

Passing a string is the same as `{ suffix: string, numberSeparator: "" }`.

### `addCopy(name: string): string`

Adds a new copy with a unique name based on the given name. Returns the generated copy name.

- First occurrence: returns `name` as-is
- Second occurrence: returns `name + copySuffix`
- Third and beyond: returns `name + copySuffix + (N)` where N starts at 2
- Deleted numbers are reused from the smallest available

### `removeCopy(name: string): boolean`

Removes the specified copy by name. Returns `true` if removed, `false` if not found. Freed numbers are available for reuse on the next `addCopy`.

### `getCopies(): string[]`

Returns an array of all current copy names.

- Base names (e.g. `"Document"`) are kept in the order they were added.
- Copies (e.g. `"Documentのコピー"`, `"Documentのコピー(2)"`) are inserted in ascending number order among copies of the same base name.
- A base name that is removed and added again is placed at the end.

```ts
const manager = new CopyNameManager(["A", "A", "A"]);
// ["A", "Aのコピー", "Aのコピー(2)"]

manager.removeCopy("A");
manager.addCopy("A");
console.log(manager.getCopies());
// ["Aのコピー", "Aのコピー(2)", "A"]
```

### `getCopySuffix(): string`

Returns the suffix string currently used when generating copy names.

### `hasCopy(name: string): boolean`

Returns `true` if the specified name exists, `false` otherwise. O(1) lookup.

### `size: number`

Returns the number of current copies.

```ts
manager.addCopy("Document");
manager.addCopy("Document");
console.log(manager.size); // 2
```

### `clear(): void`

Removes all copies and resets internal state.

```ts
manager.addCopy("Document");
manager.clear();
console.log(manager.getCopies()); // []
console.log(manager.size); // 0
```

### `renameCopy(from: string, to: string): string | false`

Renames an existing copy to a new name while preserving its position in the list. Returns the actual new name (may differ from `to` if `to` already exists), or `false` if `from` is not found.

```ts
manager.addCopy("Document");
manager.addCopy("Document");
// ["Document", "Documentのコピー"]

manager.renameCopy("Document", "Report");
console.log(manager.getCopies()); // ["Report", "Documentのコピー"]

// If the target name already exists, a suffix is appended
manager.addCopy("File");
manager.addCopy("File");
// ["File", "Fileのコピー"]
const result = manager.renameCopy("File", "Fileのコピー");
console.log(result); // "Fileのコピーのコピー"
```

## License

This project is licensed under the MIT License.
