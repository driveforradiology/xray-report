/* ============================================================
 * 模板：Pano
 * 寫法說明請見 cxr.js 開頭。速查：
 *   {A|B} 單選   {*A|B} 或 {+A|B} 多選（and）   {/A|B} 多選（or）
 *   {__} 或直接寫 __ = 自由輸入   [正常] 套用正常會勾選
 *   縮排開頭的行 = 上一句的附加行（一起輸出，保留縮排）
 * ============================================================ */
addTemplate("Pano", `
[正常] - No significant bony fracture or dislocation.
[正常] - Bilateral TMJ intact.
- Fracture of __.

- Multiple teeth loss.
- Horizontal impaction of tooth {+18|28|38|48}.
- High impaction of tooth {+18|28|38|48}.
- Periodontitis of tooth __.
- Dental caries of tooth __.
- Status post {+dental implants|denture|endotherapy|dental fillings|dental crowns}.

- Periapical lucency of tooth __, consistent with periapical abscess.
- Tooth __ defect, consistent with dental caries.
- {+Impacted|unerupted|partially erupted} tooth __.

- FDI World Dental Federation notation
  Permanent teeth
  18 17 16 15 14 13 12 11   21 22 23 24 25 26 27 28
  48 47 46 45 44 43 42 41   31 32 33 34 35 36 37 38
  Deciduous teeth (baby teeth)
  55 54 53 52 51   61 62 63 64 65
  85 84 83 82 81   71 72 73 74 75
`);
