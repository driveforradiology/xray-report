/* ============================================================
 * X光報告輔助程式 — 主程式 (app.js)  v1.3
 * 一般使用不需要改這個檔案：
 *   句子 → templates/ 裡的模板檔
 *   輸出格式、排序方式 → config.js
 * ============================================================ */
(function () {
  'use strict';

  const CFG = Object.assign({
    lineWidth: 81,
    wrapIndent: '  ',
    blankLineBetweenGroups: false,
    order: 'template',
    customPrefix: '- ',
    sendTimeoutMs: 2500,     // 送到報告視窗：等 PacsReader 接手的時間（毫秒）
    pacsAuto: true,          // 勾選 Comparison 句時自動向 PacsReader 讀取比較日期
    pacsTimeoutMs: 5000      // 等 PacsReader 回應的時間（毫秒）
  }, window.CONFIG || {});

  const TEMPLATES = window.TEMPLATES || [];
  const IS_WINDOWS = /Win/i.test(navigator.platform || navigator.userAgent);

  // ---------- 小工具 ----------
  const $ = (sel) => document.querySelector(sel);
  function el(tag, attrs, text) {
    const node = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach((k) => node.setAttribute(k, attrs[k]));
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // ============================================================
  // 1. 解析句子裡的可點選內容
  //    {A|B|C} 單選（選項含 __ 時會多一個輸入框）
  //    {*A|B} 或 {+A|B} 多選 and、{/A|B} 多選 or、{__} 自由輸入
  // ============================================================
  const SLOT_RE = /\{([^{}]*)\}/g;

  function parseSentence(text) {
    const parts = [];
    let last = 0;
    let m;
    SLOT_RE.lastIndex = 0;
    while ((m = SLOT_RE.exec(text)) !== null) {
      if (m.index > last) parts.push({ type: 'lit', text: text.slice(last, m.index) });
      const body = m[1];
      if (body.trim() === '__') {
        parts.push({ type: 'text' });
      } else if ('*/+'.indexOf(body.charAt(0)) !== -1) {
        // {*A|B} 和 {+A|B} 都用 and 連接、{/A|B} 用 or 連接
        const join = { '*': 'and', '/': 'or', '+': 'and' }[body.charAt(0)];
        parts.push({ type: 'multi', join: join, options: body.slice(1).split('|').map((s) => s.trim()) });
      } else {
        // 單選；選項中的 __ 代表選到它時要另外填字
        parts.push({ type: 'single', options: body.split('|').map((s) => s.trim()) });
      }
      last = SLOT_RE.lastIndex;
    }
    if (last < text.length) parts.push({ type: 'lit', text: text.slice(last) });
    // 大括號外面直接寫 __（兩個以上底線）也當成自由輸入
    const out = [];
    parts.forEach((p) => {
      if (p.type !== 'lit' || !/_{2,}/.test(p.text)) { out.push(p); return; }
      p.text.split(/_{2,}/).forEach((t, i) => {
        if (i > 0) out.push({ type: 'text' });
        if (t) out.push({ type: 'lit', text: t });
      });
    });
    return out;
  }

  // ============================================================
  // 2. 解析模板文字
  //    每行一句；空行分段；[正常] 標記；"- " 開頭為條列；// 註解
  // ============================================================
  const NORMAL_RE = /^\[(正常|N)\]\s*/i;
  const sentences = {};

  const HARD_LINES = new Set();   // 模板中的附加行：編輯預覽時不要當成續行接回去
  function parseTemplate(t, ti) {
    const id = 't' + ti;
    const groups = [];
    let cur = null;
    let idx = 0;
    const breaks = [];   // [空行] 的位置：輸出時在這裡固定空一行
    String(t.text || '').replace(/\r/g, '').split('\n').forEach((raw) => {
      const line = raw.trim();
      if (!line) { cur = null; return; }          // 空行 → 分段
      if (line.indexOf('//') === 0) return;        // 註解
      // 縮排開頭（而且不是 "-" 或 [正常] 開頭）的行 = 上一句的附加行，原樣輸出（保留縮排與空格）
      if (/^[ \t]/.test(raw) && cur && cur.keys.length && !/^(-|\[(正常|N)\])/i.test(line)) {
        const prev = sentences[cur.keys[cur.keys.length - 1]];
        (prev.block = prev.block || []).push(raw.replace(/\t/g, '  ').replace(/\s+$/, ''));
        HARD_LINES.add(raw.replace(/\t/g, '  ').replace(/\s+$/, ''));
        return;
      }
      if (/^\[空行\]$/.test(line)) { breaks.push(idx); return; }  // 固定空行
      if (!cur) { cur = { keys: [] }; groups.push(cur); }

      let text = line;
      let normal = false;
      const nm = text.match(NORMAL_RE);
      if (nm) { normal = true; text = text.slice(nm[0].length); }

      let bullet = false;
      let body = text;
      if (/^-\s+/.test(text)) { bullet = true; body = text.replace(/^-\s+/, ''); }
      const heading = !bullet && /:\s*$/.test(body);

      const key = id + ':' + idx;
      sentences[key] = {
        key: key, idx: idx, group: groups.length - 1,
        bullet: bullet, heading: heading, normal: normal,
        parts: parseSentence(body), headingKey: null
      };
      cur.keys.push(key);
      idx++;
    });

    // 段落第一行若是標題（":" 結尾）且該段還有其他句子 → 勾選段內句子時自動帶出標題
    groups.forEach((g) => {
      const first = sentences[g.keys[0]];
      if (first.heading && g.keys.length > 1) {
        g.keys.slice(1).forEach((k) => { sentences[k].headingKey = first.key; });
      }
    });
    return { id: id, name: t.name || ('模板' + (ti + 1)), groups: groups, breaks: breaks };
  }

  const model = TEMPLATES.map(parseTemplate);

  // 找出每個模板的 Comparison 句（"Comparison:" 開頭、含 {__}）和 "No prior ..." 句
  function firstLit(key) {
    const p = sentences[key].parts[0];
    return p && p.type === 'lit' ? p.text : '';
  }
  model.forEach((t) => {
    t.cmpKey = null;
    t.noPriorKey = null;
    t.groups.forEach((g) => g.keys.forEach((k) => {
      const lit = firstLit(k);
      if (!t.cmpKey && /^\s*comparison\s*:/i.test(lit) && sentences[k].parts.some((p) => p.type === 'text')) t.cmpKey = k;
      if (!t.noPriorKey && /^\s*no prior\b/i.test(lit)) t.noPriorKey = k;
    }));
  });

  // ============================================================
  // 3. 狀態
  // ============================================================
  const state = { tplIndex: 0, values: {}, order: [], pacs: { status: 'idle' } };

  function getValues(key) {
    if (!state.values[key]) {
      state.values[key] = sentences[key].parts.map((p) => {
        if (p.type === 'single') return { sel: 0, text: '' };
        if (p.type === 'multi') return p.options.map(() => false);
        if (p.type === 'text') return '';
        return null;
      });
    }
    return state.values[key];
  }
  const isChecked = (key) => state.order.some((it) => it.key === key);

  function insertKey(key) {
    if (isChecked(key)) return;
    if (CFG.order === 'click') { state.order.push({ key: key }); return; }
    // 照模板順序：放在「模板中排在它前面的句子」之後
    const idx = sentences[key].idx;
    let pos = 0;
    state.order.forEach((it, i) => {
      if (!it.custom && sentences[it.key].idx < idx) pos = i + 1;
    });
    // 緊接在前一句後面的自由輸入句跟著前一句走，新句子排在它們後面
    if (pos > 0) while (pos < state.order.length && state.order[pos].custom) pos++;
    state.order.splice(pos, 0, { key: key });
  }
  function check(key) {
    const h = sentences[key].headingKey;
    if (h) insertKey(h);
    insertKey(key);
  }
  function uncheck(key) { state.order = state.order.filter((it) => it.key !== key); }
  function resetReport() { state.order = []; state.values = {}; }

  // ============================================================
  // 4. 產生文字
  // ============================================================
  function joinList(arr, join) {
    if (join === 'space') return arr.join(' ');
    if (arr.length <= 1) return arr.join('');
    return arr.slice(0, -1).join(', ') + ' ' + (join === 'or' ? 'or' : 'and') + ' ' + arr[arr.length - 1];
  }
  function slotText(p, v) {
    if (p.type === 'multi') {
      const chosen = p.options.filter((_, i) => v[i]);
      if (!chosen.length) return p.join === 'space' ? '' : null; // null = 尚未填
      return joinList(chosen, p.join);
    }
    if (p.type === 'text') return v.trim() ? v.trim() : null;
    return '';
  }
  function tidy(s) {
    return s.replace(/[ \t]+/g, ' ').replace(/ +([.,;:])/g, '$1').trim();
  }
  const capFirst = (s) => s.replace(/^(\s*)(\S)/, (m, a, b) => a + b.toUpperCase());

  // 一個項目的完整一行（含 "- "）；html = true 時給畫面用（未填處標色）
  function itemLine(it, html) {
    if (it.ovr !== undefined) return html ? esc(it.ovr) : it.ovr;   // 在預覽框修改過的句子：照你打的字
    if (it.custom) {
      let t = it.text;
      if (CFG.customPrefix && !/^-\s/.test(t)) t = CFG.customPrefix + t;
      return html ? esc(t) : t;
    }
    if (it.key === curCmpKey()) {
      const auto = pacsSentence();          // 有勾選 PACS 比較片 → 用組好的句子
      if (auto) return html ? keepDates('<span class="filled">' + esc(auto) + '</span>') : auto;
    }
    const s = sentences[it.key];
    const vals = getValues(it.key);
    let out = '';
    let atStart = true;
    const add = (piece, cls) => {
      if (atStart && piece.trim()) { piece = capFirst(piece); atStart = false; }
      if (!html) out += piece;
      else out += cls ? '<span class="' + cls + '">' + esc(piece) + '</span>' : esc(piece);
    };
    s.parts.forEach((p, i) => {
      if (p.type === 'lit') { add(p.text); return; }
      if (p.type === 'single') {
        const opt = p.options[vals[i].sel] || '';
        const k = opt.indexOf('__');
        if (k === -1) { if (opt) add(opt, 'filled'); return; }
        const before = opt.slice(0, k);
        const after = opt.slice(k).replace(/^_+/, '');
        const fill = vals[i].text.trim();
        if (before) add(before, 'filled');
        if (fill) add(fill, 'filled'); else { add('___', 'missing'); atStart = false; }
        if (after) add(after, 'filled');
        return;
      }
      const t = slotText(p, vals[i]);
      if (t === null) { add('___', 'missing'); atStart = false; }
      else if (t !== '') add(t, 'filled');
    });
    let line = (s.bullet ? '- ' : '') + tidy(out);
    if (html) line = keepDates(line);
    if (s.block) line += '\n' + s.block.map((b) => (html ? esc(b) : b)).join('\n');
    return line;
  }

  // 畫面上數字之間的 "-" 換成不斷行連字號，日期（2026-12-10）不會在畫面上被拆成兩行
  //（只影響畫面，複製出去的文字仍是一般 "-"；輸出換行本來就以整個日期為單位）
  function keepDates(h) {
    return h.replace(/(\d|___)((?:<\/span>)?)-((?:<span[^>]*>)?)(?=\d|___)/g, '$1$2&#8209;$3');
  }

  // 自動換行：每行不超過 lineWidth，續行開頭補 wrapIndent
  function wrap(line) {
    const W = Number(CFG.lineWidth) || 0;
    if (!W || line.length <= W) return [line];
    let ind = CFG.wrapIndent || '';
    if (ind.length >= W / 2) ind = '';
    const out = [];
    let cur = '';
    line.split(' ').forEach((w) => {
      if (!cur) cur = (out.length ? ind : '') + w;
      else if ((cur + ' ' + w).length <= W) cur += ' ' + w;
      else { out.push(cur); cur = ind + w; }
      while (cur.length > W) { out.push(cur.slice(0, W)); cur = ind + cur.slice(W); }
    });
    if (cur) out.push(cur);
    return out;
  }

  // 每個項目所屬的段落（自由輸入的句子跟著前一句）
  function itemGroups() {
    let prev = null;
    return state.order.map((it) => {
      const g = it.custom ? prev : sentences[it.key].group;
      prev = g;
      return g;
    });
  }

  // 第 i 項前面要不要空一行：config 的段落空行，或模板中 [空行] 的位置
  function blankBefore(i, groups) {
    if (i === 0) return false;
    if (CFG.blankLineBetweenGroups && groups[i - 1] !== null && groups[i] !== groups[i - 1]) return true;
    const b = state.order[i];
    if (b.custom) return false;
    let ia = -1;
    for (let j = i - 1; j >= 0; j--) { const a = state.order[j]; if (!a.custom) { ia = sentences[a.key].idx; break; } }
    if (ia < 0) return false;
    const breaks = (model[state.tplIndex] && model[state.tplIndex].breaks) || [];
    const ib = sentences[b.key].idx;
    return breaks.some((x) => ia < x && x <= ib);
  }

  // 報告的「邏輯行」（還沒自動換行）：每行記下屬於第幾個項目（-1 = 空行）
  function buildLogical() {
    const groups = itemGroups();
    const arr = [];
    state.order.forEach((it, i) => {
      if (blankBefore(i, groups)) arr.push({ text: '', owner: -1 });
      itemLine(it, false).split('\n').forEach((t) => arr.push({ text: t, owner: i }));
    });
    return arr;
  }
  function wrapLines(L) {
    const ind = editIndent();
    return wrapSegs(L, Number(CFG.lineWidth) || 0, ind).map((s, k) => (k ? ind : '') + s.t);
  }
  function outputLines() {
    const lines = [];
    buildLogical().forEach((l) => { if (l.owner < 0) lines.push(''); else wrapLines(l.text).forEach((x) => lines.push(x)); });
    return lines;
  }
  function reportText() {
    return outputLines().join(IS_WINDOWS ? '\r\n' : '\n');
  }

  // ============================================================
  // 4b. 複製內容預覽可直接編輯：打字時自動重新換行（每行最多 lineWidth、續行縮排 wrapIndent），游標位置保持不動
  //     續行 = 開頭是 wrapIndent 的行，會和上一行接在一起再重新換行
  // ============================================================
  function editIndent() {
    const W = Number(CFG.lineWidth) || 0;
    const ind = CFG.wrapIndent || '';
    return ind.length >= W / 2 ? '' : ind;
  }
  // 把一行切成多段，每段（加上續行縮排）不超過 W；段與段之間原本的空格記在 sep
  function wrapSegs(L, W, ind) {
    if (!W || L.length <= W) return [{ t: L, sep: '' }];
    const words = L.split(' ');
    const segs = [];
    let cur = words[0];
    let curSep = '';
    const pre = () => (segs.length ? ind.length : 0);
    const hard = () => {
      while (cur.length > 0 && pre() + cur.length > W) {
        const n = Math.max(1, W - pre());
        segs.push({ t: cur.slice(0, n), sep: curSep });
        cur = cur.slice(n);
        curSep = '';
      }
    };
    hard();
    for (let i = 1; i < words.length; i++) {
      const w = words[i];
      if (pre() + cur.length + 1 + w.length <= W) cur += ' ' + w;
      else { segs.push({ t: cur, sep: curSep }); cur = w; curSep = ' '; hard(); }
    }
    segs.push({ t: cur, sep: curSep });
    return segs;
  }
  function reflowText(raw, caretA, caretB) {
    const W = Number(CFG.lineWidth) || 0;
    const ind = editIndent();
    // 1) 拆掉自動換行，記下每個字元的新位置
    const lines = raw.split('\n');
    const map = new Array(raw.length + 1);
    let logical = '';
    let pos = 0;
    let prevEmpty = true;
    lines.forEach((line, i) => {
      let content = line;
      if (i > 0) {
        const cont = ind && !prevEmpty && line.indexOf(ind) === 0 && !HARD_LINES.has(line.replace(/\s+$/, ''));
        map[pos++] = logical.length;
        if (cont) {
          logical += ' ';
          for (let j = 0; j < ind.length; j++) map[pos++] = logical.length;
          content = line.slice(ind.length);
        } else {
          logical += '\n';
        }
      }
      for (let j = 0; j < content.length; j++) { map[pos++] = logical.length; logical += content[j]; }
      prevEmpty = line.length === 0;
    });
    map[raw.length] = logical.length;
    // 2) 重新換行
    const map2 = new Array(logical.length + 1);
    let out = '';
    let p = 0;
    logical.split('\n').forEach((L, li) => {
      if (li > 0) { map2[p++] = out.length; out += '\n'; }
      wrapSegs(L, W, ind).forEach((seg, k) => {
        if (k > 0) {
          if (seg.sep === ' ') map2[p++] = out.length;
          out += '\n' + ind;
        }
        for (let j = 0; j < seg.t.length; j++) { map2[p++] = out.length; out += seg.t[j]; }
      });
    });
    map2[logical.length] = out.length;
    const conv = (c) => {
      const l = map[Math.max(0, Math.min(raw.length, c))];
      const r = map2[l];
      return r === undefined ? out.length : r;
    };
    return { text: out, a: conv(caretA), b: conv(caretB) };
  }
  function reflowEditor() {
    const ta = $('#output-preview');
    const r = reflowText(ta.value, ta.selectionStart, ta.selectionEnd);
    if (r.text !== ta.value) {
      const top = ta.scrollTop;
      ta.value = r.text;
      ta.setSelectionRange(r.a, r.b);
      ta.scrollTop = top;
    }
  }
  // 預覽框文字 → 邏輯行（續行接回上一行；模板附加行不接）
  function logicalOf(raw) {
    const ind = editIndent();
    const out = [];
    raw.split('\n').forEach((line, i) => {
      const prev = out.length ? out[out.length - 1] : null;
      const cont = i > 0 && ind && prev !== null && prev !== '' && line.indexOf(ind) === 0 &&
                   !HARD_LINES.has(line.replace(/\s+$/, ''));
      if (cont) out[out.length - 1] = prev + ' ' + line.slice(ind.length);
      else out.push(line);
    });
    return out;
  }
  const nonBlank = (s) => s.split('\n').filter((l) => l.trim() !== '').join('\n');
  const autoLine = (it) => { const o = it.ovr; delete it.ovr; const t = itemLine(it, false); if (o !== undefined) it.ovr = o; return t; };

  // 把預覽框裡的修改對應回各句：
  //   只改到一句 → 那句記成「已修改」；整句刪掉 → 取消勾選；多打的新行 → 自由輸入句；
  //   一次改到好幾句 → 合成一句自由輸入句、原本的句子取消勾選
  function applyEditorChange() {
    const ta = $('#output-preview');
    const old = buildLogical();
    const neu = logicalOf(ta.value);
    let P = 0;
    while (P < old.length && P < neu.length && old[P].text === neu[P]) P++;
    let S = 0;
    while (S < old.length - P && S < neu.length - P && old[old.length - 1 - S].text === neu[neu.length - 1 - S]) S++;
    const O = old.slice(P, old.length - S);
    const N = neu.slice(P, neu.length - S);
    if (!O.length && !N.length) return false;

    const owners = [...new Set(O.map((l) => l.owner).filter((o) => o >= 0))];
    const newText = N.filter((t) => t.trim() !== '');
    const ownerBefore = () => { for (let j = P - 1; j >= 0; j--) if (old[j].owner >= 0) return old[j].owner; return -1; };
    const itemLines = (i) => old.filter((l) => l.owner === i);
    const firstLineOf = (i) => old.findIndex((l) => l.owner === i);

    if (!owners.length) {
      // 只動到空行或在兩句之間插入新行 → 每一行變成一句自由輸入句
      if (!newText.length) return false;
      const at = ownerBefore() + 1;
      state.order.splice(at, 0, ...newText.map((t) => ({ custom: true, text: t, ovr: t })));
      return true;
    }

    if (owners.length === 1) {
      const i = owners[0];
      const it = state.order[i];
      const start = firstLineOf(i);
      const lines = itemLines(i).map((l) => l.text);
      const pre = lines.slice(0, Math.max(0, P - start));
      const post = lines.slice(Math.min(lines.length, old.length - S - start));
      const txt = pre.concat(N).join('\n').replace(/^\n+|\n+$/g, '') + (post.length ? '\n' + post.join('\n') : '');
      if (!txt.trim()) { state.order.splice(i, 1); return true; }   // 整句刪掉 → 取消勾選
      if (it.custom) { it.text = txt; it.ovr = txt; return true; }
      if (txt === autoLine(it)) delete it.ovr; else it.ovr = txt;
      return true;
    }

    // 跨好幾句 → 合成一句自由輸入句
    const first = Math.min(...owners);
    const last = Math.max(...owners);
    const fl = itemLines(first).map((l) => l.text);
    const ll = itemLines(last).map((l) => l.text);
    const pre = fl.slice(0, Math.max(0, P - firstLineOf(first)));
    const post = ll.slice(Math.min(ll.length, old.length - S - firstLineOf(last)));
    const merged = pre.concat(N).concat(post).filter((t) => t.trim() !== '').join('\n');
    state.order.splice(first, last - first + 1);
    if (merged.trim()) state.order.splice(first, 0, { custom: true, text: merged, ovr: merged });
    return true;
  }

  function bindEditor() {
    const ta = $('#output-preview');
    let composing = false;
    const onEdit = () => {
      reflowEditor();
      if (applyEditorChange()) { syncLeftChecks(); renderPreview(true); }
      else updateStatus();
    };
    ta.addEventListener('compositionstart', () => { composing = true; });
    ta.addEventListener('compositionend', () => { composing = false; onEdit(); });
    ta.addEventListener('input', (e) => { if (!composing && !e.isComposing) onEdit(); });
    $('#btn-regen').addEventListener('click', () => {
      state.order.forEach((it) => { if (!it.custom) delete it.ovr; });
      syncLeftChecks();
      renderPreview();
      toast('已全部還原成自動產生的句子');
    });
  }

  // ============================================================
  // 5. 畫面：上方部位分頁
  // ============================================================
  function renderTabs() {
    const nav = $('#template-tabs');
    nav.innerHTML = '';
    model.forEach((t, i) => {
      const b = el('button', { type: 'button', class: 'tab' + (i === state.tplIndex ? ' active' : '') }, t.name);
      b.addEventListener('click', () => switchTemplate(i));
      nav.appendChild(b);
    });
  }

  function switchTemplate(i) {
    if (i === state.tplIndex) return;
    state.tplIndex = i;
    resetReport();
    pacsReset();
    renderAll();
  }

  // ============================================================
  // 6. 畫面：左側句子清單
  // ============================================================
  function renderSentences() {
    const box = $('#sentence-list');
    box.innerHTML = '';
    const t = model[state.tplIndex];
    if (!t) {
      box.appendChild(el('p', { class: 'error' }, '找不到任何模板。請確認 config.js 的 templates 清單和 templates 資料夾裡的檔名一致（按 F12 看 Console）。'));
      return;
    }
    $('#template-title').textContent = t.name;
    t.groups.forEach((g, gi) => {
      const sec = el('div', { class: 'group' + (gi === 0 ? ' first' : '') });
      g.keys.forEach((key) => sec.appendChild(renderRow(key)));
      box.appendChild(sec);
      if (t.cmpKey && g.keys.indexOf(t.cmpKey) !== -1) box.appendChild(renderPacsBox());
    });
  }

  function fitWidth(inp) {
    inp.style.width = Math.max(3, inp.value.length + 1.5) + 'ch';
  }

  function renderRow(key) {
    const s = sentences[key];
    const vals = getValues(key);
    const cls = ['sentence'];
    if (isChecked(key)) cls.push('checked');
    if (s.normal) cls.push('is-normal');
    if (s.heading) cls.push('is-heading');
    const row = el('label', { class: cls.join(' '), 'data-key': key });

    const cb = el('input', { type: 'checkbox' });
    cb.checked = isChecked(key);
    cb.addEventListener('change', () => {
      if (cb.checked) check(key); else uncheck(key);
      refresh();
      if (cb.checked && key === curCmpKey() && CFG.pacsAuto) requestPacs();
    });
    row.appendChild(cb);

    row.appendChild(el('span', { class: 'bullet' }, s.bullet ? '-' : ''));

    const body = el('span', { class: 'sentence-body' });
    s.parts.forEach((p, i) => {
      if (p.type === 'lit') {
        body.appendChild(document.createTextNode(p.text));
      } else if (p.type === 'single') {
        const sel = el('select', { class: 'slot' });
        p.options.forEach((o, oi) => sel.appendChild(el('option', { value: String(oi) }, o === '' ? '（無）' : o)));
        sel.value = String(vals[i].sel);
        body.appendChild(sel);
        // 選項含 __ 時，選到它就顯示輸入框
        let extra = null;
        if (p.options.some((o) => o.indexOf('__') !== -1)) {
          extra = el('input', { type: 'text', class: 'slot-text', autocomplete: 'off', spellcheck: 'false' });
          extra.value = vals[i].text;
          fitWidth(extra);
          extra.addEventListener('input', () => { vals[i].text = extra.value; fitWidth(extra); touched(key); });
          body.appendChild(extra);
        }
        const showExtra = () => {
          if (extra) extra.style.display = (p.options[vals[i].sel] || '').indexOf('__') !== -1 ? '' : 'none';
        };
        showExtra();
        sel.addEventListener('change', () => { vals[i].sel = Number(sel.value); showExtra(); touched(key); });
      } else if (p.type === 'multi') {
        const wrapEl = el('span', { class: 'multi' });
        p.options.forEach((o, oi) => {
          const chip = el('button', { type: 'button', class: 'chip' + (vals[i][oi] ? ' on' : '') }, o);
          chip.addEventListener('click', (e) => {
            e.preventDefault();
            vals[i][oi] = !vals[i][oi];
            chip.classList.toggle('on', vals[i][oi]);
            touched(key);
          });
          wrapEl.appendChild(chip);
        });
        body.appendChild(wrapEl);
      } else if (p.type === 'text') {
        const inp = el('input', { type: 'text', class: 'slot-text', autocomplete: 'off', spellcheck: 'false' });
        inp.value = vals[i];
        fitWidth(inp);
        inp.addEventListener('input', () => { vals[i] = inp.value; fitWidth(inp); touched(key); });
        body.appendChild(inp);
      }
    });
    if (s.block) body.appendChild(el('span', { class: 'block' }, '\n' + s.block.join('\n')));
    row.appendChild(body);
    return row;
  }

  // 改了某句的選項 → 自動勾選這句
  function touched(key) {
    if (!isChecked(key)) { check(key); syncLeftChecks(); }
    // 自己在 Comparison 句打日期 → 改用手填，取消 PACS 勾選
    if (key === curCmpKey() && state.pacs.sel && state.pacs.sel.length) {
      state.pacs.sel = [];
      updatePacsBox();
    }
    renderPreview();
  }

  function syncLeftChecks() {
    document.querySelectorAll('#sentence-list .sentence').forEach((row) => {
      const c = isChecked(row.getAttribute('data-key'));
      row.classList.toggle('checked', c);
      row.querySelector('input[type=checkbox]').checked = c;
      const it = state.order.find((x) => x.key === row.getAttribute('data-key'));
      row.classList.toggle('overridden', !!(it && it.ovr !== undefined));
    });
  }

  // ============================================================
  // 7. 畫面：右側報告（可拖曳排序）＋ 複製內容預覽
  // ============================================================
  let dragFrom = null;

  function iconBtn(label, title, onClick, disabled) {
    const b = el('button', { type: 'button', class: 'icon-btn', title: title }, label);
    if (disabled) b.disabled = true;
    b.addEventListener('click', onClick);
    return b;
  }
  function clearDropMarks() {
    document.querySelectorAll('#report-list .item').forEach((li) => li.classList.remove('drop-before', 'drop-after'));
  }
  function isAfter(e, li) {
    const r = li.getBoundingClientRect();
    return e.clientY > r.top + r.height / 2;
  }

  function renderPreview(fromEditor) {
    const list = $('#report-list');
    list.innerHTML = '';
    const groups = itemGroups();

    if (!state.order.length) {
      list.appendChild(el('li', { class: 'empty' }, '尚未選擇句子。勾選左側句子，或按「套用正常」。'));
    }

    state.order.forEach((it, i) => {
      const gap = blankBefore(i, groups);
      const edited = !it.custom && it.ovr !== undefined;
      const li = el('li', { class: 'item' + (it.custom ? ' custom' : '') + (gap ? ' gap' : '') + (edited ? ' edited' : ''), draggable: 'true' });
      li.appendChild(el('span', { class: 'handle', title: '拖曳以調整順序' }, '⠿'));
      const txt = el('span', { class: 'item-text' });
      txt.innerHTML = itemLine(it, true);
      li.appendChild(txt);

      const btns = el('span', { class: 'item-btns' });
      if (edited) btns.appendChild(iconBtn('↺', '還原成自動產生的句子', () => { delete it.ovr; refresh(); }));
      btns.appendChild(iconBtn('↑', '上移', () => move(i, i - 1), i === 0));
      btns.appendChild(iconBtn('↓', '下移', () => move(i, i + 1), i === state.order.length - 1));
      btns.appendChild(iconBtn('✕', '移除', () => { state.order.splice(i, 1); refresh(); }));
      li.appendChild(btns);

      li.addEventListener('dragstart', (e) => {
        dragFrom = i;
        li.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', String(i));
      });
      li.addEventListener('dragend', () => { dragFrom = null; li.classList.remove('dragging'); clearDropMarks(); });
      li.addEventListener('dragover', (e) => {
        if (dragFrom === null) return;
        e.preventDefault();
        clearDropMarks();
        li.classList.add(isAfter(e, li) ? 'drop-after' : 'drop-before');
      });
      li.addEventListener('drop', (e) => {
        if (dragFrom === null) return;
        e.preventDefault();
        const from = dragFrom;
        dragFrom = null;
        moveTo(from, isAfter(e, li) ? i + 1 : i);
      });
      list.appendChild(li);
    });

    const ta = $('#output-preview');
    const regen = outputLines().join('\n');
    // 從預覽框打字時：只差空行就不重寫，避免游標亂跳（按 Enter 開新行時）
    if (fromEditor ? nonBlank(regen) !== nonBlank(ta.value) : regen !== ta.value) {
      const a = ta.selectionStart;
      ta.value = regen;
      if (fromEditor) ta.setSelectionRange(Math.min(a, regen.length), Math.min(a, regen.length));
    }
    const nEdited = state.order.filter((it) => !it.custom && it.ovr !== undefined).length;
    $('#edit-note').hidden = !nEdited;
    $('#edit-count').textContent = nEdited;
    ta.classList.toggle('edited', nEdited > 0);
    updateStatus();
  }

  function move(from, to) {
    if (to < 0 || to >= state.order.length) return;
    const it = state.order.splice(from, 1)[0];
    state.order.splice(to, 0, it);
    renderPreview();
  }
  // to = 在移除前的插入位置
  function moveTo(from, to) {
    const it = state.order.splice(from, 1)[0];
    if (to > from) to--;
    state.order.splice(to, 0, it);
    renderPreview();
  }

  function countMissing() {
    return state.order.reduce((n, it) => n + (itemLine(it, false).match(/___/g) || []).length, 0);
  }

  function updateStatus() {
    const st = $('#status');
    const n = state.order.length;
    const miss = countMissing();
    st.textContent = n ? ('共 ' + n + ' 句' + (miss ? '，⚠ ' + miss + ' 處未填' : '')) : '';
    st.classList.toggle('warn', miss > 0);
  }

  // ============================================================
  // 8. 按鈕功能
  // ============================================================
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => t.classList.remove('show'), 1800);
  }

  function legacyCopy(text) {
    const ta = el('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    if (!ok) throw new Error('copy failed');
  }
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(() => legacyCopy(text));
    }
    return new Promise((resolve) => resolve(legacyCopy(text)));
  }

  function doCopy() {
    const text = reportText();
    if (!text) { toast('報告是空的'); return; }
    const miss = countMissing();
    copyText(text)
      .then(() => toast(miss ? '已複製（注意：還有 ' + miss + ' 處未填）' : '已複製報告'))
      .catch(() => toast('複製失敗，請手動選取下方文字'));
  }

  // 送到報告視窗（Ctrl+V / 滑鼠側鍵）：
  //   複製報告 → 在分頁標題加 [[XRR-RPT-REQ:編號]] → PacsReader 看到後把剪貼簿的報告接在 chk060 報告欄位最後面
  //   PacsReader 接手時會切到報告視窗（瀏覽器失去焦點），就算完成；沒回應時報告仍在剪貼簿，可手動貼上
  let sendPending = null;
  let sendConfirmUntil = 0;
  function doSend() {
    if (sendPending) return;
    if (state.pacs.status === 'reading') { toast('PACS 讀取中，請稍候再送出'); return; }
    const text = reportText();
    if (!text) { toast('報告是空的'); return; }
    const miss = countMissing();
    if (miss && Date.now() > sendConfirmUntil) {
      sendConfirmUntil = Date.now() + 4000;
      toast('還有 ' + miss + ' 處未填，4 秒內再按一次仍會送出');
      return;
    }
    sendConfirmUntil = 0;
    copyText(text).then(() => {
      const id = 's' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
      sendPending = id;
      document.title = BASE_TITLE + ' [[XRR-RPT-REQ:' + id + ']]';
      let timer = null;
      const finish = () => {
        clearTimeout(timer);
        window.removeEventListener('blur', onBlur);
        if (sendPending === id) sendPending = null;
        if (document.title.indexOf('[[XRR-RPT-REQ:' + id) !== -1) document.title = BASE_TITLE;
      };
      const onBlur = () => setTimeout(finish, 300);
      window.addEventListener('blur', onBlur);
      timer = setTimeout(() => {
        finish();
        toast('PacsReader 沒有回應，報告已複製，請手動貼上');
      }, Number(CFG.sendTimeoutMs) || 2500);
      toast('送往報告視窗…');
    }).catch(() => toast('複製失敗，請手動選取下方文字'));
  }

  function doClear() {
    resetReport();
    pacsReset();
    renderSentences();
    renderPreview();
    toast('已清除，可以開始下一份報告');
  }

  function hasUserSelection() {
    const a = document.activeElement;
    if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA') &&
        typeof a.selectionStart === 'number' && a.selectionStart !== a.selectionEnd) return true;
    const sel = window.getSelection();
    return !!(sel && sel.toString().length > 0);
  }

  // 模板檔載入檢查：config.js 列了但沒載入成功的檔案，顯示在畫面上方
  function checkLoaded() {
    const msgs = [];
    if (!window.CONFIG) {
      msgs.push('config.js 沒有載入成功（可能少了逗號、引號或括號）。');
    } else if (Array.isArray(window.CONFIG.templates) && !TEMPLATES.some((t) => !t.file)) {
      const loaded = TEMPLATES.map((t) => t.file.split('/').pop());
      const failed = window.CONFIG.templates.filter((f) => loaded.indexOf(f) === -1);
      if (failed.length) {
        msgs.push('下列模板沒有載入成功：' + failed.join('、') +
          '。可能是檔名打錯，或檔案內容有錯（少了反引號 ` 或括號）。');
      }
    }
    if (msgs.length) {
      const b = $('#banner');
      b.textContent = '⚠ ' + msgs.join(' ') + ' 按 F12 → Console 可看到出錯的行號。';
      b.hidden = false;
    }
  }

  function bindButtons() {
    $('#btn-normal').addEventListener('click', () => {
      const t = model[state.tplIndex];
      if (!t) return;
      let added = 0;
      let cmpAdded = false;
      t.groups.forEach((g) => g.keys.forEach((k) => {
        if (sentences[k].normal && !isChecked(k)) { check(k); added++; if (k === t.cmpKey) cmpAdded = true; }
      }));
      refresh();
      if (cmpAdded && CFG.pacsAuto) requestPacs();
      toast(added ? '已加入 ' + added + ' 句正常描述' : '正常句子都已在報告中');
    });

    $('#btn-clear').addEventListener('click', doClear);
    $('#btn-copy').addEventListener('click', doCopy);
    $('#btn-send').addEventListener('click', doSend);

    // 快捷鍵：Ctrl+C 複製報告、Ctrl+V 送到報告視窗、Ctrl+B 清除報告
    document.addEventListener('keydown', (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.isComposing) return;
      const k = (e.key || '').toLowerCase();
      if (k === 'c' || e.code === 'KeyC') {
        if (hasUserSelection()) return;   // 自己反白了文字 → 照一般方式複製那段文字
        e.preventDefault();
        doCopy();
      } else if (k === 'v' || e.code === 'KeyV') {
        if (document.activeElement && (document.activeElement.id === 'custom-input' || document.activeElement.id === 'output-preview')) return;  // 輸入框、預覽編輯中 → 一般貼上
        if (state.pacs.status === 'reading') return;   // PacsReader 正在送 PACS 資料回來
        e.preventDefault();
        doSend();
      } else if (k === 'b' || e.code === 'KeyB') {
        e.preventDefault();
        doClear();
      }
    });

    // 滑鼠：側鍵（上一頁）= 送到報告視窗；中鍵 = 清除報告（並取消瀏覽器原本的上一頁、自動捲動）
    document.addEventListener('mousedown', (e) => {
      if (e.button === 1 || e.button === 3) e.preventDefault();
    }, true);
    document.addEventListener('mouseup', (e) => {
      if (e.button === 3) { e.preventDefault(); doSend(); }
      else if (e.button === 1) { e.preventDefault(); doClear(); }
    }, true);
    document.addEventListener('auxclick', (e) => {
      if (e.button === 1 || e.button === 3) e.preventDefault();
    }, true);

    const addCustom = () => {
      const inp = $('#custom-input');
      const text = inp.value.trim();
      if (!text) return;
      state.order.push({ custom: true, text: text });
      inp.value = '';
      renderPreview();
    };
    $('#btn-add-custom').addEventListener('click', addCustom);
    $('#custom-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); addCustom(); }
    });

    // PacsReader 用「貼上」把讀到的資料送回來（攔下來，不會貼進任何欄位）
    window.addEventListener('paste', onPacsPaste, true);
    bindEditor();

    $('#width-note').textContent = CFG.lineWidth ? '每行最多 ' + CFG.lineWidth + ' 字元' : '';
  }

  // ============================================================
  // 9. PACS 比較日期（需要同時執行 PacsReader.exe）
  //    網頁不能直接讀 PACS 視窗，流程是：
  //    網頁把要求寫在視窗標題 → PacsReader 看到後讀 PACS → 用剪貼簿 + Ctrl+V 把資料送回來
  // ============================================================
  const PC = window.PacsCompare;
  const BASE_TITLE = document.title;
  const REQ_MARK = '[[XRR-CMP-REQ:';
  const DATA_RE = /^\[\[XRR-CMP-DATA:([A-Za-z0-9_-]+)\]\]/;
  let pacsTimer = null;

  const curTpl = () => model[state.tplIndex];
  const curCmpKey = () => (curTpl() ? curTpl().cmpKey : null);

  function pacsStopWaiting() {
    clearTimeout(pacsTimer);
    pacsTimer = null;
    document.title = BASE_TITLE;
  }
  function pacsReset() {
    pacsStopWaiting();
    state.pacs = { status: 'idle' };
  }

  function requestPacs() {
    if (!PC || !curCmpKey()) return;
    pacsStopWaiting();
    const id = 'r' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
    state.pacs = { status: 'reading', reqId: id };
    document.title = BASE_TITLE + ' ' + REQ_MARK + id + ']]';
    pacsTimer = setTimeout(() => {
      if (state.pacs.reqId !== id) return;
      pacsStopWaiting();
      state.pacs = { status: 'error', msg: PC.reasonText({ reason: 'noReply' }) };
      updatePacsBox();
    }, Number(CFG.pacsTimeoutMs) || 5000);
    updatePacsBox();
  }

  function onPacsPaste(e) {
    const cd = e.clipboardData;
    const txt = cd ? (cd.getData('text/plain') || cd.getData('text') || '') : '';
    const m = txt.match(DATA_RE);
    if (!m) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (state.pacs.status !== 'reading' || m[1] !== state.pacs.reqId) return;   // 過期的回應
    pacsStopWaiting();
    let payload = null;
    try { payload = JSON.parse(txt.slice(m[0].length)); } catch (err) { payload = null; }
    const r = PC.analyze(payload);
    if (!r.ok) {
      state.pacs = { status: 'error', msg: PC.reasonText(r), result: r };
      updatePacsBox();
      return;
    }
    state.pacs = { status: 'done', result: r, sel: [] };
    // 讀到時 Comparison 句還勾著才自動帶入（預設只勾最新一筆同類舊片）
    if (r.preIndex >= 0 && isChecked(curCmpKey())) { state.pacs.sel = [r.preIndex]; applySelection(); return; }
    updatePacsBox();
  }

  // 把日期填進 Comparison 句的 {__}：三格 → 年、月、日（前面寫了 "20" 就填兩位數年份）；一格 → yyyy-MM-dd
  function fillDate(key, dt) {
    const s = sentences[key];
    const vals = getValues(key);
    const idx = [];
    s.parts.forEach((p, i) => { if (p.type === 'text') idx.push(i); });
    const yyyy = String(dt.y);
    const MM = PC.pad2(dt.M);
    const dd = PC.pad2(dt.d);
    if (idx.length === 3) {
      const before = s.parts[idx[0] - 1];
      const twoDigit = before && before.type === 'lit' && /20$/.test(before.text);
      vals[idx[0]] = twoDigit ? yyyy.slice(2) : yyyy;
      vals[idx[1]] = MM;
      vals[idx[2]] = dd;
    } else if (idx.length === 1) {
      vals[idx[0]] = yyyy + '-' + MM + '-' + dd;
    } else {
      return false;
    }
    return true;
  }

  function clearDate(key) {
    const vals = getValues(key);
    sentences[key].parts.forEach((p, i) => { if (p.type === 'text') vals[i] = ''; });
  }

  // 目前勾選的比較片（照清單順序）
  function selectedPriors() {
    const p = state.pacs;
    if (p.status !== 'done' || !p.sel || !p.sel.length) return [];
    return p.sel.slice().sort((a, b) => a - b).map((i) => p.result.candidates[i]).filter(Boolean);
  }

  // Comparison 句的寫法從模板抓："Comparison: chest radiograph on 20{__}-{__}-{__}."
  //   → 開頭 "Comparison:"、稱呼 "chest radiograph"、部位 "chest"、日期分隔 "-"
  function cmpStyle(key) {
    const s = sentences[key];
    const first = s.parts[0] && s.parts[0].type === 'lit' ? s.parts[0].text : '';
    const lead = (first.match(/^\s*[^:]*:/) || ['Comparison:'])[0].trim();
    const m = first.match(/:\s*(.+?)\s+on\b/i);
    const xrayPhrase = m ? m[1].trim() : 'radiograph';
    const region = m ? xrayPhrase.split(/\s+/)[0] : '';
    let dateSep = '-';
    const idx = [];
    s.parts.forEach((p, i) => { if (p.type === 'text') idx.push(i); });
    if (idx.length >= 2 && s.parts[idx[0] + 1] && s.parts[idx[0] + 1].type === 'lit') {
      dateSep = s.parts[idx[0] + 1].text.trim() || '-';
    }
    return { lead: lead, xrayPhrase: xrayPhrase, region: region, dateSep: dateSep };
  }

  function pacsSentence() {
    const key = curCmpKey();
    const sel = selectedPriors();
    if (!key || !sel.length) return '';
    const st = cmpStyle(key);
    return st.lead + ' ' + PC.buildComparison(sel, st) + '.';
  }

  // 勾選改變後：左側日期格填入第一組最新的日期（只是顯示用），勾上 Comparison、取消 No prior
  function applySelection() {
    const t = curTpl();
    if (!t) return;
    const sel = selectedPriors();
    if (sel.length) {
      const top = sel.find((c) => c.group === 'X-ray' && c.samePart) || sel.slice().sort((a, b) => b.dt.key - a.dt.key)[0];
      fillDate(t.cmpKey, top.dt);
      check(t.cmpKey);
      if (t.noPriorKey) uncheck(t.noPriorKey);
    } else {
      clearDate(t.cmpKey);
    }
    renderSentences();
    renderPreview();
  }

  function togglePrior(i) {
    const p = state.pacs;
    if (p.status !== 'done') return;
    const k = p.sel.indexOf(i);
    if (k === -1) p.sel.push(i); else p.sel.splice(k, 1);
    applySelection();
  }

  function useNoPrior() {
    const t = curTpl();
    if (!t) return;
    if (state.pacs.status === 'done') state.pacs.sel = [];
    clearDate(t.cmpKey);
    uncheck(t.cmpKey);
    if (t.noPriorKey) check(t.noPriorKey);
    renderSentences();
    renderPreview();
  }

  function renderPacsBox() {
    const p = state.pacs;
    const t = curTpl();
    const box = el('div', { class: 'pacs-box', id: 'pacs-box' });
    const head = el('div', { class: 'pacs-head' });
    head.appendChild(el('span', { class: 'pacs-title' }, 'PACS 比較日期'));
    const msg = el('span', { class: 'pacs-msg' });
    head.appendChild(msg);
    const again = el('button', { type: 'button', class: 'btn small', title: '再讀一次 PACS' }, p.status === 'idle' ? '讀取' : '重抓');
    again.disabled = p.status === 'reading';
    again.addEventListener('click', requestPacs);
    head.appendChild(again);
    box.appendChild(head);

    if (p.status === 'idle') {
      msg.textContent = CFG.pacsAuto ? '勾選 Comparison 句時會自動讀取' : '按「讀取」從 PACS 抓日期';
      return box;
    }
    if (p.status === 'reading') { msg.textContent = '讀取中…'; msg.classList.add('busy'); return box; }
    if (p.status === 'error') { msg.textContent = p.msg; msg.classList.add('warn'); return box; }

    const r = p.result;
    const cur = r.current;
    box.appendChild(el('div', { class: 'pacs-cur' },
      '本次：' + cur.modality + (cur.part ? ' ' + cur.part : '') + ' · ' + PC.fmtDateTime(cur.dt) +
      (cur.name ? ' · ' + cur.name : '') + ' · ID ' + cur.pid));

    const anySame = r.candidates.some((c) => c.sameKind);
    if (p.sel.length) {
      msg.textContent = '已選 ' + p.sel.length + ' 筆（可多選）';
      msg.classList.add('ok');
    } else if (!r.candidates.length || !anySame) {
      msg.textContent = 'PACS 上沒有較早的同類檢查（前片可能沒有開啟）';
      msg.classList.add('warn');
    } else {
      msg.textContent = '勾選要比較的檢查（可多選）';
    }

    if (r.candidates.length) {
      const list = el('div', { class: 'pacs-list' });
      r.candidates.forEach((c, i) => {
        const on = p.sel.indexOf(i) !== -1;
        const b = el('button', { type: 'button', class: 'pacs-cand' + (c.sameKind ? ' same' : ' other') + (on ? ' sel' : ''),
          'aria-pressed': on ? 'true' : 'false' });
        b.appendChild(el('span', { class: 'pacs-mark' }, on ? '✓' : ''));
        b.appendChild(el('span', { class: 'pacs-date' }, PC.fmtDateTime(c.dt)));
        b.appendChild(el('span', { class: 'pacs-kind' }, c.modality + (c.part ? ' ' + c.part : '')));
        b.appendChild(el('span', { class: 'pacs-name' }, c.name || ''));
        b.addEventListener('click', () => togglePrior(i));
        list.appendChild(b);
      });
      box.appendChild(list);
    }
    if (t && t.noPriorKey) {
      const np = el('button', { type: 'button', class: 'btn small subtle' }, '沒有前片 → 改用 No prior 句');
      np.addEventListener('click', useNoPrior);
      box.appendChild(el('div', { class: 'pacs-foot' })).appendChild(np);
    }
    return box;
  }

  function updatePacsBox() {
    const old = document.getElementById('pacs-box');
    if (old) old.replaceWith(renderPacsBox());
  }

  // ============================================================
  // 10. 啟動
  // ============================================================
  function refresh() { syncLeftChecks(); renderPreview(); }
  function renderAll() { renderTabs(); renderSentences(); renderPreview(); }

  bindButtons();
  checkLoaded();
  renderAll();
})();
