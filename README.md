# X光報告輔助程式 v1.3

## 怎麼開啟
雙擊 `index.html`，會用 Edge 或 Chrome 開啟，不需要安裝任何東西。

## 快捷鍵
| 按鍵 | 功能 |
|---|---|
| Ctrl + V 或 滑鼠側鍵（上一頁） | **送到報告視窗**：複製報告並接在 chk060 報告欄位最後面（需開著 PacsReader） |
| Ctrl + C | 只複製報告（若自己反白了一段文字，則照一般方式複製那段文字） |
| Ctrl + B 或 滑鼠中鍵 | 清除報告 |

切換上方部位分頁時，會直接清除目前的報告。
滑鼠側鍵、中鍵只在報告程式的視窗上有作用，其他程式照常。

## 送到報告視窗（v1.0 新增）
1. 開著 `PacsReader\PacsReader.exe` 和 chk060 報告視窗。
2. 在報告程式按 Ctrl+V（或滑鼠側鍵）。
3. 報告會接在 chk060 報告欄位原本的文字後面（原本最後沒換行會先換行），然後自動切到報告視窗，游標停在最後。
- 還有未填的 ___ 時會先提醒，4 秒內再按一次才送出。
- 找不到報告視窗或欄位時，PacsReader 會跳出提示；報告已經在剪貼簿，可以手動貼上。
- 2.5 秒內 PacsReader 沒反應（沒開）時，畫面會提示，報告一樣已在剪貼簿。
- 在「自由輸入」框裡按 Ctrl+V 是一般貼上。
- 報告欄位的設定（視窗、ClassNN）寫在 `PacsReader\PacsReader.ahk` 最上面的 RPT_ 幾行；RIS 改版、欄位編號變了時改那裡。

## 直接修改複製內容（v1.1 新增，v1.3 改成逐句記住）
- 右下角「複製內容預覽」可以直接點進去打字、刪字、貼上；打字時自動重新換行（每行最多 81 字元、續行縮排兩格）。
- 程式會記住你改了哪幾句：
  - 只改到一句 → 那句變成「已修改」（右側清單 ✎、橘框；左側那句變灰，選項不生效）。
  - 之後在左側勾新的句子，照樣會照模板順序加進框裡，你改過的句子不受影響。
  - 在框裡把一整句刪掉 → 等於左側取消勾選。
  - 在框裡自己多打一行 → 變成一句自由輸入句，跟著它前面那句。
  - 一次改到兩句以上（例如合併兩句）→ 合成一句自由輸入句，原本那幾句在左側取消勾選。
  - PACS 帶入的 Comparison 句若在框裡改過，之後 PACS 勾選的變化不再更新它。
- 想恢復某一句：按右側那句的 ↺；全部恢復：按框下方「全部還原」。清除報告或切換部位也會全部重來。
- 在這個框裡按 Ctrl+V 是一般貼上，不會送出；要送出請按按鈕、滑鼠側鍵，或先點框外再按 Ctrl+V。

## PACS 比較日期（v0.6 新增）
勾選 Comparison 句（或按「套用正常」帶出它）時，程式會自動從 PACS 讀取前次檢查日期，填進日期欄位。

**需要同時開著 `PacsReader\PacsReader.exe`**（雙擊即可；右下角工作列會出現綠色 H 圖示）。
網頁本身不能讀其他視窗，所以由這個小程式去讀 PACS 再送回來。

1. 在 PACS 打開這次要打報告的檢查（前片也要在 PACS 上方開著）。
2. 在報告程式勾選 Comparison 句 → 約 1 秒後日期自動填好。
3. Comparison 句下方的「PACS 比較日期」框會列出：
   - 本次：程式認出的本次檢查（請核對 ID 和時間）
   - 比較片清單（v0.9 起可多選）：同種類、同部位的排前面；點一下勾選、再點一下取消
   - 「沒有前片 → 改用 No prior 句」
4. 讀不到或認不出本次時，日期不會亂填，框內會說明原因；按「重抓」可再讀一次。

勾了多筆時，Comparison 句由程式自動組成（同類多個日期用 and，不同類之間用分號），例如：
```
Comparison: chest radiograph on 2026-12-10 and 2026-11-03; chest CT on 2026-12-11.
```
- 同部位的 plain film 用模板裡的稱呼（CXR = chest radiograph、KUB = abdominal plain film），排第一組
- 不同部位的 plain film 寫成「部位 + plain film」，例如 abdominal plain film
- CT / MRI / 超音波用模板的部位：CXR 寫 chest CT，KUB 寫 abdominal CT（不管 CT 掃哪裡）
- 每組由新到舊；同類同一天只寫一次；換行時日期整個移到下一行，不會被切開
- 全部取消勾選，或自己在日期格打字 → 改用左邊手填的日期（跟以前一樣）

判斷規則：只取比本次檢查**更早**的檢查；預設只勾最新的同種類（X-ray）、同部位、同側那一筆，其他自己加勾。
PACS 上沒開前片時不會自動改成 No prior，要自己按。

開機自動啟動 PacsReader：按 Win+R，輸入 `shell:startup` → 把 `PacsReader.exe` 的捷徑放進去。
右鍵工作列圖示 →「測試讀取 PACS」可以檢查讀不讀得到（只顯示數量，不顯示病人資料）。
不想自動讀取：把 config.js 的 `pacsAuto` 改成 `false`，改成按框裡的「讀取」才讀。

## 資料夾結構
```
XRayReport/
├─ index.html        主程式入口（雙擊開啟）
├─ config.js         ← 你的設定：模板清單、每行字數、排序方式
├─ PacsReader/       讀 PACS 日期的小程式（PacsReader.exe + PacsReader.ahk）
├─ templates/        ← 你的模板：每個部位一個檔案
│   ├─ cxr.js
│   ├─ kub.js
│   ├─ l-spine.js
│   └─ c-spine.js
└─ app/              程式本體（不用改）
    ├─ app.js
    ├─ pacs.js       比較片判讀
    └─ style.css
```
程式更新時只會換 `index.html`、`app/` 和 `PacsReader/`，你改過的 `config.js` 和 `templates/` 不會被蓋掉。

## 用 VS Code 修改模板
1. 開啟 VS Code →「檔案」→「開啟資料夾」→ 選內網上的 `XRayReport` 資料夾。
2. 左側檔案總管點 `templates` → 點要改的模板（例如 `cxr.js`）。
3. 在兩個反引號 ` 之間修改句子。
4. Ctrl + S 存檔 → 回到報告程式的瀏覽器分頁按 F5。

好用的 VS Code 快捷鍵：
| 按鍵 | 功能 |
|---|---|
| Alt + ↑ / ↓ | 把整行句子往上 / 往下搬（調整模板順序） |
| Shift + Alt + ↓ | 複製一整行到下方（做相似的句子） |
| Ctrl + / | 在行首加上或移除 `//`（暫時停用一句，不用刪掉） |
| Ctrl + F | 搜尋 |
| Ctrl + Z | 復原 |

改壞了想還原：左側檔案總管最下方的「時間軸」(Timeline) 會列出每次存檔的版本，點開就能比較和還原。

## 模板怎麼寫
```
addTemplate("CXR", `
Comparison: chest radiograph on 20{__}-{__}-{__}.
No prior chest radiograph available for comparison.

[正常] - No active lung consolidation.
- Suspect {bilateral|right|left} pleural effusion or pleural thickening.
`);
```

| 寫法 | 效果 |
|---|---|
| 每一行 | 一個可勾選的句子 |
| `- ` 開頭 | 輸出時保留 `- ` |
| 空一行 | 分段（只影響畫面分隔；輸出要不要空行由 config.js 決定） |
| 行首 `[正常]` | 按「套用正常」會自動勾選 |
| `:` 結尾的行 | 段落標題，勾選同段其他句子時會自動帶出（例如 KUB 的 Standing abdomen:） |
| `//` 開頭 | 註解，不顯示 |
| 單獨一行 `[空行]` | 輸出時固定在這裡空一行（例如 Comparison 句下面） |
| `{A\|B\|C}` | 單選下拉，預設第一個 |
| `{\|A}` | 有空選項的單選，預設不加 |
| `{A\|internal fixation of __}` | 選項含 `__`：選到它時會多一個輸入框 |
| `{*A\|B\|C}` | 多選按鈕，輸出 "A, B and C" |
| `{/A\|B\|C}` | 多選按鈕，輸出 "A, B or C" |
| `{+A\|B\|C}` | 和 `{*A\|B\|C}` 一樣：多選按鈕，輸出 "A, B and C" |
| `{__}` | 自由輸入 |
| 直接寫 `__` | 也是自由輸入（v1.2），例如 `- Fracture of __.` |
| 縮排開頭的行 | 上一句的附加行（v1.2）：勾選上一句時一起輸出，縮排和空格照原樣保留（例如 Pano 的 FDI 牙位表） |

- 句首字母會自動大寫。
- 內容裡不要用反引號 ` 和反斜線 \ 。
- VS Code 裡，模板文字是同一種顏色（字串色）。如果顏色從某一行開始突然變了，通常是那附近多了或少了一個反引號。

## 新增一個部位
1. 在 VS Code 左側 `templates` 上按右鍵 →「新增檔案」，取名例如 `knee.js`。
2. 複製 `cxr.js` 的內容貼上，把 `addTemplate("CXR", ...` 改成 `addTemplate("Knee", ...`，換掉句子。
3. 打開 `config.js`，在 `templates` 清單加上 `"knee.js"`（記得前面要有逗號）：
   `templates: ["cxr.js", "kub.js", "l-spine.js", "c-spine.js", "knee.js"],`
   清單順序 = 上方分頁順序。

## 改壞了怎麼辦
- 畫面上方出現黃色警告：照提示檢查那個檔案（檔名是否和 config.js 一致、反引號是否成對）。
- 畫面完全空白：通常是 config.js 少了逗號或引號。
- 按 F12 → Console 可以看到出錯的檔案和行號。

## 注意
本程式不儲存任何資料，關掉就清空。請不要把病人資料存進這個資料夾。
PacsReader 只讀 PACS 視窗上含日期的文字，不存檔、不連網路；用剪貼簿傳資料，傳完立刻還原你原本的剪貼簿。
