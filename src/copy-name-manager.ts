/** コピー名の命名規則 */
type CopyNameOptions = {
  /** 名前の後ろに付けるサフィックス。既定値は "のコピー" */
  suffix?: string;
  /** サフィックスと "(N)" の間に入れる文字列。既定値は "" */
  numberSeparator?: string;
};

/** よく使う命名規則のプリセット */
const presets = {
  /** "Document", "Documentのコピー", "Documentのコピー(2)" */
  ja: { suffix: "のコピー", numberSeparator: "" },
  /** "Document", "Document copy", "Document copy (2)" */
  en: { suffix: " copy", numberSeparator: " " },
} as const satisfies Record<string, CopyNameOptions>;

// 文字列はサフィックスのみの指定として扱う（従来の呼び出しとの互換）
function resolveOptions(
  options: string | CopyNameOptions,
): Required<CopyNameOptions> {
  if (typeof options === "string") {
    return { suffix: options, numberSeparator: "" };
  }
  return {
    suffix: options.suffix ?? presets.ja.suffix,
    numberSeparator: options.numberSeparator ?? presets.ja.numberSeparator,
  };
}

/**
 * 既存の名前と重複しない名前を返す（状態を持たない版）。
 * 規則は CopyNameManager.addCopy と同じで、空いている最小の番号を使う。
 *
 * @example
 * getUniqueName("Document", ["Document"], presets.en); // "Document copy"
 * getUniqueName("Document", ["Document", "Document copy"], presets.en); // "Document copy (2)"
 */
function getUniqueName(
  name: string,
  existingNames: Iterable<string>,
  options: string | CopyNameOptions = {},
): string {
  const { suffix, numberSeparator } = resolveOptions(options);
  const taken = new Set(existingNames);
  if (!taken.has(name)) return name;
  const firstCopy = `${name}${suffix}`;
  if (!taken.has(firstCopy)) return firstCopy;
  // taken は有限なので、このループは taken.size + 2 回以内に必ず終わる
  for (let n = 2; ; n++) {
    const candidate = `${name}${suffix}${numberSeparator}(${n})`;
    if (!taken.has(candidate)) return candidate;
  }
}

class CopyNameManager {
  private copyNumbers: Record<string, Set<number>>;
  private copies: string[];
  private copiesSet: Set<string>;
  private copySuffix: string;
  private escapedSuffix: string;
  private numberSeparator: string;
  // 番号付きの名前に一致させるための "サフィックス + 区切り" のエスケープ済み文字列
  private escapedNumbered: string;

  constructor(
    initialNames: string[] = [],
    options: string | CopyNameOptions = presets.ja,
  ) {
    const { suffix, numberSeparator } = resolveOptions(options);
    this.copyNumbers = {};
    this.copies = [];
    this.copiesSet = new Set();
    this.copySuffix = suffix;
    this.escapedSuffix = this.escapeRegExp(suffix);
    this.numberSeparator = numberSeparator;
    this.escapedNumbered = this.escapeRegExp(suffix + numberSeparator);

    initialNames.forEach((name) => {
      this.addCopy(name);
    });
  }

  private escapeRegExp(string: string): string {
    return string.replace(/[.*+\-?^${}()|[\]\\]/g, "\\$&");
  }

  private generateUniqueName(name: string): string {
    const baseName = name.replace(
      new RegExp(`${this.escapedSuffix}(\\d*)$`),
      "",
    );
    if (!this.copyNumbers[baseName]) {
      this.copyNumbers[baseName] = new Set<number>();
    }

    let newCopyName: string;

    if (this.copiesSet.has(name)) {
      if (!this.copyNumbers[name]?.has(1)) {
        newCopyName = `${name}${this.copySuffix}`;
        this.copyNumbers[name]?.add(1);
      } else {
        let nextCopyNumber = 2;
        while (this.copyNumbers[name]?.has(nextCopyNumber)) {
          nextCopyNumber++;
        }
        newCopyName = `${name}${this.copySuffix}${this.numberSeparator}(${nextCopyNumber})`;
        this.copyNumbers[name]?.add(nextCopyNumber);
      }
    } else {
      newCopyName = name;
    }

    let copyNumber = 1;
    while (this.copiesSet.has(newCopyName)) {
      copyNumber++;
      newCopyName = `${name}${this.copySuffix}${this.numberSeparator}(${copyNumber})`;
    }

    return newCopyName;
  }

  private untrackCopy(name: string): void {
    const baseName = name
      .replace(new RegExp(`${this.escapedNumbered}\\(\\d+\\)$`), "")
      .replace(new RegExp(`${this.escapedSuffix}$`), "");

    if (name === baseName) return;

    const match = name.match(
      new RegExp(`${this.escapedNumbered}\\((\\d+)\\)$`),
    );
    const copyNumber = match ? parseInt(match[1] || "", 10) : 1;

    this.copyNumbers[baseName]?.delete(copyNumber);
  }

  private getCopyNumber(name: string, baseName: string): number {
    if (name === baseName) return 0;
    const match = name.match(
      new RegExp(`${this.escapedNumbered}\\((\\d+)\\)$`),
    );
    return match ? parseInt(match[1]!, 10) : 1;
  }

  private findInsertIndex(newCopyName: string): number {
    const baseName = newCopyName
      .replace(new RegExp(`${this.escapedNumbered}\\(\\d+\\)$`), "")
      .replace(new RegExp(`${this.escapedSuffix}$`), "");

    if (newCopyName === baseName) return -1;

    const newNumber = this.getCopyNumber(newCopyName, baseName);

    return this.copies.findIndex((copy) => {
      const copyBase = copy
        .replace(new RegExp(`${this.escapedNumbered}\\(\\d+\\)$`), "")
        .replace(new RegExp(`${this.escapedSuffix}$`), "");
      if (copyBase !== baseName) return false;
      return this.getCopyNumber(copy, copyBase) > newNumber;
    });
  }

  addCopy(name: string): string {
    const newCopyName = this.generateUniqueName(name);
    const insertIndex = this.findInsertIndex(newCopyName);
    if (insertIndex === -1) {
      this.copies.push(newCopyName);
    } else {
      this.copies.splice(insertIndex, 0, newCopyName);
    }
    this.copiesSet.add(newCopyName);
    return newCopyName;
  }

  removeCopy(name: string): boolean {
    const index = this.copies.indexOf(name);
    if (index === -1) return false;

    this.copies.splice(index, 1);
    this.copiesSet.delete(name);
    this.untrackCopy(name);

    return true;
  }

  renameCopy(from: string, to: string): string | false {
    const index = this.copies.indexOf(from);
    if (index === -1) return false;

    this.copiesSet.delete(from);
    this.untrackCopy(from);

    const newName = this.generateUniqueName(to);

    this.copies[index] = newName;
    this.copiesSet.add(newName);

    return newName;
  }

  getCopies(): string[] {
    return [...this.copies];
  }

  getCopySuffix(): string {
    return this.copySuffix;
  }

  hasCopy(name: string): boolean {
    return this.copiesSet.has(name);
  }

  get size(): number {
    return this.copies.length;
  }

  clear(): void {
    this.copies = [];
    this.copiesSet = new Set();
    this.copyNumbers = {};
  }
}

export { CopyNameManager, getUniqueName, presets };
export type { CopyNameOptions };
