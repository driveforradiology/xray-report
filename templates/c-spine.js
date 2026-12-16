/* ============================================================
 * 模板：C-spine
 * 寫法說明請見 cxr.js 開頭。速查：
 *   {A|B} 單選   {*A|B} 多選   {__} 自由輸入   [正常] 套用正常會勾選
 * ============================================================ */
addTemplate("C-spine", `
- Status post {instrumental fixation|instrumental fixation and interbody cage fusion} of C{__}.
- Grade {I|II} retrolisthesis of {*C2/3|C3/4|C4/5|C5/6|C6/7|C7/T1}.
- Grade {I|II} spondylolisthesis of {*C2/3|C3/4|C4/5|C5/6|C6/7|C7/T1}.
- Disc space narrowing of {*C2/3|C3/4|C4/5|C5/6|C6/7|C7/T1}.
- Intervertebral neuroforamen narrowing of Rt {*C2/3|C3/4|C4/5|C5/6|C6/7|C7/T1} and Lt {*C2/3|C3/4|C4/5|C5/6|C6/7|C7/T1}.
- Arthrosis of the {+facet|uncovertebral} joints of C spine.

- Diminished bone density.
- {Loss of cervical lordosis|Kyphotic cervical spine}.
- {Degenerative spondylosis of C spine with osteophytes|Mild degenerative spondylosis of C spine}.

[正常] - Unremarkable epiglottis and soft tissue.
[正常] - No prevertebral space widening.
[正常] - No obvious bony fracture or joint dislocation.
[正常] - {Normal|Acceptable} bony alignment and disc spaces.
[正常] - No evidence of radiopaque foreign body.
`);
