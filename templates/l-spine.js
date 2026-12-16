/* ============================================================
 * 模板：L-spine
 * 寫法說明請見 cxr.js 開頭。速查：
 *   {A|B} 單選   {*A|B} 多選   {__} 自由輸入   [正常] 套用正常會勾選
 * ============================================================ */
addTemplate("L-spine", `
- Status post {instrumental fixation|instrumental fixation and interbody cage fusion} of L{__}.
- Compression fracture of {*T10|T11|T12|L1|L2|L3|L4|L5}.
- Status post vertebroplasty of {*T10|T11|T12|L1|L2|L3|L4|L5}.
- Anterior wedging deformity of {+T10|T11|T12|L1|L2|L3|L4|L5}.

- Pars interarticularis fracture of {*L1/2|L2/3|L3/4|L4/5|L5/S1}.
- Grade {I|II} retrolisthesis of {*L1/2|L2/3|L3/4|L4/5|L5/S1}.
- Grade {I|II} spondylolisthesis of {*L1/2|L2/3|L3/4|L4/5|L5/S1}.
- Disc space narrowing of {*L1/2|L2/3|L3/4|L4/5|L5/S1}.
- Arthrosis of the facet joints of L spine.
- Kissing spinous process of L spine.

- Diminished bone density.
- {Loss of lumbar lordosis|Kyphotic lumbar spine}.
- {Scoliosis|Mild scoliosis|Rotatory scoliosis} of T-L spine.
- {Degenerative spondylosis of T-L spine with osteophytes|Mild degenerative spondylosis of T-L spine}.

[正常] - No obvious bony fracture or joint dislocation.
[正常] - {Normal|Acceptable} bony alignment and disc spaces.
- Vascular calcifications.
- {Mild joint space narrowing|Joint space narrowing} of {bilateral|right|left} hip joint.
`);
