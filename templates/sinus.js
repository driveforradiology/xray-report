/* ============================================================
 * 模板：Sinus
 * 寫法說明請見 cxr.js 開頭。速查：
 *   {A|B} 單選   {*A|B} 或 {+A|B} 多選（and）   {/A|B} 多選（or）
 *   {__} 或直接寫 __ = 自由輸入   [正常] 套用正常會勾選
 *   縮排開頭的行 = 上一句的附加行（一起輸出，保留縮排）
 * ============================================================ */
addTemplate("Sinus", `
- Sinus Caldwell, Lateral and Waters Views:

[正常] - Clear bilateral paranasal sinuses.
- Cloudiness over {+frontal|ethmoid|bilateral maxillary|right maxillary|left maxillary} {sinus|sinuses, suspect sinusitis}.
- Prominent bilateral turbinates{.|, could be consistent with rhinitis.}
- Nasal septal deviation with convexity to {+right|left} side.
[正常] - Unremarkable bilateral mastoid air cells.
- Cloudiness over {+bilateral|right|left} mastoid air cells{.|, suspect mastoiditis.}

[正常] - Unremarkable facial bones.
- Fracture of {right zygomatic arch|left zygomatic arch|nasal bone|mandible body|mandible angle}.
`);
