/* ============================================================
 * 模板：CXR
 * ------------------------------------------------------------
 * 寫法（就像直接打報告）：
 *   每一行 = 一個可勾選的句子
 *   "- " 開頭的行，輸出時保留 "- "；沒有 "- " 的行照原樣輸出
 *   空一行 = 分段
 *   行首加 [正常] = 按「套用正常」時會自動勾選
 *   ":" 結尾的行 = 段落標題，勾選同段其他句子時會自動帶出
 *   "//" 開頭的行 = 註解，不會出現在畫面上
 *
 *   [空行] 單獨一行 = 輸出時固定在這裡空一行
 *
 * 句子裡可點選的內容：
 *   {A|B|C}    單選下拉，預設第一個（{|A} = 預設不加）
 *              選項裡寫 __ → 選到它時會多一個輸入框，例如 {A|internal fixation of __}
 *   {*A|B|C}   多選按鈕，輸出 "A, B and C"
 *   {/A|B|C}   多選按鈕，輸出 "A, B or C"
 *   {+A|B|C}   和 {*A|B|C} 一樣
 *   {__}       自由輸入
 *
 * 注意：內容裡不要用反引號 ` 和反斜線 \
 * 改完存檔，回瀏覽器按 F5 即可。
 * ============================================================ */
addTemplate("CXR", `
[正常] Comparison: chest radiograph on 20{__}-{__}-{__}.
No prior chest radiograph available for comparison.
[空行]

- Known {RUL lung|RML lung|RLL lung|LUL lung|LLL lung|right breast|left breast} cancer s/p {lobectomy|segmentectomy|wedge resection|mastectomy}.
[正常] - No active lung consolidation.
- {Mild|Increased|Stable|Limited change of the} {infiltration|consolidation|consolidation and infiltration} in {bilateral lung fields|right upper lung field|right middle lung field|right lower lung field|left upper lung field|left middle lung field|left lower lung field|bilateral perihilar lung}, suspect {infection or inflammation|chronic bronchitis, infection or inflammation|pulmonary congestion, infection or inflammation|bronchiolitis|bronchopneumonia|partial atelectasis}.
- {Suspect|Probably} {chronic bronchitis|nodular opacity|focal atelectasis|partial atelectasis|fibrosis|fibrotic band|calcified granuloma|pulmonary emphysema|bullae formation} in {bilateral lung fields|right upper lung field|right middle lung field|right lower lung field|left upper lung field|left middle lung field|left lower lung field}.
- {Suspect|Mild|Massive} {bilateral|right|left|right basal lung|left basal lung} {pleural effusion or pleural thickening|pleural effusion|pleural thickening}.
- {Bilateral|Right|Left} {apical|basal lung} pleural thickening.
- Intact retrosternal and retrocardiac radiolucency.

[正常] - {No cardiomegaly|Normal cardiac size|Normal cardiac size and configuration|Borderline cardiomegaly|Cardiomegaly}.
- {Intimal calcification of aortic arch|Tortuous thoracic aorta with intimal calcification}.
- Mediastinal widening, possibly due to tortuous and dilated great vessels.
[正常] - Unremarkable hila and mediastinum.

- Diminished bone density.
- Suspect compression fracture of {*T10|T11|T12|L1|L2|L3} vertebra.
[正常] - {Degenerative|Mild scoliosis and degenerative|Scoliosis and degenerative} spondylosis of T-L spine with osteophytes.
[正常] - Thoracic cage unremarkable.
- Old fracture of {*right ribs|left ribs|bilateral ribs|right clavicle|left clavicle}.

- {Suspect gallstone|Suspect gallstone or right renal stone|Surgical clips} at right upper abdomen.
- Status post {*chemoport|CVC|Permcath|endotracheal tube|NG tube|pacemaker} placement with proper position.
- Status post {instrumental fixation of L spine|instrumental fixation of C spine|internal fixation of __|cholecystectomy|right double J catheter placement|left double J catheter placement|right PCN|left PCN}.
`);
