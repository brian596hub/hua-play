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

  // Curated 1-minute teaching guides for all 22 chapters: life analogy + golden mantra + visual cheat-sheet
  const CHAPTER_GUIDES = {
    L22402: {
      analogy: '把「警示門檻」想像成機場安檢：門檻調低＝安檢變超嚴，壞人抓得更全（真陽性↑、召回率↑），但無辜旅客被攔下來複檢也變多（假陽性↑、精確率常↓）。而異常只占 1% 時，閉著眼睛全判正常也能拿 99% 準確率，根本沒抓到半個壞人！',
      mantra: '不平衡別只看準確率；怕漏抓看 Recall、怕誤報看 Precision；極端大誤差看 RMSE。',
      visualTitle: '門檻與核心指標一眼對照',
      visualRows: [
        ['門檻調低 ↓', '抓更嚴 → TP↑、FP↑ → Recall↑、Precision 常↓'],
        ['Recall（召回率）', '真實壞人裡，抓到了多少比例（怕漏報看這個）'],
        ['Precision（精確率）', '判成壞人裡，真的是壞人的比例（怕誤抓看這個）'],
        ['RMSE vs MAE', 'RMSE 會平方放大極端大誤差；MAE 對離群值較溫和']
      ]
    },
    L21201: {
      analogy: '導入 AI 就像買一台高階咖啡機：不能只看機器標價，還要算電費、耗材、維修、員工學習時間（總擁有成本 TCO），也要問「真的需要 AI 嗎？還是簡單規則就夠了？」',
      mantra: '先問商業目標與 ROI，不只看模型準度；高成本方案未必比簡單規則划算。',
      visualTitle: '導入前必看 3 把尺',
      visualRows: [
        ['商業對齊', '先定義業務 KPI，再選技術指標，不為 AI 而 AI'],
        ['隱性成本 TCO', '資料清理＋標註＋算力＋維運監控＋人工覆核'],
        ['風險與回報', '模型出錯的商業代價（誤判 vs 漏報）要先算清楚']
      ]
    },
    L21203: {
      analogy: '新藥上市前絕不會直接給全民吃，一定先小範圍試用、保留醫師把關、出事能立刻停藥。AI 上線也一樣：高風險決策必須留人工覆核、影子測試與回滾開關！',
      mantra: '高風險必留人工覆核（HITL）＋回滾機制＋合規稽核，決不盲目全量上線。',
      visualTitle: '安全上線三道防線',
      visualRows: [
        ['影子測試 Shadow', '新模型平行預測但不影響真實決策，零風險驗證'],
        ['人工覆核 HITL', '高影響案件（核貸／醫療／補助）保留人類最終拍板'],
        ['停損與回滾', '預設異常指標紅線，超標立刻切回舊版或人工流程']
      ]
    },
    L22201: {
      analogy: '做菜前要先洗菜挑壞葉：欄位型態錯、重複筆數、缺漏值 NULL 都不能隨便塞 0——NULL 代表「不知道」，0 代表「確定是 0 元」，兩者混在一起會把平均數拉歪！',
      mantra: 'NULL ≠ 0；去重看唯一主鍵（交易ID），千萬別拿姓名去重誤刪同名不同人。',
      visualTitle: '資料清理常見地雷對照',
      visualRows: [
        ['NULL vs 0', 'NULL 是未知未觀測；0 是真實數值，不可無腦填 0'],
        ['去重依據', '用唯一主鍵（如交易ID），勿用姓名／地址誤刪'],
        ['離群值處理', '先查是輸入錯誤還是真實高價值異常，別直接全砍']
      ]
    },
    L22202: {
      analogy: 'INNER JOIN 像「只留同時有報名又有繳費的人」，沒繳費的直接消失；LEFT JOIN 像「保留完整報名名單，沒繳費的旁邊寫 NULL」，想找漏網之魚就靠 LEFT JOIN＋IS NULL！',
      mantra: '找消失名單用 LEFT JOIN + IS NULL；WHERE 篩原始列，HAVING 篩 GROUP BY 聚合結果。',
      visualTitle: 'SQL 查詢順序與 JOIN 對照',
      visualRows: [
        ['INNER vs LEFT', 'INNER 只留交集；LEFT 保留左表全部（未匹配補 NULL）'],
        ['WHERE vs HAVING', 'WHERE 在分組前過濾列；HAVING 在 GROUP BY 後過濾總計'],
        ['Window 視窗函數', 'ROW_NUMBER() OVER 不壓縮列數，可同時保留明細與排名']
      ]
    },
    L22203: {
      analogy: 'Parquet 欄式儲存像把書按「科目分冊」，查總金額只要翻金額那一冊最省時；ETL 是「洗切好再進冰箱（倉儲）」，ELT 是「先全收進大冷庫（資料湖），要煮再處理」。',
      mantra: '分析寬表用欄式 Parquet；Sharding 是水平分片擴容，絕不能取代備份！',
      visualTitle: '資料工程架構速記',
      visualRows: [
        ['Parquet vs CSV', 'Parquet 欄式只讀所需欄最省 I/O；CSV 列式需整行掃'],
        ['倉儲 DW vs 湖 Lake', 'DW 存結構化整理好資料；Lake 存原始多元格式大資料'],
        ['Sharding 分片', '水平切分分散流量擴容，仍須另外做備份／複寫']
      ]
    },
    L22401: {
      analogy: '訓練模型就像準備考試：如果先把「明天考試答案（事後紀錄）」混進練習題，平常模擬考會 100 分，真上考場立刻慘敗——這就是目標洩漏（Data Leakage）！',
      mantra: '預測未來只能用「當下可得資料」；標準化／補值參數只能用訓練集擬合再套測試集。',
      visualTitle: '資料洩漏兩大地雷',
      visualRows: [
        ['時間／目標洩漏', '特徵絕不可包含預測時間點之後才發生的事後資訊'],
        ['前處理洩漏', '先切 Train/Test，再用 Train 算平均／標準差套用到 Test'],
        ['時間序列切分', '不可隨機打亂 K-Fold，須依時間順序滾動切分']
      ]
    },
    L21101: {
      analogy: '教電腦讀中文就像整理筆記：切詞後別把「不、沒、別」刪掉，不然「不好吃」變「好吃」！TF-IDF 則會挑出這篇獨有的關鍵詞，把每篇都出現的「的、是」權重壓低。',
      mantra: '情感分析保留否定詞；TF-IDF 凸顯稀有區辨詞；Embedding 讓語意相近句子靠得近。',
      visualTitle: 'NLP 文字處理核心對照',
      visualRows: [
        ['停用詞注意', '情感／醫療任務不可盲目刪除「不、無、未」等否定詞'],
        ['TF-IDF 原理', '詞在本文常出現（TF↑）且跨文件少見（IDF↑）→ 權重高'],
        ['Embedding 向量', '把文字轉成向量，用餘弦相似度衡量語意方向接近度']
      ]
    },
    L21103: {
      analogy: 'RAG 就像「開書考」：與其每週叫模型死背新法規（重訓太貴又會胡謅），不如先從最新法規庫查出相關條文，再叫 LLM 照著條文回答並附上頁碼出處！',
      mantra: '知識常變動＋要附出處 → 優先 RAG；Temperature=0 不能 100% 消滅幻覺。',
      visualTitle: 'RAG vs 微調（Fine-tuning）',
      visualRows: [
        ['優先用 RAG', '文件常更新、要可追溯出處、降低幻覺與重訓成本'],
        ['優先用微調', '要改變固定輸出風格、特定領域語氣或格式習慣'],
        ['RAG 除錯順序', '先查切塊（Chunking）、檢索排序與知識庫新鮮度']
      ]
    },
    L22403: {
      analogy: '提示詞工程像跟新同事交辦工作：寫清楚角色、任務、格式與限制，給 2 個範例（Few-shot）比空講更穩；但記得「口頭叮嚀」不是門鎖，安全邊界不能只靠提示詞！',
      mantra: 'Few-shot 給範例穩格式；結構化輸出降歧義；敏感任務必加外部驗證與權限隔離。',
      visualTitle: '提示詞與 LLM 應用策略',
      visualRows: [
        ['Zero vs Few-shot', 'Zero 直接下令；Few-shot 給 2~3 組範例大幅穩住格式'],
        ['CoT 思維鏈', '請模型分步推理，適合計算／邏輯題（但仍須驗算）'],
        ['提示不是防火牆', '防注入不能只靠寫「請忽略惡意指令」，須系統隔離']
      ]
    },
    L21104: {
      analogy: '多模態與語音辨識就像在雨夜聽錄音：背景雜訊、口音、麥克風品質會直接影響轉錄字錯率（WER），所以收音前處理＋領域詞彙表＋信心度低轉人工複核非常關鍵。',
      mantra: '語音辨識看 WER（字錯率越低越好）；多模態融合要對齊不同來源的時間與語意。',
      visualTitle: '語音與多模態實務重點',
      visualRows: [
        ['WER 字錯率', '(替換＋刪除＋插入) ÷ 總字數，越低代表辨識越準'],
        ['抗噪與專有名詞', '降噪前處理＋自訂領域詞庫，低信心片段交人工確認'],
        ['多模態對齊', '文字／影像／語音各自編碼後投影到共同語意空間']
      ]
    },
    L22101: {
      analogy: '一間公司 9 個員工月薪 4 萬、1 個老闆月薪 100 萬：平均數會被拉成 13.6 萬失真，但「中位數」依然是 4 萬！遇到偏態或極端值，看中位數＋四分位距（IQR）最誠實。',
      mantra: '有極端離群值看「中位數與 IQR」；箱型圖看分布與離群點，別只看平均數！',
      visualTitle: '集中與離散指標速選',
      visualRows: [
        ['平均數 vs 中位數', '對稱無離群用平均數；偏態／極端值改用中位數'],
        ['標準差 vs IQR', '標準差易受極端值影響；IQR（Q3−Q1）抗離群值'],
        ['偏態方向', '右偏（長尾向右）→ 平均數 > 中位數']
      ]
    },
    L22102: {
      analogy: '「互斥」像擲硬幣：正面與反面不可能同時發生（交集＝0）；「獨立」像你抽獎跟我抽獎互不影響（P(A∩B)=P(A)×P(B)）。貝氏定理則是「看到新證據後，更新原本的判斷機率」。',
      mantra: '互斥（不能同發生）≠ 獨立（互不影響）；條件機率要看清分母「已知誰發生」！',
      visualTitle: '機率三大易混觀念',
      visualRows: [
        ['互斥事件', '不能同時發生：P(A∩B) = 0（兩者反而是高度相關！）'],
        ['獨立事件', '發生互不影響：P(A∩B) = P(A) × P(B)'],
        ['貝氏更新', '先驗機率 × 證據似然 → 得到更準確的後驗機率']
      ]
    },
    L22103: {
      analogy: '樣本大到 100 萬人時，就算新按鈕只多 0.01% 點擊率，p 值也會 < 0.05——就像拿顯微鏡看一粒芝麻看起來很大，但商業上根本不值得花錢！統計顯著≠實務有感。',
      mantra: '同批人前後測用「配對 t」；類別關聯用「卡方」；p<0.05 還要看效應量，A/B 不可偷看提前停！',
      visualTitle: '假設檢定選法速查表',
      visualRows: [
        ['配對樣本 t 檢定', '同一批人「訓練前 vs 訓練後」的數值比較'],
        ['獨立樣本 t / ANOVA', '兩組（t）或三組以上（ANOVA）不同族群數值比較'],
        ['卡方獨立性檢定', '兩個「類別變數」（如性別 × 購買與否）關聯檢定'],
        ['p 值陷阱', '大樣本易顯著 → 必搭效應量；A/B 偷看停會膨脹假陽性']
      ]
    },
    L22303: {
      analogy: '簡報圖表最常騙人的招數就是「Y 軸不從 0 開始」把 1% 差異拉成十倍落差，或是拿「冰淇淋銷量跟溺水數一起上升」把相關硬說成因果！',
      mantra: '相關不等於因果；長條圖 Y 軸應從 0 起算；折線圖看趨勢、散佈圖看兩數值關係。',
      visualTitle: '圖表選用與防騙指南',
      visualRows: [
        ['長條圖陷阱', '截斷 Y 軸會誇大微小差距，比較大小應從 0 起算'],
        ['折線 vs 散佈圖', '折線圖看時間趨勢；散佈圖看兩連續變數相關性'],
        ['相關 ≠ 因果', '高相關常藏第三方干擾變數，因果須靠隨機實驗驗證']
      ]
    },
    L21301: {
      analogy: '過擬合就像學生把考古題答案背到連頁碼都記得，模擬考 99 分但換題目立刻考 60 分！解法是增加資料、簡化模型、加正規化（L1/L2）或用交叉驗證檢查泛化力。',
      mantra: '訓練高、驗證低＝過擬合（降複雜度／正規化）；Bagging 降變異、Boosting 降偏差。',
      visualTitle: '模型訓練與集成對照',
      visualRows: [
        ['過擬合 vs 欠擬合', '過擬合：背雜訊（高變異）；欠擬合：學不夠（高偏差）'],
        ['L1 vs L2 正規化', 'L1 (Lasso) 可把特徵壓成 0 選特徵；L2 (Ridge) 平滑縮權重'],
        ['Bagging vs Boosting', '隨機森林平行平均降變異；XGBoost 序列補殘差降偏差']
      ]
    },
    L22301: {
      analogy: '若把「年薪（100萬）」跟「年齡（30）」直接算距離，年薪會完全霸凌年齡！所以距離型模型（KNN/SVM/K-Means）要先標準化；但決策樹／隨機森林只看大小順序，不怕尺度。',
      mantra: '名目類別用 One-Hot；距離型模型要標準化，樹模型不用；PCA 降維會失可解釋性。',
      visualTitle: '特徵工程速查卡',
      visualRows: [
        ['One-Hot 編碼', '台北／台中／高雄無大小順序，用 One-Hot 避免誤排大小'],
        ['誰需要標準化', 'KNN、SVM、K-Means、迴歸要；決策樹／隨機森林不用'],
        ['特徵選擇 vs PCA', '要保留原欄位可解釋性選「特徵選擇」；純壓維度用 PCA']
      ]
    },
    L22302: {
      analogy: '非監督分群像把一箱沒貼標籤的水果按外型自己分堆：K-Means 要你先決定分幾堆（K），而且怕超大顆離群水果把中心點拉歪；想知道分得好不好，就看輪廓係數！',
      mantra: 'K-Means 需先定 K 且怕離群值；分群品質看 Elbow 與輪廓係數；關聯規則看支持度／信賴度／提升度。',
      visualTitle: '非監督分群與關聯重點',
      visualRows: [
        ['K-Means 特性', '須先指定 K、對初始中心與離群值敏感（可用 K-Means++）'],
        ['輪廓係數 Silhouette', '越接近 +1 代表群內夠緊密、群間分得夠開'],
        ['關聯規則 Lift', '提升度 Lift > 1 才代表兩商品真的有正向共購關聯']
      ]
    },
    L21302: {
      analogy: '模型上線不是結束，就像開新車上路：路況變了（資料漂移）或交通規則改了（概念漂移），不看儀表板監控就會撞車；部署容器要鎖死不可變 digest，出事才能秒回滾！',
      mantra: '輸入變＝Data Drift；規律變＝Concept Drift；容器鎖 digest 別用 latest；上線必監控。',
      visualTitle: 'MLOps 維運與漂移對照',
      visualRows: [
        ['資料 vs 概念漂移', '資料漂移：輸入分布變；概念漂移：同輸入的答案規律變'],
        ['digest vs latest', '正式部署鎖定不可變 digest 確保重現與回退'],
        ['金絲雀 Canary', '先導 5%~10% 真實流量觀察指標正常，再逐步放量']
      ]
    },
    L21102: {
      analogy: '電腦看照片不是看「這是一隻貓」，而是看百萬個像素數字！CNN 透過捲積核一層層抓邊緣→五官→整體；資料增強（旋轉／翻轉）能幫模型見過更多角度，但數字 6 翻轉變 9 要小心！',
      mantra: '分類看整張圖、偵測畫框（IoU/mAP）、分割塗色到像素；資料增強不可破壞原本語意！',
      visualTitle: '電腦視覺 CV 任務三層級',
      visualRows: [
        ['影像分類', '整張圖給一個類別標籤（例如：合格／瑕疵）'],
        ['物件偵測', '標出位置框（Bounding Box）＋類別，指標看 IoU / mAP'],
        ['語意分割', '精細到每個像素分類（如醫療影像腫瘤邊界）']
      ]
    },
    L21202: {
      analogy: '做大型 AI 專案不能一次梭哈：概念驗證（PoC）只是證明「技術上可行」，離正式上線還差資料管線、資安、權限與維運；每個階段設停損點（Stage-Gate），達標再加碼！',
      mantra: 'PoC 成功 ≠ 可直接上線；分階段設 Stage-Gate 驗收 KPI 與停損條件。',
      visualTitle: 'AI 導入階段藍圖',
      visualRows: [
        ['PoC 概念驗證', '小樣本驗證技術可行性，絕非正式系統品質保證'],
        ['Pilot 試點驗證', '小範圍真實環境＋影子模式，驗證業務 KPI 與流程'],
        ['Stage-Gate 停損', '每階段訂明確驗收門檻，未達標即修正或停損止血']
      ]
    },
    L22404: {
      analogy: '把姓名改成 P001 卻留著對照表、生日、郵遞區號，只要交叉比對就能認出是誰——那是「假名化」不是「匿名化」！而外部文件裡藏惡意指令（間接提示注入），要靠系統隔離與最小權限防禦。',
      mantra: '留對照表＝假名化（仍屬個資）；最小收集＋最小權限；防注入靠架構隔離不靠口頭提示。',
      visualTitle: '隱私與資安最後防線',
      visualRows: [
        ['假名化 vs 匿名化', '假名化可回溯（仍受個資法保護）；匿名化須不可逆重識別'],
        ['準識別碼風險', '生日＋性別＋郵遞區號組合即可高機率反推出本人'],
        ['間接提示注入', '外部文件夾藏指令 → 須隔離指令與資料、套用最小權限']
      ]
    }
  };

  // Interactive multi-speaker VN opening scripts (speaker id: 'hua' | 'lin' | 'guo' | 'chen' | 'zhou' | 'shen' | 'narrator')
  const CHAPTER_SCRIPTS = {
    1: {
      lines: [
        { who: 'narrator', text: '週六上午，數據偵探社木桌前。你剛把「曙光計畫金融審核模組」的評估報告攤開。' },
        { who: 'hua', text: '等一下，搭檔——這份報告封面寫「準確率 99%，建議明天全面上線」，你有看到備註最後那行小字嗎？' },
        { who: 'lin', text: '（電話來電）不好意思打擾！我是社區服務站的林書宇。有位居民申請轉職補助，因為系統漏報異常交易被卡住了……你們能幫忙查嗎？' },
        { who: 'hua', text: '原始 1,000 筆測試表就在桌上：990 筆正常、10 筆異常，原模型把全部都判正常，居然還敢宣稱 99% 正確！' }
      ],
      choices: [
        { label: '「這份 99% 根本在唬人！我們立刻查出破綻！」', reply: '華眼神一亮：「我就喜歡你的果斷！先花 1 分鐘跟我對齊指標武器，等等由你親自拆穿這份報告。」' },
        { label: '「先冷靜看懂指標，再幫林書宇和居民討公道。」', reply: '華溫柔一笑：「很穩重。來，我先用白話帶你把這章 8 個關鍵指標摸熟，我們馬上開查！」' }
      ],
      teachQuiz: {
        ask: '照剛剛「機場安檢」的比喻，如果我們把異常警示門檻調低（變超嚴格），你覺得會發生什麼事？',
        opts: [
          { label: '抓到的壞人變多，但誤攔好人也變多', ok: true, reply: '沒錯！你一點就通！真陽性（TP）和假陽性（FP）會一起上升，這就是門檻代價。' },
          { label: '壞人全抓到，而且完全不會誤報', ok: false, reply: '哈哈大家一開始都希望這麼完美！但把網子撒大（門檻調低），抓更多壞人的同時也一定會多撈到無辜的好人（假陽性↑）。' }
        ]
      }
    },
    2: {
      lines: [
        { who: 'guo', text: '（推門進來）你們說 99% 有問題？這套模型我們砸了幾千萬，難道因為幾筆漏報就要整個停掉？' },
        { who: 'hua', text: '郭主管，導入 AI 不是只看模型分數——漏報一筆異常交易的商業代價、加上後續維運與客訴成本，你們算進 TCO 了嗎？' },
        { who: 'guo', text: '哼，那你們就拿出算得過帳的商業評估邏輯給我看！' }
      ],
      choices: [
        { label: '「沒問題，我們用 ROI 和隱性成本算給你看！」', reply: '華點頭：「好，搭檔！先看懂這章的商業評估三把尺，直接讓他無話可說。」' },
        { label: '「先幫我複習怎麼算 AI 導入成本與風險。」', reply: '華把筆記推到你面前：「交給我，1 分鐘帶你抓完重點再上場！」' }
      ],
      teachQuiz: {
        ask: '如果一個簡單規則花 10 萬就能解決 90% 問題，AI 方案要花 500 萬解決 92%，你會怎麼建議？',
        opts: [
          { label: '先算 ROI 與維護成本，未必硬上 AI', ok: true, reply: '完全正確！企業導入 AI 永遠是商業價值優先，不為了用 AI 而用 AI。' },
          { label: '準確率多 2% 就一定要買最貴的 AI', ok: false, reply: '小心陷阱！多 2% 卻多了 50 倍成本和後續維運負擔，實務上一定要看整體 ROI 與總擁有成本（TCO）。' }
        ]
      }
    },
    3: {
      lines: [
        { who: 'narrator', text: '下午 17:40，市府審查會議室。明天就是原定全面上線日，氣氛緊繃。' },
        { who: 'guo', text: '就算先不談準確率，市長已經排好記者會了，明天一定要上線！' },
        { who: 'hua', text: '搭檔，硬推高風險模型上線會傷到真實市民。我們要提出「安全上線替代方案」——影子測試、人工覆核、加上回滾開關！' }
      ],
      choices: [
        { label: '「對！用影子測試和人工覆核守住底線！」', reply: '華拍了拍你的肩：「有你在，這場審查我們穩贏！先把治理防線背熟就上場。」' },
        { label: '「影子測試是什麼？華先跟我講一下！」', reply: '華笑著打開簡報：「超好懂，1 分鐘用新藥試用的比喻講給你聽！」' }
      ],
      teachQuiz: {
        ask: '還沒確定新模型夠不夠安全，又想用真實流量測試表現，哪招最穩？',
        opts: [
          { label: '影子測試（平行跑預測，不影響真實決策）', ok: true, reply: 'bingo！零業務風險就能收集真實表現數據，審查會最愛這招。' },
          { label: '直接全量上線，出事再道歉', ok: false, reply: '這絕對會被審查官打槍！高風險領域一定要靠影子測試＋人工覆核＋回滾開關。' }
        ]
      }
    },
    4: {
      lines: [
        { who: 'lin', text: '（急匆匆跑進偵探社）糟糕了！這週社區有 30 戶申請戶在系統報表裡憑空消失，而且平均補助金額被拉得超低！' },
        { who: 'zhou', text: '我剛翻了資料庫，他們有一堆缺失欄位被前人直接補成 0，還有同名同姓的紀錄被誤刪了！' },
        { who: 'hua', text: '搭檔，這是典型的資料品質災難。NULL 跟 0 完全不同，去重也不能拿姓名去刪！' }
      ],
      choices: [
        { label: '「立刻去查 NULL 和重複資料的破綻！」', reply: '華遞給你放大鏡：「走！先看 1 分鐘資料清理地雷圖，馬上把那 30 戶找回來。」' },
        { label: '「NULL 跟 0 差在哪？先聽華講清楚！」', reply: '華笑說：「這題超愛考，1 分鐘聽完你一輩子不會忘！」' }
      ]
    },
    5: {
      lines: [
        { who: 'zhou', text: '查到了！報表之所以少了 30 戶，是因為外包寫 SQL 時用了 INNER JOIN，把還沒交易紀錄的弱勢戶整個切掉了！' },
        { who: 'hua', text: '想找「在名單上卻沒拿到補助的人」，一定要用 LEFT JOIN 搭配 IS NULL；而且篩選總額要寫在 HAVING，不是 WHERE！' }
      ],
      choices: [
        { label: '「好！我來把 SQL JOIN 和 HAVING 徹底搞懂！」', reply: '華點頭：「這章是 iPAS 必考送分區，1 分鐘看懂圖解直接秒殺！」' },
        { label: '「讓我直接上場寫 SQL 抓漏！」', reply: '華微笑：「氣勢十足，有卡住隨時點小教室回來翻喔！」' }
      ]
    }
  };

  function getChapterScript(ch, castMap) {
    if (CHAPTER_SCRIPTS[ch.num]) return CHAPTER_SCRIPTS[ch.num];
    const castInfo = ch.cast && castMap?.[ch.cast] ? castMap[ch.cast] : null;
    const lines = [
      { who: 'narrator', text: ch.scene || `第 ${String(ch.num).padStart(2, '0')} 章現場。` }
    ];
    if (castInfo) {
      lines.push({ who: ch.cast, text: ch.opening });
    } else {
      lines.push({ who: 'narrator', text: ch.opening });
    }
    lines.push({ who: 'hua', text: String(ch.huaOpen || '').replace(/^[「『]|[」』]$/g, '') });
    return {
      lines,
      choices: [
        { label: `「沒問題！先聽華講解《${ch.short}》重點！」`, reply: '華微笑點頭：「好，我先花 1 分鐘把生活比喻和對照表講給你聽，再一起搜證！」' },
        { label: '「我準備好了，直接開始本章調查！」', reply: '華眼神堅定：「走吧，搭檔！隨時都能按『📖 小教室』回來複習。」' }
      ]
    };
  }

  window.PLAY_MODULES = {
    LABS,
    renderLabOutput,
    CAST,
    CASES_META,
    CHAPTERS_22,
    CHAPTER_GUIDES,
    CHAPTER_SCRIPTS,
    getChapterScript
  };
})();
