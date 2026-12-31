'use strict';
// Standalone offline Data Forensics Labs (10 interactive labs) + Interactive Cases 2-6
// Zero external dependencies, CSP-safe, strictly fictional datasets.
(function () {
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const labCustomers = [['C01', '甲'], ['C02', '乙'], ['C03', '丙'], ['C04', '丁']];
  const labTransactions = [['T01', 'C01', 300], ['T02', 'C01', 900], ['T03', 'C02', 750], ['T04', 'C04', 0]];

  function tableHTML(headers, rows) {
    return `<div class="lab-table-wrap"><table class="data-table"><thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((v) => `<td${v === null ? ' class="lab-null"' : ''}>${esc(v === null ? 'NULL' : v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  function codeHTML(code) {
    return `<pre class="lab-code"><code>${esc(code)}</code></pre>`;
  }

  function renderLabOutput(mode, n) {
    const th = ['交易ID', '客戶ID', '金額'];
    if (mode === 'select') {
      const rows = n === 0 ? labTransactions : labTransactions.filter((r) => (n === 1 ? r[2] > 500 : r[2] >= 750)).map((r) => [r[0], r[2]]);
      const code = n === 0 ? 'SELECT * FROM transactions;' : `SELECT id, amount FROM transactions\nWHERE amount ${n === 1 ? '> 500' : '>= 750'};`;
      const cap = n === 0 ? '所有欄位與資料列都保留。' : 'WHERE 篩選符合條件的原始列；SELECT 決定輸出欄位。';
      return codeHTML(code) + tableHTML(n === 0 ? th : ['交易ID', '金額'], rows) + `<p class="lab-cap">${cap}</p>`;
    }
    if (mode === 'join') {
      const all = labCustomers.flatMap(([id, name]) => {
        const matched = labTransactions.filter((r) => r[1] === id);
        return matched.length ? matched.map((r) => [id, name, r[0], r[2]]) : n === 0 ? [] : [[id, name, null, null]];
      });
      const rows = n === 2 ? all.filter((r) => r[2] === null) : all;
      const code = `SELECT c.id, c.name, t.id, t.amount\nFROM customers c\n${n === 0 ? 'INNER' : 'LEFT'} JOIN transactions t\n  ON c.id = t.customer_id${n === 2 ? '\nWHERE t.id IS NULL' : ''};`;
      const cap = n === 0 ? '丙不見了！INNER JOIN 只留有匹配的列。' : n === 1 ? '全部客戶都保留；丙右表為 NULL，丁的 0 是真實已知金額。' : '搭配 WHERE t.id IS NULL 精準揪出消失的客戶丙！';
      return codeHTML(code) + tableHTML(['客戶ID', '姓名', '交易ID', '金額'], rows) + `<p class="lab-cap">${cap}</p>`;
    }
    if (mode === 'group') {
      const input = n === 1 ? labTransactions.filter((r) => r[2] > 500) : labTransactions;
      const map = new Map();
      for (const r of input) map.set(r[1], (map.get(r[1]) || 0) + r[2]);
      const rows = [...map].filter((r) => n !== 2 || r[1] > 1000);
      const code = `SELECT customer_id, SUM(amount) AS total\nFROM transactions${n === 1 ? '\nWHERE amount > 500' : ''}\nGROUP BY customer_id${n === 2 ? '\nHAVING SUM(amount) > 1000' : ''};`;
      const cap = n === 1 ? '甲的 300 先被 WHERE 排除，合計變成 900。' : n === 2 ? '先分組加總再由 HAVING 篩選：只有甲（1200）。' : '甲 300+900=1200；丙沒有交易紀錄不出現在交易表分組。';
      return codeHTML(code) + tableHTML(['客戶ID', '總額'], rows) + `<p class="lab-cap">${cap}</p>`;
    }
    if (mode === 'null') {
      const orig = [10, 20, null, 0];
      const vals = orig.map((v) => (v === null ? (n === 0 ? null : n === 1 ? 0 : 10) : v));
      const used = vals.filter((v) => v !== null);
      const avg = used.reduce((a, b) => a + b, 0) / used.length;
      const cap = n === 0 ? 'NULL 不列入平均；已知 0 仍納入（30÷3=10）。' : n === 1 ? '錯填 0 增加人造觀測，把平均硬壓低成 7.5！' : '以已知值 0、10、20 的中位數 10 填補（示例策略）。';
      return tableHTML(['紀錄', '原始金額', '處理後'], orig.map((v, i) => [i + 1, v, vals[i]])) + `<div class="evidence-box"><b>平均值 ${avg.toFixed(2)}</b>總和 ${used.reduce((a, b) => a + b, 0)} ÷ 有效筆數 ${used.length}</div><p class="lab-cap">${cap}</p>`;
    }
    if (mode === 'dedup') {
      const input = [['T01', 'C01', '王先生', 100], ['T01', 'C01', '王先生', 100], ['T02', 'C02', '王先生', 250], ['T03', 'C03', '林先生', 300]];
      const seen = new Set();
      const rows = input.filter((r) => {
        if (n === 0) return true;
        const k = r[n === 1 ? 0 : 2];
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
      const sum = rows.reduce((a, r) => a + r[3], 0);
      const cap = n === 0 ? '重傳導致 T01 重複出現兩次。' : n === 1 ? '依交易 ID 去重：正確去除重傳，兩位王先生皆保留。' : '錯誤用姓名去重：不同人的 T02（250元）竟被誤刪！';
      return tableHTML(['交易ID', '客戶ID', '姓名', '金額'], rows) + `<p class="lab-cap">${cap}（目前合計 ${sum} 元）</p>`;
    }
    if (mode === 'sample') {
      const counts = n === 0 ? [20, 0] : n === 1 ? [100, 0] : [10, 30];
      const rates = [0.1, 0.3];
      const total = counts[0] + counts[1];
      const est = (counts[0] * rates[0] + counts[1] * rates[1]) / total;
      const cap = n === 2 ? '按母體 100:300 比例分層抽樣，估計值貼近真實母體 25%。' : '完全沒抽到小型分行，即使把大型分行樣本數放大 5 倍，偏誤仍完全無法修正！';
      return tableHTML(['群組', '母體筆數', '群內異常率', '樣本筆數'], [['大型分行', 100, '10%', counts[0]], ['小型分行', 300, '30%', counts[1]]]) + `<div class="evidence-box"><b>樣本估計 ${(est * 100).toFixed(1)}%</b>真實示例母體率：25.0%</div><p class="lab-cap">${cap}</p>`;
    }
    if (mode === 'etl') {
      const steps = n === 0 ? ['1. E 萃取原始檔', '2. T 統一格式與驗證', '3. L 載入目標表'] : ['1. E 萃取原始檔', '2. L 載入原始資料湖區', '3. T 在目標倉儲內轉換'];
      const cap = n === 0 ? 'ETL：先轉換再載入，能先擋下不符資料契約的紀錄。' : 'ELT：先保留原始檔再於目標端轉換，原始區仍須權限與生命週期管控。';
      return `<div class="evidence-box"><b>${n === 0 ? 'ETL 流程' : 'ELT 流程'}</b>${steps.join(' → ')}</div><p class="lab-cap">${cap}</p>`;
    }
    if (mode === 'stream') {
      const rows = [
        ['10:00', n === 0 ? '次日 00:00' : n === 1 ? '11:00' : '10:00:02', n === 0 ? '14 小時' : n === 1 ? '60 分' : '2 秒'],
        ['12:30', n === 0 ? '次日 00:00' : n === 1 ? '13:00' : '12:30:02', n === 0 ? '11.5 小時' : n === 1 ? '30 分' : '2 秒'],
        ['22:00', n === 0 ? '次日 00:00' : n === 1 ? '23:00' : '22:00:02', n === 0 ? '2 小時' : n === 1 ? '60 分' : '2 秒']
      ];
      const cap = n === 2 ? '串流可做秒級風控告警（示意延遲 2 秒）；實務常與每日批次對帳並存。' : '批次按固定排程一次處理累積事件，等候時間視抵達時點而變。';
      return tableHTML(['事件時間', '處理時間', '等候時間'], rows) + `<p class="lab-cap">${cap}</p>`;
    }
    if (mode === 'scale') {
      const pairs = [[20, 2], [60, 6], [100, 10]];
      const mins = [20, 2], maxs = [100, 10], means = [60, 6], sds = [Math.sqrt(3200 / 3), Math.sqrt(32 / 3)];
      const rows = pairs.map((r, i) => [i + 1, ...r.map((v, j) => (n === 0 ? v : n === 1 ? ((v - mins[j]) / (maxs[j] - mins[j])).toFixed(2) : ((v - means[j]) / sds[j]).toFixed(2)))]);
      const cap = n === 0 ? '金額尺度是時間的 10 倍，會主導 KNN / K-means 距離。' : n === 1 ? 'Min-Max 映射到 0～1 區間（測試集套用訓練參數時可超出 0～1）。' : 'Z-score 標準化後平均 0、標準差 1。';
      return tableHTML(['紀錄', '金額特徵', '處理分鐘'], rows) + `<p class="lab-cap">${cap}</p>`;
    }
    // leak
    const train = [10, 20], test = [100];
    const meanFit = n === 0 ? 15 : n === 1 ? 130 / 3 : 100;
    const rows = [
      ...train.map((v) => ['訓練集', v, (v - (n === 2 ? 15 : meanFit)).toFixed(2)]),
      ...test.map((v) => ['測試集', v, (v - meanFit).toFixed(2)])
    ];
    const cap = n === 0 ? '正確！只用訓練集算均值 15，並將同一參數套用到測試集。' : n === 1 ? '資料洩漏！全資料先算均值 43.33，讓測試集資訊偷跑進訓練集。' : '錯誤！測試集單獨重新擬合會讓尺度定義與訓練集完全不一致。';
    return tableHTML(['集合', '原值', '中心化後'], rows) + `<div class="evidence-box"><b>測試集使用的均值：${meanFit.toFixed(2)}</b>訓練集使用均值：${(n === 2 ? 15 : meanFit).toFixed(2)}</div><p class="lab-cap">${cap}</p>`;
  }

  const LABS = [
    { id: 'select', topic: 'L22202', title: 'SQL 欄位與條件篩選', scene: '從四筆交易中精準抓出大額交易，分清 SELECT 與 WHERE。', options: ['全部原始交易', 'WHERE 金額 > 500', 'WHERE 金額 >= 750'] },
    { id: 'join', topic: 'L22202', title: 'INNER vs LEFT JOIN 找回消失客戶', scene: '名單有四位客戶，交易表卻找不到丙，親手試試哪種 JOIN 才不會弄丟人。', options: ['INNER JOIN', 'LEFT JOIN', 'LEFT JOIN + IS NULL'] },
    { id: 'group', topic: 'L22202', title: 'GROUP BY 與 WHERE / HAVING', scene: '單筆不大但合計超標！切換觀察 WHERE（分組前）與 HAVING（分組後）差異。', options: ['各客戶合計', 'WHERE > 500', 'HAVING SUM > 1000'] },
    { id: 'null', topic: 'L22201', title: '缺失值 NULL 不是 0', scene: '未同步金額若隨手填成 0，看看平均值會被拉低多少。', options: ['保留 NULL', '錯填 0（對照）', '中位數填補'] },
    { id: 'dedup', topic: 'L22201', title: '去重與稽核：同名不是同一人', scene: '兩位客戶都姓王，另有一筆重傳。比較「按交易 ID」與「按姓名」去重後果。', options: ['原始 4 列', '按交易 ID 去重', '錯誤：按姓名去重'] },
    { id: 'sample', topic: 'L22201', title: '樣本偏誤與分層抽樣', scene: '只抽大型分行就算把樣本數放大 5 倍，估計值依然嚴重失真。', options: ['只抽大型分行(20)', '放大同類樣本(100)', '按母體比例分層抽樣'] },
    { id: 'etl', topic: 'L22203', title: 'ETL 與 ELT 順序比較', scene: '比較先轉換再載入（ETL）與先載入原始區再轉換（ELT）的治理重點。', options: ['ETL（先轉換）', 'ELT（先載入）'] },
    { id: 'stream', topic: 'L22203', title: '批次與串流延遲對照', scene: '體會每日批次、每小時批次與即時串流在告警等候時間上的巨大差別。', options: ['每日批次', '每小時批次', '即時串流(示意2秒)'] },
    { id: 'scale', topic: 'L22301', title: '特徵縮放：Min-Max vs Z-score', scene: '金額比分鐘大 10 倍，切換看看兩種標準化如何拉齊尺度。', options: ['原始值', 'Min-Max (0~1)', 'Z-score'] },
    { id: 'leak', topic: 'L21301', title: '資料洩漏實驗：別讓模型偷看答案', scene: '比較「只用訓練集擬合」、「全資料先縮放（洩漏）」與「測試集重算」的差別。', options: ['只用訓練均值(正確)', '全資料均值(洩漏)', '測試個別擬合(錯誤)'] }
  ];

  // All 5 approved supporting cast portraits (waist-up shirtless portraits; 100% hidden in stealth mode)
  const CAST = {
    lin: { name: '林書宇', role: '28 歲 · 社區工作者', file: 'cast/lin.webp', pos: '50% 14%' },
    zhou: { name: '周明哲', role: '30 歲 · 現任資料工程師', file: 'cast/zhou.webp', pos: '50% 14%' },
    chen: { name: '陳啟文', role: '34 歲 · 失蹤昔日搭檔', file: 'cast/chen.webp', pos: '50% 14%' },
    guo: { name: '郭志遠', role: '42 歲 · 曙光計畫主管', file: 'cast/guo.webp', pos: '50% 14%' },
    shen: { name: '沈教授', role: '50 歲 · 昔日恩師', file: 'cast/shen.webp', pos: '50% 14%' }
  };

  const CASES_META = [
    { id: 'case1', num: 1, title: '第一案：不可能的交易', stage: '初次相遇 → 彼此欣賞' },
    { id: 'case2', num: 2, title: '第二案：消失的名單', stage: '建立默契 · 河岸正式邀約' },
    { id: 'case3', num: 3, title: '第三案：午夜的假指令', stage: '逐漸心動 · 共同度過的深夜' },
    { id: 'case4', num: 4, title: '第四案：被竄改的證詞', stage: '敞開心房 · 華談起過去與承諾' },
    { id: 'case5', num: 5, title: '第五案：預知未來的人', stage: '確認心意 · 坦承彼此感情' },
    { id: 'case6', num: 6, title: '第六案：華的秘密', stage: '共同承擔 → 終章穩定相伴' }
  ];

  // Full 22 Story Chapters (1-to-1 mapping to ALL 22 official topics = 202/202 tracked points!)
  const CHAPTERS_22 = [
    // 第一案（3 章 · 24 點）
    {
      num: 1, caseId: 'case1', topic: 'L22402', short: '99%的真相', title: '第 01 章：一份「99% 正確」的危險報告',
      pic: 'g02', cast: null, video: 'arrival',
      scene: '週六上午 · 數據偵探社木桌前｜登場：你、華、林書宇（來電）',
      huaOpen: '「整間辦公室都在等下班，只有你停下來問那份 99% 到底安不安全。走，我們直接把這 8 個分類與評估線索全部拆穿。」',
      opening: '2035 年，數據之城。你在企業會議室收到「曙光計畫金融審核模組」報告——封面寫著「準確率 99%，建議明天全面上線」，備註卻藏著異常交易未被攔截。獨立調查員華邀你加入偵探社，打開 1,000 筆原始測試表：990 筆正常、10 筆異常，原模型把全部都判正常，準確率 99%、異常召回率卻是 0%！社區工作者林書宇來電求助，居民轉職補助正遭漏報交易消耗。',
      goal: '在故事裡實戰掌握 L22402 全部 8 個考點：混淆矩陣、Accuracy vs Recall/Precision、回歸誤差 MAE/RMSE、多類 F1 與機率校準。',
      huaClose: '「你抓細節的速度比我還快！樓下早餐店的蛋餅配薯餅我請客——剛才我注意到你眼神一直偷瞄我的薯餅。」',
      closing: '證據一正式入檔！但提案方拿著「每年省下 160 萬」的財務簡報壓向審查會——下一章，我們拆穿他們的成本帳。'
    },
    {
      num: 2, caseId: 'case1', topic: 'L21201', short: '看不見的成本', title: '第 02 章：看不見的成本帳',
      pic: 'g10', cast: 'zhou', video: 'case',
      scene: '偵探社白板前 · 加密連線｜登場：你、華、資料工程師周明哲',
      huaOpen: '「周明哲冒險傳來內部的真實維運表：號稱年省 160 萬，卻漏算了維運 60 萬跟人工覆核 40 萬。這 7 個導入評估考點，直接拿來算給審查會看！」',
      opening: '提案方宣稱新模組能大幅降本增效，卻隻字不提雲端算力、資料清理、人工覆核與教育訓練成本。此時曙光計畫現任資料工程師周明哲透過加密訊息傳來真實估算表——他們甚至連導入前的現況基準（Baseline）都沒量過。',
      goal: '實戰掌握 L21201 全部 7 個考點：現況基準與業務 KPI、總持有成本（TCO）、淨效益試算與導入優先順序。',
      huaClose: '「你在企業做過專案整合，這份全局觀是很多純技術人員沒有的。你真的該考慮正式當我的搭檔。」',
      closing: '財務膨風徹底被拆穿！距離下午 17:40 市府審查會只剩兩小時，下一章由你拍板最終風險管控方案。'
    },
    {
      num: 3, caseId: 'case1', topic: 'L21203', short: '17:40審查拍板', title: '第 03 章：17:40 的審查拍板',
      pic: 'g05', cast: 'guo', video: 'private',
      scene: '市府審查會議室 → 傍晚偵探社｜登場：你、華、郭志遠、林書宇',
      huaOpen: '「計畫主管郭志遠想今晚直接全面放行，還沒有停用、回滾跟申訴機制。我們用這 9 個 AI 風險治理考點擋下它！」',
      opening: '審查會議上，計畫主管郭志遠在績效壓力下力主全面自動放行。你與華聯手端出 99% 漏報表與 TCO 實算，主張暫緩全面自動決策、改採限範圍影子測試，並補齊分群公平稽核、異常回滾與居民申訴管道。',
      goal: '實戰掌握 L21203 全部 9 個考點：風險分級、人工覆核、分群公平與可解釋、模型供應鏈 pickle 安全載入與退出機制。',
      huaClose: '「17:40，市府正式暫緩上線！居民補助保住了——記得你說想知道自己還能做到什麼嗎？今天就是最好的答案。」',
      closing: '第一案漂亮結案！但慶祝咖啡還沒涼，門縫下被塞進一只牛皮紙袋，右下角畫著一條細細的「灰線」：原始名單 1,030 人，系統匯出只剩 1,000 人——華神情一沉：「這記號是我失蹤搭檔陳啟文留的。」'
    },

    // 第二案（4 章 · 38 點）
    {
      num: 4, caseId: 'case2', topic: 'L22201', short: '消失的30戶', title: '第 04 章：不在報表上的 30 戶人家',
      pic: 'g08', cast: 'lin', video: 'case',
      scene: '社區服務站 · 細雨午後｜登場：你、華、林書宇',
      huaOpen: '「林書宇剛核對完名單，這 30 戶都是符合資格的單親家長與轉職居民。系統組竟然想把沒同步到的收入全填成 0，快把這 10 個資料清理考點用上！」',
      opening: '你們拿著 1,030 人的灰線名單來到社區服務站。28 歲的社區工作者林書宇一眼認出許多常來求助的居民——他們遞交了完整文件，卻在報表裡徹底蒸發，還有人把未知缺失值 NULL 當成 0 處理。',
      goal: '實戰掌握 L22201 全部 10 個考點：來源核對、抽樣偏誤與分層抽樣、NULL ≠ 0、中位數穩健填補、離群值查證與主鍵去重。',
      huaClose: '「外頭下雨了，披上外套。等第二案查完，週末不談公事，我正式約你去河岸吃晚餐——這是我們第一次工作之外的約會，不准說沒空。」',
      closing: '確認這 30 戶不是資格不符，而是在資料庫合併階段被硬生生切掉。下一章，找周明哲直搗 SQL 查詢現場！'
    },
    {
      num: 5, caseId: 'case2', topic: 'L22202', short: 'SQL切掉的人生', title: '第 05 章：被 INNER JOIN 切掉的人生',
      pic: 'g15', cast: 'zhou', video: 'lesson',
      scene: '數據中心稽核室｜登場：你、華、資料工程師周明哲',
      huaOpen: '「周明哲把原始 SQL 調出來了！果然用了 INNER JOIN 把 30 個未同步帳戶切掉。把這 11 個 SQL 與資料儲存考點一次打通！」',
      opening: '周明哲戴著細框眼鏡打開查詢紀錄：申請人主表 1,030 筆、銀行對帳表 1,000 筆，舊腳本寫了 INNER JOIN 直接蒸發 30 人；更離譜的是稽核超標帳戶時還把 WHERE 跟 HAVING 寫反。',
      goal: '實戰掌握 L22202 全部 11 個考點：LEFT JOIN + IS NULL、GROUP BY、WHERE vs HAVING、索引取捨、Sharding 與資料湖表版本回溯。',
      huaClose: '「每個數字背後都是真實的人。看你這麼溫柔又俐落地把這 30 個人找回來，我心跳差點漏一拍。」',
      closing: '30 位消失的居民全數找回！但周明哲低聲提醒：這批名單在午夜轉檔時還經過一層批次與串流管線……'
    },
    {
      num: 6, caseId: 'case2', topic: 'L22203', short: '午夜轉檔漏洞', title: '第 06 章：午夜批次轉檔的漏網之魚',
      pic: 'g01', cast: 'zhou', video: 'case',
      scene: '偵探社深夜工作桌｜登場：你、華、資料工程師周明哲',
      huaOpen: '「拿隔日批次硬扛秒級風控、又用 CSV 全表掃描 120 欄寬表難怪半夜掉單。這 10 個資料處理工具考點，我們一起修好它！」',
      opening: '追查午夜掉單元兇時，你們發現系統沒有把即時告警與每日批次分流，讀取超大 CSV 時又爆記憶體，連 Python 腳本都踩了可變預設值的雷。',
      goal: '實戰掌握 L22203 全部 10 個考點：ETL vs ELT、批次與串流視窗、欄式格式 Parquet、pandas chunksize 分塊讀取與 Python 可變預設值。',
      huaClose: '「週末河岸散步的小館我訂好了，可以看到夕陽。這次不帶筆電，只帶你。」',
      closing: '管線漏洞全部補齊！但在歷史彙整檔裡，你們又翻出上百萬筆重複灌水紀錄。'
    },
    {
      num: 7, caseId: 'case2', topic: 'L22401', short: '垃圾進垃圾出', title: '第 07 章：垃圾進、垃圾出的真相',
      pic: 'g07', cast: null, video: 'private',
      scene: '河岸黃昏散步 → 偵探社｜登場：你、華',
      huaOpen: '「上游管線缺值還沒修，他們竟然想直接拿壞資料重訓模型！用這 7 個大數據品質考點攔住他們，然後我們去河岸吹風。」',
      opening: '專案組為了衝高「資料量」，把未去重的灌水日誌與大量 NULL 直接灌進模型重訓，結果越訓越糟。你們先攔下盲目重訓，要求先修上游品質。',
      goal: '實戰掌握 L22401 全部 7 個考點：大數據 5V（真實性 Veracity）、資料量不等於品質、先修管線再重訓與標籤延遲。',
      huaClose: '「今天不談考點、不談案子，單純想和你走一段路。」（華在夕陽下回頭朝你伸出手，指尖輕輕扣住你的手心。）',
      closing: '第二案圓滿落幕！就在散步回家路上，林書宇急電：昨晚午夜客服 AI 竟然傳訊要居民「依第 42 條預繳保證金」——但官方辦法總共只有 38 條！'
    },

    // 第三案（4 章 · 34 點）
    {
      num: 8, caseId: 'case3', topic: 'L21101', short: '切碎的申訴文', title: '第 08 章：被切碎的申訴文字',
      pic: 'g18', cast: 'lin', video: 'case',
      scene: '偵探社陽台與客廳｜登場：你、華、林書宇',
      huaOpen: '「系統把『不同意』裡的『不』當停用詞全刪了，把申訴全判成好評！先用這 10 個 NLP 考點修好文字前處理。」',
      opening: '調閱居民近一個月的文字申訴，你們發現情感分析把否定詞全數過濾掉，導致滿腹委屈的申訴全被歸類為「正面滿意」，連實體辨識（NER）都漏抓日期與單位。',
      goal: '實戰掌握 L21101 全部 10 個考點：分詞切詞、停用詞依任務保留否定詞、語意向量嵌入、餘弦相似度與命名實體辨識（NER）。',
      huaClose: '「平常看你溫溫和和的，一抓到系統漏洞眼神就亮得不得了。來，先吃碗我煮的熱湯麵。」',
      closing: '文字前處理修復完畢！接下來直面最離譜的主角——憑空生出「第 42 條」的客服生成式 AI。'
    },
    {
      num: 9, caseId: 'case3', topic: 'L21103', short: '第42條假規章', title: '第 09 章：午夜的第 42 條假規章',
      pic: 'g03', cast: null, video: 'private',
      scene: '深夜偵探社沙發與書桌｜登場：你、華',
      huaOpen: '「文字再流暢，沒來源也不能信。這 11 個生成式 AI 與 RAG 考點，今晚我們一次拆穿它！」',
      opening: '客服 AI 語氣誠懇卻憑空捏造「第 42 條」，開發組還打算每天重訓大語言模型、甚至把除錯 log 印在 MCP stdio 的 stdout 搞掛整個工具通道。',
      goal: '實戰掌握 L21103 全部 11 個考點：Prompt vs RAG vs 微調、RAG 引用與拒答防幻覺、軟提示與災難性遺忘、MCP stdio 規範（日誌走 stderr）。',
      huaClose: '「有人說我下班後很難約，其實我只是把空檔都留給了你。」（深夜雨聲裡，暖黃燈光下他靠得比平常更近。）',
      closing: 'RAG 防線補齊！但你們發現 AI 之所以會講出第 42 條，是因為有人把過期草稿混進了知識庫。'
    },
    {
      num: 10, caseId: 'case3', topic: 'L22403', short: '知識庫的暗號', title: '第 10 章：知識庫裡的暗號',
      pic: 'g18', cast: 'chen', video: 'case',
      scene: '偵探社深夜書桌｜登場：你、華、陳啟文（透過舊版附註隔空留訊）',
      huaOpen: '「等一下——這份舊版附註角落的字跡跟灰線，是我失蹤的搭檔陳啟文！他還平安！快清查這 6 個語料治理考點，把線索拼出來。」',
      opening: '清查 RAG 知識庫語料權利與未授權私人文件時，華的手突然停住：陳啟文在失聯前故意留下一段附註暗號，告訴華他正在他區保護受影響居民，並指向「當年曙光計畫的原始評估報告」！',
      goal: '實戰掌握 L22403 全部 6 個考點：語料來源合法性與授權權利審查優先、未授權私人文件即時隔離、版本去重與有害內容治理。',
      huaClose: '「啟文還平安……幸好這次不是我一個人面對。有你在旁邊，我真的安心很多。」',
      closing: '失蹤搭檔平安的消息帶來滿滿希望！在查當年原始報告前，先幫林書宇搶救一筆卡在多模態系統裡的雨夜申訴檔。'
    },
    {
      num: 11, caseId: 'case3', topic: 'L21104', short: '雨聲裡的申訴', title: '第 11 章：雨聲裡的語音申訴',
      pic: 'g21', cast: 'lin', video: 'private',
      scene: '偵探社客廳｜登場：你、華、林書宇',
      huaOpen: '「居民在大雨裡錄的申訴音檔背景太吵，系統直接整筆判無效！用這 7 個多模態 AI 考點幫他們把申訴救回來。」',
      opening: '多模態客服系統收到視障與高齡居民的雨夜語音＋單據照片，因音訊雜訊高或麥克風缺損，系統未做降級融合就直接退件。',
      goal: '實戰掌握 L21104 全部 7 個考點：跨模態共同語意空間、早期融合 vs 晚期融合、模態品質差異權重與缺損降級替代方案。',
      huaClose: '「第三案漂亮收網！明天我們去見我的恩師沈教授，調出啟文提到的那份『當年原始評估報告』。」',
      closing: '第三案正式結案！線索直指當年曙光計畫的原始統計評估報告——第四案《被竄改的證詞》揭幕。'
    },

    // 第四案（4 章 · 50 點）
    {
      num: 12, caseId: 'case4', topic: 'L22101', short: '失真的平均數', title: '第 12 章：被極端值拉高的平均數',
      pic: 'g11', cast: 'shen', video: 'lesson',
      scene: '大學圖書館檔案室 → 偵探社白板｜登場：你、華、昔日恩師沈教授',
      huaOpen: '「沈教授幫我們調出原始複本了！官方說『平均月收入大漲』，其實是被極端高收入拉高的，多數家庭的中位數根本沒動。來看這 13 個敘述統計考點！」',
      opening: '華的恩師沈教授拿出當年保存的原始評估報告。對照官方宣傳簡報，你一眼拆穿他們用算術平均數掩蓋嚴重右偏分布，刻意隱瞞中位數與四分位距（IQR）。',
      goal: '實戰掌握 L22101 全部 13 個考點：平均數／中位數／眾數、極端值影響、IQR 與箱型圖離群值（Q3+1.5IQR）、變異數與偏態。',
      huaClose: '「沈教授剛剛笑說我終於找到一個能並肩看懂數字真相的搭檔了——我聽完超得意。」',
      closing: '平均數魔術被拆穿！翻開下一頁，是關於風險機率與預期效益的驚人灌水推算。'
    },
    {
      num: 13, caseId: 'case4', topic: 'L22102', short: '互斥與獨立', title: '第 13 章：被混淆的互斥與獨立',
      pic: 'g22', cast: null, video: 'lesson',
      scene: '雨天窗邊的偵探社客廳｜登場：你、華',
      huaOpen: '「把相關事件硬當獨立直接相乘、還把條件機率顛倒引用，把效益灌水了三倍！靠過來一起拆這 12 個機率與期望值考點。」',
      opening: '午後大雨敲著窗戶。原始報告裡把高風險與補助需求兩個不獨立事件直接相乘，又忽略基礎率（Base Rate）與真實期望值計算。',
      goal: '實戰掌握 L22102 全部 12 個考點：條件機率、貝氏思維與基礎率、獨立聯合機率、互斥 ≠ 獨立、期望值與常態／二項分布。',
      huaClose: '「把毯子蓋好。有時候什麼都不說，只是跟你待在同一個房間一起拆公式，一整天的疲憊就都不見了。」',
      closing: '機率灌水帳拆完！下一章，直球對決整份報告最具爭議的核心證詞——那組宣稱 p = 0.04 的假設檢定！'
    },
    {
      num: 14, caseId: 'case4', topic: 'L22103', short: '假設檢定真相', title: '第 14 章：當年原始評估報告的真相（上下回）',
      pic: 'g10', cast: 'shen', video: 'case',
      scene: '偵探社白板與舊檔案桌｜登場：你、華、沈教授',
      huaOpen: '「這章有 19 個統計推論硬骨頭，是全案關鍵！同一批人卻硬算獨立樣本、拿十萬筆大樣本把 0.3 秒吹成重大突破——我們一次全部還原！」',
      opening: '原始評估報告拿著 p = 0.04 與 p = 0.008 宣稱成效驚人，卻把同一批 30 位審核員的前後數據硬套獨立檢定、誤解 95% 信賴區間定義、又用超大樣本掩蓋微不足道的 0.3 秒實務效應。',
      goal: '實戰掌握 L22103 全部 19 個考點：配對 vs 獨立 t 檢定、95% 信賴區間、p 值與實務顯著性、單因子 ANOVA、卡方獨立性檢定與檢定力。',
      huaClose: '「其實當年我也在曙光計畫裡……沒能擋下錯誤上線害居民失去選擇權，是我成立偵探社的原因。在你面前，我好像不需要一直裝得很堅強。」',
      closing: '華終於向你敞開心房！審查會正式撤回不實統計證詞，而在檔案最後一頁，華指著一個代號：「預知系統——那是我離開前最後參與過的模型。」'
    },
    {
      num: 15, caseId: 'case4', topic: 'L22303', short: '說謊的圖表', title: '第 15 章：會說謊的簡報圖表',
      pic: 'g25', cast: 'lin', video: 'private',
      scene: '偵探社客廳 → 海邊散心｜登場：你、華、林書宇',
      huaOpen: '「把 Y 軸從 88% 截斷讓微小波動看起來像暴衝十倍！用這 6 個視覺化考點拆穿它，結束我帶你去海邊吹風！」',
      opening: '第四案收網簡報前，你們揪出官方宣傳冊截斷座標軸、用圓餅圖硬塞 15 類、儀表板鎖死分群下鑽與缺失標示等視覺誤導手法。',
      goal: '實戰掌握 L22303 全部 6 個考點：長條／折線／直方／散點／箱型圖選用、防截斷失真、儀表板分群下鑽與缺失呈現。',
      huaClose: '「偶爾要把大腦清空，回來才看得見資料洩漏藏在哪裡。下次考完試，我們再來海邊住一晚。」',
      closing: '第四案完滿收網！海風吹散壓力後，你們正式迎戰第五案《預知未來的人》。'
    },

    // 第五案（4 章 · 35 點）
    {
      num: 16, caseId: 'case5', topic: 'L21301', short: '偷看答案的模型', title: '第 16 章：偷看考卷答案的「預知系統」',
      pic: 'g05', cast: 'zhou', video: 'case',
      scene: '偵探社電腦前｜登場：你、華、資料工程師周明哲',
      huaOpen: '「周明哲送來原始訓練腳本了！切分前全資料標準化、又塞進結案後欄位，難怪離線 0.99、上線慘跌 0.58！拆完這 8 個考點！」',
      opening: '這套號稱能預知未來的風控模型，離線分數高得離譜、上線卻徹底失靈。周明哲調出的訓練管線直接暴露了時間序列錯置與未來資訊洩漏。',
      goal: '實戰掌握 L21301 全部 8 個考點：訓練／驗證／測試隔離、時間序列防洩漏、One-Hot vs 序數編碼、Sigmoid vs Softmax、PCA 與卷積展平。',
      huaClose: '「連我當年都沒這麼快抓出所有切分陷阱。真不愧是我家最厲害的偵探。」',
      closing: '修好資料切分後，模型恢復真實水準，但另一個怪象浮現：金額欄位竟把其他所有特徵全壓死了！'
    },
    {
      num: 17, caseId: 'case5', topic: 'L22301', short: '被尺度綁架的特徵', title: '第 17 章：被尺度綁架的特徵權重',
      pic: 'g06', cast: null, video: 'private',
      scene: '週末早晨的華家客廳｜登場：你、華',
      huaOpen: '「年收入幾十萬跟申訴次數個位數沒縮放就丟進距離模型，對數預測還直接 exp 還原沒修正！早安咖啡喝完，一起把這 10 個特徵工程考點收掉。」',
      opening: '週末晨光灑滿客廳。你們檢查特徵管線，抓出未做標準化導致大尺度欄位主導距離、又誤用 PCA 喪失業務可解釋性，以及對數尺度反轉換偏差。',
      goal: '實戰掌握 L22301 全部 10 個考點：Min-Max 與 Z-score、特徵選擇 vs PCA、等頻分桶、SVD 低秩近似與對數尺度還原偏差。',
      huaClose: '「我喜歡和你在一起。不是因為你很會查案，而是因為你是你。如果你也願意，我想正式和你交往。」（他在晨光裡輕輕吻了吻你的額頭。）',
      closing: '確認心意的那個早晨！兩人帶著滿滿底氣，追查百萬筆歷史互動紀錄裡的異常分群。'
    },
    {
      num: 18, caseId: 'case5', topic: 'L22302', short: '分群與關聯網', title: '第 18 章：異常帳號的分群與關聯網',
      pic: 'g08', cast: null, video: 'case',
      scene: '偵探社證據牆前｜登場：你、華',
      huaOpen: '「用無監督分群跟 Apriori 關聯規則把隱藏掉單規律全部撈出來！這 8 個大數據分析方法考點，輕鬆拿下。」',
      opening: '你們用 K-means 與集合相似度重新分群，成功揪出長期被系統忽略的弱勢申請族群，並用關聯規則鎖定每次更新必掉單的固定模式。',
      goal: '實戰掌握 L22302 全部 8 個考點：分類／回歸／分群、K-means、編輯距離／Jaccard／歐氏距離、Apriori 反單調性剪枝。',
      huaClose: '「外頭又下雨了，靠過來一點別淋濕。回家我煮熱湯給你喝，今天表現 100 分。」',
      closing: '模型修好重新上線後穩了兩個月，卻在第三個月突然誤報暴衝——最後一段線上監控考驗來了！'
    },
    {
      num: 19, caseId: 'case5', topic: 'L21302', short: '上線漂移警報', title: '第 19 章：上線三個月後的漂移警報',
      pic: 'g14', cast: 'chen', video: 'private',
      scene: '數據中心監控室 → 偵探社｜登場：你、華、周明哲、陳啟文（平安歸來！）',
      huaOpen: '「新補助政策讓輸入分布漂移、容器還用會變的 latest tag、語意快取又忘了權限隔離！修完這 9 個部署考點，有個超大驚喜在偵探社等我們！」',
      opening: '你們聯手周明哲把不可變容器 digest、權限隔離語意快取與資料漂移監控全數補齊。就在系統恢復綠燈的當晚，偵探社門鈴響了——失蹤多時的昔日搭檔陳啟文平安歸來，懷裡緊抱著當年完整的封存稽核卷宗！',
      goal: '實戰掌握 L21302 全部 9 個考點：批次 vs 即時 API、模型登錄庫、容器 digest 不可變部署、推論瓶頸量測、語意快取權限隔離與漂移回退。',
      huaClose: '「啟文回來了……這一天我等了好久。謝謝你陪我走到這裡，最後一案《華的秘密》，我們以平等伴侶身分一起完成！」',
      closing: '第五案高潮落幕！陳啟文帶回的封存卷宗，正式揭開最終大案第六案《華的秘密》。'
    },

    // 第六案（3 章 · 21 點）
    {
      num: 20, caseId: 'case6', topic: 'L21102', short: '翻轉的證件影', title: '第 20 章：被翻轉的證件掃描影像',
      pic: 'g10', cast: 'chen', video: 'case',
      scene: '偵探社大長桌｜登場：你、華、陳啟文',
      huaOpen: '「陳啟文攤開卷宗裡最荒謬的一頁：他們把居民手寫數字做 180 度旋轉增強卻沒核對標籤，6 變 9 害一堆長輩退件！拿下這 8 個電腦視覺考點！」',
      opening: '封存卷宗揭露當年視覺審核模組的致命失誤：為了衝訓練樣本量盲目旋轉翻轉文件影像，造成大量高齡居民申請表單被自動判無效。',
      goal: '實戰掌握 L21102 全部 8 個考點：影像前處理、資料增強標籤有效性（旋轉 6/9 陷阱）、CNN 淺深層局部特徵提取與視覺 Transformer。',
      huaClose: '「啟文剛笑說我以前總是一個人扛，現在不一樣了——因為我有最棒的伴侶跟我一起扛。」',
      closing: '所有技術證據全數拼齊！下一章，你們帶著完整六案卷宗直面計畫主管郭志遠。'
    },
    {
      num: 21, caseId: 'case6', topic: 'L21202', short: '主管的抉擇', title: '第 21 章：計畫主管的抉擇與重整藍圖',
      pic: 'g15', cast: 'guo', video: 'case',
      scene: '市府曙光計畫總部會議室｜登場：你、華、陳啟文、郭志遠、林書宇',
      huaOpen: '「郭志遠終於願意承擔責任，請我們協助重寫整套分階段導入與驗收停損藍圖。這 5 個導入規劃考點，幫整座城市定調！」',
      opening: '面對六案無懈可擊的證據與林書宇帶來的居民心聲，計畫主管郭志遠摘下眼鏡坦承自己在績效壓力下忘了停損，決定全面配合修正曙光計畫並補償受影響居民。',
      goal: '實戰掌握 L21202 全部 5 個考點：AI 導入階段與 Stage-Gate 停損、PoC 非上線保證、影子模式平行驗證與試點 KPI 擴大決策。',
      huaClose: '「看著郭志遠簽下承諾書，壓在我心裡好幾年的石頭終於放下了。剩最後一章，守住市民隱私！」',
      closing: '最後一道關卡：有人提議把含身分證號與住址的原始檔直接公開上網證明清白——公開真相絕不能造成二次傷害！'
    },
    {
      num: 22, caseId: 'case6', topic: 'L22404', short: '終章新的可能', title: '第 22 章：公開真相，但不傷害任何一位市民',
      pic: 'g19', cast: null, video: 'private',
      scene: '聽證會前夕 → 清晨陽光偵探社｜登場：你、華、全員',
      huaOpen: '「保護資料，本質上就是保護人。守住這最後 8 個隱私與資安考點，我們就正式迎來六案大結局《新的可能》！」',
      opening: '你們親手敲定聽證會最終報告規範：堅守資料最小化、戳破「假名化＋生日＋住址＝匿名」迷思、補齊間接提示注入隔離防禦，以聚合去識別數據公開真相。',
      goal: '實戰掌握 L22404 全部 8 個考點：資料最小化與保存期限、匿名 vs 假名與準識別碼重識別風險、最小權限加密與間接提示注入防禦。',
      huaClose: '「六大案件全數落幕！iPAS 只是我們一起走過的第一段大旅程——考完之後，想去日本看海、想一起學日文、還是開展任何新的可能，我都當你的專屬搭檔！」',
      closing: '★ 全六案 22 章・202 個考點故事大圓滿！曙光計畫全面修正，居民重新拿回選擇權。接下來隨時可進「▶ 連刷」進行 7 天獨立驗證與《最終鑑識》考前衝刺！'
    }
  ];

  window.PLAY_MODULES = {
    LABS,
    renderLabOutput,
    CAST,
    CASES_META,
    CHAPTERS_22
  };
})();
