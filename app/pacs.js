/* ============================================================
 * X光報告輔助程式 — PACS 比較片判讀 (pacs.js)  v0.9
 * 不需要修改這個檔案。
 *
 * PacsReader（AutoHotkey）把 PACS 閱片視窗裡「含日期的元件文字」原封不動傳過來，
 * 這裡負責判讀（規則沿用 Report Portable）：
 *   1. 隱藏下拉欄 = 本次檢查（病人碼、種類、檢查時間、名稱）
 *   2. 上方檢查標籤 = 已開啟的各檢查（種類、部位、時間、名稱）
 *   3. 用「時間 + 種類 (+ 名稱)」在標籤中認出本次；認不出就不帶入
 *   4. 只收時間嚴格早於本次的檢查，由近到遠排
 *   5. 預選最新的同種類、同部位、同側的舊片（可再多選）
 *   6. 依勾選的比較片組出 Comparison 句（v0.9）
 * ============================================================ */
(function (root) {
  'use strict';

  // 日期時間：M/d/yyyy 或 yyyy/M/d，時間 H:mm 或 H:mm:ss
  const DT_RE = /(\d{1,4})\/(\d{1,2})\/(\d{1,4})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?/;
  const DT_RE_G = new RegExp(DT_RE.source, 'g');

  function parseDT(s) {
    const m = String(s || '').match(DT_RE);
    if (!m) return null;
    let y, M, d;
    if (m[1].length === 4) { y = +m[1]; M = +m[2]; d = +m[3]; }
    else if (m[3].length === 4) { M = +m[1]; d = +m[2]; y = +m[3]; }
    else return null;
    const h = +m[4];
    const mi = +m[5];
    const sec = m[6] === undefined ? null : +m[6];
    if (M < 1 || M > 12 || d < 1 || d > 31 || h > 23 || mi > 59 || (sec !== null && sec > 59)) return null;
    const minuteKey = ((y * 100 + M) * 100 + d) * 10000 + h * 100 + mi;
    return { y: y, M: M, d: d, h: h, mi: mi, s: sec, hasSec: sec !== null, minuteKey: minuteKey, key: minuteKey * 100 + (sec || 0) };
  }
  function countDT(s) { return (String(s || '').match(DT_RE_G) || []).length; }

  // 兩邊都有秒才比到秒，否則比到分
  function sameTime(a, b) { return (a.hasSec && b.hasSec) ? a.key === b.key : a.minuteKey === b.minuteKey; }
  function earlier(a, b) { return (a.hasSec && b.hasSec) ? a.key < b.key : a.minuteKey < b.minuteKey; }

  const pad2 = (n) => (n < 10 ? '0' : '') + n;
  function fmtDate(dt) { return dt.y + '/' + pad2(dt.M) + '/' + pad2(dt.d); }
  function fmtDateTime(dt) { return fmtDate(dt) + ' ' + pad2(dt.h) + ':' + pad2(dt.mi); }

  const XRAY = ['DX', 'CR', 'DR', 'XR', 'RG'];
  function modalityGroup(m) {
    const up = String(m || '').trim().toUpperCase();
    if (XRAY.indexOf(up) !== -1) return 'X-ray';
    if (up === 'MR' || up === 'MRI') return 'MRI';
    return up || 'Unknown';
  }
  const norm = (s) => String(s || '').toLowerCase().replace(/[\s,]+/g, ' ').trim();

  // 側別：R / L / B（雙側）/ null（沒寫）
  function sideOf(text) {
    const t = ' ' + String(text || '').toLowerCase().replace(/[^a-z]+/g, ' ') + ' ';
    if (/ (bilateral|both|bil) /.test(t)) return 'B';
    const r = / (rt|right) /.test(t);
    const l = / (lt|left) /.test(t);
    if (r && l) return 'B';
    if (r) return 'R';
    if (l) return 'L';
    return null;
  }

  // 隱藏下拉欄：「*, 00000001, 姓名, DX, 12/12/2026 10:00:00, Chest PA or AP, ...」
  function parseCurrent(text) {
    const f = String(text || '').split(',').map((s) => s.trim());
    let i = -1;
    let dt = null;
    for (let k = 1; k < f.length; k++) {
      dt = parseDT(f[k]);
      if (dt) { i = k; break; }
    }
    if (i < 1) return null;
    const pid = f.slice(0, i).find((s) => /^\d{6,12}$/.test(s));
    if (!pid) return null;
    const modality = f[i - 1];
    if (!/^[A-Za-z]{2,4}$/.test(modality)) return null;
    return { pid: pid, modality: modality, group: modalityGroup(modality), dt: dt, name: f[i + 1] || '' };
  }

  // 檢查標籤：「DX, CHEST, \n12/14/2026 10:00:00, \nChest PA or AP,」
  function parseTab(text) {
    if (countDT(text) !== 1) return null;
    const lines = String(text).replace(/\r/g, '').split('\n')
      .map((l) => l.replace(/[,\s]+$/, '').trim()).filter(Boolean);
    let head, name;
    const j = lines.findIndex((l) => parseDT(l));
    let dt;
    if (lines.length >= 2 && j >= 1) {
      dt = parseDT(lines[j]);
      head = lines.slice(0, j).join(',').split(',').map((s) => s.trim()).filter(Boolean);
      name = lines.slice(j + 1).join(' ');
    } else {
      const f = String(text).replace(/[\r\n]+/g, ' ').split(',').map((s) => s.trim()).filter(Boolean);
      const k = f.findIndex((s) => parseDT(s));
      if (k < 1) return null;
      dt = parseDT(f[k]);
      head = f.slice(0, k);
      name = f.slice(k + 1).join(', ');
    }
    if (!dt || !head.length || !/^[A-Za-z]{2,4}$/.test(head[0])) return null;
    const part = head.slice(1).join(', ');
    return {
      modality: head[0], group: modalityGroup(head[0]), part: part, name: name, dt: dt,
      side: sideOf(part + ' ' + name)
    };
  }

  const isCombo = (c) => /combo/i.test(c.cls || '');

  function analyzeWindow(win) {
    const controls = (win && win.controls) || [];

    // 1. 本次檢查：優先用隱藏的下拉欄
    const combos = controls.filter(isCombo).map((c) => ({ c: c, cur: c.trunc ? null : parseCurrent(c.text) })).filter((x) => x.cur);
    const hidden = combos.filter((x) => !x.c.vis);
    const pool = hidden.length ? hidden : combos;
    const ids = {};
    pool.forEach((x) => { ids[[x.cur.pid, x.cur.group, x.cur.dt.key, norm(x.cur.name)].join('|')] = x.cur; });
    const idList = Object.keys(ids);
    if (!idList.length) return { ok: false, reason: 'noCurrentField' };
    if (idList.length > 1) return { ok: false, reason: 'ambiguousCurrent' };
    const cur = ids[idList[0]];

    // 2. 檢查標籤（可見、只含一個日期時間、沒有截斷）
    const seen = {};
    const tabs = [];
    controls.forEach((c) => {
      if (isCombo(c) || !c.vis || c.trunc) return;
      const t = parseTab(c.text);
      if (!t) return;
      const k = [t.dt.key, t.group, norm(t.part), norm(t.name)].join('|');
      if (seen[k]) return;
      seen[k] = true;
      tabs.push(t);
    });
    if (!tabs.length) return { ok: false, reason: 'noTabs', current: cur };

    // 3. 在標籤中認出本次：同時刻、同種類；多筆時看名稱
    let hits = tabs.filter((t) => sameTime(t.dt, cur.dt) && t.group === cur.group);
    if (hits.length > 1) {
      const byName = hits.filter((t) => norm(t.name) === norm(cur.name));
      hits = byName.length === 1 ? byName : [];
      if (!hits.length) return { ok: false, reason: 'ambiguousTab', current: cur };
    }
    if (!hits.length) return { ok: false, reason: 'currentTabNotFound', current: cur };
    const curTab = hits[0];
    const current = Object.assign({}, cur, { part: curTab.part, side: curTab.side, tabName: curTab.name });

    // 4. 候選：嚴格早於本次，由近到遠
    const candidates = tabs.filter((t) => earlier(t.dt, cur.dt))
      .sort((a, b) => (b.dt.key - a.dt.key) || (b.dt.minuteKey - a.dt.minuteKey));
    candidates.forEach((t) => {
      t.samePart = norm(t.part) === norm(current.part);
      t.sameKind = t.group === current.group && t.samePart && t.side === current.side;
    });

    // 5. 同類舊片排前面（由近到遠），預選最新的一筆；其他種類接在後面
    candidates.sort((a, b) => (b.sameKind - a.sameKind) || (b.dt.key - a.dt.key) || (b.dt.minuteKey - a.dt.minuteKey));
    const preIndex = candidates.length && candidates[0].sameKind ? 0 : -1;
    return { ok: true, current: current, candidates: candidates, preIndex: preIndex };
  }

  // payload = PacsReader 傳來的 JSON：{ v, windows: [{ z, controls: [{cls, vis, text, trunc, ...}] }], error? }
  function analyze(payload) {
    if (!payload || typeof payload !== 'object') return { ok: false, reason: 'badData' };
    if (payload.error) return { ok: false, reason: 'readerError', message: String(payload.error) };
    const wins = (payload.windows || []).slice().sort((a, b) => (a.z || 0) - (b.z || 0));
    if (!wins.length) return { ok: false, reason: 'noWindow' };
    let firstFail = null;
    for (let i = 0; i < wins.length; i++) {
      const r = analyzeWindow(wins[i]);
      if (r.ok) return r;
      if (!firstFail || (firstFail.reason === 'noCurrentField' && r.reason !== 'noCurrentField')) firstFail = r;
    }
    return firstFail;
  }

  // ------------------------------------------------------------
  // 組 Comparison 句（v0.9）
  //   opts.xrayPhrase：模板裡的稱呼，例如 "chest radiograph"（同部位的 plain film 用它）
  //   opts.region：模板部位形容詞，例如 "chest"、"abdominal"（CT/MRI/US 用它："chest CT"）
  //   opts.dateSep：日期分隔符號，例如 "-"
  //   同類多個日期用 and 連接；不同類之間用分號；本次種類（同部位 plain film）排第一組
  // ------------------------------------------------------------
  const PART_WORD = { chest: 'chest', abdomen: 'abdominal', abd: 'abdominal', kub: 'abdominal', pelvis: 'pelvic' };
  function partPhrase(part) {
    const p = String(part || '').trim();
    if (!p) return '';
    if (PART_WORD[p.toLowerCase()]) return PART_WORD[p.toLowerCase()];
    return p.split(/([\s\/,-]+)/).map((w) => (/^[A-Za-z]$/.test(w) ? w.toUpperCase() : w.toLowerCase())).join('');
  }
  function phraseFor(c, opts) {
    const region = opts.region ? opts.region + ' ' : '';
    if (c.group === 'X-ray') {
      if (c.samePart) return opts.xrayPhrase || 'radiograph';
      const pp = partPhrase(c.part);
      return (pp ? pp + ' ' : '') + 'plain film';
    }
    if (c.group === 'CT') return region + 'CT';
    if (c.group === 'MRI') return region + 'MRI';
    if (c.group === 'US') return region + 'ultrasound';
    return c.modality;
  }
  function joinAnd(arr) {
    if (arr.length <= 1) return arr.join('');
    return arr.slice(0, -1).join(', ') + ' and ' + arr[arr.length - 1];
  }
  // 回傳 "chest radiograph on 2026-12-10 and 2026-11-03; chest CT on 2026-12-11"（不含 "Comparison:" 和句點）
  function buildComparison(selected, opts) {
    opts = opts || {};
    const sep = opts.dateSep || '-';
    const groups = [];
    const byPhrase = {};
    selected.forEach((c) => {
      const ph = phraseFor(c, opts);
      if (!byPhrase[ph]) { byPhrase[ph] = { phrase: ph, first: false, latest: 0, days: {} }; groups.push(byPhrase[ph]); }
      const g = byPhrase[ph];
      if (c.group === 'X-ray' && c.samePart) g.first = true;
      const dayKey = (c.dt.y * 100 + c.dt.M) * 100 + c.dt.d;
      g.days[dayKey] = c.dt.y + sep + pad2(c.dt.M) + sep + pad2(c.dt.d);
      if (dayKey > g.latest) g.latest = dayKey;
    });
    groups.sort((a, b) => (b.first - a.first) || (b.latest - a.latest));
    return groups.map((g) => {
      const keys = Object.keys(g.days).map(Number).sort((a, b) => b - a);
      return g.phrase + ' on ' + joinAnd(keys.map((k) => g.days[k]));
    }).join('; ');
  }

  const REASONS = {
    noReply: '沒有收到 PacsReader 的回應。請確認 PacsReader.exe 有在執行（右下角工作列的綠色 H 圖示）。',
    noWindow: '找不到 PACS 閱片視窗（標題含 PACS、沒有最小化）。',
    noCurrentField: 'PACS 視窗裡讀不到本次檢查的欄位。',
    ambiguousCurrent: 'PACS 視窗裡有不只一筆本次檢查資料，無法判定。',
    noTabs: 'PACS 視窗上方讀不到任何檢查標籤，影像可能還在載入。請稍候按「重抓」。',
    currentTabNotFound: '未能在 PACS 標籤中確認本次檢查，請核對 PACS 後按「重抓」。',
    ambiguousTab: '未能確認本次檢查（同時刻有多筆），請核對 PACS 後按「重抓」。',
    readerError: 'PacsReader 讀取失敗',
    badData: 'PacsReader 傳來的資料無法解讀。'
  };
  function reasonText(r) {
    const base = REASONS[r && r.reason] || '讀取失敗';
    return r && r.message ? base + '：' + r.message : base;
  }

  const api = {
    parseDT: parseDT, parseCurrent: parseCurrent, parseTab: parseTab, modalityGroup: modalityGroup, sideOf: sideOf,
    analyze: analyze, analyzeWindow: analyzeWindow, reasonText: reasonText,
    fmtDate: fmtDate, fmtDateTime: fmtDateTime, pad2: pad2,
    buildComparison: buildComparison, phraseFor: phraseFor, partPhrase: partPhrase
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.PacsCompare = api;
})(typeof window !== 'undefined' ? window : this);
