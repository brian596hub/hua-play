'use strict';
// Lazy-loaded Intermediate Exam Mastery Module (play-exam.js)
// Contains:
//   - 5-Ring Causal Learning Map (100% aligned to 22 official L21+L22 topics; excludes L23)
//   - 25 original Cross-Ring Compound Scenario Questions (80-130 chars + 5-ring scan method)
//   - 15 original L22 Python/Pandas/NumPy/scikit-learn Code-Reading Questions (~25% L22 exam weight)
// Strictly non-sealed original practice items; ZERO sealed assessment questions.
(function () {
  const CAUSAL_RINGS = [
    {
      num: 1,
      id: 'ring1',
      level: '入門打底',
      station: '階段 1｜把髒資料洗乾淨串起來',
      title: '階段 1：資料清理、SQL 與特徵工程',
      scope: '資料清理 · SQL JOIN / HAVING · 資料倉儲與特徵縮放',
      cases: '第 2 案、第 5 案',
      topics: ['L22201', 'L22202', 'L22203', 'L22301', 'L22302', 'L22303'],
      why: '沒洗菜不能下鍋：真實資料永遠有 NULL、重複、散在不同表格且尺度懸殊，第一步先整理成乾淨食材。',
      nextArrow: '食材洗乾淨串好了 → 下一步：看懂資料的規律與真相'
    },
    {
      num: 2,
      id: 'ring2',
      level: '基礎分析',
      station: '階段 2｜看懂數字與統計真相',
      title: '階段 2：描述統計、機率與假設檢定',
      scope: '中位數 vs 平均數 · 互斥與獨立 · 配對 t / 卡方檢定 · p 值陷阱',
      cases: '第 4 案',
      topics: ['L22101', 'L22102', 'L22103'],
      why: '整理好資料後，要用統計和圖表看清分布、檢驗差異是否真的有感，才不會被漂亮平均數或假象騙倒。',
      nextArrow: '看懂資料規律了 → 下一步：挑選對的 AI 模型並正確驗收'
    },
    {
      num: 3,
      id: 'ring3',
      level: '核心實戰',
      station: '階段 3｜挑選 AI 模型並用對指標驗收',
      title: '階段 3：分類評估、NLP、RAG、影像與語音',
      scope: '混淆矩陣 / Recall / Precision · 過擬合 · NLP / RAG / CV / 語音',
      cases: '第 1 案、第 3 案、第 6 案',
      topics: ['L22401', 'L22402', 'L22403', 'L21101', 'L21102', 'L21103', 'L21104'],
      why: '依業務場景選對 AI 引擎，並用正確指標（不只看準確率！）驗收，確保模型真的抓得到問題。',
      nextArrow: '離線跑出高分了 → 下一步：如何安全搬上線不翻車'
    },
    {
      num: 4,
      id: 'ring4',
      level: '上線維運',
      station: '階段 4｜安全部署與日常監控保養',
      title: '階段 4：防資料洩漏、容器鎖版與漂移監控',
      scope: 'Train/Test 隔離 · 容器 digest 鎖版 · Data / Concept Drift 監控',
      cases: '第 5 案',
      topics: ['L21301', 'L21302'],
      why: '模型上線只是開始：要防訓練偷看未來，上線後還得監控路況變化（漂移），異常時能秒切回滾。',
      nextArrow: '系統跑起來會影響真實用戶與預算 → 最後一步：商業與合規把關'
    },
    {
      num: 5,
      id: 'ring5',
      level: '治理把關',
      station: '階段 5｜商業價值、隱私與法遵防線',
      title: '階段 5：ROI / TCO、影子測試、個資匿名與 AI 安全',
      scope: '商業 ROI / Stage-Gate 停損 · 影子測試 · 假名 vs 匿名 · 防提示注入',
      cases: '第 1 案、第 6 案',
      topics: ['L21201', 'L21202', 'L21203', 'L22404'],
      why: '確保專案划得來、高風險留人工覆核與停損點，並守住市民個資與資安底線——出事有人兜底。',
      nextArrow: ''
    }
  ];

  // Lookup ring by topic code
  function ringForTopic(topicId) {
    return CAUSAL_RINGS.find((r) => r.topics.includes(topicId)) || CAUSAL_RINGS[0];
  }

  // 25 Original Cross-Ring Compound Scenario Questions (80-130 chars, realistic intermediate exam traps)
  const COMPLEX_ITEMS = [
    {
      id: 'cx-01', subject: 'L21', topic: 'L21201', rings: '第 1 環 × 第 5 環',
      ask: '某單位以 10 萬筆案件測試新 AI 審核工具，結果顯示平均處理時間縮短 0.4 秒且 p = 0.006（統計顯著），但導入後每年需新增雲端算力與人工覆核維運費 900 萬元。身為 AI 應用規劃師，最合理的評估結論為何？',
      options: ['統計顯著不等於實務顯著；大樣本易讓微小差異顯著，應綜合效應量、總持有成本（TCO）與淨效益評估後建議暫緩或改採低成本方案', '只要 p < 0.05 即代表商業投資報酬率極高，應立即簽約全面採購', '應把樣本數縮小到 30 筆再重算，直到 p 值大於 0.05 為止', '既然已達統計顯著，後續不需編列任何維運與覆核預算'],
      correct: 0, why: '同時考第 1 環（p 值受樣本數放大影響，非效果大小）與第 5 環（TCO 與業務 KPI 淨效益）。',
      scanTip: '5 環掃雷：看到「大樣本＋微小改善＋p<0.05＋高額維運費」，立刻雙查統計效應量與 TCO！'
    },
    {
      id: 'cx-02', subject: 'L22', topic: 'L22402', rings: '第 2 環 × 第 3 環',
      ask: '銀行詐欺偵測資料中異常交易僅占 0.8%。工程師先將未同步金額（NULL）一律填 0，訓練完模型後只報告「整體準確率 99.2%」，且未提供混淆矩陣中的正常誤報數（FP）。下列哪項稽核判斷最正確？',
      options: ['同時存在缺失值誤填偏誤與不平衡準確率陷阱，且缺 FP 無法計算精確率（Precision），必須先還原 NULL 處理並補交完整混淆矩陣與 Recall', '99.2% 已高於 99%，代表詐欺攔截能力極佳可直接上線', '將 NULL 填成 0 能自動提高異常交易的召回率', '只要異常比例低於 1%，就不需要計算 Precision 與 Recall'],
      correct: 0, why: 'NULL≠0（第 2 環）加上類別不平衡只看 Accuracy 且缺 FP（第 3 環）是中級 L22 經典雙重陷阱。',
      scanTip: '5 環掃雷：遇到「NULL 填 0」＋「極度不平衡 99%」＋「缺 FP」，三雷並發一律先擋下！'
    },
    {
      id: 'cx-03', subject: 'L21', topic: 'L21301', rings: '第 2 環 × 第 4 環',
      ask: '團隊建立「預測客戶下月是否違約」模型，先對全年度 1–12 月資料計算平均與標準差做 Z-score 標準化，再隨機打散切分訓練與測試集，離線 AUC 達 0.98，上線卻驟降至 0.56。最核心的根本原因與修正方式為何？',
      options: ['切分前全資料縮放與隨機打散時間序列導致嚴重資料洩漏；應改依時間先後切分（過去測未來），且僅以訓練集擬合縮放參數再套用測試集', '離線分數高代表模型太聰明，只要將測試集也加入訓練即可恢復 0.98', 'Z-score 只能用在影像資料，改用 Min-Max 就能完全避免時間洩漏', '上線分數驟降純屬網路延遲，加大雲端 GPU 即可解決'],
      correct: 0, why: '切分前全資料縮放（第 2 環特徵工程）＋時間序列隨機打散（第 4 環切分洩漏）造成虛高離線分數。',
      scanTip: '5 環掃雷：離線 0.98 上線 0.56，第一步先查「切分前縮放」與「時間順序錯亂」兩大洩漏！'
    },
    {
      id: 'cx-04', subject: 'L21', topic: 'L21103', rings: '第 3 環 × 第 5 環',
      ask: '企業內部 RAG 客服助手讓不同部門共用同一組「語意快取（Semantic Cache）」，且允許直接將外部寄來的未審核 PDF 匯入知識庫。該架構同時暴露了哪兩項最嚴重的資安風險？',
      options: ['未隔權限的語意快取可能造成跨權限機密外洩，且未審核外部文件極易夾藏「間接提示注入」劫持模型行為', '只會讓字體排版變亂，不影響資料安全', '語意快取會讓大語言模型自動變成無監督分群模型', '只要把溫度參數設為 0，就能同時防堵越權快取與提示注入'],
      correct: 0, why: '同時考第 3/4 環（語意快取權限隔離）與第 5 環（外部文件間接提示注入防禦）。',
      scanTip: '5 環掃雷：看到「多人共用快取」→查權限隔離；看到「外部未審核文件進 RAG」→查間接提示注入！'
    },
    {
      id: 'cx-05', subject: 'L21', topic: 'L21203', rings: '第 3 環 × 第 5 環',
      ask: '手寫申請表單 OCR 辨識系統在訓練時對所有圖片做 180 度旋轉增強，上線後整體準確率達 93%，但偏鄉高齡申請者的退件誤判率卻是都會區的 4 倍。團隊最應該採取的改善順序為何？',
      options: ['檢討破壞標籤語意的旋轉增強（如 6 變 9）、進行分群效能稽核與資料補強，並立刻為受影響群體啟用人工覆核與申訴管道', '整體準確率超過 90% 已達標，不需針對單一偏鄉群組調整', '直接將偏鄉高齡資料從測試集剔除以維持報表美觀', '改用網路下載的未知 .pkl 權重檔直接覆蓋正式機即可'],
      correct: 0, why: '旋轉增強害標籤失真（第 3 環 CV）疊加整體平均掩蓋弱勢高錯誤率（第 5 環公平治理）。',
      scanTip: '5 環掃雷：影像旋轉查標籤有效性、整體高分卻單群偏高查分群公平＋人工救濟！'
    },
    {
      id: 'cx-06', subject: 'L21', topic: 'L21202', rings: '第 3 環 × 第 5 環',
      ask: '多模態語音＋文字客服系統在安靜實驗室 PoC 成功，主管要求隔天全公司硬切上線並撤除人工客服；但實測發現現場環境音極吵、偶爾無音訊輸入。依導入規劃與多模態原則，最適當的做法是？',
      options: ['PoC 成功非大規模上線保證；應先設計音訊缺損時的文字降級融合機制，並以限範圍試點或影子測試驗證 KPI、保留人工覆核與停損條件', '直接全公司硬切，讓員工在嘈雜環境中大聲喊叫即可', '將無音訊輸入一律自動標記為負面情緒以簡化程式', '把模型參數減半就一定能讓多模態系統在吵雜環境滿分'],
      correct: 0, why: '跨第 3 環（多模態缺損降級）與第 5 環（Stage-Gate、PoC≠上線、影子測試與停損）。',
      scanTip: '5 環掃雷：PoC 成功要硬切＝立刻喊停，改影子測試＋模態缺損降級！'
    },
    {
      id: 'cx-07', subject: 'L22', topic: 'L22202', rings: '第 2 環 × 第 5 環',
      ask: '補助名單系統用 INNER JOIN 連接「申請人主表」與「銀行同步表」導致 30 位跨行延遲的弱勢居民無聲消失；事後有人提議把含姓名、生日與完整門牌的對照表公開上網讓民眾自查。這段過程違反了哪兩項核心原則？',
      options: ['資料串接應改用 LEFT JOIN 保留主體並查 IS NULL；對外公開須守資料最小化與防重識別，不可把可識別原始個資直接上網', 'INNER JOIN 永遠比 LEFT JOIN 安全，公開全部個資最透明', '把姓名換成編號但保留生日與完整門牌上網就已達 100% 匿名', '應直接刪除申請人主表裡的 30 筆紀錄'],
      correct: 0, why: '第 2 環（LEFT JOIN 防漏人）× 第 5 環（個資最小化、假名＋準識別碼非匿名）。',
      scanTip: '5 環掃雷：防名單消失用 LEFT JOIN；公開透明絕不等於外洩個資或準識別碼！'
    },
    {
      id: 'cx-08', subject: 'L21', topic: 'L21302', rings: '第 2 環 × 第 4 環',
      ask: '線上風控模型上線三個月後誤報率突然飆升。檢查發現上游 ETL 欄位改名導致三個特徵全變成 NULL，同時部署環境容器使用 `latest` 標籤導致無法確認目前跑的是哪一版模型。第一步與長期改善應分別為何？',
      options: ['先修復上游 ETL 管線並驗證輸入恢復（勿拿壞資料盲目重訓），長期改以不可變容器 digest 搭配模型登錄庫鎖定版本與回退機制', '立刻拿這批含大量 NULL 的新資料重訓模型並調高學習率', '把監控儀表板的誤報告警線調高十倍即可', '繼續沿用 latest 標籤以確保每次重啟都隨機換版'],
      correct: 0, why: '第 2 環（先排除上游管線故障再談重訓）× 第 4 環（不可變 digest 與模型登錄庫回退）。',
      scanTip: '5 環掃雷：線上變差先查「上游管線有沒有壞」再查漂移；部署鎖 digest 不鎖 latest！'
    },
    {
      id: 'cx-09', subject: 'L22', topic: 'L22103', rings: '第 1 環 × 第 2 環',
      ask: '某電商想驗證改版後「同一批 500 位會員」消費額是否提升，但資料中混入了 3 筆金額高達千萬元的異常企業團購，且分析師直接套用獨立樣本 t 檢定比較前後平均。此分析同時存在哪兩大缺陷？',
      options: ['同一批會員前後測應使用配對檢定，且極端值會嚴重扭曲平均數，須先查證異常離群值成因並檢視中位數／分群分布', '應該直接把 3 筆高消費改填成 0 元再跑獨立樣本 t 檢定', '只要會員超過 100 人，配對與獨立檢定結果永遠完全相同', '改用圓餅圖就能自動修正檢定方法錯誤'],
      correct: 0, why: '第 1 環（配對樣本＋極端值拉高平均）× 第 2 環（離群值先查證成因不可盲改）。',
      scanTip: '5 環掃雷：同批人前後＝配對；極端大值＝先查成因＋看中位數！'
    },
    {
      id: 'cx-10', subject: 'L21', topic: 'L21101', rings: '第 2 環 × 第 3 環',
      ask: '客服團隊做中文客訴情感分析，前處理時直接套用通用停用詞表刪掉了「不、沒、別」，又將「高、中、低」緊急程度當成無序類別亂碼，且未做語意向量檢索。最直接會造成什麼業務災難？',
      options: ['否定句語意反轉把負面客訴誤判成正面好評，導致高風險客訴被漏掉；停用詞須依任務保留否定詞，有序程度則適合序數編碼', '刪除否定詞會讓情感分析準確率自動提升 20%', '中文語句不需要分詞就能直接計算餘弦相似度', '緊急程度高、中、低完全沒有順序關係'],
      correct: 0, why: '第 3 環（NLP 停用詞依任務保留否定詞）× 第 2 環（有序類別用序數編碼、無序用 One-Hot）。',
      scanTip: '5 環掃雷：情感分析禁刪否定詞；有大小順序用序數編碼、無順序才用 One-Hot！'
    },
    {
      id: 'cx-11', subject: 'L22', topic: 'L22301', rings: '第 2 環 × 第 3 環',
      ask: '團隊使用 K-means 對客戶分群，特徵包含「年消費額（10 萬～200 萬）」與「近月退貨次數（0～5 次）」；同時業務主管要求分群或降維後仍須清楚指出是哪幾個原始欄位影響結果。最合適的前處理組合為何？',
      options: ['先做數值縮放（如 Z-score 或 Min-Max）避免大尺度金額主導距離，降維時優先採「特徵選擇」而非 PCA 以保留原始欄位可解釋性', '不做任何縮放直接算歐氏距離，並用 PCA 產生主成分最容易對應單一原始欄位', '把退貨次數乘以 0 讓尺度統一', 'K-means 屬於監督式分類模型，完全不受特徵尺度影響'],
      correct: 0, why: '距離模型必縮放＋要保留原始欄位語意選特徵選擇（Feature Selection）而非 PCA。',
      scanTip: '5 環掃雷：距離模型（KNN/K-means）必縮放；要可解釋性選特徵選擇、不要只丟 PCA！'
    },
    {
      id: 'cx-12', subject: 'L21', topic: 'L21203', rings: '第 4 環 × 第 5 環',
      ask: '研發人員為了趕專案進度，從網路論壇下載了一個副檔名為 `.pkl`（pickle）的開源預訓練模型權重，未核對雜湊值就直接在擁有正式資料庫最高權限的主機載入執行。這違反了哪些供應鏈安全原則？',
      options: ['pickle 反序列化可能直接執行惡意程式碼；應優先選用安全權重格式（如 safetensors）、核對來源雜湊簽章，並在最小權限隔離環境驗證', '只要開源網站下載次數高，.pkl 檔就絕對不會有惡意程式', '在最高權限主機載入可以加快反序列化速度且沒有風險', '只要把副檔名手動改成 .bin 就能消除 pickle 執行風險'],
      correct: 0, why: '模型供應鏈安全（第 5 環）× 最小權限隔離部署（第 4 環）。',
      scanTip: '5 環掃雷：看到未知 `.pkl`/pickle＝反序列化執行程式碼高風險，必換安全格式＋核雜湊＋最小權限！'
    },
    {
      id: 'cx-13', subject: 'L22', topic: 'L22203', rings: '第 2 環 × 第 4 環',
      ask: '金融平台同時需要「200 毫秒內即時攔截盜刷交易」與「每天凌晨分析 150 欄寬表中其中 4 個欄位的日結報表」，且歷史 CSV 檔已超出單機記憶體。最務實的架構與儲存組合為何？',
      options: ['盜刷攔截走低延遲即時 API／串流處理，日結報表改存欄式格式（如 Parquet）走排程批次，並於單機處理大 CSV 時用 chunksize 分塊讀取', '全部改用隔日凌晨批次，盜刷明天再攔截即可', '全部存成單行無壓縮 JSON 並一次全讀進記憶體', '為了統一架構，放棄所有日結對帳批次作業'],
      correct: 0, why: '串流/即時 API vs 批次並存、寬表讀少欄用欄式 Parquet、超記憶體用 chunksize 分塊。',
      scanTip: '5 環掃雷：即時告警走串流 API、寬表分析走欄式 Parquet 批次、爆記憶體找 chunksize！'
    },
    {
      id: 'cx-14', subject: 'L21', topic: 'L21103', rings: '第 3 環 × 第 4 環',
      ask: '公司對大語言模型做特定領域微調後，未測舊任務就直接上線，結果客服的基礎摘要能力大幅退化；且團隊為加速推論做了非結構化剪枝使參數量減半，卻發現實際延遲毫無改善。下列診斷何者最正確？',
      options: ['未測舊任務暴露了「災難性遺忘」風險（應採參數高效微調＋舊任務回歸測試），且剪枝減參未必加速，須量測端到端瓶頸並確認硬體支援', '參數量減半在任何硬體上延遲都必然剛好減半', '提高學習率重新全量微調十輪就能保證完全消除遺忘', '只要改用 prompt tuning 就永遠不需要做任何回歸測試'],
      correct: 0, why: '第 3 環（參數高效微調＋舊任務回歸防災難性遺忘）× 第 4 環（剪枝未必加速，須實測瓶頸與硬體支援）。',
      scanTip: '5 環掃雷：微調後舊能力退化＝災難性遺忘；剪枝沒變快＝沒硬體支援或瓶頸在別處！'
    },
    {
      id: 'cx-15', subject: 'L22', topic: 'L22402', rings: '第 1 環 × 第 3 環',
      ask: '醫療急診檢傷三類分類中，「危急重症」僅占 2% 但漏判後果最嚴重；另在電網尖峰負載迴歸預測中，偶發一次超大型誤差會導致跳電。這兩個任務分別最應優先關注哪一組指標？',
      options: ['檢傷多分類優先看 Macro F1（與重症 Recall）避免少數類被稀釋；電網負載優先看 RMSE 因平方項重懲極端大誤差', '兩者都只看整體 Accuracy 與 MAE 即可', '檢傷優先看 Weighted F1 忽略 2% 少數類；電網只看眾數', '兩者都改用箱型圖全距評估'],
      correct: 0, why: '少數類關鍵看 Macro F1 / Recall；重懲大誤差看 RMSE（平方放大極端誤差）。',
      scanTip: '5 環掃雷：少數類重要＝Macro F1；怕單次超大誤差＝RMSE！'
    },
    {
      id: 'cx-16', subject: 'L22', topic: 'L22101', rings: '第 1 環 × 第 2 環',
      ask: '某社區服務站只在平日上午 10 點於櫃檯發問卷，並將收回的右偏家庭月收入以算術平均數呈現，還在營運儀表板上把 Y 軸從 85% 截斷到 90% 宣稱滿意度暴衝。這份報告犯了哪三大錯誤？',
      options: ['抽樣偏誤（遺漏上班族）、右偏資料用平均數易受極端值拉高（應輔以中位數/IQR），以及截斷座標軸造成視覺誇大失真', '只要問卷多印 1,000 份在同時間發就能完全消除抽樣偏誤', '截斷 Y 軸可以幫助長輩看得更清楚，沒有誤導問題', '右偏資料用平均數比中位數更能代表多數家庭'],
      correct: 0, why: '跨第 1 環（偏態看中位數）× 第 2 環（抽樣偏誤無法靠同類放大修正＋視覺化防截斷）。',
      scanTip: '5 環掃雷：特定時段抽樣＝代表性偏誤；右偏＝看中位數；截斷 Y 軸＝視覺誤導！'
    },
    {
      id: 'cx-17', subject: 'L21', topic: 'L21103', rings: '第 3 環 × 第 4 環',
      ask: '工程師開發 MCP stdio 工具伺服器讓 AI 代理查詢內部案件，為了除錯把大量 `print("debug...")` 直接輸出到 `stdout`，且所有 Skill 的名稱與描述都只寫「工具1、工具2」。上線後會引發哪兩個直接問題？',
      options: ['stdout 遭除錯訊息污染會破壞 JSON-RPC 協定通道（日誌應寫 stderr），且模糊的 Skill 描述會導致模型選錯或無法觸發工具', 'stdout 與 stderr 在 MCP stdio 協定中完全可以混用', 'Skill 描述越簡短越模糊，模型反而越容易猜對用途', 'MCP stdio 規定每則 JSON-RPC 訊息內必須插入多個換行符號'],
      correct: 0, why: 'MCP stdio 規範（stdout 專供單行 JSON-RPC、日誌走 stderr）＋ Skill 清楚描述能力與適用時機。',
      scanTip: '5 環掃雷：MCP stdio 看到 `print` 到 `stdout`＝必錯（日誌走 `stderr`）！'
    },
    {
      id: 'cx-18', subject: 'L22', topic: 'L22301', rings: '第 1 環 × 第 2 環',
      ask: '分析師對右偏的房屋理賠金額先取 `log(y)` 建立迴歸模型，預測完直接取 `exp(預測值)` 當作原尺度的條件期望理賠額，並想把收入分成每組筆數相近的 5 個等級。下列建議何者正確？',
      options: ['對數反轉換 `exp(預測 log)` 不必然等於原尺度條件平均，須檢驗並視需要做偏差修正；收入右偏且要各組筆數相近應採「等頻分桶（分位數）」', '直接取 `exp()` 永遠完全無偏，且等寬分桶最能讓右偏資料每組筆數一致', '取過對數的迴歸預測值絕對不能還原回原尺度', '應直接將所有高額理賠刪除再做線性預測'],
      correct: 0, why: '對數尺度還原偏差修正＋右偏資料要每組筆數相近用等頻分桶（分位數）。',
      scanTip: '5 環掃雷：`exp(log預測)`＝小心重轉換偏差；右偏要每桶人數相近＝等頻分桶！'
    },
    {
      id: 'cx-19', subject: 'L21', topic: 'L21301', rings: '第 3 環 × 第 4 環',
      ask: '新聞自動分類系統有兩個需求：① 每篇文章只能歸入「財經／體育／科技／生活」互斥四選一主分類；② 每篇文章可同時掛上多個不互斥的主題標籤。另外 CNN 卷積層輸出每樣本形狀為 `4×5×5` 欲接全連接層。正確配置為何？',
      options: ['互斥四選一用 Softmax（總和為 1）、多標籤各用獨立 Sigmoid，且卷積張量直接展平（Flatten）後長度為 100（4×5×5）', '兩者都只能用 Softmax，且展平長度為 14（4+5+5）', '互斥四選一用獨立 Sigmoid，多標籤用 Softmax', '卷積輸出可直接接任意維度全連接層不需展平或池化'],
      correct: 0, why: 'Softmax（互斥多分類）vs 獨立 Sigmoid（多標籤）＋ 卷積展平計算 4×5×5 = 100。',
      scanTip: '5 環掃雷：互斥單選＝Softmax；可複選多標籤＝獨立 Sigmoid；展平＝長×寬×通道相乘！'
    },
    {
      id: 'cx-20', subject: 'L22', topic: 'L22202', rings: '第 2 環 × 第 4 環',
      ask: '高流量電商有一張每秒寫入上萬筆的訂單流水表，工程師打算在全部 30 個欄位都建索引，又認為「只要做了資料庫水平分片（Sharding）就不需要再做備份」。這兩個想法各有什麼嚴重問題？',
      options: ['濫建索引會占大量空間並嚴重拖慢高頻寫入速度；且 Sharding 只是將不同資料分散擴容，本身不等於備份容錯，仍須複寫與備份機制', '每個欄位都建索引能讓寫入速度變快十倍', '做了 Sharding 之後任何節點損毀資料都會自動憑空復原', '索引與分片只適用於不到 1,000 筆的小型表格'],
      correct: 0, why: '索引寫入取捨＋Sharding 非備份，兩者皆是 L22202 高頻治理考點。',
      scanTip: '5 環掃雷：高頻寫入表禁濫建索引；Sharding＝擴容不等於備份！'
    },
    {
      id: 'cx-21', subject: 'L22', topic: 'L22103', rings: '第 1 環 × 第 5 環',
      ask: '政府想同時比較「北、中、南、東四個獨立且近常態等變異行政區」的補助申請處理時間平均是否有差，並檢驗「申請管道（線上／臨櫃）」與「是否補件（是／否）」兩個類別變數是否有關聯。應分別選用？',
      options: ['四組獨立平均比較用單因子 ANOVA，兩類別列聯表關聯用卡方獨立性檢定；若想提高偵測真實差異的檢定力（Power），可透過增加樣本數降低標準誤', '兩者都直接做十次兩兩獨立 t 檢定即可', '四組平均用卡方檢定，兩類別用配對樣本 t 檢定', '減少樣本數並將顯著水準 α 調小最能提高檢定力'],
      correct: 0, why: '多組獨立平均＝單因子 ANOVA、雙類別列聯表＝卡方獨立性檢定、提高檢定力＝增加樣本數。',
      scanTip: '5 環掃雷：3組以上平均＝ANOVA；兩類別關聯＝卡方；提高檢定力＝加樣本數！'
    },
    {
      id: 'cx-22', subject: 'L22', topic: 'L22302', rings: '第 2 環 × 第 3 環',
      ask: '零售系統做購物籃關聯分析時使用 Apriori 演算法，發現單品「松露醬」未達最低支持度門檻；同時想衡量兩位顧客購買商品「集合」的重疊比例（如甲 {A,B}、乙 {B,C}）。下列敘述何者正確？',
      options: ['Apriori 會依反單調性直接剪枝略過所有包含「松露醬」的超集合；集合重疊度適合用 Jaccard 相似度（此例交集 1 ÷ 聯集 3 = 1/3）', '仍須全表掃描所有包含松露醬的商品組合，且集合相似度應使用編輯距離', '甲與乙的 Jaccard 相似度為 2/3', '編輯距離專門用來衡量高維連續數值向量的歐氏距離'],
      correct: 0, why: 'Apriori 剪枝（非頻繁項之超集必不頻繁）＋ Jaccard = 交集/聯集（編輯距離用於字串）。',
      scanTip: '5 環掃雷：Apriori 剪枝看「子集不頻繁則超集略過」；集合重疊找 Jaccard！'
    },
    {
      id: 'cx-23', subject: 'L21', topic: 'L22403', rings: '第 3 環 × 第 5 環',
      ask: '團隊收集企業內部文件建置生成式 AI 知識庫，過程中發現混入多份未獲授權的外部付費報告與員工私人薪資表，且不同年份的舊版規章同時存在。最優先的治理步驟為何？',
      options: ['優先確認語料來源合法性與使用權利、立即下架隔離未授權與私人個資文件，並建立去重、時效版本控管與存取權限分級', '先全數丟進模型訓練，等有人提告再從模型權重裡逐字刪除', '把薪資表的姓名刪掉保留員工編號與部門就一定無法重識別', '保留所有舊版規章不標日期，讓模型自己隨機挑一版回答'],
      correct: 0, why: '語料清理權利合法性優先＋個資下架隔離＋版本與權限治理。',
      scanTip: '5 環掃雷：未授權文件與個資混入語料＝合法性最優先，立刻下架隔離！'
    },
    {
      id: 'cx-24', subject: 'L22', topic: 'L22102', rings: '第 1 環 × 第 5 環',
      ask: '某風控規則顯示：事件 A（高風險）與事件 B（VIP 免審）發生機率皆大於 0 且「互斥」（不可能同時發生）。專案經理卻在簡報裡寫「因為互斥所以兩者獨立，同時發生機率為 P(A)×P(B)」，又說 95% 信賴區間代表「真實母體值有 95% 機率會跳動」。正確糾正為何？',
      options: ['正機率的互斥事件必定不獨立（同時發生機率為 0 ≠ P(A)P(B)）；頻率學派 95% 信賴區間意指反覆抽樣同法建構的區間約 95% 會涵蓋固定真值', '互斥事件在所有情況下都完全等於統計獨立', '其他條件不變下，增加樣本數會讓 95% 信賴區間變寬', '將信賴水準從 95% 提高到 99% 會讓區間變窄'],
      correct: 0, why: '互斥 ≠ 獨立（正機率互斥必不獨立）＋ 95% 信賴區間頻率學派定義（真值固定，區間隨抽樣變動）。',
      scanTip: '5 環掃雷：互斥必不獨立；加樣本→區間變窄；提信賴水準 95%→99%→區間變寬！'
    },
    {
      id: 'cx-25', subject: 'L21', topic: 'L21203', rings: '第 4 環 × 第 5 環',
      ask: 'AI 醫療輔助診斷系統遇到一筆信心分數極低的邊緣個案，同時審查團隊想用可解釋性工具（如 SHAP）直接向院方宣稱「特徵 X 就是導致疾病的絕對因果原因」。針對這兩件事，最正確的治理立場為何？',
      options: ['重大決策信心不足時應交由人工覆核與適當退出控制；且模型解釋性反映特徵貢獻關聯，並不必然代表真實因果關係，須保留版本與決策依據', '信心不足時應由 AI 直接隨機二選一加快看診流程', 'SHAP 特徵重要度高就百分之百證明了醫學因果關係', '高風險系統上線後不需要保存模型版本與決策紀錄'],
      correct: 0, why: '高影響低信心必走人工覆核＋「解釋不等於因果」是 L21203 必考金句！',
      scanTip: '5 環掃雷：重大決策低信心＝人工覆核；可解釋性（SHAP/LIME）≠ 因果證明！'
    }
  ];

  // 15 Beginner-Friendly L22 Python / Pandas / NumPy / scikit-learn Code-Reading Questions (~25% L22 exam weight!)
  const PYTHON_ITEMS = [
    {
      id: 'py-01', subject: 'L22', topic: 'L22201', rings: '第 2 環｜Python / Pandas',
      code: "import pandas as pd\ndf = pd.DataFrame({'amt': [10, 20, None, 0]})\nprint(df['amt'].mean())\nprint(df['amt'].fillna(0).mean())",
      ask: '閱讀上方 Pandas 程式，兩行 print 依序會印出什麼結果？',
      options: ['10.0 與 7.5（mean 預設略過 None，fillna(0) 把缺值變 0 拉低平均）', '7.5 與 7.5（mean 會自動把 None 當 0）', '15.0 與 10.0（mean 會把 0 也略過）', '程式會因 None 直接報錯無法執行'],
      correct: 0, why: 'Pandas 的 mean() 預設 skipna=True 會略過 None/NaN：(10+20+0)/3 = 10.0；fillna(0) 變成 [10,20,0,0]，平均變成 30/4 = 7.5。',
      zhouTip: '周明哲白話：「記住 Pandas 預設會跳過空白 NaN，但會算入真實的 0；一旦亂用 fillna(0)，分母變大平均就被拉低！」'
    },
    {
      id: 'py-02', subject: 'L22', topic: 'L22202', rings: '第 2 環｜Python / Pandas',
      code: "res = pd.merge(applicants, bank_sync, on='id', how='left')\nmissing = res[res['bank_amt'].isna()]",
      ask: '這兩行 Pandas 程式在補助名單稽核中達成了什麼目的？',
      options: ['保留全部申請人（LEFT JOIN），並篩選出銀行表沒有匹配紀錄（NaN）的遺漏名單', '只保留兩張表都有出現的申請人（INNER JOIN）', '把所有沒有銀行紀錄的申請人直接刪除', '將兩張表上下垂直堆疊合併'],
      correct: 0, why: "how='left' 等同 SQL 的 LEFT JOIN，搭配 .isna() 就能精準抓出右表未匹配的消失名單。",
      zhouTip: "周明哲白話：「看到 how='left' 就是 SQL 的 LEFT JOIN；看到 .isna() 就是抓 NULL 缺席名單！」"
    },
    {
      id: 'py-03', subject: 'L22', topic: 'L22202', rings: '第 2 環｜Python / Pandas',
      code: "totals = df.groupby('cust_id')['amt'].sum()\nprint(totals[totals > 1000])",
      ask: '這兩行 Pandas 程式對應到 SQL 的哪一種語法邏輯？',
      options: ['GROUP BY cust_id 後用 HAVING SUM(amt) > 1000 篩選分組加總結果', '分組前先用 WHERE amt > 1000 刪除單筆小額交易', '只排序不篩選（ORDER BY）', '計算全表所有客戶的總筆數 COUNT(*)'],
      correct: 0, why: '先 groupby().sum() 算出各客戶合計，再對聚合後的 Series 下條件 > 1000，完全對應 SQL 的 GROUP BY + HAVING。',
      zhouTip: '周明哲白話：「先 groupby 加總、再篩 > 1000，就是分組後篩選（HAVING）！」'
    },
    {
      id: 'py-04', subject: 'L22', topic: 'L22203', rings: '第 2 環｜Python / Pandas',
      code: "total = 0\nfor chunk in pd.read_csv('big_20gb.csv', chunksize=50000):\n    total += chunk['amt'].sum()",
      ask: '為什麼這段程式要在 read_csv 裡加上 `chunksize=50000`？',
      options: ['檔案超出記憶體容量，透過每次分批讀取 5 萬列並跨區塊累加，避免記憶體爆掉（OOM）', '為了把 20GB 檔案壓縮成圖片格式', '只讀取檔案最後 5 萬列，前面全部丟棄', '會自動建立資料庫索引'],
      correct: 0, why: 'chunksize 會回傳迭代器，分塊載入記憶體處理並逐批聚合，是單機 Pandas 處理大檔的標準考點。',
      zhouTip: '周明哲白話：「看到 chunksize 就是『分批一口一口吃大檔』，防止電腦記憶體爆掉！」'
    },
    {
      id: 'py-05', subject: 'L22', topic: 'L22203', rings: '第 2 環｜Python 語法陷阱',
      code: "def add_item(x, items=[]):\n    items.append(x)\n    return items\nprint(add_item('A'))\nprint(add_item('B'))",
      ask: '這段 Python 程式的第二行 print 會印出什麼？為什麼？',
      options: ["['A', 'B']，因為可變預設參數 [] 只在函式定義時建立一次，會跨呼叫共用", "['B']，每次呼叫都會建立全新空串列", "['A']，第二次呼叫會被忽略", '語法錯誤無法執行'],
      correct: 0, why: 'Python 函式的可變預設值（list/dict）只建立一次；正確寫法是預設 None，再於函式內 `if items is None: items = []`。',
      zhouTip: '周明哲白話：「Python 考場必考雷！看到 `items=[]` 寫在參數括號裡，就知道第二次呼叫會黏著第一次的舊資料！」'
    },
    {
      id: 'py-06', subject: 'L22', topic: 'L21301', rings: '第 4 環｜scikit-learn 防洩漏',
      code: "scaler = StandardScaler()\nX_train_s = scaler.fit_transform(X_train)\nX_test_s  = scaler.transform(X_test)",
      ask: '為什麼第 3 行對測試集 `X_test` 只呼叫 `transform()`，而不是 `fit_transform()`？',
      options: ['確保僅以訓練集估計平均與標準差，再把同一組參數套用至測試集，避免資料洩漏與尺度定義不一致', '因為 scikit-learn 的測試集不能呼叫 fit_transform 會當機', 'transform() 會自動幫測試集刪除所有離群值', 'fit_transform() 只能用在文字欄位'],
      correct: 0, why: '訓練集 fit_transform() 學參數並轉換；測試集只能 transform() 套用同一參數，嚴禁重新擬合或全資料先 fit！',
      zhouTip: '周明哲白話：「黃金鐵律：訓練集 `fit_transform`，測試集只能 `transform`！誰對測試集或全資料 `fit` 就是資料洩漏！」'
    },
    {
      id: 'py-07', subject: 'L22', topic: 'L22201', rings: '第 2 環｜Python / Pandas',
      code: "df_clean = df.drop_duplicates(subset=['tx_id'], keep='first')",
      ask: '這行 Pandas 程式在做什麼？為什麼指定 `subset=[\'tx_id\']` 而不是 `[\'name\']`？',
      options: ['依唯一交易編號去除重傳的重複紀錄並保留第一筆，避免誤把同名同姓的不同客戶刪掉', '刪除所有交易編號不重複的資料', '只保留最後一筆重複資料並清空姓名欄', '將交易編號由大到小排序'],
      correct: 0, why: 'subset 指定去重依據鍵；用唯一主鍵 tx_id 去重才不會誤殺同名異人的合法交易。',
      zhouTip: '周明哲白話：「drop_duplicates 就是去重，subset 一定要放唯一 ID，千萬別放姓名！」'
    },
    {
      id: 'py-08', subject: 'L22', topic: 'L22301', rings: '第 2 環｜Python / Pandas',
      code: "pd.get_dummies(df[['city']], drop_first=False)",
      ask: '對無序類別欄位 `city`（台北、台中、高雄）執行 `pd.get_dummies()` 的作用是？',
      options: ['執行 One-Hot 獨熱編碼，將每個城市轉成 0/1 獨立欄位，避免引入不存在的大小順序', '將台北=1、台中=2、高雄=3 編成單一整數', '刪除所有非台北的資料列', '計算每個城市的平均消費額'],
      correct: 0, why: 'pd.get_dummies 是 Pandas 實作 One-Hot Encoding 的標準函式，適合無順序的名目類別。',
      zhouTip: '周明哲白話：「看到 `get_dummies` 一秒聯想到 One-Hot 獨熱編碼（把文字類別拆成 0/1 開關欄）！」'
    },
    {
      id: 'py-09', subject: 'L22', topic: 'L22301', rings: '第 2 環｜Python / Pandas',
      code: "df['tier'] = pd.qcut(df['income'], q=4, labels=['Q1','Q2','Q3','Q4'])",
      ask: '這行程式使用 `pd.qcut(..., q=4)` 而非 `pd.cut()`，其分桶特性為何？',
      options: ['依分位數做「等頻分桶」，讓 Q1～Q4 四組的資料筆數盡量相近（適合右偏收入資料）', '依數值最大減最小做「等寬分桶」，不管每組筆數多寡', '只保留收入前 4 名的極端值', '計算收入的標準差並填補缺值'],
      correct: 0, why: 'qcut 的 q 代表 quantile（分位數＝等頻分桶）；cut 則是等寬分桶。',
      zhouTip: '周明哲白話：「`qcut` 多一個 q＝quantile 分位數＝讓每桶人數差不多（等頻分桶）！」'
    },
    {
      id: 'py-10', subject: 'L22', topic: 'L22402', rings: '第 3 環｜scikit-learn 指標',
      code: "from sklearn.metrics import f1_score\nprint(f1_score(y_true, y_pred, average='macro'))",
      ask: "在類別極度不平衡的多分類任務中，設定 `average='macro'` 的意義為何？",
      options: ['各類別先各自算出 F1 再取「等權平均」，讓稀少但關鍵的少數類不被多數類稀釋', '依各類別樣本數加權平均（樣本越多權重越大）', '只計算樣本數最多的那一類之準確率', '只計算預測錯誤的總筆數'],
      correct: 0, why: "average='macro' 各類等權；average='weighted' 依各類真實樣本數加權。",
      zhouTip: "周明哲白話：「`macro`＝每類一票人人平等（最能抓出少數類爛掉）；`weighted`＝按人數加權！」"
    },
    {
      id: 'py-11', subject: 'L22', topic: 'L22101', rings: '第 1 環｜NumPy / 統計',
      code: "import numpy as np\nq1, q3 = np.percentile(x, [25, 75])\nupper = q3 + 1.5 * (q3 - q1)",
      ask: '這三行 NumPy 程式正在計算箱型圖中的哪一個統計門檻？',
      options: ['潛在上端離群值判定上界（Q3 + 1.5 × IQR）', '資料的算術平均數加上三個標準差', '樣本的 95% 信賴區間下界', '資料的眾數與全距'],
      correct: 0, why: 'percentile 25 與 75 即 Q1、Q3，差值為 IQR，Q3 + 1.5×IQR 為箱型圖標準上端離群值界線。',
      zhouTip: '周明哲白話：「25 跟 75 百分位就是 Q1 跟 Q3，看到 `q3 + 1.5 * (q3 - q1)` 秒選箱型圖上端離群值！」'
    },
    {
      id: 'py-12', subject: 'L22', topic: 'L22103', rings: '第 1 環｜SciPy 檢定',
      code: "from scipy import stats\nt_stat, p_val = stats.ttest_rel(before_scores, after_scores)",
      ask: '程式中呼叫 `stats.ttest_rel`（而非 `ttest_ind`），適用哪一種資料情境？',
      options: ['同一批受試者導入前後的「配對樣本 t 檢定」', '兩群完全不同受試者的「獨立樣本 t 檢定」', '比較五個獨立群組平均的單因子 ANOVA', '兩個類別變數列聯表的卡方獨立性檢定'],
      correct: 0, why: 'ttest_rel 的 rel = related（相依／配對樣本）；ttest_ind 的 ind = independent（獨立樣本）。',
      zhouTip: '周明哲白話：「看字尾秒殺：`rel`＝related（同一批人前後配對）；`ind`＝independent（兩群不同人）！」'
    },
    {
      id: 'py-13', subject: 'L22', topic: 'L21301', rings: '第 4 環｜scikit-learn 切分',
      code: "X_tr, X_te, y_tr, y_te = train_test_split(\n    X, y, test_size=0.2, stratify=y, random_state=42\n)",
      ask: '在類別不平衡分類資料中，加上 `stratify=y` 參數的主要作用為何？',
      options: ['依標籤 y 做「分層抽樣」，讓訓練集與測試集保有與原資料相同的類別比例', '將測試集資料完全複製進訓練集', '依時間先後順序切分時間序列', '自動將所有缺失值填補為中位數'],
      correct: 0, why: 'stratify=y 確保切分後各類別比例一致（例如異常 1% 在訓練與測試集都維持 1%）；random_state=42 確保切分可重現。',
      zhouTip: '周明哲白話：「`stratify=y` 就是『分層抽樣』，防止切完之後測試集裡竟然一筆異常都沒抽到！」'
    },
    {
      id: 'py-14', subject: 'L22', topic: 'L22203', rings: '第 2 環｜Python / Parquet',
      code: "df = pd.read_parquet('logs_120cols.parquet', columns=['user_id', 'amt', 'ts'])",
      ask: '相較於讀取 120 欄的 CSV 檔，這行 `read_parquet(..., columns=...)` 的最大效能優勢是？',
      options: ['Parquet 為欄式儲存格式，可只讀取指定的 3 個欄位區塊而略過其餘 117 欄，大幅減少磁碟 I/O', 'Parquet 會自動刪除所有重複列', 'Parquet 只能存放純文字不能存數字', 'columns 參數會把另外 117 個欄位永久從硬碟刪除'],
      correct: 0, why: '欄式儲存（Columnar）搭配欄位投影（columns）只讀必要欄位，是 L22203 大數據工具高頻考點。',
      zhouTip: '周明哲白話：「看到 `.parquet`＋`columns=[...]`＝欄式格式只讀這幾欄，省超多時間與 I/O！」'
    },
    {
      id: 'py-15', subject: 'L22', topic: 'L22201', rings: '第 2 環｜Python / Pandas',
      code: "df_filtered = df[(df['status'] != 'cancel') & (df['amt'] > 500)]",
      ask: '這行 Pandas 布林遮罩（Boolean Indexing）篩選會留下哪些資料列？',
      options: ['同時滿足「狀態不是 cancel」且「金額嚴格大於 500（不含 500）」的資料列', '滿足「狀態是 cancel」或「金額大於等於 500」任一條件的資料列', '金額剛好等於 500 的所有資料列', '將 status 欄位全部改寫為 cancel'],
      correct: 0, why: '`!=` 為不等於、`&` 為邏輯 AND、`> 500` 不包含 500 本身。',
      zhouTip: '周明哲白話：「`!=` 是不等於、`&` 是『而且』、`> 500` 不包 500，看符號就能秒選出正解！」'
    }
  ];

  window.PLAY_EXAM = {
    CAUSAL_RINGS,
    ringForTopic,
    COMPLEX_ITEMS,
    PYTHON_ITEMS
  };
})();
