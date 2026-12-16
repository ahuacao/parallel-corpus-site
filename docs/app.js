/* Parallel corpus reading desk: hash-routed, dependency-free front end. */
(function startParallelCorpusSite() {
  "use strict";

  const DATA = window.CORPUS_DATA;
  const FRAMEWORKS = window.PROMPT_FRAMEWORKS;
  const Core = window.CorpusCore;
  const app = document.getElementById("app");

  if (!DATA || !FRAMEWORKS || !Core || !app) {
    app.innerHTML =
      '<div class="fatal-panel">页面数据未能加载。请确认 data/corpus.js、data/frameworks.js 和 assets/core.js 与 index.html 位于同一网站目录。</div>';
    return;
  }

  const articles = DATA.articles;
  const articleById = new Map(
    articles.map(function indexArticle(article) {
      return [String(article.id), article];
    }),
  );
  const metricsCache = new Map();

  const state = {
    route: { view: "reader", articleId: "1" },
    showDiff: true,
    activeVersion: "original",
  };

  const VERSION_META = {
    original: {
      field: "original",
      stamp: "A",
      label: "原文",
      shortLabel: "原文",
      english: "SOURCE TEXT",
      code: "原始版本",
    },
    simplified: {
      field: "simplified",
      stamp: "B",
      label: "简化文本",
      shortLabel: "简化",
      english: "SIMPLIFIED TEXT",
      code: "简化版本",
    },
    elaborated: {
      field: "elaborated",
      stamp: "C",
      label: "繁化文本",
      shortLabel: "繁化",
      english: "ELABORATED TEXT · 详述版",
      code: "详述版本",
    },
  };

  const ICONS = {
    arrowRight:
      '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    bookOpen:
      '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    chevronRight: '<path d="m9 18 6-6-6-6"/>',
    columns:
      '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/><path d="M15 3v18"/>',
    copy:
      '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    highlighter:
      '<path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>',
    info:
      '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    layers:
      '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 12.18-9.17 4.16a2 2 0 0 1-1.66 0L2 12.18"/><path d="m22 17.18-9.17 4.16a2 2 0 0 1-1.66 0L2 17.18"/>',
    listTree:
      '<path d="M8 5h13"/><path d="M13 12h8"/><path d="M13 19h8"/><path d="M3 10a2 2 0 0 0 2 2h7"/><path d="M3 5v12a2 2 0 0 0 2 2h3"/>',
    notebookPen:
      '<path d="M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4"/><path d="M2 6h4"/><path d="M2 10h4"/><path d="M2 14h4"/><path d="M2 18h4"/><path d="M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z"/>',
    quote:
      '<path d="M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v1a2 2 0 0 0 2 2 1 1 0 0 0 2-2V5a2 2 0 0 0-2-2z"/><path d="M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v1a2 2 0 0 0 2 2 1 1 0 0 0 2-2V5a2 2 0 0 0-2-2z"/>',
    scanText:
      '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 8h8"/><path d="M7 12h10"/><path d="M7 16h6"/>',
    sparkles:
      '<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/>',
  };

  function icon(name, className) {
    const paths = ICONS[name] || "";
    const classes = className ? ` icon ${className}` : " icon";
    return [
      `<svg class="${classes}" viewBox="0 0 24 24" fill="none" stroke="currentColor"`,
      ' stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">',
      paths,
      "</svg>",
    ].join("");
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function padNumber(value) {
    return String(value).padStart(2, "0");
  }

  function formatNumber(value) {
    return new Intl.NumberFormat("zh-CN").format(value);
  }

  function formatDelta(delta) {
    if (delta === 0) {
      return "±0";
    }
    return `${delta > 0 ? "+" : "−"}${Math.abs(delta)}`;
  }

  function getMetrics(article) {
    if (!metricsCache.has(article.id)) {
      metricsCache.set(article.id, {
        original: Core.countText(article.original),
        simplified: Core.countText(article.simplified),
        elaborated: Core.countText(article.elaborated),
        simplifiedPrompt: Core.countText(article.simplifiedPrompt),
        elaboratedPrompt: Core.countText(article.elaboratedPrompt),
      });
    }
    return metricsCache.get(article.id);
  }

  function parseRoute() {
    const hash = window.location.hash || "#/reader/1";
    const readerMatch = hash.match(/^#\/reader\/(\d+)(?:[/?].*)?$/);
    if (readerMatch && articleById.has(readerMatch[1])) {
      return { view: "reader", articleId: readerMatch[1] };
    }
    const frameworkMatch = hash.match(/^#\/frameworks\/(simplified|elaborated)\/?$/);
    if (frameworkMatch) {
      return { view: "frameworks", frameworkKey: frameworkMatch[1] };
    }
    if (hash === "#/frameworks" || hash === "#/frameworks/") {
      return { view: "frameworks", frameworkKey: "simplified" };
    }
    return { view: "reader", articleId: "1" };
  }

  function getPromptHeadings(rawText) {
    return Core.normalizeNewlines(rawText)
      .split("\n")
      .map(function trimHeading(line) {
        return line.trim();
      })
      .filter(function isHeading(line) {
        return /^【[^】]+】$/.test(line);
      });
  }

  function renderPromptDocument(rawText, idPrefix) {
    const lines = Core.normalizeNewlines(rawText).split("\n");
    let headingIndex = 0;
    return lines
      .map(function renderLine(line) {
        const trimmed = line.trim();
        if (/^【[^】]+】$/.test(trimmed)) {
          headingIndex += 1;
          return `<h4 class="prompt-heading" id="${idPrefix}-section-${headingIndex}">${escapeHtml(trimmed)}</h4>`;
        }
        if (!trimmed) {
          return '<div class="prompt-gap" aria-hidden="true"></div>';
        }
        return `<div class="prompt-line">${escapeHtml(line)}</div>`;
      })
      .join("");
  }

  function renderCopyButton(copyKind, copyKey, label) {
    return [
      `<button class="copy-button" type="button" data-copy-kind="${copyKind}" data-copy-key="${copyKey}" aria-label="${escapeHtml(label)}">`,
      `<span class="copy-icon copy-icon--default">${icon("copy")}</span>`,
      `<span class="copy-icon copy-icon--success">${icon("check")}</span>`,
      `<span class="copy-label" role="status" aria-live="polite">${escapeHtml(label)}</span>`,
      "</button>",
    ].join("");
  }

  function renderHeader(activeView) {
    const readerHref = "#/reader/1";
    return [
      '<header class="site-header">',
      '<div class="header-inner">',
      `<a class="brand" href="${readerHref}" aria-label="平行语料阅读台首页">`,
      '<span class="brand-seal" aria-hidden="true">笺</span>',
      '<span class="brand-wordmark"><strong>平行语料阅读台</strong><small>PARALLEL READING DESK</small></span>',
      "</a>",
      '<nav class="top-nav" aria-label="主要导航">',
      `<a href="${readerHref}" class="top-nav-link${activeView === "reader" ? " is-active" : ""}"${activeView === "reader" ? ' aria-current="page"' : ""}>`,
      icon("bookOpen"),
      "<span>平行阅读</span>",
      "</a>",
      `<a href="#/frameworks/simplified" class="top-nav-link${activeView === "frameworks" ? " is-active" : ""}"${activeView === "frameworks" ? ' aria-current="page"' : ""}>`,
      icon("notebookPen"),
      "<span>提示词框架</span>",
      "</a>",
      "</nav>",
      '<div class="header-stamp" aria-hidden="true"><span>语料</span><strong>05</strong></div>',
      "</div>",
      "</header>",
    ].join("");
  }

  function renderFooter() {
    return [
      '<footer class="site-footer">',
      '<div class="footer-inner">',
      '<div class="footer-brand">',
      '<span class="footer-seal" aria-hidden="true">语</span>',
      '<div><strong>平行语料阅读台</strong><p>国际中文阅读教材 · 小型平行文本语料库</p></div>',
      "</div>",
      '<div class="footer-notes">',
      `<p><strong>数据来源</strong>　《${escapeHtml(DATA.source)}》“${escapeHtml(DATA.sheet)}”工作表。三版正文与逐篇提示词按单元格原文展示。</p>`,
      "<p><strong>字数口径</strong>　主数字＝去除空格与换行后的字符数（含标点）；另列汉字数与标点数。“繁化文本”即详述版，正文使用简体中文。</p>",
      "<p><strong>改动标记</strong>　由浏览器按字符级差异生成，用于快速定位增删改；关闭高亮后可查看纯净正文。</p>",
      "</div>",
      "</div>",
      "</footer>",
    ].join("");
  }

  function renderReaderHero() {
    const articleCount = padNumber(articles.length);
    return [
      '<section class="reader-hero" aria-labelledby="reader-hero-title">',
      '<div class="hero-inner">',
      '<div class="hero-copy">',
      '<p class="eyebrow"><span class="eyebrow-line" aria-hidden="true"></span>国际中文阅读教材 · 教学与研究语料</p>',
      '<h1 class="hero-title" id="reader-hero-title">把三个版本，<br /><em>放在同一张校样台上。</em></h1>',
      '<p class="hero-lead">从原文出发，并排阅读简化文本与繁化（详述）文本。查看每一版的字数、改动位置，以及生成它们所用的提示词。</p>',
      "</div>",
      '<div class="hero-figure" aria-label="语料库概览">',
      `<span class="hero-issue" aria-hidden="true">${articleCount}</span>`,
      '<span class="hero-issue-caption">篇目 / TEXTS</span>',
      '<div class="hero-facts">',
      `<div><strong>${padNumber(3)}</strong><span>文本版本</span></div>`,
      `<div><strong>${padNumber(articles.length * 2)}</strong><span>逐篇提示词</span></div>`,
      `<div><strong>${padNumber(Object.keys(FRAMEWORKS).length)}</strong><span>提示词框架</span></div>`,
      "</div>",
      "</div>",
      "</div>",
      "</section>",
    ].join("");
  }

  function renderArticleRail(activeId) {
    const items = articles
      .map(function renderRailItem(article) {
        const metrics = getMetrics(article);
        const isActive = String(article.id) === String(activeId);
        const simplifiedDelta = metrics.simplified.total - metrics.original.total;
        const elaboratedDelta = metrics.elaborated.total - metrics.original.total;
        return [
          "<li>",
          `<a href="#/reader/${article.id}" class="rail-link${isActive ? " is-active" : ""}"${isActive ? ' aria-current="page"' : ""}>`,
          `<span class="rail-number">${padNumber(article.id)}</span>`,
          '<span class="rail-copy">',
          `<strong class="rail-title">${escapeHtml(article.title)}</strong>`,
          '<span class="rail-metrics">',
          `<span class="rail-metric rail-metric--simplified">简 ${formatDelta(simplifiedDelta)}</span>`,
          `<span class="rail-metric rail-metric--elaborated">繁 ${formatDelta(elaboratedDelta)}</span>`,
          "</span>",
          "</span>",
          "</a>",
          "</li>",
        ].join("");
      })
      .join("");

    return [
      '<aside class="article-rail" aria-label="篇目索引">',
      '<div class="rail-kicker"><span>INDEX</span><strong>篇目索引</strong></div>',
      `<ol class="article-index">${items}</ol>`,
      '<p class="rail-footnote">字数为相对原文的变化</p>',
      "</aside>",
    ].join("");
  }

  function renderDiffOperations(operations) {
    return operations
      .map(function renderOperation(operation) {
        if (operation.type === "equal") {
          return escapeHtml(operation.text);
        }
        if (operation.type === "insert") {
          return `<ins class="diff-insert" title="相对原文新增或替换后的文字">${escapeHtml(operation.text)}</ins>`;
        }
        return `<del class="diff-delete" title="原文中的文字，在本文本中已删除或被替换">${escapeHtml(operation.text)}</del>`;
      })
      .join("");
  }

  function renderModifiedParagraphs(article, modifiedText) {
    const blocks = Core.alignParagraphs(article.original, modifiedText);
    return blocks
      .map(function renderAlignedBlock(block) {
        if (block.type === "delete") {
          return [
            '<p class="text-paragraph text-paragraph--deleted">',
            '<span class="block-note block-note--delete">原文有 · 本文未保留</span>',
            `<del class="diff-delete">${escapeHtml(block.original)}</del>`,
            "</p>",
          ].join("");
        }

        if (block.type === "insert") {
          return [
            '<p class="text-paragraph text-paragraph--inserted">',
            '<span class="block-note block-note--insert">新增段落</span>',
            `<ins class="diff-insert">${escapeHtml(block.modified)}</ins>`,
            "</p>",
          ].join("");
        }

        const operations = Core.diffChars(block.original, block.modified);
        return `<p class="text-paragraph">${renderDiffOperations(operations)}</p>`;
      })
      .join("");
  }

  function renderReadingContent(article, versionKey, showDiff) {
    const meta = VERSION_META[versionKey];
    const rawText = article[meta.field];
    if (versionKey === "original" || !showDiff) {
      return Core.splitParagraphs(rawText)
        .map(function renderPlainParagraph(paragraph) {
          return `<p class="text-paragraph">${escapeHtml(paragraph)}</p>`;
        })
        .join("");
    }
    return renderModifiedParagraphs(article, rawText);
  }

  function renderTextSheet(article, versionKey, showDiff) {
    const meta = VERSION_META[versionKey];
    const metrics = getMetrics(article);
    const count = metrics[versionKey];
    const delta = count.total - metrics.original.total;
    let deltaLabel = "基准";
    if (versionKey !== "original") {
      deltaLabel = `较原文 ${formatDelta(delta)} 字`;
    }
    return [
      `<article class="text-sheet text-sheet--${versionKey}" data-sheet="${versionKey}" aria-labelledby="sheet-title-${versionKey}">`,
      '<div class="sheet-band" aria-hidden="true"></div>',
      '<header class="sheet-header">',
      '<div class="sheet-identity">',
      `<span class="sheet-stamp" aria-hidden="true">${meta.stamp}</span>`,
      `<div><h3 id="sheet-title-${versionKey}">${meta.label}</h3><p>${meta.english}</p></div>`,
      "</div>",
      `<div class="sheet-count" aria-label="${meta.label}共 ${count.total} 字"><strong>${formatNumber(count.total)}</strong><span>字</span></div>`,
      "</header>",
      '<div class="sheet-count-detail">',
      `<span>汉字 ${formatNumber(count.hanzi)}</span>`,
      `<span>标点 ${formatNumber(count.punctuation)}</span>`,
      `<span class="sheet-delta${versionKey === "original" ? " sheet-delta--base" : ""}">${deltaLabel}</span>`,
      "</div>",
      '<div class="sheet-rule" aria-hidden="true"></div>',
      `<div class="reading-text" data-full-text="${escapeHtml(rawAttr(article[meta.field]))}">${renderReadingContent(article, versionKey, showDiff)}</div>`,
      "</article>",
    ].join("");
  }

  // Keeps the complete plain text available to lightweight UI checks without
  // injecting unescaped content into attributes.
  function rawAttr(value) {
    return Core.splitParagraphs(value).join("\n");
  }

  function renderTextSheets(article) {
    return ["original", "simplified", "elaborated"]
      .map(function renderSheet(versionKey) {
        return renderTextSheet(article, versionKey, state.showDiff);
      })
      .join("");
  }

  function renderVersionSwitch() {
    return [
      '<div class="version-switch" role="group" aria-label="切换当前阅读版本">',
      ...["original", "simplified", "elaborated"].map(function renderButton(versionKey) {
        const meta = VERSION_META[versionKey];
        const pressed = state.activeVersion === versionKey;
        return `<button type="button" class="version-button${pressed ? " is-active" : ""}" data-version="${versionKey}" aria-pressed="${pressed}">${meta.shortLabel}</button>`;
      }),
      "</div>",
    ].join("");
  }

  function renderDiffToggle() {
    return [
      `<button type="button" class="diff-toggle${state.showDiff ? " is-active" : ""}" data-action="toggle-diff" aria-pressed="${state.showDiff}">`,
      icon("highlighter"),
      '<span class="diff-toggle-label">显示改动</span>',
      '<span class="toggle-track" aria-hidden="true"><span class="toggle-thumb"></span></span>',
      "</button>",
    ].join("");
  }

  function renderLegend() {
    if (!state.showDiff) {
      return [
        '<div class="legend-title">纯文本模式</div>',
        '<span class="legend-copy">改动标记已隐藏，三版正文与字数统计保持不变。</span>',
        '<span class="legend-note">重新打开“显示改动”即可查看增删改位置</span>',
      ].join("");
    }
    return [
      '<div class="legend-title">改动图例</div>',
      '<span class="legend-item"><i class="legend-swatch legend-swatch--simplified" aria-hidden="true"></i>简化：新增或替换后的文字</span>',
      '<span class="legend-item"><i class="legend-swatch legend-swatch--deleted" aria-hidden="true"></i><del>原文被删除或替换的文字</del></span>',
      '<span class="legend-item"><i class="legend-swatch legend-swatch--elaborated" aria-hidden="true"></i>繁化：增补或调整后的文字</span>',
      '<span class="legend-note">按字符级差异定位 · 关闭后显示纯净正文</span>',
    ].join("");
  }

  function promptLineCount(rawText) {
    return Core.normalizeNewlines(rawText).split("\n").length;
  }

  function renderPromptCard(article, kind) {
    const isSimplified = kind === "simplified";
    const rawText = isSimplified ? article.simplifiedPrompt : article.elaboratedPrompt;
    const title = isSimplified ? "简化提示词" : "繁化提示词";
    const code = isSimplified ? "SIMPLIFY" : "ELABORATE";
    const metrics = Core.countText(rawText);
    return [
      `<article class="prompt-card prompt-card--${kind}">`,
      '<header class="prompt-card-header">',
      '<div class="prompt-card-title">',
      `<p class="prompt-code">PROMPT / ${code} · ${padNumber(article.id)}</p>`,
      `<h3>${title}</h3>`,
      "</div>",
      renderCopyButton("article", `${article.id}:${kind}`, "复制提示词"),
      "</header>",
      '<div class="prompt-meta">',
      `<span>${formatNumber(metrics.total)} 字符</span>`,
      `<span>${formatNumber(promptLineCount(rawText))} 行</span>`,
      "<span>工作簿原文 · 完整收录</span>",
      "</div>",
      `<div class="prompt-scroll" tabindex="0" aria-label="${title}正文，可滚动阅读">`,
      `<div class="prompt-document" data-prompt-kind="${kind}" data-article-id="${article.id}">${renderPromptDocument(rawText, `prompt-${kind}-${article.id}`)}</div>`,
      "</div>",
      "</article>",
    ].join("");
  }

  function renderArticlePrompts(article) {
    return [
      '<section class="prompt-section" aria-labelledby="article-prompts-title">',
      '<header class="section-heading">',
      '<div>',
      '<p class="section-kicker">PROMPT DOSSIER / 逐篇档案</p>',
      `<h2 id="article-prompts-title">${escapeHtml(article.title)}的提示词</h2>`,
      "</div>",
      '<p class="section-intro">这里收录该篇在简化与繁化任务中实际使用的两份具体提示词；通用规则请查看顶部“提示词框架”。</p>',
      "</header>",
      '<div class="prompt-grid">',
      renderPromptCard(article, "simplified"),
      renderPromptCard(article, "elaborated"),
      "</div>",
      "</section>",
    ].join("");
  }

  function renderReader(articleId) {
    const article = articleById.get(String(articleId)) || articles[0];
    const metrics = getMetrics(article);
    return [
      renderHeader("reader"),
      '<main id="main-content" class="page-main page-enter" tabindex="-1">',
      renderReaderHero(),
      '<div class="reader-layout">',
      renderArticleRail(article.id),
      '<section class="reader-workbench" aria-labelledby="article-title">',
      '<header class="workbench-header">',
      '<div class="title-lockup">',
      `<p class="section-kicker">READING PROOF / 篇目 ${padNumber(article.id)} · ${padNumber(articles.length)}</p>`,
      `<h2 id="article-title">${escapeHtml(article.title)}</h2>`,
      '<p class="title-note"><span>原文 <strong>' + formatNumber(metrics.original.total) + "</strong> 字</span>",
      `<span>简化 <strong>${formatNumber(metrics.simplified.total)}</strong> 字</span>`,
      `<span>繁化 <strong>${formatNumber(metrics.elaborated.total)}</strong> 字</span></p>`,
      "</div>",
      '<div class="workbench-actions">',
      renderVersionSwitch(),
      renderDiffToggle(),
      "</div>",
      "</header>",
      `<div class="parallel-grid" id="parallel-grid" data-active-version="${state.activeVersion}">`,
      renderTextSheets(article),
      "</div>",
      `<div class="legend-bar" id="reading-legend">${renderLegend()}</div>`,
      "</section>",
      "</div>",
      renderArticlePrompts(article),
      "</main>",
      renderFooter(),
    ].join("");
  }

  function renderFrameworkHero(framework) {
    return [
      '<section class="framework-hero" aria-labelledby="framework-hero-title">',
      '<div class="hero-inner">',
      '<div class="hero-copy">',
      '<p class="eyebrow"><span class="eyebrow-line" aria-hidden="true"></span>提示词工程 · 通用规则</p>',
      '<h1 class="hero-title" id="framework-hero-title">规则先于改写，<br /><em>框架先于提示词。</em></h1>',
      '<p class="hero-lead">两套通用框架分别规定角色、改编边界与输出结构。每篇具体使用了怎样的提示词，可在对应篇目的阅读页查阅。</p>',
      '<div class="framework-tabs" role="tablist" aria-label="选择提示词框架">',
      `<a href="#/frameworks/simplified" class="framework-tab${framework.key === "simplified" ? " is-active" : ""}" role="tab" aria-selected="${framework.key === "simplified"}"><span>01</span>简化框架</a>`,
      `<a href="#/frameworks/elaborated" class="framework-tab${framework.key === "elaborated" ? " is-active" : ""}" role="tab" aria-selected="${framework.key === "elaborated"}"><span>02</span>繁化框架</a>`,
      "</div>",
      "</div>",
      '<div class="hero-figure framework-figure" aria-hidden="true">',
      `<span class="hero-issue">${framework.number}</span>`,
      '<div class="framework-diagram">',
      '<span class="diagram-label">FRAMEWORK MAP</span>',
      '<div class="diagram-step"><b>01</b><span>角色与任务</span></div>',
      '<div class="diagram-step"><b>02</b><span>改编要求</span></div>',
      '<div class="diagram-step"><b>03</b><span>输出结构</span></div>',
      '<div class="diagram-step"><b>04</b><span>篇目输入接口</span></div>',
      "</div>",
      "</div>",
      "</div>",
      "</section>",
    ].join("");
  }

  function renderFrameworkPage(frameworkKey) {
    const framework = FRAMEWORKS[frameworkKey] || FRAMEWORKS.simplified;
    const otherKey = framework.key === "simplified" ? "elaborated" : "simplified";
    const other = FRAMEWORKS[otherKey];
    const headings = getPromptHeadings(framework.raw);
    const metrics = Core.countText(framework.raw);
    const toc = headings
      .map(function renderTocItem(heading, index) {
        return `<li><button type="button" data-scroll-target="framework-section-${index + 1}"><span>${padNumber(index + 1)}</span>${escapeHtml(heading)}</button></li>`;
      })
      .join("");
    return [
      renderHeader("frameworks"),
      '<main id="main-content" class="page-main page-enter" tabindex="-1">',
      renderFrameworkHero(framework),
      `<div class="framework-layout framework-layout--${framework.key}">`,
      '<aside class="framework-aside" aria-label="框架信息与目录">',
      `<p class="aside-label">FRAMEWORK ${framework.number}</p>`,
      `<h2>${escapeHtml(framework.title)}</h2>`,
      `<p class="aside-summary">${escapeHtml(framework.summary)}</p>`,
      '<div class="aside-meta">',
      `<span>${formatNumber(metrics.total)} 字符</span>`,
      `<span>${formatNumber(promptLineCount(framework.raw))} 行</span>`,
      "<span>逐字保留</span>",
      "</div>",
      renderCopyButton("framework", framework.key, "复制框架全文"),
      '<div class="toc-block">',
      '<p class="toc-title">框架目录 / CONTENTS</p>',
      `<ol class="framework-toc">${toc}</ol>`,
      "</div>",
      "</aside>",
      '<article class="framework-paper">',
      '<header class="framework-paper-header">',
      '<div>',
      `<p class="section-kicker">${framework.english}</p>`,
      `<h2>${escapeHtml(framework.title)}</h2>`,
      "</div>",
      '<span class="framework-big-number" aria-hidden="true">' + framework.number + "</span>",
      "</header>",
      '<div class="framework-paper-body">',
      '<p class="paper-note"><span></span>以下为通用提示词框架全文，保留原始措辞与段落层次。</p>',
      `<div class="prompt-document prompt-document--framework">${renderPromptDocument(framework.raw, "framework")}</div>`,
      "</div>",
      "</article>",
      `<a class="next-framework next-framework--${other.key}" href="#/frameworks/${other.key}">`,
      '<span class="next-label">继续查看另一套框架</span>',
      `<strong>${other.number} · ${escapeHtml(other.title)}</strong>`,
      icon("arrowRight"),
      "</a>",
      "</div>",
      "</main>",
      renderFooter(),
    ].join("");
  }

  function renderRoute(options) {
    state.route = parseRoute();
    if (state.route.view === "frameworks") {
      app.innerHTML = renderFrameworkPage(state.route.frameworkKey);
    } else {
      app.innerHTML = renderReader(state.route.articleId);
    }
    document.title =
      state.route.view === "frameworks"
        ? `${FRAMEWORKS[state.route.frameworkKey].title} · 平行语料阅读台`
        : `${articleById.get(state.route.articleId).title} · 平行语料阅读台`;

    if (options && options.resetScroll) {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
    const main = document.getElementById("main-content");
    if (options && options.focusMain && main) {
      main.focus({ preventScroll: true });
    }
  }

  function currentArticle() {
    return state.route.view === "reader" ? articleById.get(state.route.articleId) : null;
  }

  function refreshDiffView(animate) {
    const article = currentArticle();
    const grid = document.getElementById("parallel-grid");
    const legend = document.getElementById("reading-legend");
    const toggle = document.querySelector('[data-action="toggle-diff"]');
    if (!article || !grid || !legend || !toggle) {
      return;
    }
    grid.innerHTML = renderTextSheets(article);
    legend.innerHTML = renderLegend();
    toggle.classList.toggle("is-active", state.showDiff);
    toggle.setAttribute("aria-pressed", String(state.showDiff));
    if (animate) {
      grid.classList.remove("is-refreshing");
      // Restart the highlight transition without forcing a layout change elsewhere.
      void grid.offsetWidth;
      grid.classList.add("is-refreshing");
    }
  }

  function setActiveVersion(versionKey) {
    if (!VERSION_META[versionKey]) {
      return;
    }
    state.activeVersion = versionKey;
    const grid = document.getElementById("parallel-grid");
    if (grid) {
      grid.setAttribute("data-active-version", versionKey);
    }
    document.querySelectorAll("[data-version]").forEach(function updateButton(button) {
      const pressed = button.getAttribute("data-version") === versionKey;
      button.classList.toggle("is-active", pressed);
      button.setAttribute("aria-pressed", String(pressed));
    });
  }

  function resolveCopyText(kind, key) {
    if (kind === "framework") {
      return FRAMEWORKS[key] ? FRAMEWORKS[key].raw : "";
    }
    if (kind === "article") {
      const parts = String(key).split(":");
      const article = articleById.get(parts[0]);
      if (!article) {
        return "";
      }
      if (parts[1] === "simplified") {
        return article.simplifiedPrompt;
      }
      if (parts[1] === "elaborated") {
        return article.elaboratedPrompt;
      }
    }
    return "";
  }

  function fallbackCopy(text) {
    const helper = document.createElement("textarea");
    helper.value = text;
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.opacity = "0";
    helper.style.pointerEvents = "none";
    document.body.appendChild(helper);
    helper.select();
    const succeeded = document.execCommand("copy");
    helper.remove();
    if (!succeeded) {
      throw new Error("Copy command was rejected");
    }
  }

  async function copyToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }
    fallbackCopy(text);
  }

  function showCopyState(button, succeeded) {
    const label = button.querySelector(".copy-label");
    if (!label) {
      return;
    }
    if (button._copyTimer) {
      window.clearTimeout(button._copyTimer);
    }
    button.classList.toggle("is-copied", succeeded);
    button.classList.toggle("is-failed", !succeeded);
    label.textContent = succeeded ? "已复制" : "复制失败，请手动选择";
    button._copyTimer = window.setTimeout(function restoreCopyLabel() {
      button.classList.remove("is-copied", "is-failed");
      label.textContent =
        button.getAttribute("data-copy-kind") === "framework" ? "复制框架全文" : "复制提示词";
      button._copyTimer = null;
    }, 1800);
  }

  async function handleCopy(button) {
    const kind = button.getAttribute("data-copy-kind");
    const key = button.getAttribute("data-copy-key");
    const text = resolveCopyText(kind, key);
    if (!text) {
      showCopyState(button, false);
      return;
    }
    try {
      await copyToClipboard(text);
      showCopyState(button, true);
    } catch (error) {
      try {
        fallbackCopy(text);
        showCopyState(button, true);
      } catch (fallbackError) {
        showCopyState(button, false);
      }
    }
  }

  document.addEventListener("click", function handleDocumentClick(event) {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) {
      return;
    }

    const toggle = target.closest('[data-action="toggle-diff"]');
    if (toggle) {
      state.showDiff = !state.showDiff;
      refreshDiffView(true);
      return;
    }

    const versionButton = target.closest("[data-version]");
    if (versionButton) {
      setActiveVersion(versionButton.getAttribute("data-version"));
      return;
    }

    const copyButton = target.closest(".copy-button");
    if (copyButton) {
      handleCopy(copyButton);
      return;
    }

    const scrollButton = target.closest("[data-scroll-target]");
    if (scrollButton) {
      const element = document.getElementById(scrollButton.getAttribute("data-scroll-target"));
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "start" });
        element.setAttribute("tabindex", "-1");
        element.focus({ preventScroll: true });
      }
    }
  });

  window.addEventListener("hashchange", function handleHashChange() {
    state.route = parseRoute();
    const canonicalHash =
      state.route.view === "frameworks"
        ? `#/frameworks/${state.route.frameworkKey}`
        : `#/reader/${state.route.articleId}`;
    if (window.location.hash !== canonicalHash) {
      window.history.replaceState(null, "", canonicalHash);
    }
    renderRoute({ resetScroll: true, focusMain: true });
  });

  if (!window.location.hash) {
    window.history.replaceState(null, "", "#/reader/1");
  } else {
    const resolved = parseRoute();
    const isKnownReader =
      resolved.view === "reader" && articleById.has(String(resolved.articleId));
    const isKnownFramework =
      resolved.view === "frameworks" && Boolean(FRAMEWORKS[resolved.frameworkKey]);
    if (!isKnownReader && !isKnownFramework) {
      window.history.replaceState(null, "", "#/reader/1");
    } else if (window.location.hash === "#/frameworks" || window.location.hash === "#/frameworks/") {
      window.history.replaceState(null, "", "#/frameworks/simplified");
    }
  }

  state.route = parseRoute();
  renderRoute({ resetScroll: false, focusMain: false });
})();
