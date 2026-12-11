# copy-name-manager

## 1.4.0

### Minor Changes

- b095e0c: Add `presets.macos.ja` and `presets.macos.en`, which follow macOS Finder's "Duplicate" naming, and the `numberParens`, `keepExtension` and `resolveCopyBase` options. Existing presets and defaults behave as before.

## 1.3.0

### Minor Changes

- 348b082: feat: add `presets.en` ("Document copy (2)") and stateless `getUniqueName` function

  refactor: CopyNameManager now shares the naming logic with `getUniqueName` (internal only, generated names and order are unchanged)

## 1.2.3

### Patch Changes

- chore: update dev dependencies

## 1.2.2

### Patch Changes

- b7a6355: chore: update dev dependencies (typescript 7.0.2, @changesets/cli 3.0.1, prettier 3.9.6, vitest 4.1.11, @arethetypeswrong/cli 0.18.5) and resolve js-yaml audit advisories in transitive dependencies

## 1.2.1

### Patch Changes

- 6517e8a: fix: sort copies when reusing deleted copy number

## 1.2.0

### Minor Changes

- bc305a7: add hasCopy, size, clear, renameCopy methods and fix getCopies

## 1.1.0

### Minor Changes

- 812881f: add copySuffix

### Patch Changes

- 1b86cce: conflicts check when addCopy

## 0.3.0

### Minor Changes

- 37d0f1d: change Class name

## 0.1.0

### Minor Changes

- 1069b4b: fix give init file names

## 0.0.5

### Patch Changes

- 02235d0: add README.md and test

## 0.0.4

### Patch Changes

- 961391a: doc: add explain

## 0.0.3

### Patch Changes

- 9ee7715: add test

## 0.0.2

### Patch Changes

- c47c179: init copy-name-manager
