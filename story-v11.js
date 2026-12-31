'use strict';
(function () {
  const STORAGE_KEY = 'hua_detective_v20_save';
  const ASSET_BASE = window.PLAY_ASSET_BASE || '/';
  const IS_STANDALONE = !!window.PLAY_STANDALONE;
  const BANK = window.STUDY_BANK || { districts: [], topics: [], items: [], totalPoints: 202 };

  const OUTFITS = {
    formal: {
      label: '襯衫（劇情一致）',
      arrival: ASSET_BASE + 'arrival.webp',
      case: ASSET_BASE + 'case.webp',
      lesson: ASSET_BASE + 'lesson.webp',
      private: ASSET_BASE + 'private.webp'
    },
    bare: {
      label: '裸上半身（已核准素材）',
      arrival: ASSET_BASE + 'scene-media/hua-bare-portrait.webp',
      case: ASSET_BASE + 'scene-media/hua-case-bare.webp',
      lesson: ASSET_BASE + 'scene-media/hua-bare-square.webp',
      private: ASSET_BASE + 'scene-media/hua-bare-portrait.webp'
    }
  };

  const VIDEOS = {
    arrival: ASSET_BASE + 'video/arrival.mp4',
    case: ASSET_BASE + 'video/case.mp4',
    lesson: ASSET_BASE + 'video/lesson.mp4',
    private: ASSET_BASE + 'video/private.mp4'
  };

  const PHOTO_POS = {
    formal: {
      arrival: '48% 18%',
      case: '45% 20%',
      lesson: '31% 16%',
      private: '50% 18%'
    },
    bare: {
      arrival: '50% 16%',
      case: '52% 16%',
      lesson: '50% 18%',
      private: '50% 16%'
    }
  };

  // Every 5 questions solved unlocks a high-impact Hua story milestone (derived from V1.1 & Story Bible V0.18).
  const MILESTONES = [
    {
      at: 5,
      title: '小會議室裡的兩杯茶',
      photo: 'arrival',
      text: '「剛剛整間辦公室都在等下班，只有你停下來問那份 99% 報告到底安不安全。」華把另一杯茶推到你手邊，「連破 5 題了——果然找你當搭檔是對的。」',
      choices: [
        { label: '「跟你一起查案比單看課本有趣多了。」', reply: '華笑意更深：「那我就多留一個專屬座位給你。走，繼續下一組？」' },
        { label: '「我還想多練幾題，趁現在手感剛好。」', reply: '華點點頭：「這股衝勁我很喜歡。我陪你。」' }
      ]
    },
    {
      at: 10,
      title: '社區服務站林小姐的來電',
      photo: 'case',
      text: '林小姐來電說，有位居民申請轉職課程補助卻因系統漏報異常交易而受影響。華掛斷電話後看著你：「你看，模型漏掉一筆，對報告只是 1%，對那個人卻是下一步人生的機會。你現在練的每一題，都在幫我們守住這種人。」',
      choices: [
        { label: '「我會把這些指標徹底搞懂，不再被漂亮數字騙。」', reply: '華輕輕碰了下你的肩：「有你在，這些數字就騙不了人。」' },
        { label: '「先記下人工覆核待辦，繼續追查下一批證據。」', reply: '華把便條貼上證據牆：「好，專業搭檔。」' }
      ]
    },
    {
      at: 15,
      title: '樓下早餐店的蛋餅與薯餅',
      photo: 'private',
      text: '連破 15 題！華伸了個懶腰笑道：「樓下那間早餐店中午還賣蛋餅。老闆每次都說我忘記帶另一個人來——而且上次明明你點蛋餅，卻一直盯著我的薯餅看。下次不准光看我的。」',
      choices: [
        { label: '「好啊，下次換我請你吃。」', reply: '華挑眉：「說好的，我可記進偵探社備忘錄了。」' },
        { label: '「等我再攻下幾個考點就去吃！」', reply: '華笑出聲：「好，我等你，蛋餅不會跑掉。」' }
      ]
    },
    {
      at: 20,
      title: '下午 17:40：市府暫緩上線',
      photo: 'private',
      text: '承辦單位傳來回覆：曙光金融模組已暫緩全面啟用，並保障了那位居民的課程申請時限。華把手機轉向你：「記得你說想知道自己還能做到什麼嗎？今天就是最好的答案。」',
      choices: [
        { label: '「原來我真的能用這些知識幫上忙。」', reply: '華望著你，語氣溫柔而篤定：「你一直都可以。我們才剛開始。」' },
        { label: '「趁熱打鐵，繼續往第二案推進！」', reply: '華拿起下一份卷宗：「走，下一張證據已經準備好了。」' }
      ]
    },
    {
      at: 25,
      title: '灰線檔案：消失的 30 個人',
      photo: 'case',
      text: '匿名信箱送來一份舊報表摘要：原始受理名單 1,030 人，系統輸出卻只有 1,000 人——右下角畫著一條灰色細線。華神情變得認真：「以前有人習慣用這個記號提醒我，事情還沒查完。接下來的 SQL、資料清理和統計，我們一起查到底。」',
      choices: [
        { label: '「不管灰線背後是什麼，我陪你一起查。」', reply: '華停頓了一秒，眼底泛起暖意：「謝謝你，搭檔。」' },
        { label: '「先從資料表連接與缺失值開始拆解！」', reply: '華笑著打開白板：「完全抓住重點了。」' }
      ]
    },
    {
      at: 35,
      title: '屋頂的晚風',
      photo: 'private',
      text: '你已經連續攻克 35 題了。華帶你到偵探社屋頂吹風，看著 2035 數據之城的夜景：「有些事我平常不太說，但和你一起工作、一起學這些東西，我覺得很自在。」',
      choices: [
        { label: '「我也是。有你陪著讀書，完全不想滑手機了。」', reply: '華忍不住笑出來：「能贏過短影音，那我算很成功吧？」' },
        { label: '「考完四月那場試，再一起好好慶祝。」', reply: '華認真點頭：「一言為定。到時候不談考點，只談你。」' }
      ]
    }
  ];

  // Fast-paced Case 1 (No fake choices! Step 1: 1-screen briefing -> Step 2: real evidence immediately)
  const CASE1_STEPS = [
    {
      id: 'brief',
      eyebrow: '序章速覽 · 第 1 步（看懂全貌）',
      title: '一份「99% 正確」的危險報告',
      photo: 'arrival',
      huaLine: '「整間辦公室都在等下班，只有你停下來問那份 99% 到底安不安全。走，我們直接看原始資料。」',
      body: `
        <div class="card">
          <p><b>2035 年，數據之城。</b>你在企業負責 AI 專案整合，星期五傍晚收到一份「曙光計畫金融審核模組」報告——封面寫著<b>「準確率 99%，建議明天全面上線」</b>，備註卻藏著一句「試行期間仍有異常交易未被攔截」。</p>
          <p>你提出追查後，遇見受市府委託的獨立調查員<b>華</b>。你們調閱了原始 1,000 筆測試資料，華邀請你成為偵探社搭檔，一起用 <b>iPAS L22（分類評估）＋ L21（風險治理）</b>拆穿這份報告。</p>
        </div>
        <div class="evidence-box"><b>本案 3 大實戰目標（約 5 分鐘）</b>1. 拆穿 99% 準確率陷阱（Accuracy vs Recall）<br>2. 用 2×2 混淆矩陣揪出缺失的誤報數（FP / Precision）<br>3. 提出安全上線方案（暫緩 / 影子測試 / 人工覆核與回滾）</div>
      `,
      nextLabel: '第 2 步：直接打開第一份原始證據 →'
    },
    {
      id: 'ev1',
      eyebrow: '第一案 · 證據 1 / 3（L22402 分類模型評估）',
      title: '99% 的真相：原模型原始測試表',
      photo: 'lesson',
      huaLine: '「異常只占 1%，就算把全部交易都閉著眼睛判正常，準確率也有 99%。你看這張表。」',
      table: `
        <table class="data-table">
          <thead><tr><th>真實狀況</th><th class="num">筆數</th><th class="num">模型判正常</th><th class="num">模型判異常</th></tr></thead>
          <tbody>
            <tr><td>正常交易</td><td class="num">990</td><td class="num">990</td><td class="num">0</td></tr>
            <tr><td><b>異常交易</b></td><td class="num"><b>10</b></td><td class="num"><b>10（全漏！）</b></td><td class="num"><b>0</b></td></tr>
          </tbody>
        </table>
      `,
      ask: '根據這張 1,000 筆原始測試表，下列哪個結論才站得住腳？',
      options: [
        '準確率高達 99%，足以證明模型能安全攔截異常交易',
        '整體準確率 99%，但 10 筆異常召回率 0%，完全不能證明安全',
        '樣本只有 10 筆異常，因此準確率一定是 0%'
      ],
      correct: 1,
      why: 'Accuracy = 990÷1,000 = 99%，但異常 Recall = 0÷10 = 0%。類別極度不平衡時，只看整體準確率是考場最大陷阱！',
      evidenceNote: '證據一已入檔：原模型準確率 99%、異常召回率 0%，無法證明安全。',
      nextLabel: '打開第二份證據：替代模型摘要 →'
    },
    {
      id: 'ev2',
      eyebrow: '第一案 · 證據 2 / 3（L22402 混淆矩陣與精確率）',
      title: '抓到 2 筆，夠嗎？少了關鍵一格',
      photo: 'lesson',
      huaLine: '「社區林小姐剛打來說，有居民的轉職補助被異常交易消耗了。我們得看清楚替代模型到底改善多少、還缺什麼數字。」',
      table: `
        <table class="data-table">
          <thead><tr><th>項目</th><th class="num">筆數</th></tr></thead>
          <tbody>
            <tr><td>真正異常 10 筆 → 模型抓到（TP） / 漏報（FN）</td><td class="num"><b>2 / 8</b></td></tr>
            <tr><td>真正正常 990 筆 → 誤報成異常（FP）</td><td class="num"><b>未提供</b></td></tr>
          </tbody>
        </table>
      `,
      ask: '根據工程師給的替代模型摘要，你能向審查會議回報什麼？',
      options: [
        '召回率 20%（2÷10），但因缺少正常交易誤報數（FP），無法計算精確率與總準確率',
        '替代模型抓到 2 筆，所以新模型總準確率一定是 99.2%',
        '漏掉 8 筆異常，代表召回率是 80%'
      ],
      correct: 0,
      why: 'Recall = TP÷(TP+FN) = 2÷10 = 20%。精確率 Precision = TP÷(TP+FP)，沒給 FP 就絕對不能算精確率或總準確率！',
      evidenceNote: '證據二已入檔：替代模型召回率 20%，缺 FP/TN 無法算精確率，須補交完整混淆矩陣。',
      nextLabel: '進入最終決策：市府上線方案 →'
    },
    {
      id: 'ev3',
      eyebrow: '第一案 · 證據 3 / 3（L21203 AI 風險治理）',
      title: '下午要交的審查建議',
      photo: 'case',
      huaLine: '「市府原方案想今晚直接全面放行，還沒有停用、回滾跟申訴機制。這次由你拍板怎麼建議。」',
      table: `
        <div class="evidence-box"><b>原上線方案風險點</b>• 今晚全面啟用 AI 自動審核，低風險直接放行<br>• 缺少異常停用、回滾與居民申訴覆核機制</div>
      `,
      ask: '你和華應該提交哪一種具體的審查建議？',
      options: [
        '先全面啟用，等上線後有問題再慢慢修正',
        '暫緩全面自動決策，改以現行人工審查或限範圍「影子測試」，並補齊監測、回滾與申訴機制',
        '只要整體準確率維持 99%，就不需要人工覆核'
      ],
      correct: 1,
      why: '高影響 AI 系統在驗證未完整前，應採暫緩或「影子測試（平行預測但不影響真實決策）」，並具備人工覆核、監控與回滾條件。',
      evidenceNote: '證據三已入檔：市府於 17:40 正式暫緩全面上線，居民課程申請時限獲得保障！同時匿名信送來第二案線索：1,030 vs 1,000 差 30 人（消失的名單）。',
      nextLabel: '第一案結案！立刻和華無縫連刷 L21＋L22 考點 →'
    }
  ];

  const RIGHT_LINES = [
    '「漂亮！這張證據你一眼就抓到重點了。」',
    '「完全正確。看來出題的人想騙你，沒那麼容易。」',
    '「好球！這個觀念你已經吃透了，下一張交給你。」',
    '「反應很快嘛，搭檔。繼續保持這個節奏。」',
    '「沒錯，就是這個關鍵。你越來越有偵探的直覺了。」',
    '「答對！這題考場很常出，你現在已經穩拿分數了。」'
  ];

  const STREAK_LINES = {
    3: '「連對 3 題了！看來我當初找你當搭檔眼光沒錯。」',
    5: '「連對 5 題！等下樓下蛋餅我請客，不准光盯著我的薯餅。」',
    8: '「連對 8 題……你認真起來的樣子真的很迷人。繼續衝！」',
    10: '「連對 10 題！這狀態去考四月那場試，完全沒在怕的。」'
  };

  const WRONG_LINES = [
    '「沒事，這題出題老師最愛在這裡設陷阱。看懂下面這句，過幾題我換一張類似的讓你扳回一城。」',
    '「別急，錯在練習裡是最划算的——考場上就不會再踩雷。我陪你把這行拆清楚。」',
    '「差一點點！這類題目關鍵都在下面那句解析，先記起來，等等我們再戰一次。」'
  ];

  function freshState() {
    return {
      tab: 'home', // 'home' | 'sprint' | 'case1'
      outfit: 'formal',
      focusRead: false,
      districtFilter: 'ALL', // 'ALL' | 'L21' | 'L22' | 'L211'...
      // Learning progress (honest, per baseId & item)
      masteredPoints: {}, // baseId -> true (answered a question for this point correctly)
      answeredItems: {}, // itemId -> { correct, at }
      wrongQueue: [], // array of baseIds to revisit with a fresh variant
      totalSolved: 0,
      streak: 0,
      bestStreak: 0,
      // Story & Hua milestones
      unlockedMilestones: {}, // milestone.at -> { choiceIdx }
      pendingMilestone: null, // milestone.at waiting to be shown
      case1Step: 0,
      case1Done: false,
      case1Answered: {}, // stepId -> choiceIdx
      motion: true
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return freshState();
      return Object.assign(freshState(), JSON.parse(raw));
    } catch {
      return freshState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  }

  let state = loadState();
  let currentQ = null; // { item, order, picked, correct, huaMsg }
  let sprintCountInSession = 0;

  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function getPhoto(scene) {
    const set = OUTFITS[state.outfit] || OUTFITS.formal;
    return set[scene] || set.arrival;
  }

  function getPhotoPos(scene) {
    const set = PHOTO_POS[state.outfit] || PHOTO_POS.formal;
    return set[scene] || set.arrival || '50% 20%';
  }

  function greetingByHour() {
    const h = new Date().getHours();
    if (h < 11) return '早安。趁早上頭腦最清楚，我們先攻克幾個考點？';
    if (h < 14) return '午休時間辛苦了。花 5 分鐘跟我看幾張證據，剛剛好。';
    if (h < 19) return '下午好。案子跟考點我都替你排好了，隨時可以開工。';
    return '下班辛苦了。不用勉強，照你的節奏，想連刷幾題我都陪你。';
  }

  function districtStats(code) {
    const topics = BANK.topics.filter((t) => t.group === code);
    const ptIds = topics.flatMap((t) => t.pointIds);
    const done = ptIds.filter((id) => state.masteredPoints[id]).length;
    return { total: ptIds.length, done, topicCount: topics.length };
  }

  function totalMastered() {
    return Object.keys(state.masteredPoints).length;
  }

  function pickNextQuestion(excludeItemId) {
    const f = state.districtFilter;
    const pool = BANK.items.filter((q) => {
      if (f === 'ALL') return true;
      if (f === 'L21' || f === 'L22') return q.group.startsWith(f);
      return q.group === f || q.topic === f;
    });
    const list = pool.length ? pool : BANK.items;

    // 1. Prioritize wrongQueue (spaced comeback with a different variant if available!)
    if (state.wrongQueue.length && sprintCountInSession > 0 && sprintCountInSession % 3 === 0) {
      const targetBase = state.wrongQueue[0];
      const candidates = list.filter((q) => q.baseId === targetBase && q.id !== excludeItemId);
      if (candidates.length) {
        const fresh = candidates.find((q) => !state.answeredItems[q.id]) || candidates[0];
        return wrapQuestion(fresh, true);
      }
    }

    // 2. Unmastered points first, unseen items first
    const unmasteredUnseen = list.filter((q) => !state.masteredPoints[q.baseId] && !state.answeredItems[q.id] && q.id !== excludeItemId);
    if (unmasteredUnseen.length) return wrapQuestion(unmasteredUnseen[0], false);

    // 3. Any unseen variant across filtered pool
    const unseen = list.filter((q) => !state.answeredItems[q.id] && q.id !== excludeItemId);
    if (unseen.length) return wrapQuestion(unseen[0], false);

    // 4. Fallback: rotate least-recently answered
    const sorted = [...list].filter((q) => q.id !== excludeItemId).sort((a, b) => (state.answeredItems[a.id]?.at || 0) - (state.answeredItems[b.id]?.at || 0));
    return wrapQuestion(sorted[0] || list[0], false);
  }

  function wrapQuestion(item, isRetry) {
    // Shuffle option order deterministically-randomly so player never memorizes A/B/C/D position
    const letters = ['A', 'B', 'C', 'D'].slice(0, item.options.length);
    const indices = letters.map((_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    return {
      item,
      order: indices,
      isRetry,
      picked: null,
      correct: null,
      huaMsg: isRetry
        ? '「還記得剛才那題的陷阱嗎？我換了一張新證據，這次你一定能抓到。」'
        : '「先把題幹的關鍵條件看清楚。不確定可以先點開『華的 30 秒白話提示』。」'
    };
  }

  function startSprint(filter) {
    if (filter !== undefined) state.districtFilter = filter;
    state.tab = 'sprint';
    state.pendingMilestone = null;
    currentQ = pickNextQuestion(currentQ?.item?.id);
    saveState();
    render();
    scrollTop();
  }

  function scrollTop() {
    const col = document.querySelector('.story-col');
    if (col) col.scrollTop = 0;
  }

  function renderHome() {
    const mastered = totalMastered();
    const wrongCount = state.wrongQueue.length;
    const pct = Math.round((mastered / (BANK.totalPoints || 202)) * 100);
    const nextMilestone = MILESTONES.find((m) => !state.unlockedMilestones[m.at]);
    const remainToNext = nextMilestone ? Math.max(1, nextMilestone.at - state.totalSolved) : 0;

    return {
      photo: 'arrival',
      speaker: '華 · 數據偵探社',
      caption: '「' + greetingByHour() + '」',
      html: `
        <div class="eyebrow">2035 數據之城 · 世界觀與備考全貌</div>
        <h1 class="scene-title">今天，和華一起拿下考點</h1>
        <div class="card">
          <p><b>世界觀定位：</b>你與偵探「華」聯手調查數據之城 6 大 AI 事故。每破解一組真實考點，不僅推進案情與華的共同回憶，更直接累積 <b>iPAS AI 應用規劃師中級（L21＋L22）</b>實戰能力。</p>
          <div class="stats-row">
            <div class="stat-box"><b>${mastered} / ${BANK.totalPoints}</b><small>已攻克考點（${pct}%）</small></div>
            <div class="stat-box"><b>${state.totalSolved} 題</b><small>累計實戰 · 連勝 ${state.streak}</small></div>
            <div class="stat-box"><b>${wrongCount} 題</b><small>錯題回馬槍待復仇</small></div>
          </div>
          ${nextMilestone ? `<p style="font-size:13px;color:var(--gold);margin-top:6px">◇ 再解 <b>${remainToNext} 題</b>，解鎖華的下一段專屬劇情：《${esc(nextMilestone.title)}》</p>` : '<p style="font-size:13px;color:var(--teal);margin-top:6px">✓ 已解鎖全部本階段華的專屬劇情！繼續連刷攻克 202 考點。</p>'}
        </div>

        <div class="hero-actions">
          <button type="button" class="hero-btn primary" data-act="go-sprint:ALL">
            <b>▶ 開始和華無縫連刷（第 2 步直接開學）</b>
            <small>自動挑未學考點＋錯題變式，答完一鍵下一題，永不中斷、不用重來</small>
          </button>
          <button type="button" class="hero-btn" data-act="go-case1">
            <b>◈ 跟華破第一案：《不可能的交易》（精簡無廢話版）</b>
            <small>${state.case1Done ? '已完成結案 · 可隨時重看 3 張真實數據證據表' : '2 步直達 99% 異常交易原始表、混淆矩陣與風險管控（約 5 分鐘）'}</small>
          </button>
        </div>

        <div class="card">
          <h2>先看全貌，想學哪一區直接點進去連刷</h2>
          <p style="font-size:13px;color:var(--muted)">L21（中級 AI 技術與導入）＋ L22（機率統計、資料工程與應用），共 7 大區域、22 主題、${BANK.items.length} 道非封存變式題。</p>
          <div class="district-grid">
            ${BANK.districts.map((d) => {
              const st = districtStats(d.code);
              const isFocus = d.code === 'L224' || d.code === 'L212';
              return `
                <button type="button" class="district-btn ${isFocus ? 'active-area' : ''}" data-act="go-sprint:${d.code}">
                  <b>${esc(d.code)} · ${esc(d.name)}</b>
                  <small>${esc(d.desc)}</small>
                  <span class="pill">已攻克 ${st.done} / ${st.total} 考點 · 點此開刷 →</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      `
    };
  }

  function renderMilestone() {
    const ms = MILESTONES.find((m) => m.at === state.pendingMilestone);
    if (!ms) {
      state.pendingMilestone = null;
      return renderSprint();
    }
    const picked = state.unlockedMilestones[ms.at]?.choiceIdx;
    return {
      photo: ms.photo,
      speaker: '華 · 劇情解鎖（累計 ' + ms.at + ' 題達成）',
      caption: '「辛苦了，喘口氣再繼續。有你在，這間偵探社熱鬧多了。」',
      html: `
        <div class="milestone-card">
          <div class="eyebrow">★ 連刷解鎖 · 華的專屬劇情</div>
          <h2>${esc(ms.title)}</h2>
          <div class="dialogue hua"><span class="speaker">華</span><br>${esc(ms.text)}</div>
          <div class="choice-list" style="margin-top:10px">
            ${ms.choices.map((c, i) => `
              <button type="button" class="choice-btn ${picked === i ? 'picked' : ''}" data-act="ms-pick:${ms.at}:${i}">${esc(c.label)}</button>
            `).join('')}
          </div>
          ${picked !== undefined ? `<div class="feedback" style="margin-top:10px"><b>華的回應（已收入共同回憶）</b>${esc(ms.choices[picked].reply)}</div>` : ''}
        </div>
        <div class="sticky-next">
          <button type="button" class="primary" data-act="next-q">繼續和華無縫連刷下一題 →</button>
          <button type="button" class="secondary" data-act="go-home">回全貌地圖</button>
        </div>
      `
    };
  }

  function renderSprint() {
    if (state.pendingMilestone) return renderMilestone();
    if (!currentQ) currentQ = pickNextQuestion(null);
    const q = currentQ.item;
    const topicObj = BANK.topics.find((t) => t.id === q.topic);
    const distObj = BANK.districts.find((d) => d.code === q.group);
    const letters = ['A', 'B', 'C', 'D'];
    const correctIndex = letters.indexOf(q.correct);
    const nextMs = MILESTONES.find((m) => !state.unlockedMilestones[m.at]);
    const toNext = nextMs ? Math.max(1, nextMs.at - state.totalSolved) : null;
    const photoScene = currentQ.picked === null ? 'case' : currentQ.correct ? 'private' : 'lesson';

    const filters = [
      { id: 'ALL', label: '全部綜合' },
      { id: 'L21', label: '只刷 L21' },
      { id: 'L22', label: '只刷 L22' },
      ...BANK.districts.map((d) => ({ id: d.code, label: d.name }))
    ];

    return {
      photo: photoScene,
      speaker: currentQ.picked === null ? '華 · 並肩查案中' : currentQ.correct ? '華 · 欣賞你的直覺' : '華 · 白板陪你拆題',
      caption: currentQ.huaMsg,
      html: `
        <div class="filter-row" aria-label="切換學習範圍">
          ${filters.map((f) => `<button type="button" class="filter-chip ${state.districtFilter === f.id ? 'active' : ''}" data-act="set-filter:${f.id}">${esc(f.label)}</button>`).join('')}
        </div>
        <div class="progress-strip">
          <span><b>${esc(q.topic)}</b> · ${esc(distObj?.name || q.group)} · ${esc(topicObj?.name || '')}</span>
          <span>連勝 <b>${state.streak}</b>${toNext ? ` · 再 ${toNext} 題解鎖華劇情` : ''}</span>
        </div>
        <div class="card">
          <div class="eyebrow">${currentQ.isRetry ? '↺ 錯題回馬槍（換一張變式重戰）' : '考點：' + esc(q.name)}</div>
          ${q.lesson ? `
            <details class="hint-box">
              <summary>先看華的 30 秒白話觀念（想先學再答就點開）</summary>
              <p>華：「${esc(q.lesson)}」</p>
            </details>
          ` : ''}
          <div class="question-stem">${esc(q.ask)}</div>
          <div class="choice-list">
            ${currentQ.order.map((origIdx, dispIdx) => {
              const labelLetter = letters[dispIdx];
              let cls = '';
              if (currentQ.picked !== null) {
                if (origIdx === correctIndex) cls = 'correct';
                else if (origIdx === currentQ.picked) cls = 'wrong';
              }
              return `<button type="button" class="choice-btn ${cls}" data-act="ans:${origIdx}"${currentQ.picked !== null ? ' disabled' : ''}><b>${labelLetter}.</b> ${esc(q.options[origIdx])}</button>`;
            }).join('')}
          </div>
          ${currentQ.picked !== null ? `
            <div class="feedback ${currentQ.correct ? '' : 'warn'}">
              <b>${currentQ.correct ? '✓ 答對了！考點已計入進度' : '✕ 差一點！已排入錯題回馬槍，幾題後再戰'}</b>
              <p style="margin:4px 0 0"><b>為什麼：</b>${esc(q.why)}</p>
              ${q.lesson ? `<p style="margin:6px 0 0;color:var(--muted);font-size:13.5px"><b>核心觀念：</b>${esc(q.lesson)}</p>` : ''}
            </div>
          ` : ''}
        </div>
        ${currentQ.picked !== null ? `
          <div class="sticky-next">
            <button type="button" class="primary" data-act="next-q">下一題 →（不停手繼續刷）</button>
          </div>
        ` : ''}
      `
    };
  }

  function renderCase1() {
    const idx = Math.min(state.case1Step, CASE1_STEPS.length - 1);
    const st = CASE1_STEPS[idx];
    const picked = state.case1Answered[st.id];
    const isQuiz = !!st.ask;
    const isRight = isQuiz && picked === st.correct;
    const pct = Math.round(((idx + 1) / CASE1_STEPS.length) * 100);

    return {
      photo: isQuiz && picked !== undefined ? (isRight ? 'private' : 'lesson') : st.photo,
      speaker: '華 · 第一案《不可能的交易》',
      caption: st.huaLine,
      html: `
        <div class="progress-strip">
          <span><b>第一案進度</b>：第 ${idx + 1} / ${CASE1_STEPS.length} 步</span>
          <span>去假選項 · 直達核心證據</span>
        </div>
        <div class="progress-bar"><i style="width:${pct}%"></i></div>
        <div class="eyebrow">${esc(st.eyebrow)}</div>
        <h1 class="scene-title">${esc(st.title)}</h1>
        ${st.body || ''}
        ${st.table || ''}
        ${isQuiz ? `
          <div class="card">
            <div class="question-stem">${esc(st.ask)}</div>
            <div class="choice-list">
              ${st.options.map((o, i) => {
                let cls = '';
                if (picked !== undefined) {
                  if (i === st.correct) cls = 'correct';
                  else if (i === picked) cls = 'wrong';
                }
                return `<button type="button" class="choice-btn ${cls}" data-act="c1-ans:${st.id}:${i}">${esc(o)}</button>`;
              }).join('')}
            </div>
            ${picked !== undefined ? `
              <div class="feedback ${isRight ? '' : 'warn'}">
                <b>${isRight ? '✓ 證據判讀命中！' : '華幫你把關鍵點出來（可直接點正確答案確認）'}</b>
                <p style="margin:4px 0 0">${esc(st.why)}</p>
              </div>
            ` : ''}
            ${isRight ? `<div class="evidence-box"><b>✓ 案件紀錄</b>${esc(st.evidenceNote)}</div>` : ''}
          </div>
        ` : ''}
        ${(!isQuiz || isRight) ? `
          <div class="sticky-next">
            <button type="button" class="primary" data-act="c1-next">${esc(st.nextLabel)}</button>
            ${idx > 0 ? '<button type="button" class="secondary" data-act="c1-prev">回上一步</button>' : ''}
          </div>
        ` : ''}
      `
    };
  }

  function openMapDrawer() {
    $('drawer-title').textContent = '全貌地圖 · L21＋L22 七大知識區域';
    $('drawer-body').innerHTML = `
      <div class="card">
        <p>共 <b>7 大區域 · 22 主題 · ${BANK.totalPoints} 考點 · ${BANK.items.length} 道非封存變式題</b>。點任一區域馬上進入「和華無縫連刷」。</p>
        <div class="district-grid">
          ${BANK.districts.map((d) => {
            const st = districtStats(d.code);
            return `
              <button type="button" class="district-btn" data-act="drawer-sprint:${d.code}">
                <b>${esc(d.code)} · ${esc(d.name)}</b>
                <small>${esc(d.desc)}</small>
                <span class="pill">已攻克 ${st.done} / ${st.total} 考點 · 開刷 →</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;
    $('drawer').showModal();
  }

  function openHuaDrawer() {
    const memories = MILESTONES.filter((m) => state.unlockedMilestones[m.at]);
    $('drawer-title').textContent = '華的陪伴設定與共同回憶';
    $('drawer-body').innerHTML = `
      <div class="card">
        <h2>華的動態影片（6 秒無縫循環）</h2>
        <div class="choice-list">
          <button type="button" class="choice-btn ${state.motion ? 'picked' : ''}" data-act="toggle-motion">${state.motion ? '✓ 動態影片：開（6 秒循環動作）' : '動態影片：關（目前為靜態照片）'}</button>
        </div>
      </div>
      <div class="card">
        <h2>華的造型（全部使用已核准原站素材）</h2>
        <div class="choice-list">
          ${Object.entries(OUTFITS).map(([k, o]) => `
            <button type="button" class="choice-btn ${state.outfit === k ? 'picked' : ''}" data-act="outfit:${k}">${esc(o.label)}</button>
          `).join('')}
        </div>
      </div>
      <div class="card">
        <h2>已解鎖的共同回憶（${memories.length} / ${MILESTONES.length}）</h2>
        <p style="font-size:13px;color:var(--muted)">每連刷推進 5 題自動解鎖一段華的專屬劇情，不因答錯扣分。</p>
        ${memories.length ? memories.map((m) => `
          <div class="evidence-box"><b>${esc(m.title)}（累計 ${m.at} 題解鎖）</b>${esc(m.text)}</div>
        `).join('') : '<p style="color:var(--muted)">累計解完第 5 題就會解鎖第一段回憶！</p>'}
      </div>
      <div class="card">
        <button type="button" class="secondary" style="width:100%" data-act="reset-all">清除本機試玩進度（重新開始）</button>
      </div>
    `;
    $('drawer').showModal();
  }

  function render() {
    if (IS_STANDALONE) $('live-return').classList.add('hidden');
    const view = state.tab === 'sprint' ? renderSprint() : state.tab === 'case1' ? renderCase1() : renderHome();
    const photoUrl = getPhoto(view.photo);
    const photoPos = getPhotoPos(view.photo);
    const videoUrl = state.motion && VIDEOS[view.photo] ? VIDEOS[view.photo] : null;
    const mediaHtml = videoUrl
      ? `<video class="stage-photo" src="${videoUrl}" poster="${photoUrl}" autoplay muted loop playsinline preload="auto" style="--photo-pos:${photoPos}" data-act="photo:${photoUrl}"></video>`
      : `<img class="stage-photo" src="${photoUrl}" alt="${esc(view.speaker)}" style="--photo-pos:${photoPos}" data-act="photo:${photoUrl}">`;

    $('top-chapter').textContent = state.tab === 'sprint'
      ? `無縫連刷 · 已攻克 ${totalMastered()}/${BANK.totalPoints}`
      : state.tab === 'case1'
        ? '第一案 · 不可能的交易'
        : `全貌總覽 · 已攻克 ${totalMastered()}/${BANK.totalPoints}`;

    $('app').innerHTML = `
      <div class="shell ${state.focusRead ? 'focus-read' : ''}">
        <aside class="stage-col" aria-label="華與目前場景">
          <div class="stage-photo-wrap">
            ${mediaHtml}
            <div class="stage-actions">
              <button type="button" data-act="toggle-focus">${state.focusRead ? '展開華' : '專注題目'}</button>
              <button type="button" data-act="photo:${photoUrl}">全畫面看華</button>
            </div>
          </div>
          <div class="stage-caption">
            <small>${esc(view.speaker)}</small>
            ${esc(view.caption)}
          </div>
        </aside>
        <section class="story-col">${view.html}</section>
      </div>
    `;

    $('bottom-bar').innerHTML = `
      <button type="button" class="${state.tab === 'home' ? 'active' : ''}" data-act="go-home">◇ 全貌</button>
      <button type="button" class="${state.tab === 'sprint' ? 'active' : ''}" data-act="go-sprint">▶ 無縫連刷</button>
      <button type="button" class="${state.tab === 'case1' ? 'active' : ''}" data-act="go-case1">◈ 第一案</button>
    `;
  }

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const [cmd, a, b] = btn.dataset.act.split(':');

    if (cmd === 'go-home') { state.tab = 'home'; state.pendingMilestone = null; saveState(); render(); scrollTop(); return; }
    if (cmd === 'go-sprint') { startSprint(a !== undefined ? a : state.districtFilter); return; }
    if (cmd === 'drawer-sprint') { $('drawer').close(); startSprint(a); return; }
    if (cmd === 'set-filter') { startSprint(a); return; }
    if (cmd === 'go-case1') { state.tab = 'case1'; state.pendingMilestone = null; saveState(); render(); scrollTop(); return; }
    if (cmd === 'toggle-focus') { state.focusRead = !state.focusRead; saveState(); render(); return; }
    if (cmd === 'toggle-motion') { state.motion = !state.motion; saveState(); openHuaDrawer(); render(); return; }
    if (cmd === 'outfit') { state.outfit = a; saveState(); openHuaDrawer(); render(); return; }
    if (cmd === 'photo') { $('photo-img').src = btn.dataset.act.slice(6); $('photo-modal').showModal(); return; }

    if (cmd === 'ans' && currentQ && currentQ.picked === null) {
      const chosen = Number(a);
      const letters = ['A', 'B', 'C', 'D'];
      const correctIdx = letters.indexOf(currentQ.item.correct);
      const ok = chosen === correctIdx;
      currentQ.picked = chosen;
      currentQ.correct = ok;
      state.totalSolved += 1;
      sprintCountInSession += 1;
      state.answeredItems[currentQ.item.id] = { correct: ok, at: Date.now() };
      if (ok) {
        state.streak += 1;
        if (state.streak > state.bestStreak) state.bestStreak = state.streak;
        state.masteredPoints[currentQ.item.baseId] = true;
        state.wrongQueue = state.wrongQueue.filter((id) => id !== currentQ.item.baseId);
        currentQ.huaMsg = STREAK_LINES[state.streak] || RIGHT_LINES[state.totalSolved % RIGHT_LINES.length];
      } else {
        state.streak = 0;
        if (!state.wrongQueue.includes(currentQ.item.baseId)) state.wrongQueue.push(currentQ.item.baseId);
        currentQ.huaMsg = WRONG_LINES[state.totalSolved % WRONG_LINES.length];
      }
      saveState();
      render();
      return;
    }

    if (cmd === 'next-q') {
      // Check if a Hua story milestone just unlocked!
      const hit = MILESTONES.find((m) => state.totalSolved >= m.at && !state.unlockedMilestones[m.at]);
      if (hit && state.pendingMilestone !== hit.at) {
        state.pendingMilestone = hit.at;
        saveState();
        render();
        scrollTop();
        return;
      }
      state.pendingMilestone = null;
      currentQ = pickNextQuestion(currentQ?.item?.id);
      saveState();
      render();
      scrollTop();
      return;
    }

    if (cmd === 'ms-pick') {
      const at = Number(a), idx = Number(b);
      state.unlockedMilestones[at] = { choiceIdx: idx };
      saveState();
      render();
      return;
    }

    if (cmd === 'c1-ans') {
      state.case1Answered[a] = Number(b);
      saveState();
      render();
      return;
    }

    if (cmd === 'c1-prev') {
      if (state.case1Step > 0) state.case1Step -= 1;
      saveState(); render(); scrollTop(); return;
    }

    if (cmd === 'c1-next') {
      if (state.case1Step < CASE1_STEPS.length - 1) {
        state.case1Step += 1;
        saveState(); render(); scrollTop();
      } else {
        state.case1Done = true;
        // Seamless transition straight into L224/L212 continuous sprint!
        startSprint('L224');
      }
      return;
    }

    if (cmd === 'reset-all') {
      if (confirm('要清除這台裝置上的所有試玩與連刷紀錄嗎？')) {
        state = freshState();
        currentQ = null;
        sprintCountInSession = 0;
        saveState();
        $('drawer').close();
        render();
        scrollTop();
      }
    }
  });

  $('btn-home').onclick = () => { state.tab = 'home'; state.pendingMilestone = null; saveState(); render(); scrollTop(); };
  $('btn-map').onclick = openMapDrawer;
  $('btn-hua').onclick = openHuaDrawer;
  $('drawer-close').onclick = () => $('drawer').close();
  $('photo-close').onclick = () => $('photo-modal').close();

  // PWA Service Worker & Home Screen install support
  let deferredInstallPrompt = null;
  const installBtn = $('btn-install');
  const isInstalledStandalone = () =>
    window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

  function updateInstallBtn() {
    if (!installBtn) return;
    installBtn.classList.toggle('hidden', isInstalledStandalone());
  }

  function openInstallGuide() {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    $('drawer-title').textContent = '安裝到手機桌面';
    $('drawer-body').innerHTML = `
      <div class="card">
        <h2>${isIOS ? 'iPhone / iPad（Safari）安裝步驟' : 'Android（Chrome / Edge）安裝步驟'}</h2>
        ${isIOS ? `
          <p>1. 點擊 Safari 下方（或上方）的<strong>「分享」</strong>圖示（方框加向上箭頭）。</p>
          <p>2. 往下滑選擇<strong>「加入主畫面」</strong>，再按右上角<strong>「新增」</strong>。</p>
        ` : `
          <p>1. 點擊瀏覽器右上角<strong>「⋮」選單</strong>。</p>
          <p>2. 選擇<strong>「新增至主畫面」</strong>→ 點選<strong>「安裝」</strong>（若只看到捷徑，請先重新整理頁面一次讓離線模組生效）。</p>
        `}
        <p style="color:var(--muted);font-size:13px">安裝後會以全螢幕 App 模式開啟，不再佔用網址列與分頁列空間。</p>
      </div>
    `;
    $('drawer').showModal();
  }

  if (installBtn) {
    updateInstallBtn();
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      updateInstallBtn();
    });
    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      updateInstallBtn();
    });
    installBtn.onclick = async () => {
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        try { await deferredInstallPrompt.userChoice; } catch {}
        deferredInstallPrompt = null;
        updateInstallBtn();
      } else {
        openInstallGuide();
      }
    };
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  render();
})();
