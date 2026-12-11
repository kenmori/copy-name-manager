import { describe, it, expect, beforeEach } from "vitest";
import {
  CopyNameManager,
  getUniqueName,
  presets,
} from "./copy-name-manager.js";

describe("CopyNameManager", () => {
  let copyNameManager: CopyNameManager;

  beforeEach(() => {
    copyNameManager = new CopyNameManager();
  });

  it("should add a copy with the same name if it is the first copy", () => {
    const copyName = copyNameManager.addCopy("Document");
    expect(copyName).toBe("Document");
    expect(copyNameManager.getCopies()).toEqual(["Document"]);
  });

  it('should add a copy with "のコピー" when the name already exists', () => {
    copyNameManager.addCopy("Document");
    const copyName = copyNameManager.addCopy("Document");
    expect(copyName).toBe("Documentのコピー");
    expect(copyNameManager.getCopies()).toEqual([
      "Document",
      "Documentのコピー",
    ]);
  });

  it('should add a copy with "のコピー(2)" when "のコピー" already exists', () => {
    copyNameManager.addCopy("Document");
    copyNameManager.addCopy("Document");
    const copyName = copyNameManager.addCopy("Document");
    expect(copyName).toBe("Documentのコピー(2)");
    expect(copyNameManager.getCopies()).toEqual([
      "Document",
      "Documentのコピー",
      "Documentのコピー(2)",
    ]);
  });

  it("should correctly handle removing a copy", () => {
    copyNameManager.addCopy("Document");
    copyNameManager.addCopy("Document");
    const removed = copyNameManager.removeCopy("Documentのコピー");
    expect(removed).toBe(true);
    expect(copyNameManager.getCopies()).toEqual(["Document"]);
  });

  it("should not remove a copy if the name does not exist", () => {
    const removed = copyNameManager.removeCopy("NonExistentCopy");
    expect(removed).toBe(false);
  });

  it("should correctly reuse deleted copy number", () => {
    copyNameManager.addCopy("Document");
    copyNameManager.addCopy("Document");
    copyNameManager.addCopy("Document");
    expect(copyNameManager.getCopies()).toEqual([
      "Document",
      "Documentのコピー",
      "Documentのコピー(2)",
    ]);
    copyNameManager.removeCopy("Documentのコピー");
    const copyName = copyNameManager.addCopy("Document");
    expect(copyName).toBe("Documentのコピー");
    expect(copyNameManager.getCopies()).toEqual([
      "Document",
      "Documentのコピー",
      "Documentのコピー(2)",
    ]);
  });

  it("should return all copies correctly", () => {
    copyNameManager.addCopy("Document");
    copyNameManager.addCopy("Document");
    copyNameManager.addCopy("Document");
    expect(copyNameManager.getCopies()).toEqual([
      "Document",
      "Documentのコピー",
      "Documentのコピー(2)",
    ]);
  });

  it("should return all copies even if remove origin name", () => {
    copyNameManager = new CopyNameManager(["Document", "Documentのコピー"]);
    copyNameManager.removeCopy("Document");
    copyNameManager.addCopy("Document");
    copyNameManager.addCopy("Document");
    expect(copyNameManager.getCopies()).toEqual([
      "Documentのコピー",
      "Document",
      "Documentのコピー(2)",
    ]);
  });

  it("should create the same copies after deleting all and recreating", () => {
    // 最初に3つのコピーを作成
    copyNameManager.addCopy("Document");
    copyNameManager.addCopy("Document");
    copyNameManager.addCopy("Document");

    // すべてのコピーを削除
    copyNameManager.removeCopy("Document");
    copyNameManager.removeCopy("Documentのコピー");
    copyNameManager.removeCopy("Documentのコピー(2)");

    // 再度3つのコピーを作成
    const copyName1 = copyNameManager.addCopy("Document");
    const copyName2 = copyNameManager.addCopy("Document");
    const copyName3 = copyNameManager.addCopy("Document");

    // 同じ名前になるか確認
    expect(copyName1).toBe("Document");
    expect(copyName2).toBe("Documentのコピー");
    expect(copyName3).toBe("Documentのコピー(2)");
    expect(copyNameManager.getCopies()).toEqual([
      "Document",
      "Documentのコピー",
      "Documentのコピー(2)",
    ]);
  });

  it('should default to "のコピー" if no copy suffix is provided', () => {
    const copyNameManager = new CopyNameManager();
    expect(copyNameManager.getCopySuffix()).toBe("のコピー");
  });
  it("should set the copy suffix correctly", () => {
    const copyNameManager = new CopyNameManager([], "のコピー");
    expect(copyNameManager.getCopySuffix()).toBe("のコピー");
  });

  describe("カスタムサフィックス", () => {
    it("カスタムサフィックスで最初のコピー名を生成できる", () => {
      const manager = new CopyNameManager([], " copy");
      manager.addCopy("Document");
      const copyName = manager.addCopy("Document");
      expect(copyName).toBe("Document copy");
      expect(manager.getCopies()).toEqual(["Document", "Document copy"]);
    });

    it("カスタムサフィックスで(2)以降のコピーを生成できる", () => {
      const manager = new CopyNameManager([], " copy");
      manager.addCopy("Document");
      manager.addCopy("Document");
      const copyName = manager.addCopy("Document");
      expect(copyName).toBe("Document copy(2)");
    });

    it("カスタムサフィックスのコピーを削除して再追加できる", () => {
      const manager = new CopyNameManager([], " copy");
      manager.addCopy("Document");
      manager.addCopy("Document");
      manager.removeCopy("Document copy");
      const copyName = manager.addCopy("Document");
      expect(copyName).toBe("Document copy");
    });
  });

  describe("複数の異なるベース名", () => {
    it("異なるベース名のコピーが独立して管理される", () => {
      copyNameManager.addCopy("Document");
      copyNameManager.addCopy("Image");
      copyNameManager.addCopy("Document");
      copyNameManager.addCopy("Image");
      expect(copyNameManager.getCopies()).toEqual([
        "Document",
        "Image",
        "Documentのコピー",
        "Imageのコピー",
      ]);
    });

    it("一方の名前を削除しても他方のコピーには影響しない", () => {
      copyNameManager.addCopy("Document");
      copyNameManager.addCopy("Image");
      copyNameManager.addCopy("Document");
      copyNameManager.removeCopy("Document");
      const newCopy = copyNameManager.addCopy("Document");
      expect(newCopy).toBe("Document");
      expect(copyNameManager.getCopies()).toContain("Image");
    });

    it("前方一致する異なる名前が独立して管理される", () => {
      copyNameManager.addCopy("Doc");
      copyNameManager.addCopy("Document");
      copyNameManager.addCopy("Doc");
      copyNameManager.addCopy("Document");
      expect(copyNameManager.getCopies()).toEqual([
        "Doc",
        "Document",
        "Docのコピー",
        "Documentのコピー",
      ]);
    });
  });

  describe("多数のコピー", () => {
    it("5つのコピーを順番に生成できる", () => {
      for (let i = 0; i < 5; i++) copyNameManager.addCopy("Document");
      expect(copyNameManager.getCopies()).toEqual([
        "Document",
        "Documentのコピー",
        "Documentのコピー(2)",
        "Documentのコピー(3)",
        "Documentのコピー(4)",
      ]);
    });

    it("(2)を削除後に追加すると(2)が再利用される", () => {
      for (let i = 0; i < 4; i++) copyNameManager.addCopy("Document");
      copyNameManager.removeCopy("Documentのコピー(2)");
      const copyName = copyNameManager.addCopy("Document");
      expect(copyName).toBe("Documentのコピー(2)");
    });

    it("中間の複数コピーを削除後に最小の欠番から再利用される", () => {
      for (let i = 0; i < 5; i++) copyNameManager.addCopy("Document");
      copyNameManager.removeCopy("Documentのコピー(2)");
      copyNameManager.removeCopy("Documentのコピー(3)");
      const copyName = copyNameManager.addCopy("Document");
      expect(copyName).toBe("Documentのコピー(2)");
    });
  });

  describe("コンストラクタ初期値", () => {
    it("初期値に同一名を複数渡すと連番コピーが生成される", () => {
      const manager = new CopyNameManager(["File", "File", "File"]);
      expect(manager.getCopies()).toEqual([
        "File",
        "Fileのコピー",
        "Fileのコピー(2)",
      ]);
    });

    it("初期値から続けてコピーを追加できる", () => {
      const manager = new CopyNameManager(["File", "File"]);
      const copyName = manager.addCopy("File");
      expect(copyName).toBe("Fileのコピー(2)");
    });

    it("初期値からコピーを削除して再追加できる", () => {
      const manager = new CopyNameManager(["File", "File", "File"]);
      manager.removeCopy("Fileのコピー");
      const copyName = manager.addCopy("File");
      expect(copyName).toBe("Fileのコピー");
    });
  });

  describe("エッジケース", () => {
    it("サフィックスを含む名前をそのまま追加できる", () => {
      const copyName = copyNameManager.addCopy("Documentのコピー");
      expect(copyName).toBe("Documentのコピー");
      expect(copyNameManager.getCopies()).toEqual(["Documentのコピー"]);
    });

    it("サフィックスを含む名前が既に存在する場合にさらにサフィックスを付与する", () => {
      copyNameManager.addCopy("Documentのコピー");
      const copyName = copyNameManager.addCopy("Documentのコピー");
      expect(copyName).toBe("Documentのコピーのコピー");
    });

    it("数字を含む名前を正しく処理できる", () => {
      copyNameManager.addCopy("File2");
      const copyName = copyNameManager.addCopy("File2");
      expect(copyName).toBe("File2のコピー");
      expect(copyNameManager.getCopies()).toEqual(["File2", "File2のコピー"]);
    });

    it("スペースを含む名前を正しく処理できる", () => {
      copyNameManager.addCopy("My Document");
      const copyName = copyNameManager.addCopy("My Document");
      expect(copyName).toBe("My Documentのコピー");
    });

    it("addCopyの戻り値はgetCopiesに含まれる", () => {
      copyNameManager.addCopy("Document");
      copyNameManager.addCopy("Document");
      const copyName = copyNameManager.addCopy("Document");
      expect(copyNameManager.getCopies()).toContain(copyName);
    });
  });

  describe("getCopies の不変性", () => {
    it("戻り値を変更しても内部状態に影響しない", () => {
      copyNameManager.addCopy("Document");
      const copies = copyNameManager.getCopies();
      copies.push("外部から追加");
      expect(copyNameManager.getCopies()).toEqual(["Document"]);
      expect(copyNameManager.size).toBe(1);
    });
  });

  describe("removeCopy のベース名削除バグ修正", () => {
    it("ベース名を削除してもコピーの番号追跡が壊れない", () => {
      copyNameManager.addCopy("Document");
      copyNameManager.addCopy("Document");
      copyNameManager.addCopy("Document");
      // ["Document", "Documentのコピー", "Documentのコピー(2)"]
      copyNameManager.removeCopy("Document");
      copyNameManager.addCopy("Document");
      // 次のaddCopyは "Documentのコピー" を試みるが既存のため "Documentのコピー(3)" になる
      const newCopy = copyNameManager.addCopy("Document");
      expect(copyNameManager.getCopies()).toContain("Documentのコピー");
      expect(copyNameManager.getCopies()).toContain("Documentのコピー(2)");
      expect(newCopy).not.toBe("Documentのコピー");
      expect(newCopy).not.toBe("Documentのコピー(2)");
    });
  });

  describe("hasCopy", () => {
    it("存在するコピーに対して true を返す", () => {
      copyNameManager.addCopy("Document");
      expect(copyNameManager.hasCopy("Document")).toBe(true);
    });

    it("存在しないコピーに対して false を返す", () => {
      expect(copyNameManager.hasCopy("Document")).toBe(false);
    });

    it("削除後は false を返す", () => {
      copyNameManager.addCopy("Document");
      copyNameManager.removeCopy("Document");
      expect(copyNameManager.hasCopy("Document")).toBe(false);
    });
  });

  describe("size", () => {
    it("初期状態は 0 を返す", () => {
      expect(copyNameManager.size).toBe(0);
    });

    it("addCopy のたびに増加する", () => {
      copyNameManager.addCopy("Document");
      expect(copyNameManager.size).toBe(1);
      copyNameManager.addCopy("Document");
      expect(copyNameManager.size).toBe(2);
    });

    it("removeCopy のたびに減少する", () => {
      copyNameManager.addCopy("Document");
      copyNameManager.addCopy("Document");
      copyNameManager.removeCopy("Document");
      expect(copyNameManager.size).toBe(1);
    });
  });

  describe("clear", () => {
    it("全てのコピーを削除する", () => {
      copyNameManager.addCopy("Document");
      copyNameManager.addCopy("Document");
      copyNameManager.clear();
      expect(copyNameManager.getCopies()).toEqual([]);
      expect(copyNameManager.size).toBe(0);
    });

    it("clear 後に同じ名前を再追加できる", () => {
      copyNameManager.addCopy("Document");
      copyNameManager.addCopy("Document");
      copyNameManager.clear();
      const name = copyNameManager.addCopy("Document");
      expect(name).toBe("Document");
      expect(copyNameManager.getCopies()).toEqual(["Document"]);
    });
  });

  describe("renameCopy", () => {
    it("存在しない名前を変更しようとすると false を返す", () => {
      expect(copyNameManager.renameCopy("存在しない", "新しい名前")).toBe(
        false,
      );
    });

    it("コピーを別の名前に変更できる", () => {
      copyNameManager.addCopy("Document");
      const result = copyNameManager.renameCopy("Document", "Report");
      expect(result).toBe("Report");
      expect(copyNameManager.getCopies()).toEqual(["Report"]);
    });

    it("変更後も同じ位置を保持する", () => {
      copyNameManager.addCopy("Document");
      copyNameManager.addCopy("Document");
      copyNameManager.addCopy("Document");
      // ["Document", "Documentのコピー", "Documentのコピー(2)"]
      copyNameManager.renameCopy("Documentのコピー", "Report");
      expect(copyNameManager.getCopies()[1]).toBe("Report");
    });

    it("変更先の名前が既に存在する場合はサフィックスを付与する", () => {
      copyNameManager.addCopy("Document");
      copyNameManager.addCopy("Report");
      const result = copyNameManager.renameCopy("Document", "Report");
      expect(result).toBe("Reportのコピー");
      expect(copyNameManager.getCopies()).toEqual(["Reportのコピー", "Report"]);
    });

    it("同じ名前への変更はそのまま返す", () => {
      copyNameManager.addCopy("Document");
      const result = copyNameManager.renameCopy("Document", "Document");
      expect(result).toBe("Document");
      expect(copyNameManager.getCopies()).toEqual(["Document"]);
    });

    it("変更後に元の名前でコピーを追加できる", () => {
      copyNameManager.addCopy("Document");
      copyNameManager.addCopy("Document");
      // ["Document", "Documentのコピー"]
      copyNameManager.renameCopy("Document", "Report");
      // ["Report", "Documentのコピー"]
      const name = copyNameManager.addCopy("Document");
      expect(name).toBe("Document");
    });
  });
});

describe("getCopies の並び順（README に記載の仕様）", () => {
  it("削除して追加し直した元の名前は末尾に並ぶ", () => {
    const manager = new CopyNameManager(["A", "A", "A"]);
    manager.removeCopy("A");
    manager.addCopy("A");
    expect(manager.getCopies()).toEqual(["Aのコピー", "Aのコピー(2)", "A"]);
  });

  it("番号付きのコピーは同じ元の名前の中で番号順に差し込まれる", () => {
    const manager = new CopyNameManager(["A", "A", "A", "A"]);
    manager.removeCopy("Aのコピー(2)");
    manager.addCopy("A");
    expect(manager.getCopies()).toEqual([
      "A",
      "Aのコピー",
      "Aのコピー(2)",
      "Aのコピー(3)",
    ]);
  });
});

describe("英語プリセット (presets.en)", () => {
  it("番号の前にスペースが入る英語の形式で命名する", () => {
    const manager = new CopyNameManager([], presets.en);
    manager.addCopy("Document");
    manager.addCopy("Document");
    manager.addCopy("Document");
    expect(manager.getCopies()).toEqual([
      "Document",
      "Document copy",
      "Document copy (2)",
    ]);
  });

  it("削除で空いた番号を再利用し、順序も番号順に保つ", () => {
    const manager = new CopyNameManager(
      ["Document", "Document", "Document", "Document"],
      presets.en,
    );
    expect(manager.removeCopy("Document copy (2)")).toBe(true);
    expect(manager.addCopy("Document")).toBe("Document copy (2)");
    expect(manager.getCopies()).toEqual([
      "Document",
      "Document copy",
      "Document copy (2)",
      "Document copy (3)",
    ]);
  });

  it("文字列でサフィックスを渡す従来の呼び出しは区切り無しのまま変わらない", () => {
    const manager = new CopyNameManager(
      ["Document", "Document", "Document"],
      " copy",
    );
    expect(manager.getCopies()).toEqual([
      "Document",
      "Document copy",
      "Document copy(2)",
    ]);
  });

  it("presets.ja はデフォルトと同じ出力になる", () => {
    const manager = new CopyNameManager(["A", "A", "A"], presets.ja);
    expect(manager.getCopies()).toEqual(
      new CopyNameManager(["A", "A", "A"]).getCopies(),
    );
  });
});

describe("getUniqueName", () => {
  it("重複が無ければ名前をそのまま返す", () => {
    expect(getUniqueName("Document", [])).toBe("Document");
    expect(getUniqueName("Document", ["Other"])).toBe("Document");
  });

  it("重複時はクラスと同じ規則で次の名前を返す", () => {
    expect(getUniqueName("Document", ["Document"])).toBe("Documentのコピー");
    expect(getUniqueName("Document", ["Document", "Documentのコピー"])).toBe(
      "Documentのコピー(2)",
    );
  });

  it("空いている最小の番号を返す", () => {
    expect(
      getUniqueName("Document", [
        "Document",
        "Documentのコピー",
        "Documentのコピー(3)",
      ]),
    ).toBe("Documentのコピー(2)");
  });

  it("英語プリセットを指定できる", () => {
    expect(
      getUniqueName("Document", ["Document", "Document copy"], presets.en),
    ).toBe("Document copy (2)");
  });

  it("Set など任意の Iterable を受け取れ、入力を変更しない", () => {
    const existing = new Set(["Document"]);
    expect(getUniqueName("Document", existing, " copy")).toBe("Document copy");
    expect([...existing]).toEqual(["Document"]);
  });

  it("サフィックスが空文字でも無限ループせず番号付きの名前を返す", () => {
    expect(getUniqueName("Document", ["Document"], "")).toBe("Document(2)");
  });
});

// 期待値は日本語 macOS の Finder で「複製」を実行して確かめた結果
describe("presets.macos.ja", () => {
  const dup = (name: string, existing: string[]) =>
    getUniqueName(name, [name, ...existing], presets.macos.ja);

  it("番号は括弧もスペースも付けず、拡張子の前に入れる", () => {
    const manager = new CopyNameManager([], presets.macos.ja);
    expect(manager.addCopy("Document.txt")).toBe("Document.txt");
    expect(manager.addCopy("Document.txt")).toBe("Documentのコピー.txt");
    expect(manager.addCopy("Document.txt")).toBe("Documentのコピー2.txt");
    expect(manager.addCopy("Document.txt")).toBe("Documentのコピー3.txt");
    expect(manager.getCopies()).toEqual([
      "Document.txt",
      "Documentのコピー.txt",
      "Documentのコピー2.txt",
      "Documentのコピー3.txt",
    ]);
  });

  it("元の名前を複製すると、削除で空いた最小の番号を再利用する", () => {
    expect(
      dup("Document.txt", ["Documentのコピー.txt", "Documentのコピー3.txt"]),
    ).toBe("Documentのコピー2.txt");
    expect(dup("Document.txt", ["Documentのコピー2.txt"])).toBe(
      "Documentのコピー.txt",
    );
  });

  it("コピーを複製すると、自分より大きい番号のうち空いている最小のものを使う", () => {
    const xs = ["X.txt", "Xのコピー.txt", "Xのコピー3.txt", "Xのコピー5.txt"];
    expect(getUniqueName("Xのコピー.txt", xs, presets.macos.ja)).toBe(
      "Xのコピー2.txt",
    );
    expect(getUniqueName("Xのコピー3.txt", xs, presets.macos.ja)).toBe(
      "Xのコピー4.txt",
    );
    expect(dup("Docのコピー3.txt", ["Doc.txt"])).toBe("Docのコピー4.txt");
    expect(dup("Docのコピー3.txt", ["Doc.txt", "Docのコピー4.txt"])).toBe(
      "Docのコピー5.txt",
    );
  });

  it("元の名前が無くても、コピー名を元の名前の続きとして扱う", () => {
    expect(dup("Memoのコピー.txt", [])).toBe("Memoのコピー2.txt");
    expect(dup("Memoのコピー.txt", ["Memoのコピー2.txt"])).toBe(
      "Memoのコピー3.txt",
    );
  });

  it("番号 01 は 1、番号 0 と括弧付きはコピー番号とみなさない", () => {
    expect(dup("Memoのコピー01.txt", [])).toBe("Memoのコピー2.txt");
    expect(dup("Memoのコピー0.txt", [])).toBe("Memoのコピー0のコピー.txt");
    expect(dup("Memoのコピー (2).txt", [])).toBe(
      "Memoのコピー (2)のコピー.txt",
    );
    expect(dup("Photo2.jpg", [])).toBe("Photo2のコピー.jpg");
    expect(dup("Doc copy.txt", [])).toBe("Doc copyのコピー.txt");
  });

  it.each([
    ["archive.tar.gz", "archiveのコピー.tar.gz"],
    ["x.tar.bz2", "xのコピー.tar.bz2"],
    ["x.tar.xz", "xのコピー.tar.xz"],
    ["w.backup.tgz", "w.backupのコピー.tgz"],
    ["Report.final.pdf", "Report.finalのコピー.pdf"],
    ["photo.JPEG", "photoのコピー.JPEG"],
    ["my.folder", "myのコピー.folder"],
    [".hidden", ".hiddenのコピー"],
    ["noext", "noextのコピー"],
    ["name.", "name.のコピー"],
    ["v1.2", "v1.2のコピー"],
    ["v1.2 notes", "v1.2 notesのコピー"],
    ["a.b c", "a.b cのコピー"],
    ["z.unknownext", "z.unknownextのコピー"],
    ["data.verylongextension123", "data.verylongextension123のコピー"],
  ])("拡張子の扱い: %s -> %s", (name, expected) => {
    expect(dup(name, [])).toBe(expected);
  });

  it("既定のプリセットの挙動は変わらない", () => {
    expect(getUniqueName("a.txt", ["a.txt"])).toBe("a.txtのコピー");
    expect(getUniqueName("aのコピー", ["aのコピー"])).toBe("aのコピーのコピー");
  });
});

// 期待値は Finder の言語を英語にして「複製」を実行して確かめた結果
describe("presets.macos.en", () => {
  const dup = (name: string, existing: string[]) =>
    getUniqueName(name, [name, ...existing], presets.macos.en);

  it("番号の前にスペースを入れ、括弧は付けない", () => {
    const manager = new CopyNameManager([], presets.macos.en);
    manager.addCopy("Document.txt");
    expect(manager.addCopy("Document.txt")).toBe("Document copy.txt");
    expect(manager.addCopy("Document.txt")).toBe("Document copy 2.txt");
    expect(manager.addCopy("Document.txt")).toBe("Document copy 3.txt");
  });

  it("元の名前を複製すると空いている最小の番号、コピーを複製すると自分より大きい番号を使う", () => {
    expect(dup("Doc.txt", ["Doc copy.txt", "Doc copy 3.txt"])).toBe(
      "Doc copy 2.txt",
    );
    expect(dup("R copy 3.txt", ["R.txt", "R copy 5.txt"])).toBe("R copy 4.txt");
    expect(dup("Memo copy.txt", [])).toBe("Memo copy 2.txt");
  });

  it.each([
    ["A copy 01.txt", "A copy 2.txt"],
    ["B copy 0.txt", "B copy 0 copy.txt"],
    ["C copy (2).txt", "C copy (2) copy.txt"],
    ["E copy2.txt", "E copy2 copy.txt"],
    ["Photo 2.jpg", "Photo 2 copy.jpg"],
    ["Docのコピー.txt", "Docのコピー copy.txt"],
    ["archive.tar.gz", "archive copy.tar.gz"],
    ["w.backup.tgz", "w.backup copy.tgz"],
    ["Report.final.pdf", "Report.final copy.pdf"],
    ["photo.JPEG", "photo copy.JPEG"],
    ["my.folder", "my copy.folder"],
    [".hidden", ".hidden copy"],
    ["v1.2", "v1.2 copy"],
    ["noext", "noext copy"],
    ["z.unknownext", "z.unknownext copy"],
  ])("%s -> %s", (name, expected) => {
    expect(dup(name, [])).toBe(expected);
  });
});
