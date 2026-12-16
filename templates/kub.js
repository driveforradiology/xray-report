/* ============================================================
 * 模板：KUB
 * 寫法說明請見 cxr.js 開頭。速查：
 *   {A|B} 單選   {*A|B} 多選   {__} 自由輸入   [正常] 套用正常會勾選
 * ============================================================ */
addTemplate("KUB", `
[正常] Comparison: abdominal plain film on 20{__}-{__}-{__}.
No prior abdominal plain film available for comparison.
[空行]

- Status post {right double J catheter|left double J catheter|bilateral double J catheter|right PCN|left PCN|bilateral PCN|right PCN and double J catheter|left PCN and double J catheter|bilateral PCN and double J catheter} placement.
[正常] - No obvious urinary calculus.
- {Bilateral|Right|Left|Suspect bilateral|Suspect right|Suspect left} renal stones.
- Suspect {right|left} {upper|middle} third ureteral stone.
- Probably {phleboliths|phleboliths or right lower third ureteral stones|phleboliths or left lower third ureteral stones} in pelvic cavity.

[正常] - Unremarkable bowel gas pattern.
- Much fecal retention in colon.
- Bowel loops dilatation in {right upper|left upper|right lower|left lower|upper|lower|central} abdomen, suspect ileus.
- {Suspect gallstone|Suspect gallstone or right renal stone|Surgical clips} at right upper abdomen.

[正常] - Unremarkable bony structure.
- Diminished bone density.
- Suspect compression fracture of {*T10|T11|T12|L1|L2|L3|L4|L5} vertebra.
[正常] - {Degenerative|Mild scoliosis and degenerative|Scoliosis and degenerative} spondylosis of T-L spine with osteophytes.
- Status post {instrumental fixation of L spine|cholecystectomy|bipolar hemiarthroplasty of right hip|bipolar hemiarthroplasty of left hip|bipolar hemiarthroplasty of bilateral hip|bilateral total hip replacement|right total hip replacement|left total hip replacement}.
- {Mild joint space narrowing|Joint space narrowing} of {bilateral|right|left} hip joint.

- No apparent subphrenic free air.
- Clear bilateral lower lungs.
`);
