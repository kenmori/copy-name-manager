/** コピー名の命名規則 */
type CopyNameOptions = {
  /** 名前の後ろに付けるサフィックス。既定値は "のコピー" */
  suffix?: string;
  /** サフィックスと番号の間に入れる文字列。既定値は "" */
  numberSeparator?: string;
  /** 番号を "(N)" のように括弧で囲むか。既定値は true */
  numberParens?: boolean;
  /** 拡張子の前にサフィックスを入れるか（"a.txt" -> "aのコピー.txt"）。既定値は false */
  keepExtension?: boolean;
  /** コピー名を元にしたとき、元の名前と番号から次の番号を決めるか。既定値は false */
  resolveCopyBase?: boolean;
};

const macosJa = {
  suffix: "のコピー",
  numberSeparator: "",
  numberParens: false,
  keepExtension: true,
  resolveCopyBase: true,
} as const satisfies CopyNameOptions;

const macosEn = {
  suffix: " copy",
  numberSeparator: " ",
  numberParens: false,
  keepExtension: true,
  resolveCopyBase: true,
} as const satisfies CopyNameOptions;

/** よく使う命名規則のプリセット */
const presets = {
  /** "Document", "Documentのコピー", "Documentのコピー(2)" */
  ja: { suffix: "のコピー", numberSeparator: "" },
  /** "Document", "Document copy", "Document copy (2)" */
  en: { suffix: " copy", numberSeparator: " " },
  /** macOS Finder の「複製」に合わせた規則 */
  macos: {
    /** "a.txt", "aのコピー.txt", "aのコピー2.txt" */
    ja: macosJa,
    /** "a.txt", "a copy.txt", "a copy 2.txt" */
    en: macosEn,
  },
} as const satisfies {
  ja: CopyNameOptions;
  en: CopyNameOptions;
  macos: { ja: CopyNameOptions; en: CopyNameOptions };
};

// 解決済みの規則と、名前の解析に使う正規表現
type Rules = Required<CopyNameOptions> & {
  suffixRe: RegExp;
  numberedRe: RegExp;
};

function escapeRegExp(string: string): string {
  return string.replace(/[.*+\-?^${}()|[\]\\]/g, "\\$&");
}

// 文字列はサフィックスのみの指定として扱う（従来の呼び出しとの互換）
function resolveOptions(options: string | CopyNameOptions): Rules {
  const o: CopyNameOptions =
    typeof options === "string"
      ? { suffix: options, numberSeparator: "" }
      : options;
  const suffix = o.suffix ?? presets.ja.suffix;
  const numberSeparator = o.numberSeparator ?? presets.ja.numberSeparator;
  const numberParens = o.numberParens ?? true;
  const escapedNumbered = escapeRegExp(suffix + numberSeparator);
  return {
    suffix,
    numberSeparator,
    numberParens,
    keepExtension: o.keepExtension ?? false,
    resolveCopyBase: o.resolveCopyBase ?? false,
    suffixRe: new RegExp(`${escapeRegExp(suffix)}$`),
    // 括弧なしでは Finder に合わせて 0 を番号とみなさない（"01" は 1）
    numberedRe: numberParens
      ? new RegExp(`${escapedNumbered}\\((\\d+)\\)$`)
      : new RegExp(`${escapedNumbered}(0*[1-9]\\d*)$`),
  };
}

// 拡張子の判定は近似: 英字を含む 1〜8 文字の英数字と、.tar.gz などの二重拡張子
function splitExtension(name: string, rules: Rules): [string, string] {
  if (!rules.keepExtension) return [name, ""];
  const m =
    name.match(/^(.+)(\.tar\.(?:gz|bz2|xz))$/i) ??
    name.match(/^(.+)(\.(?=[A-Za-z0-9]*[A-Za-z])[A-Za-z0-9]{1,8})$/);
  return m ? [m[1]!, m[2]!] : [name, ""];
}

// 名前を「元の名前・拡張子・番号」に分ける。番号は 0 が元の名前、1 がサフィックスのみ
function parseName(
  name: string,
  rules: Rules,
): { base: string; ext: string; n: number } {
  const [stem, ext] = splitExtension(name, rules);
  const m = stem.match(rules.numberedRe);
  if (m) {
    return { base: stem.slice(0, m.index), ext, n: parseInt(m[1]!, 10) };
  }
  const base = stem.replace(rules.suffixRe, "");
  return { base, ext, n: base === stem ? 0 : 1 };
}

function formatName(base: string, ext: string, n: number, rules: Rules) {
  if (n === 0) return base + ext;
  if (n === 1) return base + rules.suffix + ext;
  const num = rules.numberParens ? `(${n})` : `${n}`;
  return base + rules.suffix + rules.numberSeparator + num + ext;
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
  return findUniqueName(name, new Set(existingNames), resolveOptions(options));
}

// getUniqueName と CopyNameManager で共有する命名ロジック（taken はコピーせず参照するだけ）
function findUniqueName(
  name: string,
  taken: ReadonlySet<string>,
  rules: Rules,
): string {
  if (!taken.has(name)) return name;
  let base: string;
  let ext: string;
  let start = 1;
  if (rules.resolveCopyBase) {
    // Finder と同じく、コピー名からは元の名前を求め、自分より大きい番号を探す
    const parsed = parseName(name, rules);
    ({ base, ext } = parsed);
    start = parsed.n + 1;
  } else {
    [base, ext] = splitExtension(name, rules);
  }
  // taken は有限なので、このループは start + taken.size + 1 回以内に必ず終わる
  for (let n = start; ; n++) {
    const candidate = formatName(base, ext, n, rules);
    if (!taken.has(candidate)) return candidate;
  }
}

class CopyNameManager {
  private copies: string[];
  private copiesSet: Set<string>;
  private rules: Rules;

  constructor(
    initialNames: string[] = [],
    options: string | CopyNameOptions = presets.ja,
  ) {
    this.copies = [];
    this.copiesSet = new Set();
    this.rules = resolveOptions(options);

    initialNames.forEach((name) => {
      this.addCopy(name);
    });
  }

  // 並び順のグループ。番号付きの名前はさらにサフィックスを 1 つ外す（従来の並び順との互換）
  private getGroup(name: string) {
    const { base, ext, n } = parseName(name, this.rules);
    const group = n >= 2 ? base.replace(this.rules.suffixRe, "") : base;
    return { group, ext, n };
  }

  private findInsertIndex(newCopyName: string): number {
    const target = this.getGroup(newCopyName);
    if (target.n === 0) return -1;

    return this.copies.findIndex((copy) => {
      const c = this.getGroup(copy);
      return c.group === target.group && c.ext === target.ext && c.n > target.n;
    });
  }

  addCopy(name: string): string {
    const newCopyName = findUniqueName(name, this.copiesSet, this.rules);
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

    return true;
  }

  renameCopy(from: string, to: string): string | false {
    const index = this.copies.indexOf(from);
    if (index === -1) return false;

    this.copiesSet.delete(from);

    const newName = findUniqueName(to, this.copiesSet, this.rules);

    this.copies[index] = newName;
    this.copiesSet.add(newName);

    return newName;
  }

  getCopies(): string[] {
    return [...this.copies];
  }

  getCopySuffix(): string {
    return this.rules.suffix;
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
  }
}

export { CopyNameManager, getUniqueName, presets };
export type { CopyNameOptions };
