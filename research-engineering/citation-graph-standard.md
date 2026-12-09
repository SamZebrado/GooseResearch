# 文献引用图规范｜多搜索引擎，统一证据与画法

状态：v0.1 · 试用。目标是让不同 agent 用不同搜索引擎时，仍能交出同一种可复核的引用图。搜索负责找候选，引用数据负责证明边，作图器只读已整理的数据。

## 先例与定位

- [HistCite 的原始方法说明](https://doi.org/10.1002/asi.20059)：按时间显示选定语料内的直接引文关系。
- [wanddy/histcite-python](https://github.com/wanddy/histcite-python)：以 pandas 与 Graphviz 实现 HistCite 的核心功能，README 已列 WoS、CSSCI 和 Scopus 入口。本规范借鉴其时间图和局部被引指标，不声称与 HistCite Pro 是同一软件，也不把通用 JSON 当作该软件的原生输入。
- [Local Citation Network](https://github.com/LocalCitationNetwork/LocalCitationNetwork.github.io)：已有多来源的局部引文图，支持 OpenAlex、Semantic Scholar、Crossref 等。优先借鉴成熟工具；本规范补的是可跨 agent 交接的数据、边的证据、覆盖标记，以及面向具体研究问题的方法适配度。

## 1. 搜索自由，交换格式固定

同一张图可合并多个引擎。每次检索记独立的查询日志；同篇、同边先去重，保留所有独立证据（如 `sources[]`、`evidence[]`），不把数据库不一致或缺记录改写成确定事实。发布时用可再分发的元数据和自制图，不附原图、受限导出或未经许可的 PDF。`histcite-python` 是 [MIT](https://github.com/wanddy/histcite-python/blob/main/LICENSE)；如果分发其代码或实质部分，保留原版权和许可声明。这里只引用方法和链接。

agent 可用 ScholarGPT、OpenAlex、Semantic Scholar、Crossref、PubMed、Zotero、网页搜索或已获准使用的馆藏。不要上传私有全文或项目笔记，不要求统一登录或依赖某个插件。输出三张 UTF-8 CSV 或等价 JSON 数组：

| 文件 | 必填字段 |
|---|---|
| `papers` | `paper_id, title, year, first_author, doi, canonical_url, role, topic_fit, fit_reason, source_url`。角色可为 `seed / reference / citing / related`，允许多角色。 `topic_fit` 为 `direct_measurement / method_only / background / not_checked`；理由写所测任务和指标，不用引文数代替。 |
| `edges` | `source_id, target_id, relation_type, evidence_status, evidence_url, evidence_locator, verified_at, witness_ids`。直接引用是 `cites`；共用参考文献是 `shares_references`；被第三篇一同引用是 `co_cited_by`。直接引用箭头固定从施引文献指向被引文献。后两类填证人论文 ID，无方向，不进入直接引文统计。 |
| `search_log` | `engine, query_or_seed, retrieved_at, filters, reviewed_count, excluded_or_unresolved, reference_coverage, corpus_id`。声明扫描范围、起止时间、分页是否完整、未解析引文和去重前后数量；不知覆盖写 unknown，不写 0。 |

DOI 去前缀并转小写；其次用已核 PMID、OpenAlex ID 等；最后才用题名＋首作者＋年份人工确认。重复的来源合并，务必保留原出处。同题预印本/出版版记录版本关系，不能就此假定所有引用互通。

## 2. ScholarGPT 路线（可选、完整兼容）

1. 用 DOI/PMID 查锚点：若有 `get_open_access_work`，取 OpenAlex ID、已索引的参考文献及其覆盖。查后向施引可试 `cites:W…`；查与锚点共用关键参考文献的论文，分别从该参考文献反查，再取交集或逐篇查参考文献。搜索其他同义任务可用一般学术搜索，不用相似推荐证明引文边。
2. 优先打开期刊正文、作者版或数据库中明确的参考文献记录。论文原文核过记 `primary_checked`；索引给出明确关系但尚未核全文记 `index_only`；只找到候选记 `unverified`，不画成已证实的边。
3. ScholarGPT、其他 agent 或人工都按上节输出。只有聊天界面时输出三段 CSV/JSON 与链接；不要让下一位 agent 回到同一个聊天或使用同一引擎才能重画。

## 3. 作图与审核

- **A 图：直接引文时间线。** 年份从上到下由早到晚，同年按首作者及稳定 ID 排序。已核直接引用用带箭头实线；索引待核用淡点线，默认隐藏。不把同年当误连；方向永远是新论文引用的来源，不把箭头反转成影响传承。
- **B 图：共享参考文献（bibliographic coupling）。** 用无箭头虚线并注明共同参考篇数和可点开的证人；默认显示至少一条经核且与主题相关的共同参考。**共同被引用（co-citation）** 若需要另作一层或一图，用不同线型并列出施引证人。不要笼统命名为“共引”。
- 锚点用粗边框，直接测量/方法相关/仅背景用标签和可辨别样式，不只靠颜色。节点标作者＋年份；图例给线型、箭头、筛选门槛及其未覆盖含义。默认等大节点；要按 LCS 缩放时，对同一冻结语料中各论文被多少篇入选文献直接引用计数，去重，不含虚线或自环；图注写清算的是完整语料还是图上子集。另报 GCS 时注明数据库＋查询日期，不将多个数据库的计数相加。
- 工作件至少交 `papers`、`edges`、`search_log` 和 SVG/PDF；推荐附可编辑 Graphviz DOT 或交互 HTML 及渲染版本。用不少于一个原文回核边方向及证人，检查 DOI 跳转、标签与年份、缺失字段、手机缩放和无颜色图例。新增快照不静默替换旧版。
- 衡量研究价值时另外列刺激、任务、样本、指标和可比性，不能把图中位置、被引数或“同一条分支”当成证据质量。

## 最小虚构验收

假设蓝藻观察 A（2012）被 B（2017）和 C（2021）引用，C 与 B 的参考文献都核到 A。A 图画 B → A 和 C → A；B 图画 B ⋯ C，并列 A 为共同参考。不能画 C → B，除非实际查到 C 引用 B。若另有 D 引用 B 和 C，则 B、C 的共同被引证人是 D，跟共享 A 是两条不同的关系。按这四篇入选且这些边皆已核的例子，A 的 LCS 为 2。
