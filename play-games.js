'use strict';
// Lazy-loaded 30x Gamification Engine for Hua Data Detective
// Includes:
//   #1 Spot-the-Lie interactive report audits (6 cases)
//   #2 Courtroom / Review Board Boss Confrontations (6 cases, 3 rounds each)
//   #3 5 Supporting Cast Active Skills (Zhou, Chen, Lin, Shen, Guo)
//   #4 Hua Private Chatroom (LINE-style interactive messages)
//   #5 30-second Mini-Games (True/False Swipe Cards + 4-Pair Term Matching)
//   #6 & #7 Detective Agency Base Collectibles + 4 Bonus Voice Unlocks
//   #8 Zero-byte Web Audio SFX + Mobile Haptic Feedback (stealth & mute aware)
(function () {
  // #8 Zero-byte Web Audio Synthesizer + Haptics
  let audioCtx = null;
  function getCtx() {
    if (typeof window === 'undefined') return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtx) {
      try { audioCtx = new AC(); } catch { return null; }
    }
    if (audioCtx.state === 'suspended') {
      try { audioCtx.resume(); } catch {}
    }
    return audioCtx;
  }

  function tone(freq, dur, type, vol, delay) {
    const ctx = getCtx();
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime + (delay || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(vol || 0.08, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur);
    } catch {}
  }

  function playSfx(kind, enabled) {
    if (!enabled) return;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        if (kind === 'objection' || kind === 'stamp') navigator.vibrate([18, 30, 25]);
        else if (kind === 'ok' || kind === 'streak') navigator.vibrate(14);
        else if (kind === 'wrong') navigator.vibrate([25, 20, 25]);
      }
    } catch {}
    if (kind === 'ok') { tone(587, 0.09, 'triangle', 0.08, 0); tone(880, 0.14, 'triangle', 0.09, 0.07); }
    else if (kind === 'wrong') { tone(240, 0.14, 'sawtooth', 0.05, 0); tone(190, 0.18, 'sawtooth', 0.05, 0.1); }
    else if (kind === 'stamp') { tone(160, 0.08, 'square', 0.09, 0); tone(660, 0.12, 'triangle', 0.08, 0.05); }
    else if (kind === 'objection') { tone(440, 0.07, 'square', 0.08, 0); tone(587, 0.07, 'square', 0.08, 0.06); tone(880, 0.18, 'triangle', 0.1, 0.12); }
    else if (kind === 'streak') { tone(523, 0.08, 'triangle', 0.08, 0); tone(659, 0.08, 'triangle', 0.08, 0.06); tone(784, 0.08, 'triangle', 0.08, 0.12); tone(1046, 0.16, 'triangle', 0.1, 0.18); }
    else if (kind === 'msg') { tone(740, 0.07, 'sine', 0.07, 0); tone(987, 0.1, 'sine', 0.07, 0.07); }
  }

  // #1 Spot-the-Lie Interactive Report Audits (1 per Case = 6 Cases)
  const SPOT_CASES = {
    case1: {
      title: '🔍 破綻抓包：曙光金融審核報告',
      intro: '這份簡報藏著 2 個致命破綻，直接點擊你懷疑說謊的句子！',
      lines: [
        { id: 's1', text: '測試集共 1,000 筆交易，其中正常 990 筆、異常 10 筆。', lie: false, note: '這是客觀原始數據，沒有問題。' },
        { id: 's2', text: '原模型整體準確率高達 99%，足以證明能安全攔截異常交易！', lie: true, note: '🔍 抓包成功！990÷1000=99%，但 10 筆異常全漏（Recall=0%），類別不平衡下絕不能只看 Accuracy！' },
        { id: 's3', text: '替代模型抓到 2 筆異常，但未提供正常交易誤報數（FP）。', lie: false, note: '這裡老實揭露了缺 FP，重點在下一句的錯誤推論。' },
        { id: 's4', text: '建議今晚直接全面自動放行，不需要人工覆核與回滾機制。', lie: true, note: '🔍 抓包成功！高影響系統未驗證完整前嚴禁全面硬切，須先影子測試並保留人工覆核與回滾！' }
      ]
    },
    case2: {
      title: '🔍 破綻抓包：補助名單 SQL 轉檔腳本',
      intro: '30 戶家庭憑空蒸發！點擊腳本裡造成漏人與失真的 2 處破綻：',
      lines: [
        { id: 's1', text: 'SELECT a.id, a.name, b.amount FROM applicants a', lie: false, note: '主表來源正確，保留了所有申請人欄位。' },
        { id: 's2', text: 'INNER JOIN bank_sync b ON a.id = b.applicant_id;', lie: true, note: '🔍 抓包成功！INNER JOIN 會把尚未同步的 30 人直接切掉，應改用 LEFT JOIN！' },
        { id: 's3', text: '-- 系統組備註：為方便計算平均，將所有未同步 NULL 金額一律填 0。', lie: true, note: '🔍 抓包成功！NULL（未知）不等於真實 0，盲目填 0 會把整體平均值嚴重拉低！' },
        { id: 's4', text: '-- 保留原始上傳檔案作為稽核備份。', lie: false, note: '保留原始檔供稽核是正確做法。' }
      ]
    },
    case3: {
      title: '🔍 破綻抓包：午夜客服 AI 設定檔',
      intro: 'AI 竟然編出不存在的第 42 條規章！點出設定檔裡的 2 個資安與幻覺漏洞：',
      lines: [
        { id: 's1', text: '知識庫來源：未經審核的外部寄送 PDF 直接匯入，不標示版本日期。', lie: true, note: '🔍 抓包成功！未審核外部文件極易夾藏「間接提示注入」與過期草稿！' },
        { id: 's2', text: '回覆規則：查無條文依據時，請模型自行推論最合理的條號回答。', lie: true, note: '🔍 抓包成功！這會直接誘發幻覺；RAG 應強制附來源出處，查無依據必須拒答！' },
        { id: 's3', text: 'MCP stdio 除錯日誌一律寫入 stderr，避免污染 stdout。', lie: false, note: '這是正確的 MCP stdio 協定實作！' }
      ]
    },
    case4: {
      title: '🔍 破綻抓包：當年原始統計評估簡報',
      intro: '這份拿來邀功的統計報告藏了 2 個經典統計話術，點出來拆穿它！',
      lines: [
        { id: 's1', text: '受測對象為同一批 30 位審核員導入系統前後的處理時間。', lie: false, note: '實驗設計本身清楚交代了是「同一批人前後測」。' },
        { id: 's2', text: '我們採用「獨立樣本 t 檢定」算出 p = 0.04，證明系統有驚人突破！', lie: true, note: '🔍 抓包成功！同一批人前後測應採「配對樣本 t 檢定」，且 p < 0.05 不等於效果驚人！' },
        { id: 's3', text: '十萬筆測試平均只快 0.3 秒，但因 p = 0.008 顯著，絕對值得年花千萬！', lie: true, note: '🔍 抓包成功！大樣本會讓微小差異也統計顯著，決策必須看效應量與成本效益（TCO/ROI）！' }
      ]
    },
    case5: {
      title: '🔍 破綻抓包：「預知系統」訓練管線',
      intro: '離線 AUC 0.99、上線卻暴跌 0.58！點擊管線裡的 2 個資料洩漏與部署破綻：',
      lines: [
        { id: 's1', text: 'Step 1：先用全年度 1–12 月資料算平均與標準差完成 Z-score 標準化。', lie: true, note: '🔍 抓包成功！切分前用全資料縮放會把測試集資訊偷渡進訓練集（資料洩漏）！' },
        { id: 's2', text: 'Step 2：把「結案後的核銷狀態」加入特徵欄位預測當月違約。', lie: true, note: '🔍 抓包成功！預測當下根本拿不到未來結案欄位，是最嚴重的時間點錯置洩漏！' },
        { id: 's3', text: 'Step 3：部署容器鎖定不可變 digest 並開啟線上資料漂移監控。', lie: false, note: '鎖定不可變 digest 與監控漂移是滿分的 MLOps 做法！' }
      ]
    },
    case6: {
      title: '🔍 破綻抓包：曙光計畫最終公開草案',
      intro: '最後一關！點出這份公開草案裡違反公平與隱私的 2 個大雷：',
      lines: [
        { id: 's1', text: '合併準確率達 94%，因此無須揭露偏鄉高齡群組 20% 漏報率。', lie: true, note: '🔍 抓包成功！合併平均掩蓋弱勢群組五倍漏報差距，必須做分群效能稽核與人工申訴救濟！' },
        { id: 's2', text: '把姓名換成編號但保留完整生日與門牌住址公開上網，宣稱已完全匿名。', lie: true, note: '🔍 抓包成功！留有對照表屬「假名化」，加上生日＋住址等準識別碼極易重識別，絕非匿名！' },
        { id: 's3', text: '對外發布去識別聚合統計，原始檔採最小權限加密供授權稽核查閱。', lie: false, note: '這才是兼顧公共透明與個資保護的黃金標準！' }
      ]
    }
  };

  // #2 Courtroom / Review Board Boss Confrontations (6 Cases x 3 Rounds)
  const BOSS_BATTLES = {
    case1: {
      boss: '膨風提案代表', title: '⚡ 第一案審查會對質：戳破 99% 神話',
      rounds: [
        { claim: '「我們的金融模型準確率高達 99%，業界頂尖，今晚直接全面上線有什麼好擔心的？」', cards: ['拿出原始表：10 筆異常全漏，Recall = 0%！', '說模型字體太醜所以不能上線', '要求把 990 筆正常交易刪掉一半'], ans: 0, counter: '漂亮反駁！審查委員當場臉色大變，要求停止全面放行！' },
        { claim: '「好吧，那換替代模型！它抓到 2 筆異常，總準確率一定暴衝到 99.2%！」', cards: ['反擊：缺正常交易誤報數 FP，根本不能算精確率與準確率！', '同意直接發獎金給工程師', '宣稱召回率已經高達 80%'], ans: 0, counter: '一針見血！提案方當場啞口無言，承認漏報了誤報數！' },
        { claim: '「那不然先全面啟用，等真的有人受害再慢慢人工修補嘛！」', cards: ['拍桌提案：暫緩自動決策，改採影子測試＋人工覆核與回滾！', '好喔那明天就全面開下去', '以後永遠禁止公司使用任何電腦'], ans: 0, counter: '⚡ KO！市府 17:40 正式拍板暫緩全面上線，居民補助保住了！' }
      ]
    },
    case2: {
      boss: '系統轉檔組長', title: '⚡ 第二案稽核對質：找回消失的 30 人',
      rounds: [
        { claim: '「資料庫跑出來就是 1,000 人，那消失的 30 人一定是他們自己資格不符！」', cards: ['亮出 SQL 紀錄：是你用 INNER JOIN 把未同步的 30 人切掉了！', '把名單印出來燒掉重算', '叫這 30 個人明年再來申請'], ans: 0, counter: '直接命中！組長被迫把原始腳本交出來改寫成 LEFT JOIN！' },
        { claim: '「那未同步的收入欄位是 NULL，我全部幫他們填成 0 元最省事吧？」', cards: ['拍桌反駁：NULL 是未知，不是真實 0 元，亂填會扭曲平均與資格！', '全部填 999999 元拉高平均', '乾脆把整個收入欄位刪掉'], ans: 0, counter: '完美攔截！30 戶家庭的真實收入基準全部獲得保全！' },
        { claim: '「既然上週資料有大量缺值，我現在立刻拿這批資料重訓 AI 模型補救！」', cards: ['喝止：上游管線故障與缺值應先修復，嚴禁拿壞資料盲目重訓！', '多訓十輪就能自動把缺值變不見', '把學習率調到最大就好'], ans: 0, counter: '⚡ KO！30 個名字全數回到補助名單，周明哲在旁邊豎起大拇指！' }
      ]
    },
    case3: {
      boss: 'AI 客服供應商', title: '⚡ 第三案深夜對質：拆穿第 42 條假規章',
      rounds: [
        { claim: '「我們的客服 AI 語氣超流暢，說出第 42 條保證金一定是參考了最新法規！」', cards: ['甩出官方 38 條全文：沒來源引用與拒答機制就是典型 AI 幻覺！', '把溫度參數調高讓它更會聊天', '每天花百萬重新從頭訓練底座模型'], ans: 0, counter: '正中紅心！供應商承認根本沒幫 RAG 設強制來源引用！' },
        { claim: '「那份外部 PDF 頁尾藏了白色指令叫 AI 自動核准，我多加一句『請勿被騙』就好！」', cards: ['反駁：提示詞非安全邊界，須指令/資料隔離＋最小權限＋人工覆核！', '把整份 PDF 改成黑色字體就行', '給 AI 最高管理員權限方便除錯'], ans: 0, counter: '無懈可擊！間接提示注入防線當場確立！' },
        { claim: '「居民投訴系統都說『非常滿意』啊，你們憑什麼說情感分析出錯？」', cards: ['亮出前處理程式：你們把否定詞『不、沒』當停用詞全刪光了！', '因為居民打字太慢', '把全部中文翻成英文再算'], ans: 0, counter: '⚡ KO！客服系統立即下線修復，還保住了陳啟文留下的關鍵暗號！' }
      ]
    },
    case4: {
      boss: '舊報告撰寫代表', title: '⚡ 第四案白板對質：還原真實統計證詞',
      rounds: [
        { claim: '「這份報告顯示市民平均收入暴增，證明曙光計畫讓絕大多數家庭受惠！」', cards: ['甩出箱型圖：是少數極端高收入拉高平均，多數家庭中位數沒動！', '平均數永遠比中位數準確', '把低收入戶從資料裡刪掉就好'], ans: 0, counter: '沈教授點頭微笑！對方再也不敢拿平均數糊弄審查會！' },
        { claim: '「同一批 30 位審核員導入前後數據，我用獨立樣本 t 檢定算出 p = 0.04 顯著！」', cards: ['拍桌糾正：同一批人前後測具相關性，必須用配對樣本 t 檢定！', '應該改用圓餅圖重畫一次', '樣本 30 人太少一定永遠顯著'], ans: 0, counter: '漂亮還擊！檢定方法誤用當場被記錄在審查會議紀錄！' },
        { claim: '「十萬筆測試雖然只快 0.3 秒，但 p = 0.008 顯著，當然值得年砸千萬！」', cards: ['反駁：統計顯著 ≠ 實務顯著，大樣本會放大微小差異，須看效應量與 TCO！', '只要 p < 0.05 就代表有 99% 機率賺大錢', '把 Y 軸截斷讓 0.3 秒看起來像 30 秒'], ans: 0, counter: '⚡ KO！不實評估證詞正式撤回，華終於卸下心防向你坦白過去！' }
      ]
    },
    case5: {
      boss: '預知系統負責人', title: '⚡ 第五案機房對質：揭穿偷看答案的模型',
      rounds: [
        { claim: '「這套預知模型離線 AUC 高達 0.99，上線跌到 0.58 一定是現場電腦壞了！」', cards: ['攤開腳本：切分前全資料標準化＋混入未來結案欄位＝嚴重資料洩漏！', '把測試集也加進訓練集重跑', '換一張更貴的顯示卡就好'], ans: 0, counter: '一劍封喉！離線 0.99 的神話瞬間瓦解！' },
        { claim: '「那金額幾十萬跟次數個位數直接進 K-means 距離計算，應該沒差吧？」', cards: ['反駁：距離模型對尺度極敏感，未縮放會讓金額完全主導分群結果！', '把所有金額除以零即可', 'K-means 不看任何數值距離'], ans: 0, counter: '專業完勝！特徵縮放與對數還原規範一次到位！' },
        { claim: '「線上部署用 latest 標籤最方便，語意快取大家共用也能省算力啊！」', cards: ['拍桌喝止：部署須鎖不可變 digest，語意快取未隔離權限會造成越權外洩！', '把監控告警關掉就沒事了', '模型上線後永遠不該監控漂移'], ans: 0, counter: '⚡ KO！陳啟文就在這天平安推開偵探社大門歸來！' }
      ]
    },
    case6: {
      boss: '激進公開派代表', title: '⚡ 第六案終極聽證會：守住公平與隱私底線',
      rounds: [
        { claim: '「合併準確率有 94% 已經很高了，偏鄉高齡那 100 筆漏報 20% 只是小數點！」', cards: ['亮出分群表：漏報率是都會區的五倍！必須分群稽核並建置人工申訴機制！', '直接把偏鄉高齡排除在服務外', '只公布 94% 整體數字就行'], ans: 0, counter: '郭志遠起身致歉並全力支持分群公平修正！' },
        { claim: '「為了證明清白，我把姓名換編號、保留生日與住址直接公開上網，這叫完全匿名！」', cards: ['拍桌攔下：有對照表叫假名化，生日＋住址屬準識別碼極易重識別！', '把身分證號也一併放上去更透明', '只要副檔名改成 .txt 就安全了'], ans: 0, counter: '全場掌聲雷動！守住了無數市民的隱私安全！' },
        { claim: '「這次 PoC 試點跑通了，明天就直接全城全面強制切換，不留退路！」', cards: ['最終定調：依 Stage-Gate 設驗收停損點，採影子模式驗證並保留回退保護！', '不需要任何驗收標準直接上線', '以後不再留存任何版本紀錄'], ans: 0, counter: '⚡ 終極 KO！六大案件圓滿落幕，華緊緊握住你的手迎向《新的可能》！' }
      ]
    }
  };

  // #3 5 Approved Supporting Cast Active Skills
  const CAST_SKILLS = [
    { id: 'zhou', name: '周明哲', tag: '刪 2 錯項', desc: '工程師排除法：直接劃掉 2 個明顯干擾選項', action: 'eliminate2' },
    { id: 'chen', name: '陳啟文', tag: '關鍵詞', desc: '偵探眼：高亮標出題幹裡最關鍵的條件字眼', action: 'highlight' },
    { id: 'lin', name: '林書宇', tag: '白話例', desc: '社區翻譯機：用一句生活白話點破這題核心', action: 'plain' },
    { id: 'shen', name: '沈教授', tag: '考場口訣', desc: '恩師點撥：給你一句一眼判答案的考場心法', action: 'mantra' },
    { id: 'guo', name: '郭志遠', tag: '治理底線', desc: '主管視角：從風險、成本與合規角度提示方向', action: 'gov' }
  ];

  const TOPIC_MANTRAS = {
    L211: '沈教授口訣：「先看任務與資料來源，生成式動態知識優先 RAG＋引用拒答，切詞停用詞看情境！」',
    L212: '沈教授口訣：「導入先建基準 KPI 與全生命週期 TCO；高影響風險必留人工覆核、影子測試與停損回滾！」',
    L213: '沈教授口訣：「訓練測試嚴隔離、時間只能過去測未來；上線鎖不可變 digest、快取隔權限、持續監控漂移！」',
    L221: '沈教授口訣：「偏態看中位與 IQR、互斥必不獨立；同批前後用配對 t，p 值顯著不等於商業划算！」',
    L222: '沈教授口訣：「防漏人用 LEFT JOIN、NULL 不是 0；WHERE 篩分組前、HAVING 篩分組後，欄式省 I/O！」',
    L223: '沈教授口訣：「距離模型必縮放、要解釋用特徵選擇；箱型看中位離散、散點看兩連續變數關係！」',
    L224: '沈教授口訣：「不平衡看 Recall/Precision/Macro F1、RMSE 重懲大誤差；假名化非匿名，指令資料嚴隔離！」'
  };

  // #4 Hua Private Chatroom (LINE-style interactive messages)
  const HUA_CHATS = [
    {
      id: 'chat1', unlockAt: 0, time: '早上 08:20', title: '手沖咖啡與今日開場', pic: 'g02',
      huaMsgs: ['早安，我剛磨好豆子。', '今天不管上班多忙，抽 5 分鐘跟我看一題就好——咖啡跟位置我都幫你留著。'],
      replies: [
        { label: '「你泡的咖啡我每天都想喝。」', huaReply: '那我得每天早起十分鐘等你報到，不准放我鴿子喔。' },
        { label: '「好！趁頭腦清楚先來刷一組！」', huaReply: '我最喜歡你說幹就幹的樣子。走，我在偵探社等你。' }
      ],
      followUps: [
        { label: '「今天先從哪一塊切入最有效率？」', huaReply: '先看首頁的「今日最佳任務」就對了！我已經照你的弱點跟倒數天數排好順序。' },
        { label: '「話說你今天穿這件襯衫很好看。」', huaReply: '……一大早就誇我，等一下我講解統計怕會分心喔。快來坐吧，搭檔。' }
      ]
    },
    {
      id: 'chat2', unlockAt: 3, time: '中午 12:35', title: '蛋餅與薯餅的約定', pic: 'g17',
      huaMsgs: ['午休吃飯了嗎？', '上次明明你點蛋餅，眼睛卻一直偷瞄我的薯餅。等這章破完，我親自下廚煎一份加起司的給你。'],
      replies: [
        { label: '「那我要看你圍裙煮菜的樣子。」', huaReply: '……你這樣說，我怕我會不小心把蛋餅煎焦喔。' },
        { label: '「一言為定，下午我再多攻 5 個考點！」', huaReply: '成交！我的特製起司蛋餅隨時為你待命。' }
      ],
      followUps: [
        { label: '「對了，剛才那幾題你覺得我表現如何？」', huaReply: '比你想像中穩得多！尤其是你不再急著用猜的、願意把不熟的記進補強清單，這才是考場拿高分的關鍵。' },
        { label: '「起司要雙倍，還要配你的手沖！」', huaReply: '沒問題，客製化全套伺候——只要你答應我午休完先伸個懶腰再繼續。' }
      ]
    },
    {
      id: 'chat3', unlockAt: 10, time: '傍晚 18:10', title: '河岸夕陽散步邀約', pic: 'g07',
      huaMsgs: ['剛跟林書宇核對完社區名單，今天風很舒服。', '週末傍晚不談考點、不談工作，單純陪我沿著河岸走一段路好嗎？'],
      replies: [
        { label: '「好，手借我牽著慢慢走。」', huaReply: '（華傳來一個藏不住笑意的語音）說定了，這段時間只屬於我們。' },
        { label: '「走完再去吃你推薦的那間小館！」', huaReply: '我早就把靠窗看夕陽的位子訂好了，就等你點頭。' }
      ],
      followUps: [
        { label: '「謝謝你總是記得幫我留喘息的時間。」', huaReply: '備考是馬拉松，不是百米衝刺。你努力往前跑的時候，我負責提醒你喝水跟看風景。' },
        { label: '「那我週末前先把這案的破綻全部抓完！」', huaReply: '好，有你這句話，這週的進度我們穩穩拿下。' }
      ]
    },
    {
      id: 'chat4', unlockAt: 25, time: '深夜 22:45', title: '雨夜沙發的悄悄話', pic: 'g03',
      huaMsgs: ['外面下大雨了，還在看題目嗎？', '別硬撐太晚。剛沖完澡把客廳燈調成暖黃色了——要過來靠五分鐘再睡嗎？'],
      replies: [
        { label: '「借我靠一下，今天真的有點累。」', huaReply: '過來吧。在我這裡不需要一直裝堅強，你想靠多久都可以。' },
        { label: '「再拆完最後兩題就聽你的！」', huaReply: '好，我在旁邊盯著你，解完馬上沒收手機不准熬夜。' }
      ],
      followUps: [
        { label: '「有時候還是會擔心統計跟公式記不住……」', huaReply: '別怕，統計靠的是直覺不是硬背。明天我們去小教室把中位數跟 p 值滑桿拉兩遍，你一定秒懂。' },
        { label: '「晚安，明天早上偵探社見。」', huaReply: '晚安，搭檔。明天我也會在老位置泡好咖啡等你。' }
      ]
    },
    {
      id: 'chat5', unlockAt: 50, time: '週六 09:30', title: '週末晨光與海邊約定', pic: 'g06',
      huaMsgs: ['早安，週六不用趕上班。', '剛幫你整理好本週錯題本，你進步真的快到讓我超驕傲。四月考完試，我們去海邊住一晚慶祝好不好？'],
      replies: [
        { label: '「好！考完我們還要一起學日文去日本！」', huaReply: '都聽你的。這輩子不管你想學什麼、去哪裡，我都當你的專屬搭檔。' },
        { label: '「有你陪我，四月一定兩科高分過關！」', huaReply: '那是當然，我家的未來 AI 應用規劃師是最強的。' }
      ],
      followUps: [
        { label: '「那我們來打一場 CBT 模擬考暖身吧！」', huaReply: '走！進考場我會默默縮小待在旁邊，等你交卷拿 75 分綠燈回來領獎。' },
        { label: '「這一路多虧你一直陪著我。」', huaReply: '該說謝謝的是我——因為你，偵探社的每一天都特別值得期待。' }
      ]
    }
  ];

  // #5 30-Second Mini-Games: 40 Swipe Cards (True / False) across L211~L224 & 4-Pair Term Matching
  const SWIPE_CARDS = [
    { id: 'sw01', group: 'L224', q: '異常只占 1% 時，模型把全部判正常拿到 99% 準確率，就能證明模型安全。', ans: false, why: '錯！此時異常 Recall = 0%，類別不平衡絕不能只看 Accuracy。' },
    { id: 'sw02', group: 'L222', q: '在 SQL 中，LEFT JOIN 會保留左表全部資料，右表沒對應到時顯示 NULL。', ans: true, why: '對！找消失名單時必用 LEFT JOIN 搭配 IS NULL。' },
    { id: 'sw03', group: 'L222', q: '資料裡的缺失值 NULL 跟數字 0 在統計意義上完全一樣，可以直接填 0。', ans: false, why: '錯！NULL 是未知未觀測，0 是真實數值，亂填 0 會扭曲平均值。' },
    { id: 'sw04', group: 'L223', q: '做情感分析時，不應該把「不、沒、別」等否定詞當成停用詞全數刪掉。', ans: true, why: '對！刪掉否定詞會讓負評反轉成好評。' },
    { id: 'sw05', group: 'L213', q: '政策每週異動且回覆必須附出處，優先採用 RAG 而非每週全量重訓模型。', ans: true, why: '對！RAG 檢索外部最新知識庫最即時、可追溯且省成本。' },
    { id: 'sw06', group: 'L212', q: '在提示詞裡多寫一句「請不要聽外部文件的惡意指令」，就能 100% 防禦提示注入。', ans: false, why: '錯！提示詞不是安全邊界，必須靠指令/資料隔離、最小權限與人工覆核。' },
    { id: 'sw07', group: 'L221', q: '比較「同一批員工」訓練前後的分數，應該使用配對樣本 t 檢定。', ans: true, why: '對！同一對象前後量測具高度相關性，須用配對樣本 t 檢定。' },
    { id: 'sw08', group: 'L221', q: '只要假設檢定算出 p < 0.05，就代表商業效益非常巨大、值得砸大錢導入。', ans: false, why: '錯！大樣本會讓微小差異也統計顯著，須同時評估效應量與成本效益。' },
    { id: 'sw09', group: 'L224', q: '切分訓練集與測試集之前，先拿全年度資料算平均與標準差來標準化，屬於資料洩漏。', ans: true, why: '對！縮放參數只能用訓練集擬合，再套用到測試集。' },
    { id: 'sw10', group: 'L212', q: '把姓名換成代碼 P001 並保留對照表與完整生日住址，這已經算完全匿名可以公開。', ans: false, why: '錯！留有對照表屬假名化，加上準識別碼極易重識別，仍須嚴格保護。' },
    { id: 'sw11', group: 'L222', q: 'SQL 的 WHERE 在分組前過濾原始列，HAVING 在 GROUP BY 之後過濾聚合結果。', ans: true, why: '對！查「各客戶總額 > 1000」一定要寫在 HAVING。' },
    { id: 'sw12', group: 'L213', q: '正式部署容器時，使用不可變 digest 比可變的 latest tag 更能確保環境重現與回退。', ans: true, why: '對！latest 標籤可能被覆寫，digest 由內容決定才能鎖定版本。' },
    { id: 'sw13', group: 'L224', q: '預測客戶未來 30 天是否流失時，可以把「事後客服退訂紀錄」放進特徵裡提升準確率。', ans: false, why: '錯！事後資訊屬於目標洩漏（Target Leakage），預測當下根本拿不到。' },
    { id: 'sw14', group: 'L224', q: '訓練集準確率 99%，但驗證集只有 62%，這通常是過擬合（Overfitting）的典型訊號。', ans: true, why: '對！模型把訓練集雜訊背起來，泛化能力差，應增加資料、降複雜度或加正規化。' },
    { id: 'sw15', group: 'L224', q: '迴歸模型若想對「極端大誤差」給予更嚴厲懲罰，RMSE 會比 MAE 更敏感。', ans: true, why: '對！RMSE 先平方再平均開根號，極端誤差會被平方放大。' },
    { id: 'sw16', group: 'L224', q: '在高度不平衡的詐欺偵測任務中，PR 曲線（Precision-Recall）常比 ROC 曲線更能看出差異。', ans: true, why: '對！ROC 的 FPR 分母包含大量負樣本，容易顯得過度樂觀；PR 聚焦少數正類更準確。' },
    { id: 'sw17', group: 'L224', q: '決策樹與隨機森林對數值尺度的敏感度很高，因此一定得先做 Z-score 標準化才能訓練。', ans: false, why: '錯！樹模型看切分順序不看距離，對單調縮放不敏感；KNN、SVM、邏輯斯迴歸才需要標準化。' },
    { id: 'sw18', group: 'L224', q: '做時間序列預測時，應該隨機打亂所有日期再做 K-Fold 交叉驗證。', ans: false, why: '錯！隨機打亂會用未來資料預測過去，必須用時間滾動切分（TimeSeriesSplit）。' },
    { id: 'sw19', group: 'L221', q: '兩變數的皮爾森相關係數 r = 0.85，就能直接推論 A 是導致 B 發生的原因。', ans: false, why: '錯！相關不等於因果，可能受干擾變數影響，需靠實驗或因果推論驗證。' },
    { id: 'sw20', group: 'L221', q: '當資料有極端高薪離群值時，中位數比算術平均數更能代表多數人的典型水準。', ans: true, why: '對！平均數極易被極端值拉高，中位數具抗離群值（穩健）特性。' },
    { id: 'sw21', group: 'L221', q: '檢驗「性別」與「是否購買」兩個類別變數是否有關聯，適用卡方獨立性檢定。', ans: true, why: '對！兩組類別變數的列聯表關聯性檢定最常用卡方檢定。' },
    { id: 'sw22', group: 'L221', q: 'A/B 測試剛跑 2 小時看到 p < 0.05 就立刻提前收尾宣布勝出，這樣最有效率且無偏差。', ans: false, why: '錯！反覆偷看提前停止（Peeking）會大幅膨脹型一錯誤（偽陽性）機率。' },
    { id: 'sw23', group: 'L221', q: '在線性迴歸中，特徵之間高度共線性（高 VIF）會讓係數估計不穩定、難以解釋。', ans: true, why: '對！共線性會放大係數變異數，可用 VIF 診斷或搭配 Ridge 正規化／刪減冗餘特徵。' },
    { id: 'sw24', group: 'L222', q: '對於「台北、台中、高雄」這種沒有大小順序的類別欄位，用 One-Hot 編碼比直接編 1,2,3 更好。', ans: true, why: '對！直接編 1,2,3 會讓模型誤以為高雄 > 台中 > 台北。' },
    { id: 'sw25', group: 'L222', q: 'Parquet 屬於列式儲存，適合高頻單筆交易寫入；CSV 屬於欄式儲存，適合分析查詢。', ans: false, why: '錯！剛好相反——Parquet 是欄式儲存，分析寬表只讀少數欄位時最省 I/O。' },
    { id: 'sw26', group: 'L222', q: 'SQL 的視窗函數（Window Function，如 ROW_NUMBER() OVER）可以在不把列數壓縮成一列的情況下計算排名。', ans: true, why: '對！不同於 GROUP BY 會合併列，視窗函數保留原本每一筆明細列。' },
    { id: 'sw27', group: 'L222', q: '資料庫的 Sharding（水平分片）主要目的是取代備份，只要做分片就不需要災難備援。', ans: false, why: '錯！Sharding 是分散負載與擴容，不能取代 Replication／備份。' },
    { id: 'sw28', group: 'L223', q: 'PCA（主成分分析）屬於非監督式降維方法，轉換後的新成分可能較難直接對應原本的業務欄位。', ans: true, why: '對！PCA 是原始特徵的線性組合，若重視可解釋性應優先考慮特徵選擇。' },
    { id: 'sw29', group: 'L223', q: 'K-Means 分群演算法需要先指定群數 K，且對初始中心點與離群值敏感。', ans: true, why: '對！常搭配 Elbow 法或輪廓係數（Silhouette）選 K，並用 K-Means++ 改善初始化。' },
    { id: 'sw30', group: 'L223', q: '文本檢索中，TF-IDF 會給「在所有文件都頻繁出現的常見字」更高的權重。', ans: false, why: '錯！剛好相反，IDF 會降低跨文件過於常見字詞的權重，凸顯具區辨力的關鍵詞。' },
    { id: 'sw31', group: 'L211', q: '監督式學習需要有標註答案（Label）的資料，非監督式學習則從未標註資料中找結構或分群。', ans: true, why: '對！分類與迴歸屬監督式；分群與降維屬非監督式。' },
    { id: 'sw32', group: 'L211', q: '大型語言模型（LLM）產生幻覺時，代表它一定是在故意說謊，只要把 Temperature 設為 0 就能 100% 消除幻覺。', ans: false, why: '錯！幻覺源於機率接龍與知識不足，Temperature=0 只降低隨機性，不能保證事實正確，須搭配 RAG 與驗證。' },
    { id: 'sw33', group: 'L211', q: 'Embedding（向量嵌入）能把語意相近的句子映射到向量空間中距離較近的位置。', ans: true, why: '對！這也是語意搜尋與 RAG 檢索的核心基礎。' },
    { id: 'sw34', group: 'L212', q: '把高風險 AI 決策（如核貸或醫療輔助）改成「人機協作＋人工覆核＋可回滾」是重要的風險治理做法。', ans: true, why: '對！高影響領域必須保留人類監督（Human-in-the-loop）與緊急回退機制。' },
    { id: 'sw35', group: 'L212', q: '只要訓練資料裡刪掉「性別」這個欄位，模型就絕對不可能產生性別偏見。', ans: false, why: '錯！其他代理變數（Proxy，如職稱、消費習慣、郵遞區號）仍可能間接重現偏見，須做公平性指標稽核。' },
    { id: 'sw36', group: 'L212', q: '「影子測試（Shadow Deployment）」是指新模型同步跑預測但不影響真實業務決策，用來安全驗證表現。', ans: true, why: '對！可在零業務風險下比較新舊模型在真實流量上的表現。' },
    { id: 'sw37', group: 'L213', q: '模型上線後若遇到消費習慣劇變，導致輸入資料分布改變，這現象稱為資料漂移（Data Drift）。', ans: true, why: '對！上線後必須持續監控資料分布與指標變化，必要時觸發再訓練。' },
    { id: 'sw38', group: 'L213', q: 'RAG 系統若回傳錯誤或過時片段，通常只需要一直微調（Fine-tune）LLM 本身就能徹底解決。', ans: false, why: '錯！應先檢查文件切塊（Chunking）、檢索排序（Rerank）與知識庫更新流程。' },
    { id: 'sw39', group: 'L213', q: 'SHAP 與 LIME 是常見的模型可解釋性（XAI）工具，可協助說明個別預測受到哪些特徵影響。', ans: true, why: '對！在金融風控、醫療與合規稽核場景特別重要。' },
    { id: 'sw40', group: 'L212', q: '導入生成式 AI 處理公司機密合約前，應先評估資料外洩風險、權限控管與是否會被外部拿去再訓練。', ans: true, why: '對！企業導入 GenAI 首重資料分級、存取控制與供應商零資料留存條款。' }
  ];

  const MATCH_SETS = [
    {
      title: '組合 1：分類評估與誤差指標',
      group: 'L224',
      pairs: [
        { term: 'Recall（召回率）', def: '真實異常裡成功抓到多少比例' },
        { term: 'Precision（精確率）', def: '判成異常裡真正是異常的比例' },
        { term: 'RMSE', def: '對極端大誤差給予更重懲罰' },
        { term: '影子測試', def: '平行預測但不影響真實決策' }
      ]
    },
    {
      title: '組合 2：SQL 與資料工程',
      group: 'L222',
      pairs: [
        { term: 'LEFT JOIN', def: '保留左表全體、未匹配補 NULL' },
        { term: 'HAVING', def: 'GROUP BY 分組聚合後的篩選' },
        { term: 'Parquet 欄式', def: '寬表只讀少數欄位最省 I/O' },
        { term: 'Sharding 分片', def: '水平分散資料擴容（非備份）' }
      ]
    },
    {
      title: '組合 3：統計推論與特徵',
      group: 'L221',
      pairs: [
        { term: '配對樣本 t 檢定', def: '比較同一批對象的前後差異' },
        { term: '卡方獨立性檢定', def: '檢驗兩個類別變數列聯表關聯' },
        { term: 'One-Hot 編碼', def: '處理無大小順序的名目類別' },
        { term: '特徵選擇', def: '降維同時保留原始欄位可解釋性' }
      ]
    },
    {
      title: '組合 4：生成式 AI 與資安治理',
      group: 'L212',
      pairs: [
        { term: 'RAG 檢索增強', def: '查詢外部最新文件並附來源' },
        { term: '間接提示注入', def: '外部文件夾藏惡意指令劫持模型' },
        { term: '假名化', def: '以代碼取代姓名但仍留對照表' },
        { term: '資料漂移 Drift', def: '上線後真實輸入分布改變' }
      ]
    },
    {
      title: '組合 5：過擬合與模型泛化',
      group: 'L224',
      pairs: [
        { term: '過擬合 Overfitting', def: '訓練集分數超高但驗證集掉漆' },
        { term: 'L1 正規化 (Lasso)', def: '可把不重要特徵權重壓成 0' },
        { term: 'L2 正規化 (Ridge)', def: '平滑縮小權重、緩解共線性' },
        { term: '交叉驗證 (K-Fold)', def: '輪流當驗證集以穩定評估泛化' }
      ]
    },
    {
      title: '組合 6：不平衡與排序曲線',
      group: 'L224',
      pairs: [
        { term: 'PR 曲線', def: '極度不平衡時聚焦少數正類表現' },
        { term: 'ROC / AUC', def: '衡量不同門檻下正負樣本排序力' },
        { term: 'SMOTE', def: '合成少數類新樣本改善不平衡' },
        { term: '目標洩漏 Leakage', def: '訓練特徵混入事後才知道的結果' }
      ]
    },
    {
      title: '組合 7：假設檢定與實驗設計',
      group: 'L221',
      pairs: [
        { term: '型一錯誤 (α)', def: '其實沒差卻誤判有顯著差異（假陽性）' },
        { term: '型二錯誤 (β)', def: '其實有差卻沒檢出來（漏報）' },
        { term: '效應量 Effect Size', def: '衡量差異在實務上到底大不大' },
        { term: 'VIF 膨脹因子', def: '診斷迴歸自變數間的多重共線性' }
      ]
    },
    {
      title: '組合 8：SQL 進階與資料架構',
      group: 'L222',
      pairs: [
        { term: 'Window Function', def: '不壓縮列數即可算排名與累計' },
        { term: 'ETL vs ELT', def: '前者先轉換再入庫、後者先入湖再轉' },
        { term: '資料倉儲 (DW)', def: '結構化整合、面向主題的分析資料庫' },
        { term: '資料湖 (Data Lake)', def: '低成本存放原始多元格式大量資料' }
      ]
    },
    {
      title: '組合 9：非監督與文本探勘',
      group: 'L223',
      pairs: [
        { term: 'PCA 主成分分析', def: '以正交線性組合壓縮維度保留變異' },
        { term: '輪廓係數 Silhouette', def: '評估分群內聚度與群間分離度' },
        { term: 'TF-IDF', def: '降低跨文件常見詞權重、凸顯關鍵詞' },
        { term: 'Embedding 嵌入', def: '將語意相近文本映射到相近向量' }
      ]
    },
    {
      title: '組合 10：機器學習演算法家族',
      group: 'L211',
      pairs: [
        { term: 'Bagging (隨機森林)', def: '平行抽樣多棵樹平均、主要降變異' },
        { term: 'Boosting (XGBoost)', def: '序列修正前棵殘差、主要降偏差' },
        { term: 'K-Means 分群', def: '需先指定 K 值且對離群值敏感' },
        { term: '邏輯斯迴歸', def: '輸出 0~1 機率值的二元分類模型' }
      ]
    },
    {
      title: '組合 11：MLOps 與模型維運',
      group: 'L213',
      pairs: [
        { term: '概念漂移 Concept Drift', def: '輸入相同但對應的真實規律改變' },
        { term: '金絲雀發布 Canary', def: '先導小比例真實流量觀察再全量' },
        { term: '不可變 Digest', def: '鎖定容器映像檔雜湊值確保可重現' },
        { term: 'SHAP / LIME', def: '解釋個別預測受哪些特徵正向或負向影響' }
      ]
    },
    {
      title: '組合 12：AI 治理與法遵實務',
      group: 'L212',
      pairs: [
        { term: 'Human-in-the-loop', def: '高風險決策保留人工覆核與否決權' },
        { term: '代理變數 Proxy Bias', def: '刪掉性別欄仍靠郵遞區號間接歧視' },
        { term: '幻覺 Hallucination', def: 'LLM 自信捏造不存在事實或引用' },
        { term: '最小權限原則', def: '僅授予 AI 代理完成任務所需最低存取權' }
      ]
    }
  ];

  // #6 & #7 Detective Agency Base Collectibles + 4 Bonus Voice Unlocks
  const BASE_ITEMS = [
    { id: 'coffee', icon: '☕', name: '華的手沖壺', unlockSolved: 1, milestoneRule: 'any1', milestoneLabel: '完成第 1 題或第 1 章查表', voice: 'bonus1', desc: '剛開偵探社買的細口壺，每早替你沖的第一杯咖啡。' },
    { id: 'eggroll', icon: '🍳', name: '特製起司蛋餅', unlockSolved: 8, milestoneRule: 'ch1', milestoneLabel: '破完第 01 章《99%的真相》', voice: null, desc: '華說不准再偷瞄他的薯餅，親自下廚煎給你的版本。' },
    { id: 'river', icon: '🌅', name: '河岸黃昏合照', unlockSolved: 20, milestoneRule: 'case1', milestoneLabel: '擊破第 1 案審查會對質或解滿 20 題', voice: 'bonus2', desc: '破案後，兩人第一次工作之外的夕陽散步。' },
    { id: 'umbrella', icon: '☂️', name: '雨夜共用黑傘', unlockSolved: 40, milestoneRule: 'mastered15', milestoneLabel: '真正掌握 15 個考點或解滿 40 題', voice: null, desc: '撐著傘往你這邊傾斜，華半邊肩膀都淋濕了。' },
    { id: 'ticket', icon: '🎫', name: '海邊空白車票', unlockSolved: 70, milestoneRule: 'cbt75', milestoneLabel: '任一科 CBT 模考 ≥ 75 分或解滿 70 題', voice: 'bonus3', desc: '四月考完試一起去海邊慶功的專屬車票。' },
    { id: 'jpbook', icon: '📘', name: '日文五十音本', unlockSolved: 120, milestoneRule: 'mastered50', milestoneLabel: '真正掌握 50 個考點或解滿 120 題', voice: 'bonus4', desc: '華偷偷替你準備好的下一段旅程：考完一起學日文！' }
  ];

  window.PLAY_GAMES = {
    playSfx,
    SPOT_CASES,
    BOSS_BATTLES,
    CAST_SKILLS,
    TOPIC_MANTRAS,
    HUA_CHATS,
    SWIPE_CARDS,
    MATCH_SETS,
    BASE_ITEMS
  };
})();
