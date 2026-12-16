/* Pure text counting and inline-diff helpers shared by the page and tests. */
(function attachCorpusCore(root, factory) {
  "use strict";
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.CorpusCore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createCorpusCore() {
  "use strict";

  const HAN_CHARACTER = /[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/u;
  const PUNCTUATION = /\p{P}/u;
  const WHITESPACE = /\s/gu;

  function normalizeNewlines(value) {
    return String(value == null ? "" : value).replace(/\r\n?/g, "\n");
  }

  function splitParagraphs(value) {
    return normalizeNewlines(value)
      .split("\n")
      .map(function trimLine(line) {
        return line.trim();
      })
      .filter(Boolean);
  }

  /**
   * Primary count = all non-whitespace Unicode characters, including punctuation.
   * Hanzi count excludes punctuation, digits and Latin letters for a second lens.
   */
  function countText(value) {
    const visible = Array.from(normalizeNewlines(value).replace(WHITESPACE, ""));
    let hanzi = 0;
    let punctuation = 0;
    for (const character of visible) {
      if (HAN_CHARACTER.test(character)) {
        hanzi += 1;
      } else if (PUNCTUATION.test(character)) {
        punctuation += 1;
      }
    }
    return {
      total: visible.length,
      hanzi: hanzi,
      punctuation: punctuation,
      other: visible.length - hanzi - punctuation,
    };
  }

  function pushOperation(operations, type, text) {
    if (!text) {
      return;
    }
    const previous = operations[operations.length - 1];
    if (previous && previous.type === type) {
      previous.text += text;
    } else {
      operations.push({ type: type, text: text });
    }
  }

  /**
   * Character-level LCS diff. Output types are equal, delete and insert.
   * Consecutive non-equal operations are normalized to delete-before-insert.
   */
  function diffChars(beforeValue, afterValue) {
    const before = Array.from(normalizeNewlines(beforeValue));
    const after = Array.from(normalizeNewlines(afterValue));
    const beforeLength = before.length;
    const afterLength = after.length;
    const lcs = Array.from({ length: beforeLength + 1 }, function createRow() {
      return new Uint32Array(afterLength + 1);
    });

    for (let i = beforeLength - 1; i >= 0; i -= 1) {
      for (let j = afterLength - 1; j >= 0; j -= 1) {
        lcs[i][j] =
          before[i] === after[j]
            ? lcs[i + 1][j + 1] + 1
            : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
      }
    }

    const rawOperations = [];
    let i = 0;
    let j = 0;
    while (i < beforeLength && j < afterLength) {
      if (before[i] === after[j]) {
        pushOperation(rawOperations, "equal", before[i]);
        i += 1;
        j += 1;
      } else if (lcs[i + 1][j] >= lcs[i][j + 1]) {
        pushOperation(rawOperations, "delete", before[i]);
        i += 1;
      } else {
        pushOperation(rawOperations, "insert", after[j]);
        j += 1;
      }
    }
    while (i < beforeLength) {
      pushOperation(rawOperations, "delete", before[i]);
      i += 1;
    }
    while (j < afterLength) {
      pushOperation(rawOperations, "insert", after[j]);
      j += 1;
    }

    const normalized = [];
    let cursor = 0;
    while (cursor < rawOperations.length) {
      if (rawOperations[cursor].type === "equal") {
        pushOperation(normalized, "equal", rawOperations[cursor].text);
        cursor += 1;
        continue;
      }
      let deleted = "";
      let inserted = "";
      while (cursor < rawOperations.length && rawOperations[cursor].type !== "equal") {
        if (rawOperations[cursor].type === "delete") {
          deleted += rawOperations[cursor].text;
        } else {
          inserted += rawOperations[cursor].text;
        }
        cursor += 1;
      }
      pushOperation(normalized, "delete", deleted);
      pushOperation(normalized, "insert", inserted);
    }
    return normalized;
  }

  function lcsLength(a, b) {
    const aLength = a.length;
    const bLength = b.length;
    if (!aLength || !bLength) {
      return 0;
    }
    let previous = new Uint32Array(bLength + 1);
    let current = new Uint32Array(bLength + 1);
    for (let i = 1; i <= aLength; i += 1) {
      current.fill(0);
      for (let j = 1; j <= bLength; j += 1) {
        current[j] =
          a[i - 1] === b[j - 1]
            ? previous[j - 1] + 1
            : Math.max(previous[j], current[j - 1]);
      }
      const swap = previous;
      previous = current;
      current = swap;
    }
    return previous[bLength];
  }

  function paragraphSimilarity(a, b) {
    const left = Array.from(a);
    const right = Array.from(b);
    const longest = Math.max(left.length, right.length);
    return longest === 0 ? 1 : lcsLength(left, right) / longest;
  }

  /**
   * Align paragraphs globally so an omitted or inserted paragraph stays visible
   * instead of being forced into a misleading neighbor-to-neighbor comparison.
   */
  function alignParagraphs(originalValue, modifiedValue) {
    const original = splitParagraphs(originalValue);
    const modified = splitParagraphs(modifiedValue);
    const originalLength = original.length;
    const modifiedLength = modified.length;
    const gapCost = 0.65;
    const minimumSimilarity = 0.18;
    const costs = Array.from({ length: originalLength + 1 }, function createRow() {
      return new Float64Array(modifiedLength + 1);
    });
    const moves = Array.from({ length: originalLength + 1 }, function createRow() {
      return new Uint8Array(modifiedLength + 1);
    });

    for (let i = originalLength - 1; i >= 0; i -= 1) {
      costs[i][modifiedLength] = (originalLength - i) * gapCost;
      moves[i][modifiedLength] = 1;
    }
    for (let j = modifiedLength - 1; j >= 0; j -= 1) {
      costs[originalLength][j] = (modifiedLength - j) * gapCost;
      moves[originalLength][j] = 2;
    }

    for (let i = originalLength - 1; i >= 0; i -= 1) {
      for (let j = modifiedLength - 1; j >= 0; j -= 1) {
        let bestCost = Number.POSITIVE_INFINITY;
        let move = 0;
        const similarity = paragraphSimilarity(original[i], modified[j]);
        if (similarity >= minimumSimilarity) {
          bestCost = costs[i + 1][j + 1] + (1 - similarity);
          move = 3;
        }
        const deleteCost = costs[i + 1][j] + gapCost;
        if (deleteCost < bestCost - 1e-9) {
          bestCost = deleteCost;
          move = 1;
        }
        const insertCost = costs[i][j + 1] + gapCost;
        if (insertCost < bestCost - 1e-9) {
          bestCost = insertCost;
          move = 2;
        }
        costs[i][j] = bestCost;
        moves[i][j] = move;
      }
    }

    const blocks = [];
    let i = 0;
    let j = 0;
    while (i < originalLength || j < modifiedLength) {
      const move = moves[i][j];
      if (move === 3) {
        blocks.push({
          type: "replace",
          original: original[i],
          modified: modified[j],
        });
        i += 1;
        j += 1;
      } else if (move === 1) {
        blocks.push({ type: "delete", original: original[i], modified: "" });
        i += 1;
      } else {
        blocks.push({ type: "insert", original: "", modified: modified[j] });
        j += 1;
      }
    }
    return blocks;
  }

  return {
    alignParagraphs: alignParagraphs,
    countText: countText,
    diffChars: diffChars,
    normalizeNewlines: normalizeNewlines,
    paragraphSimilarity: paragraphSimilarity,
    splitParagraphs: splitParagraphs,
  };
});
