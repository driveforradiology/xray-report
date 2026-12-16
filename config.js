/* ============================================================
 * 設定檔：改完存檔，回瀏覽器按 F5 生效
 * ============================================================ */
var CONFIG = {
  // 要載入的模板檔（放在 templates 資料夾裡），順序 = 上方分頁的順序
  templates: ["cxr.js", "kub.js", "l-spine.js", "c-spine.js", "sinus.js", "pano.js"],

  lineWidth: 81,                  // 每行最多幾個字元，超過會自動換行（0 = 不換行）
  wrapIndent: "  ",               // 自動換行後，下一行開頭補的空白（"" = 不補）
  blankLineBetweenGroups: false,  // true = 模板中用空行分開的段落，輸出時也空一行
  order: "template",              // "template" = 照模板順序排；"click" = 照勾選先後排
  customPrefix: "- ",             // 自由輸入的句子，前面自動加上的字（"" = 不加）

  // PACS 比較日期（需要同時開著 PacsReader.exe）
  pacsAuto: true,                 // true = 勾選 Comparison 句時自動讀取；false = 只在按「讀取」時讀
  pacsTimeoutMs: 5000             // 等 PacsReader 回應的時間（毫秒）
};
