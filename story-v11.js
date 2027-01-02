'use strict';
(function () {
  const STORAGE_KEY = 'hua_detective_v20_save';
  const ASSET_BASE = window.PLAY_ASSET_BASE || '/';
  const IS_STANDALONE = !!window.PLAY_STANDALONE;
  const DAY_MS = 86400000;

  // Lightweight startup metadata (~4 KB) + lazy-loaded normalized study-bank.json & play-labs.js
  const META = window.STUDY_META || window.STUDY_BANK || { districts: [], topics: [], totalPoints: 202, totalItems: 688 };
  const BANK = {
    districts: META.districts || [],
    topics: META.topics || [],
    totalPoints: META.totalPoints || 202,
    totalItems: META.totalItems || (window.STUDY_BANK?.items?.length || 688),
    items: window.STUDY_BANK?.items ? window.STUDY_BANK.items : []
  };

  let bankLoaded = BANK.items.length > 0;
  let bankPromise = null;
  let labsPromise = null;
  let gamesPromise = null;
  let examPromise = null;
  let verifyPromise = null;
  let cbtSession = null;
  let cbtTimerId = null;

  function hydrateCompactBank(data) {
    if (!data || !Array.isArray(data.q)) return;
    const pts = data.p || {};
    const letters = ['A', 'B', 'C', 'D'];
    BANK.items = data.q.map(([id, baseId, ask, options, ansIdx, why, optNotes, trap]) => {
      const [topic, group, name, lesson] = pts[baseId] || ['', '', '', ''];
      return {
        id, baseId, topic, group, name, lesson, ask, options,
        correct: typeof ansIdx === 'number' ? letters[ansIdx] : ansIdx,
        why: why || '',
        optNotes: Array.isArray(optNotes) ? optNotes : null,
        trap: trap || ''
      };
    });
    BANK.totalItems = BANK.items.length;
    bankLoaded = true;
  }

  function ensureBankLoaded() {
    if (bankLoaded) return Promise.resolve();
    if (bankPromise) return bankPromise;
    if (typeof fetch !== 'function') return Promise.resolve();
    bankPromise = fetch('./study-bank.json')
      .then((r) => r.json())
      .then((data) => hydrateCompactBank(data))
      .catch(() => {});
    return bankPromise;
  }

  function ensureLabsLoaded() {
    if (window.PLAY_MODULES && window.PLAY_CASE2) return Promise.resolve();
    if (labsPromise) return labsPromise;
    if (typeof document.createElement !== 'function' || !document.head) return Promise.resolve();
    const loadScript = (src) => new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = () => resolve();
      s.onerror = () => resolve();
      document.head.appendChild(s);
    });
    labsPromise = loadScript('./play-labs.js').then(() => loadScript('./play-case2.js')).then(() => {
      if (window.PLAY_MODULES && window.PLAY_MODULES.CASE_ITEMS_BY_TOPIC && window.PLAY_CASE2) {
        Object.assign(window.PLAY_MODULES.CASE_ITEMS_BY_TOPIC, window.PLAY_CASE2);
      }
    });
    return labsPromise;
  }

  function ensureGamesLoaded() {
    if (window.PLAY_GAMES) return Promise.resolve();
    if (gamesPromise) return gamesPromise;
    if (typeof document.createElement !== 'function' || !document.head) return Promise.resolve();
    gamesPromise = new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = './play-games.js';
      s.onload = () => resolve();
      s.onerror = () => resolve();
      document.head.appendChild(s);
    });
    return gamesPromise;
  }

  function ensureExamLoaded() {
    if (window.PLAY_EXAM) return Promise.resolve();
    if (examPromise) return examPromise;
    if (typeof document.createElement !== 'function' || !document.head) return Promise.resolve();
    examPromise = new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = './play-exam.js';
      s.onload = () => resolve();
      s.onerror = () => resolve();
      document.head.appendChild(s);
    });
    return examPromise;
  }

  function ensureVerifyLoaded() {
    if (window.PLAY_VERIFY) return Promise.resolve();
    if (verifyPromise) return verifyPromise;
    if (typeof document.createElement !== 'function' || !document.head) return Promise.resolve();
    verifyPromise = new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = './play-verify.js';
      s.onload = () => resolve();
      s.onerror = () => resolve();
      document.head.appendChild(s);
    });
    return verifyPromise;
  }

  const getMods = () => window.PLAY_MODULES || { LABS: [], renderLabOutput: () => '', CAST: {}, CASES_META: [], CHAPTERS_22: [] };
  const getGames = () => window.PLAY_GAMES || null;
  const getExam = () => window.PLAY_EXAM || null;
  const sfx = (kind) => { const g = getGames(); if (g && g.playSfx) g.playSfx(kind, !state.stealth && state.voiceEnabled); };

  // 26 distinct Hua photos (gallery-thumb/ for drawer, gallery/ for main stage & zoom)
  const GALLERY = [
    { id: 'g01', label: '健身後微汗', file: 'gallery/g01.webp', thumb: 'gallery-thumb/g01.webp', pos: '50% 14%', mood: 'private' },
    { id: 'g02', label: '清晨半透白襯衫', file: 'gallery/g02.webp', thumb: 'gallery-thumb/g02.webp', pos: '50% 14%', mood: 'arrival' },
    { id: 'g03', label: '深夜沙發近距離', file: 'gallery/g03.webp', thumb: 'gallery-thumb/g03.webp', pos: '50% 16%', mood: 'private' },
    { id: 'g04', label: '洗完澡擦頭髮', file: 'gallery/g04.webp', thumb: 'gallery-thumb/g04.webp', pos: '50% 14%', mood: 'private' },
    { id: 'g05', label: '陽台夜景開襟襯衫', file: 'gallery/g05.webp', thumb: 'gallery-thumb/g05.webp', pos: '50% 14%', mood: 'case' },
    { id: 'g06', label: '週末床邊晨光', file: 'gallery/g06.webp', thumb: 'gallery-thumb/g06.webp', pos: '50% 14%', mood: 'private' },
    { id: 'g07', label: '河岸黃昏伸手', file: 'gallery/g07.webp', thumb: 'gallery-thumb/g07.webp', pos: '50% 14%', mood: 'private' },
    { id: 'g08', label: '雨夜微濕襯衫', file: 'gallery/g08.webp', thumb: 'gallery-thumb/g08.webp', pos: '50% 14%', mood: 'case' },
    { id: 'g17', label: '裸上身做蛋餅', file: 'gallery/g17.webp', thumb: 'gallery-thumb/g17.webp', pos: '50% 14%', mood: 'private' },
    { id: 'g18', label: '深夜桌燈陪讀', file: 'gallery/g18.webp', thumb: 'gallery-thumb/g18.webp', pos: '50% 14%', mood: 'lesson' },
    { id: 'g19', label: '海邊半透白紗襯衫', file: 'gallery/g19.webp', thumb: 'gallery-thumb/g19.webp', pos: '50% 14%', mood: 'private' },
    { id: 'g20', label: '晨光伸展身材線條', file: 'gallery/g20.webp', thumb: 'gallery-thumb/g20.webp', pos: '50% 14%', mood: 'arrival' },
    { id: 'g21', label: '燭光微醺半透襯衫', file: 'gallery/g21.webp', thumb: 'gallery-thumb/g21.webp', pos: '50% 14%', mood: 'private' },
    { id: 'g22', label: '雨天窗邊閱讀', file: 'gallery/g22.webp', thumb: 'gallery-thumb/g22.webp', pos: '50% 14%', mood: 'lesson' },
    { id: 'g09', label: '沙發遞熱咖啡', file: 'gallery/g09.webp', thumb: 'gallery-thumb/g09.webp', pos: '50% 14%', mood: 'private' },
    { id: 'g10', label: '雨夜偵探社裸上身', file: 'gallery/g10.webp', thumb: 'gallery-thumb/g10.webp', pos: '52% 14%', mood: 'case' },
    { id: 'g11', label: '陽光白板教學', file: 'gallery/g11.webp', thumb: 'gallery-thumb/g11.webp', pos: '31% 14%', mood: 'lesson' },
    { id: 'g12', label: '雨夜燭光客廳', file: 'gallery/g12.webp', thumb: 'gallery-thumb/g12.webp', pos: '50% 16%', mood: 'private' },
    { id: 'g13', label: '全身精壯短褲', file: 'gallery/g13.webp', thumb: 'gallery-thumb/g13.webp', pos: '50% 12%', mood: 'private' },
    { id: 'g14', label: '偵探社報到直式', file: 'gallery/g14.webp', thumb: 'gallery-thumb/g14.webp', pos: '50% 14%', mood: 'arrival' },
    { id: 'g15', label: '並肩查案直式', file: 'gallery/g15.webp', thumb: 'gallery-thumb/g15.webp', pos: '50% 14%', mood: 'case' },
    { id: 'g16', label: '咖啡邀約直式', file: 'gallery/g16.webp', thumb: 'gallery-thumb/g16.webp', pos: '50% 14%', mood: 'private' },
    { id: 'g23', label: '偵探社方形寫真', file: 'gallery/g23.webp', thumb: 'gallery-thumb/g23.webp', pos: '50% 14%', mood: 'arrival' },
    { id: 'g24', label: '查案專注寫真', file: 'gallery/g24.webp', thumb: 'gallery-thumb/g24.webp', pos: '50% 14%', mood: 'case' },
    { id: 'g25', label: '面對面教學寫真', file: 'gallery/g25.webp', thumb: 'gallery-thumb/g25.webp', pos: '42% 14%', mood: 'lesson' },
    { id: 'g26', label: '暖光咖啡寫真', file: 'gallery/g26.webp', thumb: 'gallery-thumb/g26.webp', pos: '50% 14%', mood: 'private' }
  ];

  const VIDEOS = {
    arrival: ASSET_BASE + 'video/arrival.mp4',
    case: ASSET_BASE + 'video/case.mp4',
    lesson: ASSET_BASE + 'video/lesson.mp4',
    private: ASSET_BASE + 'video/private.mp4'
  };

  const VOICES = {
    hello: ASSET_BASE + 'voice/hello.mp3',
    morning: ASSET_BASE + 'voice/morning.mp3',
    evening: ASSET_BASE + 'voice/evening.mp3',
    right1: ASSET_BASE + 'voice/right1.mp3',
    right2: ASSET_BASE + 'voice/right2.mp3',
    wrong: ASSET_BASE + 'voice/wrong.mp3',
    streak: ASSET_BASE + 'voice/streak.mp3',
    milestone: ASSET_BASE + 'voice/milestone.mp3',
    bonus1: ASSET_BASE + 'voice/bonus1.mp3',
    bonus2: ASSET_BASE + 'voice/bonus2.mp3',
    bonus3: ASSET_BASE + 'voice/bonus3.mp3',
    bonus4: ASSET_BASE + 'voice/bonus4.mp3'
  };

  const MILESTONES = [
    { at: 5, stage: '初次相遇 · 第一案', title: '小會議室裡的兩杯茶', pic: 'g02', text: '「整間辦公室都在等下班，只有你停下來問那份 99% 到底安不安全。」華把溫熱的茶推到你手邊，笑意比剛剛深了點，「連破 5 題了——果然找你當搭檔是對的。」', choices: [{ label: '「跟你一起查案比單看課本有趣多了。」', reply: '華靠過來一點：「那我得多留一張專屬座位給你，不准跑掉。」' }, { label: '「趁手感正好，再多練幾題。」', reply: '華笑著點頭：「我喜歡你認真起來的樣子。走，繼續。」' }] },
    { at: 10, stage: '初次相遇 · 第一案', title: '社區服務站林小姐的來電', pic: 'g10', text: '林小姐來電說有居民的轉職補助遭漏報交易消耗。華掛斷電話看著你：「模型漏掉 1%，對報告只是小數點，對那個人卻是人生下一步的機會。你現在練的每一題，都在幫我們守住這種人。」', choices: [{ label: '「我會把這些指標搞懂，不再被漂亮數字騙。」', reply: '華輕輕碰了下你的肩：「有你在，這些數字騙不了人。」' }, { label: '「先記下人工覆核待辦，繼續追查。」', reply: '華替你把便條貼上證據牆：「好，我的專業搭檔。」' }] },
    { at: 15, stage: '彼此欣賞 · 第一案', title: '樓下早餐店的蛋餅與薯餅', pic: 'g17', text: '華伸了個懶腰，眼神帶點促狹：「上次明明你點蛋餅，眼睛卻一直盯著我的薯餅看。今天連破 15 題了，等一下我親自下廚煎給你吃——不准再偷看我的那份。」', choices: [{ label: '「那我要加起司，還要你陪我吃。」', reply: '華笑出聲：「好，只做給你的特製版。」' }, { label: '「再刷一組題我就去吃！」', reply: '華挑眉：「說好了，蛋餅和我都等你。」' }] },
    { at: 20, stage: '彼此欣賞 · 第一案', title: '下午 17:40：市府暫緩上線', pic: 'g09', text: '承辦單位回覆：曙光金融模組已暫緩全面啟用，居民課程申請時限也獲得保障。華把手機轉向你：「記得你說想知道自己還能做到什麼嗎？今天就是最好的答案。」', choices: [{ label: '「原來我真的能用這些知識幫上忙。」', reply: '華望著你，目光溫柔而篤定：「你一直都可以。而且我很高興是陪著你一起做到。」' }, { label: '「趁勝追擊，準備看下一案線索。」', reply: '華把新卷宗推過來：「走，你越來越有主導氣場了。」' }] },
    { at: 25, stage: '彼此欣賞 · 第二案', title: '灰線檔案：消失的 30 個人', pic: 'g08', text: '匿名信箱送來舊報表：原始受理名單 1,030 人，系統輸出卻只有 1,000 人，右下角畫著一條灰色細線。華神情認真起來：「有人用這個記號提醒我，第二案《消失的名單》才剛開始。」', choices: [{ label: '「不管灰線背後是什麼，我陪你查到底。」', reply: '華停頓了一秒，眼底泛起暖意：「謝謝你。有你在旁邊，我安心很多。」' }, { label: '「先查資料連接 JOIN 跟缺失值！」', reply: '華笑道：「完全抓到重點，不愧是我的搭檔。」' }] },
    { at: 30, stage: '建立默契 · 第二案', title: '健身後的休息時光', pic: 'g01', text: '剛練完的華把毛巾搭在頸間，遞給你一瓶冰水，額角還帶著微汗：「今天不當嚴格教練。你剛才那幾題 SQL 跟資料清理答得超順，獎勵你近距離看我喘口氣？」', choices: [{ label: '「這個獎勵我可以每天領。」', reply: '華低笑一聲：「那你可得每天都來找我報到。」' }, { label: '「幫你擦擦汗，休息完我們繼續。」', reply: '華微微低頭湊近你：「……你這樣我會分心喔。」' }] },
    { at: 35, stage: '建立默契 · 第二案', title: '名單裡被遺漏的家庭', pic: 'g15', text: '你們用 LEFT JOIN 找回了那 30 個在批次轉換中變成 NULL 的名字。華輕聲說：「資料沒出現在報表裡，不等於這個人不存在。還好你沒有隨便把缺失值填成零。」', choices: [{ label: '「每個數字背後都是真實的人。」', reply: '華看著你的眼神多了幾分心動：「你總是把最溫柔的原則記在心上。」' }, { label: '「這份修正報告交給稽核吧。」', reply: '華在報告旁簽下你們兩人的名字：「第二案漂亮收尾。」' }] },
    { at: 40, stage: '建立默契 · 第二案', title: '河岸黃昏的散步邀約', pic: 'g07', text: '破案後的傍晚，華約你沿著河岸散步。夕陽把他的半透亞麻襯衫染成金色，他回頭朝你伸出手：「今天不談考點、不談案子，單純想和你走一段路。」', choices: [{ label: '握住他的手，並肩慢慢走。', reply: '華指尖輕輕扣住你的手心，笑得藏不住：「不用趕路，這段時間只屬於我們。」' }, { label: '「能這樣跟你散步，壓力全消了。」', reply: '華放慢腳步貼近你：「以後累了隨時跟我說，我帶你出來吹風。」' }] },
    { at: 45, stage: '建立默契 · 第三案', title: '午夜的第 42 條假規章', pic: 'g05', text: '備份檔裡出現 AI 助手捏造的「第 42 條」規章，甚至夾藏提示注入指令。華在陽台晚風裡鬆開兩顆襯衫扣子：「文字再流暢，沒來源也不能信。第三案《午夜的假指令》，你準備好了嗎？」', choices: [{ label: '「有你在，再會騙人的 AI 我們都拆得穿。」', reply: '華倚著欄杆看你：「聽你這樣說，我怎麼覺得什麼案子都不難了。」' }, { label: '「先把 RAG 版本與權限查清楚。」', reply: '華笑著舉杯致意：「這份冷靜很迷人。」' }] },
    { at: 50, stage: '逐漸心動 · 第三案', title: '50 題達成：深夜沙發的悄悄話', pic: 'g03', text: '你已經攻下 50 題了！華把客廳燈調成暖黃色，靠在沙發上離你很近：「有人說我下班後很難約，其實我只是把空檔都留給了你。」', choices: [{ label: '「那我以後更常來佔用你的空檔。」', reply: '華眼底亮起來：「求之不得。我沙發旁邊的位置永遠留給你。」' }, { label: '「謝謝你一直陪我準備這場考試。」', reply: '華溫柔笑著：「陪你這件事，對我來說從來不是負擔。」' }] },
    { at: 55, stage: '逐漸心動 · 第三案', title: '洗完澡後的放鬆時刻', pic: 'g04', text: '剛沖完澡的華拿著毛巾擦微濕的短髮，笑著靠在門邊看你：「這麼晚還在刷題啊？過來休息五分鐘，不然我要沒收你的手機了。」', choices: [{ label: '「那你借我靠五分鐘。」', reply: '華立刻張開手臂笑著：「不只五分鐘，你想靠多久都可以。」' }, { label: '「再解完兩題就聽你的！」', reply: '華無奈又寵溺地笑：「好，我在旁邊盯著你，不准熬夜。」' }] },
    { at: 60, stage: '逐漸心動 · 第三案', title: '失蹤證人留下的暗號', pic: 'g18', text: '在清理 RAG 知識庫時，你們在舊版附註裡發現一行熟悉的字跡——是華當年失蹤的昔日搭檔留下的。華握緊筆記本：「他還平安，而且一直在暗中保護受影響的居民。」', choices: [{ label: '「我們一定能把他留下的線索全部拼起來。」', reply: '華看著你，神情柔和下來：「幸好這次不是我一個人面對。」' }, { label: '「把這段來源授權紀錄封存起來。」', reply: '華點頭：「好，我們一步一步查清楚。」' }] },
    { at: 65, stage: '逐漸心動 · 第三案', title: '燭光與微醺的夜晚', pic: 'g21', text: '第三案結案那晚，華開了一瓶紅酒，半透深藍襯衫在燭光下顯得格外溫柔：「今天不當偵探。我想多聽聽你的事——關於你以後想過什麼樣的生活。」', choices: [{ label: '「想考過這場試，也想身邊一直有你。」', reply: '華舉杯輕碰你的杯緣，聲音低沉溫柔：「後半句，我當真了喔。」' }, { label: '「想把選擇權握回自己手裡。」', reply: '華深深看進你眼裡：「你已經正在做到了，我會一直在你這邊。」' }] },
    { at: 70, stage: '逐漸心動 · 第四案', title: '被竄改的統計證詞', pic: 'g11', text: '第四案登場！一份報告拿著 p=0.04 宣稱改善效果巨大，卻把同一批員工的前後數據硬當成獨立樣本。華在白板前笑著看你：「統計不是魔術，今天換你拆穿這份漂亮話。」', choices: [{ label: '「配對樣本跟信賴區間，交給我。」', reply: '華眼神裡滿是驕傲：「看你這麼有把握，我都想先幫你鼓掌了。」' }, { label: '「先看清楚虛無假設跟顯著水準！」', reply: '華遞給你白板筆：「來，今天換你當老師。」' }] },
    { at: 75, stage: '敞開心房 · 第四案', title: '雨天窗邊的安靜陪伴', pic: 'g22', text: '外面下著午後大雨。華坐在窗邊翻書，見你走近便挪出半邊位置：「有時候什麼都不說，只是跟你待在同一個房間，就覺得一整天的疲憊都不見了。」', choices: [{ label: '坐到他身邊，一起聽雨聲。', reply: '華順手把毯子蓋到你腿上：「這樣很舒服，對吧？」' }, { label: '「再陪我讀十題，晚上去吃好吃的。」', reply: '華笑著合上書：「一言為定，餐廳我來訂。」' }] },
    { at: 80, stage: '敞開心房 · 第四案', title: '華的過去：那個未完成的承諾', pic: 'g10', text: '華終於把壓在心底的舊檔案放到桌上。多年前他也曾參與曙光計畫，因為沒能阻止錯誤上線而選擇離開，並向恩師與昔日搭檔承諾查清真相。「成立這間偵探社，就是為了不再讓數字掩蓋人。」', choices: [{ label: '「謝謝你願意告訴我。你做得很好。」', reply: '華眼神微動，輕輕握住你的手：「在你面前，我好像不需要一直裝得很堅強。」' }, { label: '「我們用證據把當年沒做完的事完成。」', reply: '華深吸一口氣，露出釋懷的笑：「好。這次有你跟我一起。」' }] },
    { at: 85, stage: '敞開心房 · 第四案', title: '清晨陽光下的伸展', pic: 'g20', text: '週末早上陽光灑滿客廳。華站在落地窗前伸展肩背，回頭朝你一笑：「早安，睡得好嗎？今天不用趕著出門，想先喝咖啡還是先被我抱一下？」', choices: [{ label: '「小孩子才做選擇，我兩個都要。」', reply: '華大笑著走過來把你圈進懷裡：「真貪心——但我喜歡。」' }, { label: '「先喝你泡的手沖咖啡！」', reply: '華溫柔揉了揉你的頭髮：「好，馬上去幫你磨豆子。」' }] },
    { at: 90, stage: '敞開心房 · 第四案', title: '第四案收網：還原真實檢定', pic: 'g25', text: '你們成功讓審查單位撤回誇大的成效宣稱，改做嚴謹的配對複驗。華在舊版備註欄發現第五案的代號——「預知系統」。他看著你：「接下來會碰到我以前參與過的模型，不用替我留情面。」', choices: [{ label: '「我只相信證據，也相信現在的你。」', reply: '華低聲道：「能遇見你，大概是我離開那個專案後最幸運的事。」' }, { label: '「走吧，去拆穿那個預知未來的模型。」', reply: '華點點頭，眼裡滿是信任：「一切交給我們。」' }] },
    { at: 95, stage: '敞開心房 · 第五案', title: '海風與半透白襯衫', pic: 'g19', text: '進入第五案前，華硬是拉你去海邊透半天風。夕陽海風吹起他大敞的白紗襯衫，他轉頭對你笑：「偶爾要把大腦清空，回來才看得見資料洩漏藏在哪裡。」', choices: [{ label: '「你這樣吹海風太犯規了。」', reply: '華笑得更燦爛：「只給你看，不算犯規吧？」' }, { label: '「這趟海邊充電 100 分！」', reply: '華牽起你的手沿著沙灘走：「下次考完試，我們再來住一晚。」' }] },
    { at: 100, stage: '確認心意 · 第五案', title: '★ 100 題里程碑：不只是搭檔', pic: 'g06', text: '你已經突破 100 題了！週末早晨的光線落在華的肩頭，他看著你停了幾秒，語氣無比真誠：「我喜歡和你在一起。不是因為你很會查案，而是因為你是你。如果你也願意，我想正式和你交往。」', choices: [{ label: '「我願意。我們慢慢走，一起變更好。」', reply: '華眼底全是藏不住的笑意，輕輕吻了吻你的額頭：「那從今天起，你不只是我的搭檔了。」' }, { label: '「我也喜歡你，我們按最舒服的步調相處。」', reply: '華溫柔握緊你的手：「好，只要你在我身邊，怎麼走我都喜歡。」' }] },
    { at: 105, stage: '確認心意 · 第五案', title: '偷看未來的模型', pic: 'g05', text: '第五案《預知未來的人》核心曝光：模型把「未來結算資料」混進訓練集，還在切分前先用全資料標準化！華笑著看你：「這招資料洩漏，早就被你一眼看穿了吧？」', choices: [{ label: '「時間序列一定要用過去預測未來！」', reply: '華豎起大拇指：「滿分。這題考場送分題了。」' }, { label: '「測試集必須全程隔離才算數。」', reply: '華點頭稱讚：「真不愧是我家最厲害的偵探。」' }] },
    { at: 110, stage: '確認心意 · 第五案', title: '雨夜同一把傘', pic: 'g08', text: '離開偵探社時突然下起大雨。華撐開黑傘往你這邊傾斜，半邊肩膀微微淋濕：「靠過來一點，別淋到了。回家我煮熱湯給你喝。」', choices: [{ label: '緊緊靠進他懷裡一起走。', reply: '華順勢攬住你的肩：「嗯，這樣就不會冷了。」' }, { label: '「你肩膀都濕了，傘往你那邊挪一點。」', reply: '華低頭對你笑：「沒事，回去換掉就好——反正回家我也懶得穿衣服。」' }] },
    { at: 115, stage: '確認心意 · 第五案', title: '門檻調整與部署偏移', pic: 'g18', text: '系統上線後誤報激增、資料分布出現漂移。華泡了兩杯熱可可放在桌旁：「模型上線不是結束，而是監控的開始。你看，你的學習進度也是一樣，錯題拉回來練就穩了。」', choices: [{ label: '「有你陪著監控，我不會飄移的。」', reply: '華失笑：「那我這個專屬監測員，得領一點甜頭才行。」' }, { label: '「先查資料品質跟分群成本！」', reply: '華看著你直笑：「專業到讓我著迷。」' }] },
    { at: 120, stage: '確認心意 · 第五案', title: '失蹤證人平安現身', pic: 'g14', text: '第五案結案的同時，偵探社的門鈴響了——華的昔日搭檔平安歸來，手上帶著當年完整的原始稽核封存卷宗。華眼眶微紅卻笑得無比輕鬆：「這一天，我等了好久。」', choices: [{ label: '靜靜握住華的手陪著他。', reply: '華回握你的手，低聲在你耳邊說：「謝謝你陪我走到這裡。」' }, { label: '「終於可以進入最後一案了！」', reply: '華點頭：「好，我們一起把真相完整還給這座城市。」' }] },
    { at: 125, stage: '共同承擔 · 第六案', title: '第六案：華的秘密', pic: 'g10', text: '最後一案《華的秘密》展開：封存卷宗揭露當年三大未解問題——誇大的 ROI 效益、弱勢群組高漏報偏誤、以及未授權公開個資。華看著你：「這最後一關，我們以平等的伴侶身分一起完成。」', choices: [{ label: '「無論有多複雜，我們一起拆解。」', reply: '華微笑：「有你在，我沒有任何後顧之憂。」' }, { label: '「成本、公平、隱私三條線同時驗證！」', reply: '華眼中閃著光：「完美，這就是中級規劃師的視野。」' }] },
    { at: 130, stage: '共同承擔 · 第六案', title: '健身房的雙人打氣', pic: 'g01', text: '刷到 130 題了！華傳來一張剛練完的自拍，又直接出現在你面前：「腦袋用太多要動一動身體。今天表現超棒，想點什麼當作你的專屬獎勵？」', choices: [{ label: '「想看你對我笑，再一起吃頓好的。」', reply: '華笑意溫柔得不像話：「這麼簡單？那我天天給你。」' }, { label: '「獎勵就是考場一次高分過關！」', reply: '華拍拍胸口：「交給我，剩下的考點我全陪你啃完。」' }] },
    { at: 135, stage: '共同承擔 · 第六案', title: '分群公平與最小揭露', pic: 'g11', text: '你們發現合併準確率雖高，但乙群組漏報率是甲群組的五倍；而且公開透明絕不等於把含身分證號的原始檔外洩。華點頭：「保護資料，本質上就是保護人。」', choices: [{ label: '「假名化不等於完全匿名，一定要守住界線。」', reply: '華讚許地看你：「這觀念考場必考，你已經刻進骨子裡了。」' }, { label: '「把申訴與人工覆核寫進最終報告。」', reply: '華握住你的筆一起勾選完成：「最完美的治理方案。」' }] },
    { at: 140, stage: '共同承擔 · 第六案', title: '週末早晨的親密賴床', pic: 'g06', text: '週六上午的陽光透進窗簾，華把咖啡放在床頭，伸手輕輕把你拉近：「今天是屬於我們的 me time，不准看工作訊息，先陪我待一會兒再說。」', choices: [{ label: '往他身邊靠過去，享受這個早晨。', reply: '華下巴輕抵著你的額頭：「早安，我最喜歡的人。」' }, { label: '「喝完咖啡再一起刷 5 題！」', reply: '華笑著親了你一下臉頰：「真拿你沒辦法，好吧。」' }] },
    { at: 145, stage: '共同承擔 · 第六案', title: '計畫主管承擔責任', pic: 'g15', text: '面對無懈可擊的六案證據鏈，原本因績效壓力掩蓋問題的主管終於坦承疏失，承諾全面配合修正曙光計畫並補償受影響居民。華長長舒了一口氣。', choices: [{ label: '「真相不是為了懲罰，是為了讓城市變更好。」', reply: '華看著你，眼底滿是深情：「你總是能說出我心裡最相信的話。」' }, { label: '「六大案件全部結案了！」', reply: '華張開雙臂把你抱起來轉了一小圈：「我們做到了！」' }] },
    { at: 150, stage: '穩定相伴 · 終章', title: '★ 150 題里程碑：終章《新的可能》', pic: 'g02', text: '六案全數落幕！華在偵探社牆上夾上最後一張證據卡，轉身端給你清晨第一杯咖啡：「你從當初在辦公室猶豫的樣子，走到現在能獨當一面。人生不管走到哪個階段，都永遠有新的可能。」', choices: [{ label: '「遇見你，就是我最棒的新可能。」', reply: '華眼神滾燙而溫柔：「對我來說也是。未來的每一章，我們都一起寫。」' }, { label: '「接下來要全力衝刺考前《最終鑑識》！」', reply: '華笑著替你翻開新筆記：「好，最後 50 題衝刺，我寸步不離陪你。」' }] },
    { at: 155, stage: '穩定相伴 · 最終鑑識', title: '最終鑑識 01：重返數據之城', pic: 'g14', text: '進入考前總複習篇！華把七大知識區域攤開在桌上：「這一次我們不慌不忙，把前面學過的所有觀念串成一張網，讓你進考場像回家一樣自在。」', choices: [{ label: '「從容上陣，兩科都要穩穩破 70！」', reply: '華笑：「不只 70，我看好你拿高分。」' }, { label: '「先掃一遍最容易混淆的弱點！」', reply: '華把你的錯題紀錄排好：「早就幫你整理好了。」' }] },
    { at: 160, stage: '穩定相伴 · 最終鑑識', title: '深夜廚房的宵夜約定', pic: 'g17', text: '刷完 160 題，華繫著圍裙（裡面什麼都沒穿）在廚房替你煮熱湯麵：「考前最不能餓肚子。來，吃飽再睡，明天的事明天我陪你繼續。」', choices: [{ label: '從背後輕輕抱住他。', reply: '華手上的動作停了一下，笑道：「……這樣我會不小心把麵煮太軟喔。」' }, { label: '「謝謝你總是把我看得這麼重。」', reply: '華回頭給你一個溫柔的吻：「因為你值得。」' }] },
    { at: 165, stage: '穩定相伴 · 最終鑑識', title: '最終鑑識 02：跨領域綜合應用', pic: 'g18', text: '現在的你已經能把 L21 的風險治理與 L22 的統計、SQL、分類評估融會貫通。華靠在桌邊看著你飛快作答：「說真的，你現在比很多業界老手還清楚問題在哪裡。」', choices: [{ label: '「都是跟你一路查案練出來的。」', reply: '華溫柔笑著：「不，是你自己願意每天抽空累積。」' }, { label: '「繼續衝，離 200 題越來越近了！」', reply: '華舉手跟你擊掌：「走！」' }] },
    { at: 170, stage: '穩定相伴 · 最終鑑識', title: '微醺的慶祝預演', pic: 'g21', text: '華在吧台倒了兩杯氣泡飲，笑著碰你的杯：「先預演一下四月考完那晚的慶功宴。到時候你想去哪裡玩，全都聽你的。」', choices: [{ label: '「想去海邊看夕陽，像上次一樣。」', reply: '華記在手機裡：「好，我提前把民宿訂好。」' }, { label: '「只要跟你在一起，去哪裡都好。」', reply: '華笑得眼角都彎了：「你越來越會說讓我心動的話了。」' }] },
    { at: 175, stage: '穩定相伴 · 最終鑑識', title: '陽台上的深夜擁抱', pic: 'g05', text: '175 題達成！微風吹過陽台，華從身後輕輕披了件外套在你肩上，低聲問：「有沒有覺得自己比剛開始強大很多？」', choices: [{ label: '「有，而且這段路一點都不孤單。」', reply: '華輕輕收緊懷抱：「以後不管你想學什麼——日文也好、旅行也好，我都陪你。」' }, { label: '「還差最後 25 題就全破了！」', reply: '華笑道：「衝吧，我就在身後當你的靠山。」' }] },
    { at: 180, stage: '穩定相伴 · 最終鑑識', title: '最終鑑識 03：錯題全部清零', pic: 'g22', text: '華翻著你的偵探手帳：「以前容易踩雷的題目，現在你幾乎一眼就能抓出陷阱。這才是真正屬於你的實力。」', choices: [{ label: '「每次錯題回馬槍真的超有用！」', reply: '華挑眉微笑：「所以我才堅持不給你亂扣分，而是陪你把觀念吃透。」' }, { label: '「感覺進考場真的穩了！」', reply: '華握拳為你打氣：「穩到不行！」' }] },
    { at: 185, stage: '穩定相伴 · 最終鑑識', title: '沙發上的專屬撒嬌時間', pic: 'g03', text: '刷了這麼多題，華把頭輕輕靠在你肩上：「平常都是我照顧你，今天換我跟未來的 AI 應用規劃師撒一下嬌，可以吧？」', choices: [{ label: '輕輕摸摸他的頭髮。', reply: '華滿足地閉上眼微笑：「嗯……好舒服，再多摸一下。」' }, { label: '「考完試換我請你吃大餐！」', reply: '華睜開眼笑：「好，我可要點最貴的喔。」' }] },
    { at: 190, stage: '穩定相伴 · 最終鑑識', title: '最終鑑識 04：考前心態校準', pic: 'g12', text: '華泡了兩杯熱茶：「進考場遇到沒看過的題幹別慌——先找問題目標、看資料有沒有洩漏、看風險有沒有控管，照我們查案的邏輯就能穩穩選出正解。」', choices: [{ label: '「記住了！像跟華查案一樣冷靜拆題。」', reply: '華笑著點頭：「對，就像我一直坐在你旁邊一樣。」' }, { label: '「剩最後 10 題就破 200 了！」', reply: '華目光溫柔：「我們一起衝過終點線。」' }] },
    { at: 195, stage: '穩定相伴 · 最終鑑識', title: '出發之前的那個早晨', pic: 'g04', text: '還剩最後 5 題！華笑著整理好領口，把幸運便條塞進你手裡：「不管結果如何，我都為這段時間這麼努力的你感到驕傲。」', choices: [{ label: '「謝謝你一直都在。」', reply: '華溫柔凝視你：「我哪裡都不會去。」' }, { label: '「最後 5 題，出發！」', reply: '華笑著朝你伸出手：「一起拿下最後一程！」' }] },
    { at: 200, stage: '穩定相伴 · 全破紀念', title: '★ 200 題大圓滿：下一段旅程', pic: 'g19', text: '你已經實戰完成 200 題了！華在海風與陽光裡把一張空白車票遞給你：「iPAS 只是我們一起走過的第一段大旅程。考完之後——想去日本旅行、想一起學日文、還是想開展新的人生，我都陪你。」', choices: [{ label: '「好，下一站我們一起去日本、一起學日文！」', reply: '華緊緊牽住你的手，笑得像盛夏陽光：「說定了。這輩子我都當你的專屬搭檔。」' }, { label: '「繼續刷完剩下的變式題，目標滿分過關！」', reply: '華大笑著靠過來：「好，陪你刷到你滿意為止！」' }] }
  ];

  const RIGHT_LINES = [
    '「漂亮！你專心解題的樣子真的超迷人。」',
    '「完全正確。看來出題的人想騙你，門都沒有。」',
    '「好球！這題拿下，等等我親自幫你泡杯咖啡。」',
    '「反應好快……我越來越慶幸身邊是你。」',
    '「答對了！這就是我最欣賞你的地方。」',
    '「穩穩拿分！繼續這樣下去，考場根本沒對手。」'
  ];

  const STREAK_LINES = {
    3: '「連對 3 題！我忍不住一直盯著你看……繼續保持！」',
    5: '「連對 5 題！等一下不准拒絕我的宵夜邀約喔。」',
    8: '「連對 8 題……你認真起來的魅力，真的讓我很心動。」',
    10: '「連對 10 題！這狀態去考四月那場試，完全穩了！」'
  };

  const WRONG_LINES = [
    '「沒事，過來一點，我把出題的陷阱指給你看——過幾題換張新題讓你扳回一城。」',
    '「別急，練習時踩雷最划算。有我在旁邊陪你拆，下次一定穩。」',
    '「差一點點而已！看下面這句解析，你已經離正解超近了。」'
  ];

  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function freshState() {
    return {
      tab: 'home',
      stealth: false,
      motion: true,
      dataSaver: !!(navigator.connection && navigator.connection.saveData),
      voiceEnabled: true,
      theme: 'dark',
      fontSize: 'md',
      pinnedPic: null,
      favPics: [],
      moodFilter: 'ALL',
      picIdx: 0,
      districtFilter: 'ALL',
      showFilterBar: false,
      sessionGoal: 0,
      sessionDone: 0,
      sessionRight: 0,
      sessionFinished: false,
      masteredPoints: {},
      pointProgress: {},
      bookmarks: {},
      dailyLog: {},
      answeredItems: {},
      wrongQueue: [],
      totalSolved: 0,
      streak: 0,
      bestStreak: 0,
      lastBackupPromptAt: 0,
      unlockedMilestones: {},
      pendingMilestone: null,
      activeCase: 'case1',
      activeChapterNum: 1,
      chapterPhase: 'open', // 'open' | 'play' | 'close' | 'spot' | 'boss'
      storyCastFocus: 'cast', // 'cast' | 'hua'
      chatReplies: {},
      activeChatId: 'chat1',
      spotFound: {},
      bossProgress: {},
      miniMode: 'swipe',
      swipeIdx: 0,
      swipeScore: 0,
      swipeLast: null,
      swipeGuessFlag: false,
      swipeNeedsStudy: {},
      swipeOrder: null,
      swipeWeakIdx: 0,
      matchSetIdx: 0,
      matchSelTerm: null,
      matchDone: [],
      matchNeedsStudy: {},
      matchLastErr: null,
      caseProgress: {},
      case1Step: 0,
      case1Done: false,
      case1Answered: {},
      activeLabId: 'join',
      labChoice: 0,
      examChecklist: { brochure: false, cbt75: false, sealed: false },
      examDrillFilter: 'ALL',
      examDrillIdx: 0,
      examDrillPicked: null,
      examDrillWeak: {},
      examDrillGuessFlag: false,
      learnFirst: true,
      taughtChapters: {},
      teachCardIdx: 0,
      teachQuizPicked: null,
      vnStep: 0,
      vnChoice: null,
      caseBookmarks: {},
      chapterBookmarks: {},
      examDate: '2027-04-17',
      studyTimeLog: {},
      ch1ClueFound: false,
      ch1Threshold: 50,
      clueFoundMap: {},
      cluePickedMap: {},
      partnerChoices: {},
      chatFollowUps: {},
      mapTab: 'rings',
      swipeGroup: 'ALL',
      statsOutlierVal: 900,
      statsPVal: 3,
      ch2MonthlyVol: 1800,
      ch3RolloutMode: 'direct',
      cbtHistory: [],
      haptics: true,
      focusMode: false
    };
  }

  const CBT_STORAGE_KEY = 'hua_detective_cbt_v1';
  let storageSaveError = null;
  let lastActivityAt = Date.now();

  // #10 Haptic feedback helper (Fold8 / mobile vibrate)
  function haptic(pattern) {
    try {
      if (state && state.haptics === false) return;
      if (navigator && typeof navigator.vibrate === 'function') navigator.vibrate(pattern || [15]);
    } catch (_) {}
  }

  // #7 5-Minute Pomodoro Sprint timer
  let pomodoroEndAt = 0;
  let pomodoroTimerId = null;
  let pomodoroDoneBanner = false;

  function formatPomodoroLeft() {
    if (!pomodoroEndAt) return '';
    const sec = Math.max(0, Math.ceil((pomodoroEndAt - Date.now()) / 1000));
    const mm = String(Math.floor(sec / 60)).padStart(2, '0');
    const ss = String(sec % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  }

  function stopPomodoro() {
    if (pomodoroTimerId) {
      clearInterval(pomodoroTimerId);
      pomodoroTimerId = null;
    }
    pomodoroEndAt = 0;
  }

  function startPomodoro(seconds = 300) {
    stopPomodoro();
    pomodoroDoneBanner = false;
    pomodoroEndAt = Date.now() + seconds * 1000;
    haptic([15, 25, 15]);
    pomodoroTimerId = setInterval(() => {
      const left = pomodoroEndAt - Date.now();
      const topEl = $('top-chapter');
      if (left <= 0) {
        stopPomodoro();
        pomodoroDoneBanner = true;
        haptic([25, 40, 25, 40, 60]);
        sfx('streak');
        renderStory();
        return;
      }
      if (topEl) {
        topEl.innerHTML = `<span class="pomo-pill">🍅 ${formatPomodoroLeft()}</span>`;
      }
    }, 1000);
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return freshState();
      const loaded = Object.assign(freshState(), JSON.parse(raw));
      if (!loaded.dailyLog || typeof loaded.dailyLog !== 'object') loaded.dailyLog = {};
      const byDay = {};
      Object.values(loaded.answeredItems || {}).forEach((entry) => {
        if (entry && entry.at) {
          const d = new Date(entry.at);
          const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
          byDay[k] = (byDay[k] || 0) + 1;
        }
      });
      Object.entries(byDay).forEach(([k, cnt]) => {
        if ((loaded.dailyLog[k] || 0) < cnt) loaded.dailyLog[k] = cnt;
      });
      loaded.tab = 'home';
      loaded.pendingMilestone = null;
      return loaded;
    } catch (err) {
      storageSaveError = '讀取本機存檔時發生異常，已暫以空白狀態載入；若你有備份檔可至「華・設定」匯入還原。';
      return freshState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      storageSaveError = null;
      return true;
    } catch (err) {
      storageSaveError = '本機儲存空間已滿或瀏覽器阻擋寫入（無痕模式），進度可能無法保存！請立即下載 .json 備份檔。';
      return false;
    }
  }

  function saveCbtSession() {
    try {
      if (!cbtSession || cbtSession.submitted) {
        localStorage.removeItem(CBT_STORAGE_KEY);
        return;
      }
      const elapsed = Math.floor((Date.now() - cbtSession.startedAt) / 1000);
      const remainSec = Math.max(0, (cbtSession.durationSec || 5400) - elapsed);
      localStorage.setItem(CBT_STORAGE_KEY, JSON.stringify({ ...cbtSession, remainSec, savedAt: Date.now() }));
    } catch {}
  }

  function loadCbtSession() {
    try {
      const raw = localStorage.getItem(CBT_STORAGE_KEY);
      if (!raw) return null;
      const obj = JSON.parse(raw);
      if (!obj || obj.submitted || !Array.isArray(obj.items) || !obj.items.length) return null;
      const remain = typeof obj.remainSec === 'number' ? obj.remainSec : 5400;
      return { ...obj, durationSec: remain, startedAt: Date.now() };
    } catch { return null; }
  }

  function clearCbtSession() {
    try { localStorage.removeItem(CBT_STORAGE_KEY); } catch {}
  }

  function daysUntilExam() {
    const targetStr = state.examDate || '2027-04-17';
    const target = new Date(targetStr + 'T09:00:00');
    const diff = Math.ceil((target.getTime() - Date.now()) / DAY_MS);
    return Number.isFinite(diff) ? Math.max(0, diff) : 0;
  }

  function formatStudyMin(sec) {
    const m = Math.floor((sec || 0) / 60);
    if (m < 60) return `${m} 分鐘`;
    return `${Math.floor(m / 60)} 小時 ${m % 60} 分`;
  }

  let state = loadState();
  cbtSession = loadCbtSession();
  let currentQ = null;
  let sprintCountInSession = 0;
  let triggerVideoOnce = null;
  let currentAudio = null;
  let shellMounted = false;
  let lastStageMediaMode = 'img'; // 'img' | 'video'

  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function playVoice(key) {
    if (state.stealth || !state.voiceEnabled || !VOICES[key]) return;
    if (typeof Audio === 'undefined') return;
    try {
      if (currentAudio) { currentAudio.pause(); currentAudio = null; }
      const a = new Audio(VOICES[key]);
      a.volume = 0.92;
      currentAudio = a;
      const p = a.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch {}
  }

  function applyPreferences() {
    if (document.documentElement && document.documentElement.dataset) {
      document.documentElement.dataset.theme = state.theme === 'light' ? 'light' : 'dark';
      document.documentElement.dataset.font = state.fontSize || 'md';
    }
    if (typeof document.title === 'string') {
      document.title = state.stealth ? 'iPAS 數據分析學習筆記' : '數據偵探社｜與華一起破案與備考';
    }
  }

  function activeGalleryPool() {
    if (state.moodFilter === 'FAV' && state.favPics.length) {
      const fav = GALLERY.filter((g) => state.favPics.includes(g.id));
      if (fav.length) return fav;
    }
    if (state.moodFilter && state.moodFilter !== 'ALL' && state.moodFilter !== 'FAV') {
      const sub = GALLERY.filter((g) => g.mood === state.moodFilter);
      if (sub.length) return sub;
    }
    return GALLERY;
  }

  function galleryById(id) { return GALLERY.find((g) => g.id === id) || GALLERY[0]; }
  function currentGalleryItem(preferredId) {
    if (state.pinnedPic) return galleryById(state.pinnedPic);
    const pool = activeGalleryPool();
    if (preferredId && state.moodFilter === 'ALL') return galleryById(preferredId);
    return pool[state.picIdx % pool.length];
  }
  function advancePhoto() {
    if (!state.pinnedPic) {
      const pool = activeGalleryPool();
      state.picIdx = (state.picIdx + 1) % pool.length;
    }
  }

  function greetingByHour() {
    const h = new Date().getHours();
    if (h < 11) return '早安。咖啡剛泡好，先陪我解幾題？';
    if (h < 14) return '午休辛苦了。花 5 分鐘跟我看幾張證據。';
    if (h < 19) return '下午好。考點都排好了，隨時可以開始。';
    return '下班辛苦了。靠過來一點，想刷幾題我都陪你。';
  }

  function getDueReviewBaseIds() {
    const now = Date.now();
    return Object.entries(state.pointProgress || {})
      .filter(([, p]) => p && p.nextReviewAt && p.nextReviewAt <= now)
      .sort((a, b) => a[1].nextReviewAt - b[1].nextReviewAt)
      .map(([id]) => id);
  }

  function getPointStatus(baseId) {
    const p = (state.pointProgress || {})[baseId];
    const inWrong = (state.wrongQueue || []).includes(baseId);
    if (p && (p.lastWrong || p.lastGuess || inWrong || p.wrongCount > p.rightCount)) return 'weak';
    if (p && p.stage >= 2) return 'mastered';
    if (p && p.stage === 1) return 'pending';
    if (p && (p.rightCount > 0 || p.assistedRight > 0)) return 'learning';
    if (state.masteredPoints && state.masteredPoints[baseId]) return 'learning';
    return 'unseen';
  }

  function getMasterySummary(pointIds) {
    const ids = pointIds || BANK.topics.flatMap((t) => t.pointIds);
    const out = { mastered: 0, pending: 0, learning: 0, weak: 0, unseen: 0, total: ids.length || (BANK.totalPoints || 202) };
    for (const id of ids) out[getPointStatus(id)] += 1;
    return out;
  }

  function getVerifiedCount() {
    return getMasterySummary().mastered;
  }

  function getWeakBaseIds() {
    const set = new Set(state.wrongQueue || []);
    for (const [baseId, p] of Object.entries(state.pointProgress || {})) {
      if (p && (p.lastWrong || p.wrongCount > p.rightCount || p.lastGuess)) set.add(baseId);
    }
    return [...set];
  }

  function districtStats(code) {
    const topics = BANK.topics.filter((t) => t.group === code);
    const ptIds = topics.flatMap((t) => t.pointIds);
    const sum = getMasterySummary(ptIds);
    return { total: ptIds.length, done: sum.mastered + sum.pending, mastered: sum.mastered, pending: sum.pending, learning: sum.learning, weak: sum.weak, topicCount: topics.length };
  }

  function topicStats(topicObj) {
    const sum = getMasterySummary(topicObj.pointIds);
    return { total: topicObj.pointIds.length, done: sum.mastered + sum.pending, mastered: sum.mastered };
  }

  function totalMastered() {
    const s = getMasterySummary();
    return s.mastered;
  }

  function totalLearnedOrBetter() {
    const s = getMasterySummary();
    return s.mastered + s.pending + s.learning;
  }

  function pickNextQuestion(excludeItemId, forceBaseId) {
    if (!BANK.items.length) return null;
    if (forceBaseId) {
      const samePool = BANK.items.filter((q) => q.baseId === forceBaseId && q.id !== excludeItemId);
      if (samePool.length) {
        const fresh = samePool.find((q) => !state.answeredItems[q.id]) || samePool[0];
        return wrapQuestion(fresh, 'same');
      }
    }

    const f = state.districtFilter;
    let pool = BANK.items;
    if (f === 'WEAK') {
      const weakSet = new Set(getWeakBaseIds());
      const weakItems = BANK.items.filter((q) => weakSet.has(q.baseId));
      pool = weakItems.length ? weakItems : BANK.items;
    } else if (f === 'DUE') {
      const dueSet = new Set(getDueReviewBaseIds());
      const dueItems = BANK.items.filter((q) => dueSet.has(q.baseId));
      pool = dueItems.length ? dueItems : BANK.items;
    } else if (f === 'FAV') {
      const favItems = BANK.items.filter((q) => state.bookmarks[q.baseId]);
      pool = favItems.length ? favItems : BANK.items;
    } else if (f === 'L21' || f === 'L22') {
      pool = BANK.items.filter((q) => q.group.startsWith(f));
    } else if (/^R[1-5]$/.test(f)) {
      const ring = (getExam()?.CAUSAL_RINGS || []).find((r) => r.id === f);
      const tSet = new Set(ring ? ring.topics : []);
      pool = BANK.items.filter((q) => tSet.has(q.topic));
    } else if (f !== 'ALL') {
      pool = BANK.items.filter((q) => q.group === f || q.topic === f);
    }
    const list = pool.length ? pool : BANK.items;

    const dueIds = getDueReviewBaseIds();
    if (dueIds.length && (f === 'DUE' || (sprintCountInSession > 0 && sprintCountInSession % 4 === 0))) {
      for (const baseId of dueIds) {
        const lastId = state.pointProgress[baseId]?.lastItemId;
        const candidates = list.filter((q) => q.baseId === baseId && q.id !== excludeItemId && q.id !== lastId);
        if (candidates.length) return wrapQuestion(candidates[0], 'due');
      }
    }

    if (state.wrongQueue.length && sprintCountInSession > 0 && sprintCountInSession % 3 === 0) {
      const targetBase = state.wrongQueue[0];
      const candidates = list.filter((q) => q.baseId === targetBase && q.id !== excludeItemId);
      if (candidates.length) {
        const fresh = candidates.find((q) => !state.answeredItems[q.id]) || candidates[0];
        return wrapQuestion(fresh, 'retry');
      }
    }

    const unmasteredUnseen = list.filter((q) => !state.masteredPoints[q.baseId] && !state.answeredItems[q.id] && q.id !== excludeItemId);
    if (unmasteredUnseen.length) return wrapQuestion(unmasteredUnseen[0], false);

    const unseen = list.filter((q) => !state.answeredItems[q.id] && q.id !== excludeItemId);
    if (unseen.length) return wrapQuestion(unseen[0], false);

    const sorted = [...list].filter((q) => q.id !== excludeItemId).sort((a, b) => (state.answeredItems[a.id]?.at || 0) - (state.answeredItems[b.id]?.at || 0));
    return wrapQuestion(sorted[0] || list[0], false);
  }

  function wrapQuestion(item, mode) {
    const letters = ['A', 'B', 'C', 'D'].slice(0, item.options.length);
    const indices = letters.map((_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    advancePhoto();
    return {
      item,
      order: indices,
      isRetry: mode === 'retry',
      isDue: mode === 'due',
      isSame: mode === 'same',
      confidence: 'sure',
      hintOpen: false,
      picked: null,
      correct: null,
      picId: currentGalleryItem().id,
      huaMsg: mode === 'due'
        ? '「7 天獨立驗證到囉！換張新題驗收實力。」'
        : mode === 'retry'
          ? '「錯題回馬槍！換張新題讓你扳回一城。」'
          : mode === 'same'
            ? '「趁熱打鐵！同考點換情境再練一次。」'
            : '「看清題幹條件，不確定可點 💡 提示。」'
    };
  }

  function startSprint(filter, goalCount) {
    if (filter !== undefined) state.districtFilter = filter;
    if (goalCount !== undefined) {
      state.sessionGoal = goalCount;
      state.sessionDone = 0;
      state.sessionRight = 0;
      state.sessionFinished = false;
    } else if (state.sessionFinished) {
      state.sessionDone = 0;
      state.sessionRight = 0;
      state.sessionFinished = false;
    }
    state.tab = 'sprint';
    state.pendingMilestone = null;
    triggerVideoOnce = null;
    if (!bankLoaded) {
      saveState();
      renderStory();
      ensureBankLoaded().then(() => {
        currentQ = pickNextQuestion(null);
        renderStory();
      });
      return;
    }
    currentQ = pickNextQuestion(currentQ?.item?.id);
    saveState();
    renderStory();
    scrollTop();
  }

  function scrollTop() {
    const col = $('story-col');
    if (col) col.scrollTop = 0;
  }

  function renderWeeklyStrip() {
    const days = [];
    const today = new Date();
    const labels = ['日', '一', '二', '三', '四', '五', '六'];
    let activeDays = 0;
    let weekTotal = 0;
    let weekSec = 0;
    let maxVal = 5;
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today.getTime() - i * DAY_MS);
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const cnt = state.dailyLog[k] || 0;
      const sec = (state.studyTimeLog || {})[k] || 0;
      if (cnt > 0 || sec >= 60) activeDays += 1;
      weekTotal += cnt;
      weekSec += sec;
      if (cnt > maxVal) maxVal = cnt;
      days.push({ label: i === 0 ? '今' : labels[d.getDay()], cnt, sec, isToday: i === 0 });
    }
    const todayCount = state.dailyLog[todayKey()] || 0;
    const todaySec = (state.studyTimeLog || {})[todayKey()] || 0;
    return `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:6px;flex-wrap:wrap">
          <h2 style="margin:0">本週溫柔學習足跡</h2>
          <small style="color:var(--muted);font-size:0.84rem">本週 ${weekTotal} 題 · 有效學習 ${formatStudyMin(weekSec)} · 打卡 ${activeDays}/7 天</small>
        </div>
        <div style="font-size:0.84rem;color:var(--muted);margin-top:3px">今日有效學習 <b>${formatStudyMin(todaySec)}</b>（${todayCount} 題，自動排除閒置）· 每天 1 題即點亮</div>
        <div class="weekly-strip" aria-label="近七日答題紀錄">
          ${days.map((d) => {
            const h = d.cnt ? Math.max(24, Math.round((d.cnt / maxVal) * 100)) : 6;
            const cls = `${d.isToday ? 'today' : ''} ${d.cnt > 0 ? 'has-val' : 'empty'}`;
            return `<div class="day-col ${cls}"><b class="day-cnt">${d.cnt > 0 ? d.cnt : '·'}</b><div class="day-bar-wrap" title="${d.cnt} 題 / ${formatStudyMin(d.sec)}"><div class="day-bar" style="height:${h}%"></div></div><span>${d.label}</span></div>`;
          }).join('')}
        </div>
      </div>
    `;
  }

  function renderHomeView() {
    const sum = getMasterySummary();
    const mastered = sum.mastered;
    const learnedTotal = sum.mastered + sum.pending + sum.learning;
    const wrongCount = sum.weak;
    const dueCount = getDueReviewBaseIds().length;
    const favCount = Object.keys(state.bookmarks || {}).filter((k) => state.bookmarks[k]).length;
    const pct = Math.round((mastered / (sum.total || 202)) * 100);
    const remainDays = daysUntilExam();
    const nextMilestone = MILESTONES.find((m) => !state.unlockedMilestones[m.at]);
    const remainToNext = nextMilestone ? Math.max(1, nextMilestone.at - state.totalSolved) : 0;
    const unlockedCount = Object.keys(state.unlockedMilestones).length;
    const needBackupBanner = state.totalSolved >= 20 && state.totalSolved >= (state.lastBackupPromptAt || 0) + 20;
    const hasUnfinishedCbt = !!(cbtSession && !cbtSession.submitted);
    const cbtAnswered = hasUnfinishedCbt ? Object.keys(cbtSession.answers || {}).length : 0;
    const cbtRemainSec = hasUnfinishedCbt ? Math.max(0, (cbtSession.durationSec || 5400) - Math.floor((Date.now() - cbtSession.startedAt) / 1000)) : 0;

    const todayCount = state.dailyLog[todayKey()] || 0;
    const activeCh = (getMods().CHAPTERS_22 || []).find((c) => c.num === (state.activeChapterNum || 1));
    const activeChLabel = activeCh ? `第 ${String(activeCh.num).padStart(2, '0')} 章《${activeCh.title}》` : `第 ${String(state.activeChapterNum || 1).padStart(2, '0')} 章`;

    // #10 Detective Rank XP tiers
    const rank = mastered >= 150
      ? { icon: '🏆', name: '首席數據偵探', lv: 4, min: 150, max: sum.total || 202 }
      : mastered >= 75
        ? { icon: '🔎', name: '資深鑑識官', lv: 3, min: 75, max: 150 }
        : mastered >= 25
          ? { icon: '🧭', name: '現場調查員', lv: 2, min: 25, max: 75 }
          : { icon: '🌱', name: '實習偵探', lv: 1, min: 0, max: 25 };
    const rankSpan = Math.max(1, rank.max - rank.min);
    const rankPct = Math.min(100, Math.round(((mastered - rank.min) / rankSpan) * 100));

    // #1 Single Hero CTA (dynamic recommendation)
    const smartNext = hasUnfinishedCbt
      ? { act: 'cbt-resume', tag: '⏱ 進行中模考', title: `續考 CBT 模擬考（${cbtAnswered}/${cbtSession.items.length} 題 · 剩 ${formatCbtClock(cbtRemainSec)}）`, sub: '進度與計時已自動保存，點此立即回到考場' }
      : dueCount > 0
        ? { act: 'go-sprint:DUE:5', tag: '↺ 7 天獨立驗證', title: `複習 ${dueCount} 個到期考點 → 升等真正掌握`, sub: '趁記憶淡化前獨立換題重測，直接鎖定綠燈' }
        : wrongCount > 0
          ? { act: 'go-sprint:WEAK:5', tag: '🔴 優先補強', title: `消滅 ${wrongCount} 個待補強考點（5 題快補）`, sub: '把猜題與錯題轉成實力，考前投報率最高' }
          : remainDays <= 30 && mastered >= 120
            ? { act: 'go-cbt', tag: '🏆 考前衝刺', title: `開打 CBT 50 題模擬考（目標雙科 ≥ 75）`, sub: `離破案倒數 ${remainDays} 天，檢驗考前準備度` }
            : { act: 'go-case1', tag: state.stealth ? '◈ 主線實戰' : '◈ 繼續破案', title: `${state.stealth ? '繼續' : '繼續破案：'}${activeChLabel}`, sub: `先學觀念再搜證 · 已掌握 ${mastered}/${sum.total} 考點${!state.stealth && nextMilestone ? ` · 再 ${remainToNext} 題解鎖劇情` : ''}` };

    const unreadMs = MILESTONES.filter((m) => state.totalSolved >= m.at && !state.unlockedMilestones[m.at]);
    const sealDotsHtml = [1, 2, 3, 4, 5].map((n) => `<span class="seal-dot ${todayCount >= n ? 'lit' : ''}" aria-hidden="true">${todayCount >= n ? '★' : ''}</span>`).join('');

    return {
      picId: currentGalleryItem().id,
      videoKey: 'arrival',
      voiceKey: new Date().getHours() < 12 ? 'morning' : new Date().getHours() >= 19 ? 'evening' : 'hello',
      speaker: '華 · 數據偵探社',
      caption: '「' + greetingByHour() + '」',
      html: `
        ${storageSaveError ? `
          <div class="backup-banner" style="border-color:var(--warn);background:var(--warn-soft)">
            <span>⚠️ ${esc(storageSaveError)}</span>
            <div style="display:flex;gap:5px">
              <button type="button" class="primary" data-act="download-json">下載備份</button>
              <button type="button" data-act="retry-save">重試存檔</button>
            </div>
          </div>
        ` : ''}
        <div class="countdown-strip compact">
          <span>⏳ <b>離破案 ${remainDays} 天</b> · ${esc(state.examDate || '2027-04-17')}</span>
          <button type="button" class="mini-pill" data-act="open-hua-tab:backup">改日期</button>
        </div>
        ${!state.stealth && unreadMs.length ? `
          <div class="backup-banner" style="border-color:var(--gold);background:var(--gold-soft)">
            <span>✨ 解鎖 <b>${unreadMs.length} 段</b>華的劇情（《${esc(unreadMs[0].title)}》）</span>
            <button type="button" class="primary" data-act="replay-ms:${unreadMs[0].at}">觀看 →</button>
          </div>
        ` : ''}
        ${needBackupBanner ? `
          <div class="backup-banner">
            <span>◇ 已累計 <b>${state.totalSolved} 題</b>，建議備份</span>
            <div style="display:flex;gap:5px">
              <button type="button" class="primary" data-act="download-json">下載</button>
              <button type="button" data-act="dismiss-backup">稍後</button>
            </div>
          </div>
        ` : ''}

        <button type="button" class="hero-single-cta" data-act="${smartNext.act}">
          <span class="smart-next-tag">${smartNext.tag}</span>
          <b>▶ ${esc(smartNext.title)}</b>
          <small>${esc(smartNext.sub)}</small>
        </button>

        <div class="hero-quick-pair">
          <button type="button" class="quick-pair-btn pomo" data-act="start-pomodoro">
            <b>🍅 5 分鐘專注衝刺</b>
            <small>倒數計時 · 零干擾刷題</small>
          </button>
          <button type="button" class="quick-pair-btn" data-act="${smartNext.act === 'go-case1' ? 'go-sprint:ALL:0' : 'go-case1'}">
            <b>${smartNext.act === 'go-case1' ? '⚡ 自由無縫連刷' : `◈ ${activeChLabel}`}</b>
            <small>${smartNext.act === 'go-case1' ? `${BANK.totalItems} 題變式 · 隨刷隨停` : '回到故事案件繼續破案'}</small>
          </button>
        </div>

        <div class="card rank-xp-card">
          <div class="rank-xp-top">
            <div>
              <span class="rank-badge">${rank.icon} ${rank.name} <b>Lv.${rank.lv}</b></span>
              ${state.streak >= 2 ? `<span class="combo-pill">🔥 ${state.streak} 連勝</span>` : ''}
            </div>
            <small style="color:var(--muted)">掌握 <b>${mastered}</b>/${sum.total} (${pct}%)</small>
          </div>
          <div class="xp-bar-track"><div class="xp-bar-fill" style="width:${rankPct}%"></div></div>
          <div class="daily-seal-row ${todayCount >= 5 ? 'done' : ''}">
            <span class="daily-seal-label">${todayCount >= 5 ? '🏅 今日 5 題專注印章已蓋滿！' : `今日專注印章（${todayCount}/5 題）`}</span>
            <div class="daily-seal-dots">${sealDotsHtml}</div>
          </div>
          <div class="mastery-5-pills" style="margin-top:8px">
            <span class="m5-pill g">🟢 掌握 ${sum.mastered}</span>
            <span class="m5-pill y">🟡 待驗 ${sum.pending}</span>
            <span class="m5-pill b">🔵 學中 ${sum.learning}</span>
            <span class="m5-pill r">🔴 需補 ${sum.weak}</span>
            <span class="m5-pill n">⚪ 未學 ${sum.unseen}</span>
          </div>
        </div>

        ${renderWeeklyStrip()}

        <details class="topic-details">
          <summary><span>🧰 更多練習模式（5/10/20 分鐘・40 題特訓・CBT 模考・小遊戲）</span></summary>
          <div style="display:grid;gap:8px;margin-top:8px">
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button type="button" class="secondary" style="flex:1 1 160px;border-color:var(--gold)" data-act="go-exam-drill">🔥 中級複合＋Python 特訓 (40題)</button>
              <button type="button" class="secondary" style="flex:1 1 160px;border-color:var(--teal)" data-act="${hasUnfinishedCbt ? 'cbt-resume' : 'go-cbt'}">⏱ ${hasUnfinishedCbt ? '續考 CBT 模擬考' : 'CBT 模擬考場 (50題/90分)'}</button>
            </div>
            <div class="quick-session-row" aria-label="上班族碎片時間模式">
              <button type="button" class="quick-session-btn" data-act="go-sprint:ALL:5"><b>5 分鐘</b><small>5 題</small></button>
              <button type="button" class="quick-session-btn" data-act="go-sprint:ALL:10"><b>10 分鐘</b><small>10 題</small></button>
              <button type="button" class="quick-session-btn" data-act="go-sprint:ALL:20"><b>20 分鐘</b><small>20 題</small></button>
              <button type="button" class="quick-session-btn" data-act="go-sprint:WEAK:5"><b>弱點急救</b><small>${wrongCount} 待補</small></button>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${!state.stealth ? `<button type="button" class="secondary" style="flex:1" data-act="go-chat">💬 華的私訊${unreadChatCount() > 0 ? `<span class="badge-dot">${unreadChatCount()}</span>` : ''}</button>` : ''}
              <button type="button" class="secondary" style="flex:1" data-act="go-mini">🎮 30 秒小遊戲（40快篩／12組連連看）</button>
              ${dueCount > 0 ? `<button type="button" class="secondary" style="flex:1" data-act="go-sprint:DUE:5">↺ 到期驗證 (${dueCount})</button>` : ''}
              ${favCount > 0 ? `<button type="button" class="secondary" style="flex:1" data-act="go-sprint:FAV:0">★ 口袋收藏 (${favCount})</button>` : ''}
            </div>
          </div>
        </details>

        <details class="topic-details">
          <summary><span>展開 7 大知識區域（快速選區開刷）</span><span class="pill" style="margin:0">22 主題</span></summary>
          <div class="district-grid">
            ${BANK.districts.map((d) => {
              const st = districtStats(d.code);
              return `
                <button type="button" class="district-btn" data-act="go-sprint:${d.code}:0">
                  <b>${esc(d.code)} · ${esc(d.name)}</b>
                  <small>${esc(d.desc)}</small>
                  <span class="pill">🟢 ${st.mastered} 掌握 · 🟡 ${st.pending} 待驗 / ${st.total} →</span>
                </button>
              `;
            }).join('')}
          </div>
        </details>
      `
    };
  }

  function renderSessionDoneView() {
    const acc = state.sessionDone ? Math.round((state.sessionRight / state.sessionDone) * 100) : 0;
    return {
      picId: currentGalleryItem().id,
      videoKey: 'private',
      voiceKey: 'streak',
      speaker: '華 · 回合完成',
      caption: '「這回合達標了！休息一下，或再刷一回合我都陪你。」',
      html: `
        <div class="milestone-card">
          <div class="eyebrow">★ 碎片回合達標！</div>
          <h2>太棒了，剛完成了 ${state.sessionDone} 題小衝刺</h2>
          <div class="stats-row">
            <div class="stat-box"><b>${state.sessionDone} 題</b><small>本回合實戰</small></div>
            <div class="stat-box"><b>${acc}%</b><small>本回合正確率</small></div>
            <div class="stat-box"><b>${totalMastered()}/${BANK.totalPoints}</b><small>總考點覆蓋</small></div>
          </div>
        </div>
        <div class="sticky-next">
          <button type="button" class="primary" data-act="go-sprint:${esc(state.districtFilter)}:${state.sessionGoal}">再來一回合（${state.sessionGoal} 題）→</button>
          <button type="button" class="secondary" data-act="go-home">回首頁</button>
        </div>
      `
    };
  }

  function renderMilestoneView() {
    const ms = MILESTONES.find((m) => m.at === state.pendingMilestone);
    if (!ms || state.stealth) {
      state.pendingMilestone = null;
      return renderSprintView();
    }
    const picked = state.unlockedMilestones[ms.at]?.choiceIdx;
    return {
      picId: ms.pic,
      videoKey: 'private',
      voiceKey: 'milestone',
      speaker: '華 · ' + ms.stage + '（累計 ' + ms.at + ' 題）',
      caption: '「辛苦了，喘口氣再繼續。這段時間只屬於我們。」',
      html: `
        <div class="milestone-card">
          <div class="eyebrow">★ 劇情解鎖 · ${esc(ms.stage)}</div>
          <h2>${esc(ms.title)}</h2>
          <div class="dialogue hua"><span class="speaker">華</span><br>${esc(ms.text)}</div>
          <div class="choice-list" style="margin-top:8px">
            ${ms.choices.map((c, i) => `
              <button type="button" class="choice-btn ${picked === i ? 'picked' : ''}" data-act="ms-pick:${ms.at}:${i}">${esc(c.label)}</button>
            `).join('')}
          </div>
          ${picked !== undefined ? `<div class="feedback" style="margin-top:8px"><b>華的回應（已收入共同回憶）</b>${esc(ms.choices[picked].reply)}</div>` : ''}
        </div>
        <div class="sticky-next">
          <button type="button" class="primary" data-act="next-q">繼續和華無縫連刷下一題 →</button>
          <button type="button" class="secondary" data-act="go-home">回首頁</button>
        </div>
      `
    };
  }

  function buildFeedbackHTML(q, isRight, isGuess, pInfo) {
    const inWeak = (state.wrongQueue || []).includes(q.baseId);
    const wasAssisted = !!(pInfo && pInfo.lastAssist);
    const statusLine = isRight
      ? (isGuess
        ? '✓ 答對（標記用猜的 → 列入「需要補強」明日複習）'
        : wasAssisted
          ? '✓ 答對（使用輔助提示 → 列入「學習中」，獨立作答才計入真正掌握）'
          : pInfo && pInfo.stage >= 2
            ? '🟢 獨立驗證通過 → 真正掌握（14 天長效複習）'
            : '🟡 獨立答對！列入「待驗證」（7 天後換題獨立驗證）')
      : '🔴 答錯！已動態降級為「需要補強」，排入錯題回馬槍';
    const letters = ['A', 'B', 'C', 'D'];
    const correctOrigIdx = letters.indexOf(q.correct);
    const dispOrder = (currentQ && currentQ.item && currentQ.item.id === q.id && Array.isArray(currentQ.order) && currentQ.order.length === q.optNotes?.length)
      ? currentQ.order
      : (q.optNotes || []).map((_, i) => i);
    const shouldAutoOpenNotes = !isRight || isGuess;
    const optNotesHtml = q.optNotes && Array.isArray(q.optNotes) ? `
      <details class="opt-notes-collapse"${shouldAutoOpenNotes ? ' open' : ''}>
        <summary>🔍 ${shouldAutoOpenNotes ? 'A～D 四選項解析與常見陷阱（已展開）' : '展開 A～D 四選項解析與常見陷阱'}</summary>
        <div class="opt-notes-box">
          ${dispOrder.map((origIdx, dispIdx) => {
            const note = q.optNotes[origIdx];
            if (!note) return '';
            return `<div class="opt-note-row ${origIdx === correctOrigIdx ? 'is-ans' : ''}"><strong>${letters[dispIdx]}.</strong> ${esc(note)}</div>`;
          }).join('')}
          ${q.trap ? `<div class="trap-note"><strong>⚠️ 常見陷阱：</strong>${esc(q.trap)}</div>` : ''}
        </div>
      </details>
    ` : '';
    return `
      <div class="feedback ${isRight ? '' : 'warn'}">
        <b>${statusLine}</b>
        <div>${esc(q.why)}</div>
        ${optNotesHtml}
        ${isRight && !isGuess ? `
          <div style="margin-top:8px">
            <button type="button" class="mini-pill ${inWeak ? 'teal-on' : ''}" data-act="mark-guess-post:${esc(q.baseId)}">${inWeak ? '✓ 已標記為「其實是猜的／需要補強」' : '📌 其實是猜的，我還不懂（加入需要補強）'}</button>
          </div>
        ` : ''}
      </div>
      <div class="sticky-next">
        <button type="button" class="primary" data-act="next-q">下一題 →</button>
        <button type="button" class="secondary" data-act="same-point">⚡ 同考點</button>
      </div>
    `;
  }

  function filterLabel(id) {
    const map = { ALL: '全部', WEAK: '弱點', DUE: '到期', FAV: '★收藏', L21: 'L21', L22: 'L22' };
    if (map[id]) return map[id];
    const d = BANK.districts.find((x) => x.code === id);
    return d ? d.name : id;
  }

  function buildVisualCheatHTML(topicId) {
    const guide = getMods().CHAPTER_GUIDES?.[topicId];
    if (!guide) return '';
    return `
      <div class="cheat-box">
        <div class="cheat-title">📊 ${esc(guide.visualTitle || '核心觀念一眼對照')}</div>
        <div class="cheat-rows">
          ${(guide.visualRows || []).map(([left, right]) => `
            <div class="cheat-row">
              <span class="cheat-key">${esc(left)}</span>
              <span class="cheat-val">${esc(right)}</span>
            </div>
          `).join('')}
        </div>
        ${guide.mantra ? `<div class="cheat-mantra">💡 <b>考場口訣：</b>${esc(guide.mantra)}</div>` : ''}
      </div>
    `;
  }

  function buildLearnFirstGateHTML(q) {
    return `
      <div class="learn-gate">
        <div class="learn-gate-head">
          <span>🎓 ${state.stealth ? '本題對應觀念速讀' : '華的作答前觀念對焦（只講這題的關鍵原理）'}</span>
        </div>
        <div class="learn-gate-body">
          <div class="learn-gate-topic">本題考點：【${esc(q.name)}】</div>
          <p style="margin:6px 0 0">${esc(q.lesson)}</p>
        </div>
        <div class="learn-gate-actions">
          <button type="button" class="primary" style="flex:1" data-act="reveal-choices">✓ 看懂了，亮出選項作答 →</button>
          <button type="button" class="secondary" data-act="toggle-learn-first">切回獨立盲測</button>
        </div>
      </div>
    `;
  }

  function buildStoryTimelineHTML(ch, caseObj, chapters, casesMeta) {
    const priorCases = (casesMeta || []).filter((cm) => cm.num < (caseObj?.num || 1));
    const caseChs = (chapters || []).filter((x) => x.caseId === ch.caseId && x.num <= ch.num);
    const nextCh = (chapters || []).find((x) => x.num === ch.num + 1);
    const priorHtml = priorCases.length ? `
      <details class="recap-prior">
        <summary>📚 展開先前案件總覽（第 1 案～第 ${priorCases[priorCases.length - 1].num} 案）</summary>
        <div class="recap-prior-list">
          ${priorCases.map((cm) => `
            <div class="recap-prior-row">
              <b>✓ 第 ${cm.num} 案 · ${esc(cm.title.split('：')[1] || cm.title)}</b>
              <span>${esc(cm.stage || '已完成調查')}</span>
            </div>
          `).join('')}
        </div>
      </details>
    ` : '';
    return `
      <div class="recap-section">
        <div class="recap-sec-title">🎬 案情時間軸（故事從頭到現在）</div>
        ${priorHtml}
        <div class="recap-timeline">
          ${caseChs.map((x) => {
            const isCur = x.num === ch.num;
            const summary = isCur ? x.closing : (x.closing || x.opening);
            return `
              <div class="tl-item ${isCur ? 'cur' : 'past'}">
                <span class="tl-dot" aria-hidden="true">${isCur ? '★' : '✓'}</span>
                <div class="tl-body">
                  <div class="tl-head"><b>第 ${String(x.num).padStart(2, '0')} 章｜${esc(x.short)}</b>${isCur ? '<span class="tl-badge">剛破案</span>' : ''}</div>
                  <div class="tl-desc">${esc(summary)}</div>
                </div>
              </div>
            `;
          }).join('')}
          ${nextCh ? `
            <div class="tl-item next">
              <span class="tl-dot" aria-hidden="true">▶</span>
              <div class="tl-body">
                <div class="tl-head"><b>下一章預告｜第 ${String(nextCh.num).padStart(2, '0')} 章 ${esc(nextCh.short)}</b></div>
                <div class="tl-desc">${esc(nextCh.opening ? nextCh.opening.slice(0, 68) + (nextCh.opening.length > 68 ? '…' : '') : nextCh.goal)}</div>
              </div>
            </div>
          ` : `
            <div class="tl-item next">
              <span class="tl-dot" aria-hidden="true">🏆</span>
              <div class="tl-body">
                <div class="tl-head"><b>全 22 章故事大圓滿！</b></div>
                <div class="tl-desc">所有案件線索已全數串聯，隨時可進「▶ 連刷」或「⏱ CBT 模擬考」做最後衝刺。</div>
              </div>
            </div>
          `}
        </div>
      </div>
    `;
  }

  function buildChapterLootHTML(ch) {
    const guide = getMods().CHAPTER_GUIDES?.[ch.topic] || null;
    const seen = new Set();
    const pts = [];
    if (bankLoaded) {
      for (const it of BANK.items) {
        if (it.topic === ch.topic && !seen.has(it.baseId)) {
          seen.add(it.baseId);
          const pp = state.pointProgress[it.baseId];
          const needEye = !!(pp?.wrongCount > 0 || pp?.lastGuess || (state.wrongQueue || []).includes(it.baseId));
          pts.push({ baseId: it.baseId, name: it.name, lesson: it.lesson, needEye });
        }
      }
    }
    const cheatHtml = buildVisualCheatHTML(ch.topic);
    return `
      <div class="recap-section">
        <div class="recap-sec-title">🧠 本章你帶走的知識戰利品（${esc(ch.topic)} · 共 ${pts.length || '本章'} 個考點）</div>
        ${guide?.mantra ? `<div class="cheat-mantra" style="margin:0 0 8px">💡 <b>本章一句考場口訣：</b>${esc(guide.mantra)}</div>` : ''}
        ${pts.length ? `
          <div class="loot-list">
            ${pts.map((pt) => `
              <div class="loot-item ${pt.needEye ? 'need-eye' : ''}">
                <div class="loot-head">
                  <b>${esc(pt.name)}</b>
                  <span class="loot-tag ${pt.needEye ? 'warn' : 'ok'}">${pt.needEye ? '📌 曾答錯／用猜的（多看一眼）' : '✓ 穩穩拿下'}</span>
                </div>
                <div class="loot-desc">${esc(pt.lesson || '')}</div>
              </div>
            `).join('')}
          </div>
        ` : `<p style="color:var(--muted);margin:4px 0">${esc(ch.goal)}</p>`}
        ${cheatHtml ? `
          <details class="recap-cheat-toggle">
            <summary>📊 展開本章一眼對照表</summary>
            ${cheatHtml}
          </details>
        ` : ''}
      </div>
    `;
  }

  function renderSprintView() {
    if (state.pendingMilestone && !state.stealth) return renderMilestoneView();
    if (state.sessionFinished) return renderSessionDoneView();
    if (!bankLoaded) {
      return {
        picId: currentGalleryItem().id, videoKey: 'case', voiceKey: 'hello',
        speaker: '華 · 準備題庫中', caption: '「正在展開 202 個考點檔案，馬上就好。」',
        html: '<div class="card"><p>載入題庫中…</p></div>'
      };
    }
    if (!currentQ) currentQ = pickNextQuestion(null);
    const q = currentQ.item;
    const letters = ['A', 'B', 'C', 'D'];
    const correctIndex = letters.indexOf(q.correct);
    const nextMs = MILESTONES.find((m) => !state.unlockedMilestones[m.at]);
    const toNext = nextMs ? Math.max(1, nextMs.at - state.totalSolved) : null;
    const videoKey = currentQ.picked === null ? 'case' : currentQ.correct ? 'private' : 'lesson';
    const isStarred = !!state.bookmarks[q.baseId];
    const pInfo = state.pointProgress[q.baseId];

    const filters = [
      { id: 'ALL', label: '全部綜合' },
      { id: 'WEAK', label: '弱點急救' },
      { id: 'DUE', label: '到期複習' },
      { id: 'FAV', label: '★收藏' },
      { id: 'L21', label: 'L21' },
      { id: 'L22', label: 'L22' },
      ...BANK.districts.map((d) => ({ id: d.code, label: d.name }))
    ];

    const prefix = currentQ.isDue ? '↺7日驗證·' : currentQ.isRetry ? '↺回馬槍·' : currentQ.isSame ? '⚡同點·' : '';

    return {
      picId: currentQ.picId,
      videoKey,
      voiceKey: currentQ.picked === null ? 'hello' : currentQ.correct ? 'right1' : 'wrong',
      speaker: currentQ.picked === null ? '華 · 並肩查案中' : currentQ.correct ? '華 · 心動誇獎' : '華 · 陪你拆題',
      caption: currentQ.huaMsg,
      html: `
        ${pomodoroDoneBanner ? `
          <div class="backup-banner" style="border-color:var(--gold);background:var(--gold-soft)">
            <span>🎉 <b>專注 5 分鐘完成！</b>太強了，休息一下或再衝一波？</span>
            <div style="display:flex;gap:5px">
              <button type="button" class="primary" data-act="start-pomodoro">🍅 再 5 分鐘</button>
              <button type="button" data-act="dismiss-pomodoro">收起</button>
            </div>
          </div>
        ` : ''}
        <div class="sprint-bar">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <span><b>${esc(q.topic)}</b>${state.sessionGoal ? ` · ${state.sessionDone}/${state.sessionGoal}` : ''}${!state.stealth && toNext ? ` · 差 ${toNext} 題劇情` : ''}</span>
            ${state.streak >= 2 ? `<span class="combo-pill">🔥 ${state.streak} 連擊</span>` : ''}
          </div>
          <div style="display:flex;align-items:center;gap:4px">
            <button type="button" class="mini-pill ${state.focusMode ? 'teal-on' : ''}" data-act="toggle-focus" title="隱藏上下導覽，專注作答">🎯 ${state.focusMode ? '退出專注' : '專注'}</button>
            <button type="button" class="scope-toggle" data-act="toggle-filter-bar">${esc(filterLabel(state.districtFilter))} ${state.showFilterBar ? '▴' : '▾'}</button>
          </div>
        </div>
        ${!state.focusMode ? `
          <div class="practice-quick-chips" aria-label="練功模式快切">
            <button type="button" class="mini-pill" data-act="go-labs">⚗ 實驗室</button>
            <button type="button" class="mini-pill" data-act="go-cbt">⏱ CBT 模考</button>
            <button type="button" class="mini-pill" data-act="go-mini">🎮 小遊戲</button>
            ${pomodoroEndAt ? `<button type="button" class="mini-pill on" data-act="stop-pomodoro">🍅 結束計時</button>` : `<button type="button" class="mini-pill" data-act="start-pomodoro">🍅 5 分鐘</button>`}
          </div>
        ` : ''}
        ${state.showFilterBar ? `
          <div class="filter-row" aria-label="切換學習範圍">
            ${filters.map((f) => `<button type="button" class="filter-chip ${state.districtFilter === f.id ? 'active' : ''}" data-act="set-filter:${f.id}">${esc(f.label)}</button>`).join('')}
          </div>
        ` : ''}
        <div class="card" style="margin-top:0">
          <div class="q-tools-row">
            <span class="q-point-tag">${prefix}${esc(q.name)}</span>
            <div class="q-mini-btns">
              ${q.lesson ? `<button type="button" id="btn-hint-toggle" class="mini-pill ${currentQ.hintOpen ? 'teal-on' : ''}" data-act="toggle-hint">💡 提示</button>` : ''}
              <details class="q-tools-menu">
                <summary class="mini-pill">🧰 輔助</summary>
                <div class="q-tools-popover">
                  <button type="button" class="mini-pill ${state.learnFirst ? 'teal-on' : ''}" data-act="toggle-learn-first">🎓 邊學邊練${state.learnFirst ? '：開' : '：關'}</button>
                  <button type="button" class="mini-pill" data-act="open-skills">⚡ 夥伴支援</button>
                  <button type="button" id="btn-guess-toggle" class="mini-pill ${currentQ.confidence === 'guess' ? 'teal-on' : ''}" data-act="toggle-guess">？標記用猜的</button>
                  <button type="button" id="btn-star-toggle" class="mini-pill ${isStarred ? 'on' : ''}" data-act="toggle-fav:${esc(q.baseId)}">${isStarred ? '★ 已收藏' : '☆ 收藏考點'}</button>
                </div>
              </details>
            </div>
          </div>
          <div id="hint-panel-slot">${currentQ.hintOpen && q.lesson ? `<div class="hint-panel">${state.stealth ? esc(q.lesson) : '華：「' + esc(q.lesson) + '」'}</div>` : ''}${currentQ.skillNote ? `<div class="hint-panel">${esc(currentQ.skillNote)}</div>` : ''}</div>
          <div class="question-stem">${renderStemHTML(q.ask, currentQ.highlightKw, q)}</div>
          ${state.learnFirst && !currentQ.lessonRead && currentQ.picked === null && q.lesson ? buildLearnFirstGateHTML(q) : `
          <div class="choice-list" id="sprint-choices">
            ${currentQ.order.map((origIdx, dispIdx) => {
              const labelLetter = letters[dispIdx];
              let cls = '';
              if (currentQ.eliminated && currentQ.eliminated.includes(origIdx) && currentQ.picked === null) cls = 'eliminated';
              if (currentQ.picked !== null) {
                if (origIdx === correctIndex) cls = 'correct';
                else if (origIdx === currentQ.picked) cls = 'wrong';
              }
              return `<button type="button" class="choice-btn ${cls}" data-orig="${origIdx}" data-act="ans:${origIdx}"${currentQ.picked !== null ? ' disabled' : ''}><b>${labelLetter}.</b> ${esc(q.options[origIdx])}</button>`;
            }).join('')}
          </div>
          `}
          <div id="sprint-result-slot">${currentQ.picked !== null ? buildFeedbackHTML(q, currentQ.correct, currentQ.confidence === 'guess', pInfo) : ''}</div>
        </div>
      `
    };
  }

  function chapterTopicProgress(topicId) {
    const tObj = BANK.topics.find((t) => t.id === topicId);
    if (!tObj) return { done: 0, total: 0 };
    const done = tObj.pointIds.filter((id) => state.masteredPoints[id]).length;
    return { done, total: tObj.pointIds.length };
  }

  function buildChapterBreadcrumbHTML(ch, phase) {
    const steps = [
      { id: 'open', label: '① 劇情', act: 'ch-open' },
      { id: 'teach', label: '② 小教室', act: 'ch-teach:0' },
      { id: 'play', label: '③ 搜證', act: 'ch-start' },
      { id: 'close', label: '④ 結案', act: 'ch-close' }
    ];
    const order = ['open', 'teach', 'play', 'close'];
    const curIdx = Math.max(0, order.indexOf(phase));
    return `
      <nav class="ch-breadcrumb" aria-label="章節學習流程">
        ${steps.map((s, idx) => {
          const cls = s.id === phase ? 'now' : idx < curIdx ? 'done' : '';
          return `<button type="button" class="ch-crumb ${cls}" data-act="${s.act}">${s.label}</button>`;
        }).join('<span class="ch-crumb-sep" aria-hidden="true">›</span>')}
      </nav>
    `;
  }

  function calcCh1SimMetrics(thresholdPct) {
    const t = Math.max(10, Math.min(90, Number(thresholdPct) || 50));
    // Realistic 1,000-transaction Dawn Project distribution (10 frauds, 990 normals)
    const table = [
      { t: 10, tp: 10, fp: 180 },
      { t: 20, tp: 10, fp: 95 },
      { t: 30, tp: 9, fp: 36 },
      { t: 40, tp: 8, fp: 17 },
      { t: 50, tp: 6, fp: 8 },
      { t: 60, tp: 4, fp: 3 },
      { t: 70, tp: 2, fp: 1 },
      { t: 80, tp: 1, fp: 0 },
      { t: 90, tp: 0, fp: 0 }
    ];
    let row = table[4];
    for (const r of table) {
      if (Math.abs(r.t - t) <= Math.abs(row.t - t)) row = r;
    }
    const tp = row.tp;
    const fn = 10 - tp;
    const fp = row.fp;
    const tn = 990 - fp;
    const acc = ((tp + tn) / 1000) * 100;
    const recall = (tp / 10) * 100;
    const prec = (tp + fp) > 0 ? (tp / (tp + fp)) * 100 : 0;
    const costK = fn * 500 + fp * 0.5; // 50萬/漏報 (500千) vs 500元/誤報 (0.5千)
    let verdict = '平衡區間：兼顧召回與人工覆核量。';
    if (t >= 80) verdict = '⚠️ 門檻過高：幾乎不報警，Accuracy 看似 99%，卻漏掉幾乎所有異常！';
    else if (t <= 20) verdict = '⚠️ 門檻過低：異常全抓到（Recall 100%），但誤報暴增、人工覆核大塞車！';
    else if (t === 30 || t === 40) verdict = '✅ 實務黃金區：在漏報 50 萬 vs 誤報 500 元的代價下，整體風險成本最低！';
    return { t: row.t, tp, fn, fp, tn, acc, recall, prec, costK, verdict };
  }

  function buildCh1SimBodyHTML(thresholdPct) {
    const m = calcCh1SimMetrics(thresholdPct);
    return `
      <div class="ch1-sim-grid">
        <div class="ch1-sim-cell ok"><span>TP（抓到真異常）</span><b>${m.tp} 筆</b></div>
        <div class="ch1-sim-cell bad"><span>FN（漏報真異常）</span><b>${m.fn} 筆</b></div>
        <div class="ch1-sim-cell warn"><span>FP（誤攔正常戶）</span><b>${m.fp} 筆</b></div>
        <div class="ch1-sim-cell"><span>TN（正常放行）</span><b>${m.tn} 筆</b></div>
      </div>
      <div class="ch1-sim-kpis">
        <span>準確率 Accuracy <b>${m.acc.toFixed(1)}%</b></span>
        <span>召回率 Recall <b>${m.recall.toFixed(0)}%</b></span>
        <span>精確率 Precision <b>${(m.tp + m.fp) ? m.prec.toFixed(1) + '%' : '—'}</b></span>
        <span>預估風險成本 <b>${m.costK.toFixed(1)} 千元</b></span>
      </div>
      <div class="ch1-sim-verdict">${esc(m.verdict)}</div>
    `;
  }

  function buildCh12OutlierSimHTML(outlierVal) {
    const v = Math.max(40, Math.min(1200, Number(outlierVal) || 900));
    const arr = [35, 38, 40, 42, v].sort((a, b) => a - b);
    const mean = arr.reduce((s, x) => s + x, 0) / arr.length;
    const median = arr[2];
    const ratio = (mean / median).toFixed(1);
    const msg = v >= 300
      ? `⚠️ 只有 1 位富豪變成 ${v} 萬，平均數就飆升到中位數的 ${ratio} 倍，但中位數依然穩在 ${median} 萬！`
      : '✅ 當 5 位居民年收接近時，平均數與中位數幾乎一致（近似對稱分布）。';
    return `
      <div class="ch1-sim-kpis">
        <span>5 筆樣本 <b>[${arr.join(', ')}] 萬</b></span>
        <span>算術平均數 <b>${mean.toFixed(1)} 萬</b></span>
        <span>中位數 Median <b>${median} 萬</b></span>
      </div>
      <div class="ch1-sim-verdict">${esc(msg)}</div>
    `;
  }

  function buildCh14PvalSimHTML(pPct) {
    const p = Math.max(0.5, Math.min(20, Number(pPct) || 3)) / 100;
    const alpha = 0.05;
    const reject = p < alpha;
    return `
      <div class="ch1-sim-kpis">
        <span>目前 p 值 <b>${p.toFixed(3)}</b></span>
        <span>顯著水準 α <b>0.050</b></span>
        <span>統計判定 <b>${reject ? '拒絕虛無假設 H₀（統計顯著）' : '無法拒絕 H₀（證據不足）'}</b></span>
      </div>
      <div class="ch1-sim-verdict">${reject
        ? '✅ p < 0.05：在 H₀ 為真時出現此結果的機率低於 5%。但注意：① 絕非「H₀ 為真的機率只有 ' + (p * 100).toFixed(1) + '%」 ② 仍需檢查效應量與商業成本！'
        : 'ℹ️ p ≥ 0.05：目前樣本證據不足以推翻 H₀。注意：這也不代表「證明兩組完全沒有差異」，可能只是樣本數太小或檢定力不足！'}</div>
    `;
  }

  function isBaseItemUnlocked(it) {
    if (!it) return false;
    if (state.totalSolved >= (it.unlockSolved || 999)) return true;
    const rule = it.milestoneRule;
    if (rule === 'any1') return state.totalSolved >= 1 || !!(state.ch1ClueFound || state.clueFoundMap?.[1]);
    if (rule === 'ch1') { const p = chapterTopicProgress('L22402'); return p.total > 0 && p.done >= p.total; }
    if (rule === 'case1') return !!(state.bossProgress?.case1?.won);
    if (rule === 'mastered15') return getMasterySummary().mastered >= 15;
    if (rule === 'mastered50') return getMasterySummary().mastered >= 50;
    if (rule === 'cbt75') return (state.cbtHistory || []).some((x) => x.score >= 75);
    return false;
  }

  function buildCh2TcoSimHTML(monthlyVol) {
    const vol = Math.max(500, Math.min(6000, Number(monthlyVol) || 1800));
    const fixed = 60000; // 每月固定雲端＋維運 6 萬
    const unitNet = 20;  // 每件淨節省 20 元
    const monthlyNet = vol * unitNet - fixed;
    const breakEven = fixed / unitNet; // 3,000 件
    const status = monthlyNet < 0
      ? `⚠️ 每月申請量僅 ${vol.toLocaleString()} 件（低於損益兩平 ${breakEven.toLocaleString()} 件），每月反而淨虧 ${Math.abs(monthlyNet).toLocaleString()} 元！`
      : monthlyNet === 0
        ? `⚖️ 剛好達到損益兩平點（${breakEven.toLocaleString()} 件／月），不賺不賠！`
        : `✅ 超過損益兩平點（${breakEven.toLocaleString()} 件／月），每月淨賺 ${monthlyNet.toLocaleString()} 元！`;
    return `
      <div class="ch1-sim-kpis">
        <span>每月固定 TCO <b>60,000 元</b></span>
        <span>每件淨節省 <b>20 元</b></span>
        <span>損益兩平門檻 <b>${breakEven.toLocaleString()} 件／月</b></span>
        <span>目前每月淨損益 <b>${monthlyNet >= 0 ? '+' : ''}${monthlyNet.toLocaleString()} 元</b></span>
      </div>
      <div class="ch1-sim-verdict">${esc(status)}</div>
    `;
  }

  function buildCh3RolloutSimHTML(mode) {
    const map = {
      direct: {
        harm: '🔴 極高（誤殺直接停發補助）',
        audit: '🔴 無對照、無回滾開關',
        verdict: '❌ 審查會必遭否決：高影響公共服務不可直接全量自動放行，一旦偏誤將立即傷害弱勢市民！'
      },
      shadow: {
        harm: '🟢 零風險（不影響真實撥款）',
        audit: '🟢 同步收集真實流量誤差與分群指標',
        verdict: '✅ 最佳首階段方案：先用影子測試收集真實分布與族群錯誤率，確認達標再進入限範圍試點！'
      },
      canary: {
        harm: '🟡 可控（小流量＋人工覆核＋一鍵回滾）',
        audit: '🟢 完整稽核軌跡＋市民申訴退出通道',
        verdict: '✅ 正式上線標準防線：影子測試通過後，搭配小流量灰度、高風險人工覆核與緊急回滾開關！'
      }
    };
    const m = map[mode] || map.direct;
    return `
      <div class="ch1-sim-kpis">
        <span>市民受誤傷風險 <b>${m.harm}</b></span>
        <span>稽核與回復能力 <b>${m.audit}</b></span>
      </div>
      <div class="ch1-sim-verdict">${esc(m.verdict)}</div>
    `;
  }

  function pickChapterQuestion(topicId, excludeItemId) {
    if (!BANK.items.length) return null;
    const mods = getMods();
    const customCaseItems = mods.CASE_ITEMS_BY_TOPIC?.[topicId]
      || (topicId === 'L22402' ? mods.CH1_CASE_ITEMS : null);
    const list = (Array.isArray(customCaseItems) && customCaseItems.length)
      ? customCaseItems
      : BANK.items.filter((q) => q.topic === topicId);
    if (!list.length) return pickNextQuestion(excludeItemId);
    const unmastered = list.filter((q) => getPointStatus(q.baseId) !== 'mastered' && !state.masteredPoints[q.baseId] && q.id !== excludeItemId);
    if (unmastered.length) return wrapQuestion(unmastered[0], false);
    const unseen = list.filter((q) => !state.answeredItems[q.id] && q.id !== excludeItemId);
    if (unseen.length) return wrapQuestion(unseen[0], false);
    return wrapQuestion(list.find((q) => q.id !== excludeItemId) || list[0], false);
  }

  function renderCasesView() {
    const mods = getMods();
    const casesMeta = mods.CASES_META || [];
    const chapters = mods.CHAPTERS_22 || [];
    const castMap = mods.CAST || {};

    if (!chapters.length) {
      return {
        picId: 'g02', videoKey: 'arrival', voiceKey: 'hello',
        speaker: '華 · 六大案件故事模式', caption: '「正在展開六大案件與 22 個調查章節檔案…」',
        html: '<div class="card"><p>載入 22 章全考點劇本中…</p></div>'
      };
    }

    const isWall = state.activeCase === 'wall';
    const curCh = chapters.find((c) => c.num === state.activeChapterNum) || chapters[0];
    const activeCaseId = isWall ? 'wall' : (state.activeCase || curCh.caseId);

    const caseSwitcherHtml = `
      <div class="case-dossier-grid" aria-label="切換六大案件卷宗">
        ${casesMeta.map((cm) => {
          const chs = chapters.filter((x) => x.caseId === cm.id);
          let cDone = 0, cTotal = 0;
          chs.forEach((x) => { const p = chapterTopicProgress(x.topic); cDone += p.done; cTotal += p.total; });
          const allDone = cTotal > 0 && cDone >= cTotal;
          const pct = cTotal ? Math.round((cDone / cTotal) * 100) : 0;
          const stamp = allDone ? '✅ 已破案' : cDone > 0 ? '🔴 調查中' : '○ 待調查';
          const stampCls = allDone ? 'done' : cDone > 0 ? 'active' : 'todo';
          const hookText = cm.hook || cm.summary || cm.subtitle || cm.title;
          return `
            <button type="button" class="case-dossier-card ${activeCaseId === cm.id ? 'selected' : ''}" data-act="pick-case:${cm.id}">
              <div class="dossier-head">
                <span class="dossier-num">CASE 0${cm.num}</span>
                <span class="dossier-stamp ${stampCls}">${stamp}</span>
              </div>
              <div class="dossier-title">${esc(cm.title || `第 ${cm.num} 案`)}</div>
              <div class="dossier-hook">${esc(hookText)}</div>
              <div class="dossier-bar"><i style="width:${pct}%"></i></div>
              <div class="dossier-meta">${cDone}/${cTotal} 線索（${pct}%）</div>
            </button>
          `;
        }).join('')}
        <button type="button" class="case-dossier-card wall-card ${isWall ? 'selected' : ''}" data-act="pick-case:wall">
          <div class="dossier-head"><span class="dossier-num">BASE</span><span class="dossier-stamp active">🗂 紅線牆</span></div>
          <div class="dossier-title">證據紅線牆 & 偵探社基地</div>
          <div class="dossier-hook">回顧所有破案足跡、收藏物與共同回憶</div>
        </button>
      </div>
    `;

    if (isWall) {
      const doneChapters = chapters.filter((x) => { const p = chapterTopicProgress(x.topic); return p.total > 0 && p.done >= p.total; });
      const unlockedMs = MILESTONES.filter((m) => (state.totalSolved || 0) >= m.at || state.unlockedMilestones[m.at]);
      const baseItems = getGames()?.BASE_ITEMS || [];
      return {
        picId: 'g14', videoKey: 'case', voiceKey: 'hello',
        speaker: '華 · 紅線證據牆與基地', caption: '「六大案件的紅線證據鏈與偵探社收藏，全都替你留著。」',
        html: `
          ${caseSwitcherHtml}
          <h1 class="scene-title">🗂 電影感紅線證據牆 & 偵探社基地</h1>
          <div class="card">
            <h2>數據之城六案紅線連線（已完成 ${doneChapters.length} / 22 章）</h2>
            <div class="redline-board">
              ${casesMeta.map((cm) => {
                const chs = chapters.filter((x) => x.caseId === cm.id);
                const doneCnt = chs.filter((x) => { const p = chapterTopicProgress(x.topic); return p.total > 0 && p.done >= p.total; }).length;
                const lit = doneCnt > 0 || !!(state.bossProgress[cm.id]?.won);
                return `
                  <button type="button" class="redline-node ${lit ? 'lit' : ''}" data-act="pick-case:${cm.id}">
                    <b>${lit ? '📌 ' : '○ '}第${cm.num}案 · ${esc(cm.title.split('：')[1] || cm.title)}</b>
                    <small>${doneCnt}/${chs.length} 章${state.bossProgress[cm.id]?.won ? ' · ⚡Boss擊破' : ''}</small>
                  </button>
                `;
              }).join('')}
            </div>
            <div class="redline-link">━━ 99% 漏報 → 消失 30 人 → 第 42 條假規章 → 竄改統計 → 資料洩漏 → 華的秘密 ━━</div>
          </div>
          <div class="card">
            <h2>📁 已破案章節卷宗（${doneChapters.length} / 22 章・隨時回顧故事與考點）</h2>
            ${doneChapters.length ? doneChapters.map((dc) => {
              const g = getMods().CHAPTER_GUIDES?.[dc.topic];
              return `
                <details class="topic-details">
                  <summary>
                    <span>✓ 第 ${String(dc.num).padStart(2, '0')} 章 · ${esc(dc.short)}</span>
                    <span class="pill" style="margin:0">${esc(dc.topic)}</span>
                  </summary>
                  <div style="margin-top:6px;line-height:1.6">
                    <div><b>🎬 案情回顧：</b>${esc(dc.closing || dc.opening)}</div>
                    ${g?.mantra ? `<div class="cheat-mantra" style="margin:6px 0">💡 <b>考場口訣：</b>${esc(g.mantra)}</div>` : ''}
                    <div style="color:var(--muted);margin-top:4px">${esc(dc.goal)}</div>
                    <div style="margin-top:6px"><button type="button" class="mini-pill" data-act="pick-chapter:${dc.num}">回到本章重溫 →</button></div>
                  </div>
                </details>
              `;
            }).join('') : '<p style="color:var(--muted)">破完任一章節後，該章的故事時間軸與考點精華就會自動收錄在這裡！</p>'}
          </div>
          ${!state.stealth && baseItems.length ? `
            <div class="card">
              <h2>偵探社基地收藏櫃（含 4 句華的隱藏彩蛋語音）</h2>
              <div class="base-grid">
                ${baseItems.map((it) => {
                  const unlocked = isBaseItemUnlocked(it);
                  return `
                    <div class="base-item ${unlocked ? 'unlocked' : 'locked'}">
                      <b>${it.icon} ${esc(it.name)}</b>
                      <div style="font-size:0.84rem;color:var(--muted);margin-top:2px">${unlocked ? esc(it.desc) : esc(it.milestoneLabel || `累計解題 ${it.unlockSolved} 題解鎖`)}</div>
                      ${unlocked && it.voice ? `<button type="button" class="mini-pill on" style="margin-top:5px" data-act="speak:${it.voice}">🔊 聽彩蛋語音</button>` : ''}
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          ` : ''}
          <div class="card">
            <h2>共同回憶紀錄（${unlockedMs.length} 段 · 目前累計 ${state.totalSolved} 題）</h2>
            ${unlockedMs.length ? unlockedMs.map((m) => {
              const saved = state.unlockedMilestones[m.at];
              const idx = saved?.choiceIdx ?? 0;
              return `<div class="story-row"><div><b>${!saved ? '✨ ' : '✓ '}${esc(m.title)}（${m.at} 題解鎖）</b><small>${esc(m.stage)}${saved ? ' · ' + esc(m.choices[idx]?.label || '') : ' · 尚未觀看，點右側直接開啟！'}</small></div><button type="button" class="${!saved ? 'primary' : ''}" data-act="replay-ms:${m.at}">${!saved ? '✨ 觀看' : '重溫'}</button></div>`;
            }).join('') : '<p style="color:var(--muted)">每刷 5 題解鎖一段華的專屬劇情（累計滿 5 題就會出現在這裡）。</p>'}
          </div>
        `
      };
    }

    const caseObj = casesMeta.find((c) => c.id === activeCaseId) || casesMeta[0];
    const caseChapters = chapters.filter((c) => c.caseId === caseObj.id);
    const ch = caseChapters.find((c) => c.num === state.activeChapterNum) || caseChapters[0];
    const prog = chapterTopicProgress(ch.topic);
    const castInfo = ch.cast && castMap[ch.cast] ? castMap[ch.cast] : null;
    const useCastStage = !!castInfo && state.storyCastFocus !== 'hua';

    const chapterStripHtml = `
      <div class="filter-row" aria-label="切換本章調查節">
        ${caseChapters.map((x) => {
          const p = chapterTopicProgress(x.topic);
          return `<button type="button" class="filter-chip ${x.num === ch.num && state.chapterPhase !== 'spot' && state.chapterPhase !== 'boss' ? 'active' : ''}" data-act="pick-chapter:${x.num}">${p.done >= p.total && p.total > 0 ? '✓ ' : ''}第${String(x.num).padStart(2, '0')}章 ${esc(x.short)} (${p.done}/${p.total})</button>`;
        }).join('')}
        <button type="button" class="filter-chip ${state.chapterPhase === 'spot' ? 'active' : ''}" data-act="open-spot">🔍 抓包假報告</button>
        <button type="button" class="filter-chip ${state.chapterPhase === 'boss' ? 'active' : ''}" data-act="open-boss">⚡ 拍桌對質</button>
      </div>
    `;

    const caseNavCollapseHtml = `
      <details class="case-nav-collapse">
        <summary>
          <span class="case-nav-title">📂 第${caseObj.num}案 · 第${String(ch.num).padStart(2, '0')}章《${esc(ch.short)}》</span>
          <span class="case-nav-meta">${prog.done}/${prog.total} ▾ 切換</span>
        </summary>
        <div class="case-nav-drawer">
          <div class="case-nav-label">切換案件與回顧牆</div>
          ${caseSwitcherHtml}
          <div class="case-nav-label" style="margin-top:6px">本案章節與挑戰</div>
          ${chapterStripHtml}
        </div>
      </details>
    `;

    // Interactive Spot-the-Lie Report Audit (#1)
    if (state.chapterPhase === 'spot') {
      const spot = getGames()?.SPOT_CASES?.[caseObj.id];
      if (!spot) {
        return { picId: ch.pic, videoKey: 'case', voiceKey: 'hello', speaker: '華 · 破綻抓包', caption: '「正在攤開假報告…」', html: `${caseNavCollapseHtml}<div class="card"><p>載入抓包報告中…</p></div>` };
      }
      const found = state.spotFound[caseObj.id] || {};
      const totalLies = spot.lines.filter((l) => l.lie).length;
      const foundLies = spot.lines.filter((l) => l.lie && found[l.id]).length;
      const allFound = foundLies >= totalLies;
      return {
        picId: ch.pic, castPhoto: useCastStage ? castInfo : null, videoKey: 'case', voiceKey: allFound ? 'streak' : 'hello',
        speaker: `華 · 破綻抓包（${foundLies}/${totalLies}）`,
        caption: allFound ? '「全部破綻都被你抓出來了！現在去審查會拍桌對質吧！」' : '「直接用手指點出這份文件裡說謊的那幾句！」',
        html: `
          ${caseNavCollapseHtml}
          <h1 class="scene-title">${esc(spot.title)}</h1>
          <div class="card">
            <p style="margin-top:0">${esc(spot.intro)}（已鎖定 <b>${foundLies} / ${totalLies}</b> 處破綻）</p>
            ${spot.lines.map((ln) => {
              const hit = !!found[ln.id];
              const cls = hit ? (ln.lie ? 'stamped' : 'checked') : '';
              return `
                <button type="button" class="spot-line ${cls}" data-act="spot-tap:${caseObj.id}:${ln.id}">
                  <div>${esc(ln.text)}</div>
                  ${hit ? `<div class="stamp-badge">${ln.lie ? '🔍 破綻鎖定！' : '✓ 這句沒問題'}</div><div style="font-size:0.9rem;margin-top:4px;color:var(--ink)">${esc(ln.note)}</div>` : ''}
                </button>
              `;
            }).join('')}
          </div>
          ${allFound ? `<div class="sticky-next"><button type="button" class="primary" data-act="open-boss">⚡ 帶著證據去審查會拍桌對質 →</button></div>` : ''}
        `
      };
    }

    // Courtroom / Review Board Boss Confrontation (#2)
    if (state.chapterPhase === 'boss') {
      const boss = getGames()?.BOSS_BATTLES?.[caseObj.id];
      if (!boss) {
        return { picId: ch.pic, videoKey: 'case', voiceKey: 'hello', speaker: '華 · 審查會對質', caption: '「準備上場反駁！」', html: `${caseNavCollapseHtml}<div class="card"><p>載入對質現場中…</p></div>` };
      }
      const bp = state.bossProgress[caseObj.id] || { round: 0, won: false, lastMsg: null, wrongMsg: null };
      const hpPct = bp.won ? 0 : Math.max(0, Math.round(((boss.rounds.length - bp.round) / boss.rounds.length) * 100));
      const rd = boss.rounds[Math.min(bp.round, boss.rounds.length - 1)];
      return {
        picId: ch.pic, castPhoto: null, videoKey: bp.won ? 'private' : 'case', voiceKey: bp.won ? 'streak' : 'hello',
        speaker: bp.won ? '華 · 完美擊破！' : `對質中 · ${boss.boss}`,
        caption: bp.won ? '「剛才拍桌反駁的氣場超帥！對手完全啞口無言。」' : '「別被對方的話術唬住，抽出正確的證據卡拍桌反駁！」',
        html: `
          ${caseNavCollapseHtml}
          <h1 class="scene-title">${esc(boss.title)}</h1>
          <div class="card">
            <div style="display:flex;justify-content:space-between;font-size:0.9rem;color:var(--muted)">
              <span>對手：<b>${esc(boss.boss)}</b></span>
              <span>對方氣勢：<b>${hpPct}%</b></span>
            </div>
            <div class="boss-hp-wrap"><div class="boss-hp-fill" style="width:${hpPct}%"></div></div>
            ${bp.won ? `
              <div class="feedback"><b>⚡ 審查會對質大勝利！</b>${esc(bp.lastMsg || '對手氣勢歸零，已全面接受你與華的修正方案！')}</div>
              <div class="sticky-next">
                <button type="button" class="primary" data-act="pick-case:wall">查看紅線證據牆 →</button>
                <button type="button" class="secondary" data-act="boss-reset:${caseObj.id}">再戰一次</button>
              </div>
            ` : `
              <div class="eyebrow">第 ${bp.round + 1} / ${boss.rounds.length} 回合</div>
              <div class="boss-claim">${esc(rd.claim)}</div>
              <div class="choice-list">
                ${rd.cards.map((cText, idx) => `<button type="button" class="choice-btn" data-act="boss-hit:${caseObj.id}:${idx}">⚡ 拍桌反駁：${esc(cText)}</button>`).join('')}
              </div>
              ${bp.lastMsg ? `<div class="feedback" style="margin-top:8px"><b>✓ 擊破成功！</b>${esc(bp.lastMsg)}</div>` : ''}
              ${bp.wrongMsg ? `<div class="feedback warn" style="margin-top:8px"><b>華悄悄提醒（不扣分）</b>${esc(bp.wrongMsg)}</div>` : ''}
            `}
          </div>
        `
      };
    }

    const SPEAKER_META = {
      hua: { name: '華', role: '獨立調查員', cls: 'sp-hua', pic: ASSET_BASE + 'gallery-thumb/' + ch.pic + '.webp' },
      lin: { name: '林書宇', role: '社區工作者', cls: 'sp-lin', pic: castMap.lin ? ASSET_BASE + castMap.lin.file : '' },
      guo: { name: '郭志遠', role: '曙光計畫主管', cls: 'sp-guo', pic: castMap.guo ? ASSET_BASE + castMap.guo.file : '' },
      zhou: { name: '周明哲', role: '資深工程師', cls: 'sp-zhou', pic: castMap.zhou ? ASSET_BASE + castMap.zhou.file : '' },
      chen: { name: '陳啟文', role: '資深顧問', cls: 'sp-chen', pic: castMap.chen ? ASSET_BASE + castMap.chen.file : '' },
      shen: { name: '沈教授', role: '統計顧問', cls: 'sp-shen', pic: castMap.shen ? ASSET_BASE + castMap.shen.file : '' },
      player: { name: '你', role: '偵探社搭檔', cls: 'sp-player', pic: '' },
      narrator: { name: '現場旁白', role: '', cls: 'sp-narrator', pic: '' }
    };
    const renderVnBubble = (who, text, isActive) => {
      const m = SPEAKER_META[who] || SPEAKER_META.narrator;
      const avatarHtml = !state.stealth && m.pic ? `<img class="vn-avatar" src="${m.pic}" alt="${esc(m.name)}">` : '';
      return `
        <div class="vn-bubble ${m.cls} ${isActive ? 'active' : ''}">
          <div class="vn-head">
            ${avatarHtml}
            <span class="vn-name">${esc(m.name)}</span>
            ${m.role ? `<span class="vn-role">${esc(m.role)}</span>` : ''}
          </div>
          <div class="vn-text">${esc(text)}</div>
        </div>
      `;
    };
    const chScript = getMods().getChapterScript ? getMods().getChapterScript(ch, castMap) : { lines: [{ who: 'narrator', text: ch.opening }], choices: [] };
    const ring = getExam()?.ringForTopic?.(ch.topic) || null;

    // Phase 1.5: Hua's 1-Minute Interactive Classroom (analogy + interactive Q&A + visual cheat card + bite-sized point lessons)
    if (state.chapterPhase === 'teach') {
      const guide = getMods().CHAPTER_GUIDES?.[ch.topic] || null;
      const goalMeta = getMods().CHAPTER_GOALS?.[ch.topic] || null;
      const prereqProg = goalMeta?.prereq ? chapterTopicProgress(goalMeta.prereq) : null;
      const prereqGuide = goalMeta?.prereq ? getMods().CHAPTER_GUIDES?.[goalMeta.prereq] : null;
      const needsPrereqBridge = !!(goalMeta?.prereq && prereqProg && prereqProg.done < prereqProg.total && prereqGuide);
      const goalBoxHtml = goalMeta ? `
        <div class="evidence-box" style="margin-bottom:10px">
          <b>🎯 本章學習目標與驗收標準（${esc(ch.topic)}）</b>
          先備知識：${esc(goalMeta.prereqLabel)}｜學習收穫：${esc(goalMeta.outcomes)}｜驗收標準：獨立答對本章 ${prog.total || '全部'} 個考點（不依賴提示）。
          ${goalMeta.caution ? `<div class="trap-note" style="margin-top:6px"><strong>🧭 專業精準界線：</strong>${esc(goalMeta.caution)}</div>` : ''}
        </div>
        ${needsPrereqBridge ? `
          <details class="topic-details" style="margin-bottom:10px">
            <summary>💡 尚未學過先備主題（${esc(goalMeta.prereq)}）？點這裡 30 秒速補，不中斷劇情</summary>
            <div style="margin-top:6px;font-size:0.9rem;line-height:1.55">
              <div>${esc(prereqGuide.analogy || '')}</div>
              ${prereqGuide.mantra ? `<div class="cheat-mantra" style="margin-top:6px">💡 <b>先備口訣：</b>${esc(prereqGuide.mantra)}</div>` : ''}
            </div>
          </details>
        ` : ''}
      ` : '';
      const tQuiz = chScript.teachQuiz || null;
      const tPicked = state.teachQuizPicked;
      const showCheat = !tQuiz || tPicked !== null;
      const cards = [];

      if (ch.num === 1) {
        // Wave 2 Gold-Standard Pilot: Chapter 1 Progressive Classroom (#08, #09, #10, #14)
        cards.push({
          title: '步驟 1 / 3 · 先懂 2×2 混淆矩陣（不靠死背）',
          body: `
            ${goalBoxHtml}
            ${renderVnBubble('hua', '在談 99% 準確率之前，我們先認識所有分類指標的地基——「混淆矩陣（Confusion Matrix）」。把它想成機場安檢，只看兩件事：「這人是不是真的壞人」和「安檢門有沒有響」：', true)}
            <div class="ch1-sim-grid" style="margin-top:8px">
              <div class="ch1-sim-cell ok"><span>TP 真陽性（抓對了）</span><b>真異常 ＋ 有報警</b></div>
              <div class="ch1-sim-cell bad"><span>FN 偽陰性（漏網之魚）</span><b>真異常 ＋ 沒報警</b></div>
              <div class="ch1-sim-cell warn"><span>FP 偽陽性（誤攔好人）</span><b>真正常 ＋ 亂報警</b></div>
              <div class="ch1-sim-cell"><span>TN 真陰性（正常通關）</span><b>真正常 ＋ 沒報警</b></div>
            </div>
            <p style="font-size:0.88rem;color:var(--muted);margin:8px 0 0">💡 剛剛你查出的 99% 假報告，就是 <b>TN=990、FN=10、TP=0、FP=0</b>——一筆壞人都沒抓到！</p>
          `
        });
        cards.push({
          title: '步驟 2 / 3 · Recall 抓壞人 vs Precision 別誤殺',
          body: `
            ${guide?.analogy ? renderVnBubble('hua', guide.analogy, !tQuiz || tPicked === null) : ''}
            ${tQuiz ? `
              <div class="vn-quiz-box">
                ${renderVnBubble('hua', '小考你一下：' + tQuiz.ask, tPicked === null)}
                ${tPicked === null ? `
                  <div class="vn-choices">
                    ${tQuiz.opts.map((o, i) => `<button type="button" class="choice-btn" data-act="teach-quiz:${i}">💬 ${esc(o.label)}</button>`).join('')}
                  </div>
                  <div style="text-align:right;margin-top:6px"><button type="button" class="mini-pill" data-act="teach-quiz:skip">直接看對照表 ▾</button></div>
                ` : tPicked === 'skip' ? '' : `
                  ${renderVnBubble('player', tQuiz.opts[tPicked]?.label || '', false)}
                  ${renderVnBubble('hua', tQuiz.opts[tPicked]?.reply || '', true)}
                `}
              </div>
            ` : ''}
            ${showCheat ? buildVisualCheatHTML(ch.topic) : ''}
          `
        });
        const curT = Math.max(10, Math.min(90, Number(state.ch1Threshold) || 50));
        cards.push({
          title: '步驟 3 / 3 · 親手拖拉「警示門檻滑桿」看代價',
          body: `
            ${renderVnBubble('hua', '拖動下面這根滑桿，調整「曙光計畫 1,000 筆交易」的異常警示門檻（分數 ≥ 門檻就報警），親眼看看 TP / FN / FP 與風險成本怎麼連動！', true)}
            <div class="ch1-sim-box">
              <div class="ch1-sim-head">
                <label for="ch1-threshold-slider"><b>異常警示門檻（Threshold）</b></label>
                <span class="pill" id="ch1-threshold-val" style="margin:0">${(curT / 100).toFixed(2)}</span>
              </div>
              <input type="range" id="ch1-threshold-slider" min="10" max="90" step="10" value="${curT}" aria-label="調整異常警示門檻">
              <div class="ch1-sim-scale"><span>0.10（超嚴格・狂報警）</span><span>0.50</span><span>0.90（超寬鬆・幾乎不報）</span></div>
              <div id="ch1-sim-live">${buildCh1SimBodyHTML(curT)}</div>
            </div>
          `
        });
      } else {
        cards.push({
          title: `案前 1 分鐘・華帶你聽懂《${ch.short}》`,
          body: `
            ${goalBoxHtml}
            ${ch.topic.startsWith('L221') ? '<div class="causal-coord" style="margin-bottom:8px">🌱 <b>統計慢速導讀模式</b>：不硬背希臘字母，先用生活數字建立直覺，再對照考場題型！</div>' : ''}
            ${guide?.analogy ? renderVnBubble('hua', guide.analogy, !tQuiz || tPicked === null) : `<p>${esc(ch.goal)}</p>`}
            ${tQuiz ? `
              <div class="vn-quiz-box">
                ${renderVnBubble('hua', '小考你一下：' + tQuiz.ask, tPicked === null)}
                ${tPicked === null ? `
                  <div class="vn-choices">
                    ${tQuiz.opts.map((o, i) => `<button type="button" class="choice-btn" data-act="teach-quiz:${i}">💬 ${esc(o.label)}</button>`).join('')}
                  </div>
                  <div style="text-align:right;margin-top:6px"><button type="button" class="mini-pill" data-act="teach-quiz:skip">直接看對照表 ▾</button></div>
                ` : tPicked === 'skip' ? '' : `
                  ${renderVnBubble('player', tQuiz.opts[tPicked]?.label || '', false)}
                  ${renderVnBubble('hua', tQuiz.opts[tPicked]?.reply || '', true)}
                `}
              </div>
            ` : ''}
            ${showCheat ? buildVisualCheatHTML(ch.topic) : ''}
          `
        });
        // Interactive visual simulators for Case 1 (Ch02 TCO, Ch03 Rollout) & Statistics (Ch12, Ch14)
        if (ch.num === 2) {
          const curVol = Math.max(500, Math.min(6000, Number(state.ch2MonthlyVol) || 1800));
          cards.push({
            title: '互動實驗 · 拖動每月案件量看「TCO 與損益兩平」',
            body: `
              ${renderVnBubble('hua', '每月固定雲端與維運 TCO 要 6 萬元，每自動審核 1 件可淨省 20 元。拖動下面滑桿看看案件量沒到 3,000 件時會發生什麼事！', true)}
              <div class="ch1-sim-box">
                <div class="ch1-sim-head">
                  <label for="ch2-vol-slider"><b>每月補助申請案件量</b></label>
                  <span class="pill" id="ch2-vol-val" style="margin:0">${curVol.toLocaleString()} 件／月</span>
                </div>
                <input type="range" id="ch2-vol-slider" min="500" max="6000" step="250" value="${curVol}" aria-label="調整每月補助申請案件量">
                <div class="ch1-sim-scale"><span>500 件（虧損）</span><span>3,000 件（兩平）</span><span>6,000 件（獲利）</span></div>
                <div id="ch2-sim-live">${buildCh2TcoSimHTML(curVol)}</div>
              </div>
            `
          });
        }
        if (ch.num === 3) {
          const curMode = state.ch3RolloutMode || 'direct';
          cards.push({
            title: '互動演練 · 切換「三種上線策略」看治理風險',
            body: `
              ${renderVnBubble('hua', '17:40 審查會就要拍板了！點選下面三種上線策略，親自對比「市民受誤傷風險」與「稽核回復能力」：', true)}
              <div class="ch1-sim-box">
                <div class="filter-row" style="margin-bottom:8px">
                  <button type="button" class="filter-chip ${curMode === 'direct' ? 'active' : ''}" data-act="ch3-rollout:direct">🚨 直接全量上線</button>
                  <button type="button" class="filter-chip ${curMode === 'shadow' ? 'active' : ''}" data-act="ch3-rollout:shadow">👻 影子測試（首階）</button>
                  <button type="button" class="filter-chip ${curMode === 'canary' ? 'active' : ''}" data-act="ch3-rollout:canary">🛡️ 灰度＋人工覆核＋回滾</button>
                </div>
                <div id="ch3-sim-live">${buildCh3RolloutSimHTML(curMode)}</div>
              </div>
            `
          });
        }
        if (ch.num === 4) {
          const cur4 = Number(state.chSimModes?.[4] || 0);
          cards.push({
            title: '互動實驗 · 親眼看「NULL 錯填 0」如何扭曲平均',
            body: `
              ${renderVnBubble('hua', '切換下面三種缺失值處理方式，親眼看看平均值怎麼從 10.00 掉到 7.50！', true)}
              <div class="ch1-sim-box">
                <div class="filter-row" style="margin-bottom:8px">
                  <button type="button" class="filter-chip ${cur4 === 0 ? 'active' : ''}" data-act="ch-sim:4:0">保留 NULL（正確）</button>
                  <button type="button" class="filter-chip ${cur4 === 1 ? 'active' : ''}" data-act="ch-sim:4:1">錯填成 0（扭曲）</button>
                  <button type="button" class="filter-chip ${cur4 === 2 ? 'active' : ''}" data-act="ch-sim:4:2">中位數填補</button>
                </div>
                <div id="ch4-sim-live">${getMods().renderLabOutput('null', cur4)}</div>
              </div>
            `
          });
        }
        if (ch.num === 5) {
          const cur5 = Number(state.chSimModes?.[5] || 0);
          cards.push({
            title: '互動實驗 · 切換 SQL「INNER vs LEFT JOIN」抓出消失客戶',
            body: `
              ${renderVnBubble('hua', '直接點下面三顆按鈕，親眼看客戶丙怎麼在 INNER JOIN 憑空消失、又怎麼被 LEFT JOIN + IS NULL 救回來！', true)}
              <div class="ch1-sim-box">
                <div class="filter-row" style="margin-bottom:8px">
                  <button type="button" class="filter-chip ${cur5 === 0 ? 'active' : ''}" data-act="ch-sim:5:0">INNER JOIN</button>
                  <button type="button" class="filter-chip ${cur5 === 1 ? 'active' : ''}" data-act="ch-sim:5:1">LEFT JOIN</button>
                  <button type="button" class="filter-chip ${cur5 === 2 ? 'active' : ''}" data-act="ch-sim:5:2">LEFT JOIN + IS NULL</button>
                </div>
                <div id="ch5-sim-live">${getMods().renderLabOutput('join', cur5)}</div>
              </div>
            `
          });
        }
        if (ch.num === 6) {
          const cur6 = Number(state.chSimModes?.[6] || 0);
          cards.push({
            title: '互動實驗 · 比較「每日批次 vs 即時串流」告警延遲',
            body: `
              ${renderVnBubble('hua', '點選下面三種排程模式，親眼看同一筆上午 10:00 的異常刷卡，等候處理時間怎麼從 14 小時縮短到 2 秒！', true)}
              <div class="ch1-sim-box">
                <div class="filter-row" style="margin-bottom:8px">
                  <button type="button" class="filter-chip ${cur6 === 0 ? 'active' : ''}" data-act="ch-sim:6:0">每日批次</button>
                  <button type="button" class="filter-chip ${cur6 === 1 ? 'active' : ''}" data-act="ch-sim:6:1">每小時批次</button>
                  <button type="button" class="filter-chip ${cur6 === 2 ? 'active' : ''}" data-act="ch-sim:6:2">即時串流（2秒）</button>
                </div>
                <div id="ch6-sim-live">${getMods().renderLabOutput('stream', cur6)}</div>
              </div>
            `
          });
        }
        if (ch.num === 7) {
          const cur7 = state.chSimModes?.[7] || 'dirty';
          const gigoHtml = cur7 === 'clean'
            ? `<div class="ch1-sim-kpis"><span>訓練量 <b>20 萬筆（去重校準）</b></span><span>標籤錯誤率 <b>< 1%</b></span><span>獨立測試 AUC <b>0.91</b></span></div><div class="ch1-sim-verdict">✅ 真實性（Veracity）過關！雖然筆數較少，但去重並修正錯誤標籤後，測試集表現大幅勝出！</div>`
            : `<div class="ch1-sim-kpis"><span>訓練量 <b>100 萬筆（含灌水重複）</b></span><span>標籤錯誤率 <b>28%</b></span><span>獨立測試 AUC <b>0.64</b></span></div><div class="ch1-sim-verdict">⚠️ 垃圾進、垃圾出（GIGO）！盲目衝高資料量（Volume）卻不修上游重複與錯標，反而讓模型把錯誤規律學得更牢！</div>`;
          cards.push({
            title: '互動實驗 · 比較「100 萬筆髒資料 vs 20 萬筆乾淨資料」',
            body: `
              ${renderVnBubble('hua', '切換下面兩組重訓方案，看看為什麼「資料量 5 倍大」的模型在獨立測試集反而慘敗！', true)}
              <div class="ch1-sim-box">
                <div class="filter-row" style="margin-bottom:8px">
                  <button type="button" class="filter-chip ${cur7 === 'dirty' ? 'active' : ''}" data-act="ch-sim:7:dirty">🗑️ 100 萬筆未清洗灌水重訓</button>
                  <button type="button" class="filter-chip ${cur7 === 'clean' ? 'active' : ''}" data-act="ch-sim:7:clean">✨ 20 萬筆去重校準後重訓</button>
                </div>
                <div id="ch7-sim-live">${gigoHtml}</div>
              </div>
            `
          });
        }
        if (ch.num === 12) {
          const curOut = Math.max(40, Math.min(1200, Number(state.statsOutlierVal) || 900));
          cards.push({
            title: '互動實驗 · 拖動離群值看「平均數 vs 中位數」',
            body: `
              ${renderVnBubble('hua', '把第 5 位居民的年收從 45 萬一路拉到 1,200 萬，親眼看看平均數如何被扯爆、中位數卻紋風不動！', true)}
              <div class="ch1-sim-box">
                <div class="ch1-sim-head">
                  <label for="ch12-outlier-slider"><b>第 5 位居民年收（離群值）</b></label>
                  <span class="pill" id="ch12-outlier-val" style="margin:0">${curOut} 萬</span>
                </div>
                <input type="range" id="ch12-outlier-slider" min="40" max="1200" step="20" value="${curOut}" aria-label="調整第5位居民年收">
                <div class="ch1-sim-scale"><span>40 萬（正常）</span><span>600 萬</span><span>1200 萬（極端離群）</span></div>
                <div id="ch12-sim-live">${buildCh12OutlierSimHTML(curOut)}</div>
              </div>
            `
          });
        }
        if (ch.num === 14) {
          const curP = Math.max(1, Math.min(20, Number(state.statsPVal) || 3));
          cards.push({
            title: '互動實驗 · 拖動 p 值看「顯著水準 α = 0.05」',
            body: `
              ${renderVnBubble('hua', '拖動下面滑桿改變實驗算出的 p 值，看看跨過 α = 0.05 門檻時結論怎麼變、又有哪些常見誤解！', true)}
              <div class="ch1-sim-box">
                <div class="ch1-sim-head">
                  <label for="ch14-pval-slider"><b>實驗 p 值（α = 0.05）</b></label>
                  <span class="pill" id="ch14-pval-val" style="margin:0">${(curP / 100).toFixed(3)}</span>
                </div>
                <input type="range" id="ch14-pval-slider" min="1" max="20" step="1" value="${curP}" aria-label="調整實驗p值">
                <div class="ch1-sim-scale"><span>0.01（極顯著）</span><span>0.05（門檻）</span><span>0.20（不顯著）</span></div>
                <div id="ch14-sim-live">${buildCh14PvalSimHTML(curP)}</div>
              </div>
            `
          });
        }
      }

      if (bankLoaded) {
        const seen = new Set();
        const topicPts = [];
        for (const it of BANK.items) {
          if (it.topic === ch.topic && !seen.has(it.baseId)) {
            seen.add(it.baseId);
            topicPts.push({ name: it.name, lesson: it.lesson, done: getPointStatus(it.baseId) === 'mastered' });
          }
        }
        const chunkSize = 3;
        for (let i = 0; i < topicPts.length; i += chunkSize) {
          const slice = topicPts.slice(i, i + chunkSize);
          cards.push({
            title: `本章核心考點速覽（${i + 1}～${Math.min(i + chunkSize, topicPts.length)} / ${topicPts.length}）`,
            body: slice.map((pt) => `
              <div class="teach-pt ${pt.done ? 'done' : ''}">
                <div class="teach-pt-name">${pt.done ? '✓ ' : '◆ '}${esc(pt.name)}</div>
                <div class="teach-pt-desc">${esc(pt.lesson || '進入實戰題即可透過範例與解析掌握本考點。')}</div>
              </div>
            `).join('')
          });
        }
      } else {
        cards.push({
          title: '正在展開本章考點筆記…',
          body: '<p style="color:var(--muted)">載入考點說明中，稍候 1 秒即可滑動瀏覽。</p>'
        });
      }
      const cIdx = Math.max(0, Math.min(cards.length - 1, state.teachCardIdx || 0));
      const curCard = cards[cIdx];
      const isLast = cIdx === cards.length - 1;
      return {
        picId: ch.pic,
        castPhoto: null,
        videoKey: 'lesson',
        voiceKey: 'hello',
        speaker: `華 · 第 ${String(ch.num).padStart(2, '0')} 章案前小教室`,
        caption: isLast ? '「重點都抓到了吧？現在馬上進考題，保證不用盲猜！」' : '「別急著寫題目，我先花 1 分鐘用白話帶你看懂這章的核心！」',
        html: `
          ${caseNavCollapseHtml}
          ${buildChapterBreadcrumbHTML(ch, 'teach')}
          <div class="card" style="margin-top:0">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px">
              <div class="teach-dots" aria-hidden="true" style="margin:0;flex:1">${cards.map((_, i) => `<span class="${i === cIdx ? 'on' : i < cIdx ? 'done' : ''}"></span>`).join('')}</div>
              <span style="font-size:0.82rem;color:var(--muted);white-space:nowrap">第 <b>${cIdx + 1}/${cards.length}</b> 張</span>
            </div>
            <h2 style="margin:4px 0 10px">${esc(curCard.title)}</h2>
            ${curCard.body}
            ${cIdx === 0 && ring ? `<div class="causal-coord" style="margin-top:10px">📍 <b>知識地圖座標・${esc(ring.station)}</b>｜${esc(ring.why)}</div>` : ''}
          </div>
          <div class="sticky-next">
            ${cIdx > 0 ? `<button type="button" class="secondary" data-act="ch-teach:${cIdx - 1}">← 上一張</button>` : `<button type="button" class="secondary" data-act="ch-open">← 回劇情</button>`}
            ${isLast
              ? `<button type="button" class="primary" data-act="ch-teach-done">🎯 聽懂了！進入 ③ 現場搜證 →</button>`
              : `<button type="button" class="primary" data-act="ch-teach:${cIdx + 1}">懂了，下一張（${cIdx + 2}/${cards.length}）→</button>`}
          </div>
        `
      };
    }

    // Phase 2: Playing the chapter's real topic points inside Story Mode with live mission framing!
    if (state.chapterPhase === 'play') {
      if (!bankLoaded) {
        return {
          picId: ch.pic, castPhoto: useCastStage ? castInfo : null, videoKey: ch.video, voiceKey: 'hello',
          speaker: useCastStage ? `${castInfo.name} · ${castInfo.role}` : `華 · ${caseObj.title}`,
          caption: ch.huaOpen,
          html: `${caseNavCollapseHtml}${buildChapterBreadcrumbHTML(ch, 'play')}<div class="card"><p>載入本章考點中…</p></div>`
        };
      }
      if (!currentQ || currentQ.item.topic !== ch.topic) currentQ = pickChapterQuestion(ch.topic, null);
      const q = currentQ.item;
      const diff = getQuestionDifficulty(q);
      const letters = ['A', 'B', 'C', 'D'];
      const correctIndex = letters.indexOf(q.correct);
      const isStarred = !!state.bookmarks[q.baseId];
      const pInfo = state.pointProgress[q.baseId];
      const evidenceSlots = Array.from({ length: Math.max(1, prog.total) }, (_, i) => `<i class="${i < prog.done ? 'lit' : ''}"></i>`).join('');
      const missionSpeaker = ch.cast && castMap[ch.cast] && prog.done % 2 === 1 ? ch.cast : 'hua';
      const missionText = currentQ.picked === null
        ? (missionSpeaker === 'hua'
          ? `搭檔，幫我破解線索【${q.name}】——拿到這份證據，我們就推進到 ${Math.min(prog.done + 1, prog.total)}/${prog.total}！`
          : `這條線索【${q.name}】很關鍵，你能幫我們判斷正確做法嗎？`)
        : (currentQ.correct
          ? `漂亮！關鍵證據【${q.name}】入手（目前 ${prog.done}/${prog.total}），離真相又近一步！`
          : `沒關係，在現場先踩雷最划算——記下【${q.name}】的破綻，待會我們再討回來！`);

      return {
        picId: ch.pic,
        castPhoto: useCastStage ? castInfo : null,
        videoKey: currentQ.picked === null ? ch.video : currentQ.correct ? 'private' : 'lesson',
        voiceKey: currentQ.picked === null ? 'hello' : currentQ.correct ? 'right1' : 'wrong',
        speaker: useCastStage ? `${castInfo.name} · ${castInfo.role}` : (currentQ.picked === null ? `華 · 第 ${String(ch.num).padStart(2, '0')} 章調查中` : currentQ.correct ? '華 · 心動誇獎' : '華 · 陪你拆題'),
        caption: currentQ.picked === null ? ch.huaOpen : currentQ.huaMsg,
        html: `
          ${caseNavCollapseHtml}
          ${buildChapterBreadcrumbHTML(ch, 'play')}
          <div class="evidence-meter" aria-label="本章搜證進度 ${prog.done}/${prog.total}" title="本章搜證進度 ${prog.done}/${prog.total}">${evidenceSlots}</div>
          <div class="card" style="margin-top:0">
            <div class="mission-strip">
              <span class="mission-strip-text">🔍 <b>線索 ${Math.min(prog.done + (currentQ.picked === null ? 1 : 0), prog.total)}/${prog.total}</b> · ${esc(q.name)} <span class="diff-badge ${diff.cls}">${diff.label}</span></span>
              <div style="display:flex;align-items:center;gap:4px;flex-shrink:0">
                ${state.streak >= 2 ? `<span class="combo-pill">🔥 ${state.streak}</span>` : ''}
                <button type="button" class="mini-pill ${state.focusMode ? 'teal-on' : ''}" data-act="toggle-focus" title="隱藏上下導覽，專注作答">🎯 ${state.focusMode ? '退出' : '專注'}</button>
                ${q.lesson ? `<button type="button" id="btn-hint-toggle" class="mini-pill ${currentQ.hintOpen ? 'teal-on' : ''}" data-act="toggle-hint">💡 提示</button>` : ''}
                <details class="q-tools-menu">
                  <summary class="mini-pill">🧰 輔助</summary>
                  <div class="q-tools-popover">
                    <button type="button" class="mini-pill ${state.learnFirst ? 'teal-on' : ''}" data-act="toggle-learn-first">🎓 邊學邊練${state.learnFirst ? '：開' : '：關'}</button>
                    <button type="button" class="mini-pill" data-act="open-skills">⚡ 夥伴支援</button>
                    <button type="button" id="btn-guess-toggle" class="mini-pill ${currentQ.confidence === 'guess' ? 'teal-on' : ''}" data-act="toggle-guess">？標記用猜的</button>
                    <button type="button" id="btn-star-toggle" class="mini-pill ${isStarred ? 'on' : ''}" data-act="toggle-fav:${esc(q.baseId)}">${isStarred ? '★ 已收藏' : '☆ 收藏考點'}</button>
                  </div>
                </details>
              </div>
            </div>
            <div id="hint-panel-slot">${currentQ.hintOpen && q.lesson ? `<div class="hint-panel">${state.stealth ? esc(q.lesson) : '華：「' + esc(q.lesson) + '」'}</div>` : ''}${currentQ.skillNote ? `<div class="hint-panel">${esc(currentQ.skillNote)}</div>` : ''}</div>
            <div class="question-stem">${renderStemHTML(q.ask, currentQ.highlightKw, q)}</div>
            ${state.learnFirst && !currentQ.lessonRead && currentQ.picked === null && q.lesson ? buildLearnFirstGateHTML(q) : `
            <div class="choice-list" id="sprint-choices">
              ${currentQ.order.map((origIdx, dispIdx) => {
                const labelLetter = letters[dispIdx];
                let cls = '';
                if (currentQ.eliminated && currentQ.eliminated.includes(origIdx) && currentQ.picked === null) cls = 'eliminated';
                if (currentQ.picked !== null) {
                  if (origIdx === correctIndex) cls = 'correct';
                  else if (origIdx === currentQ.picked) cls = 'wrong';
                }
                return `<button type="button" class="choice-btn ${cls}" data-orig="${origIdx}" data-act="ans:${origIdx}"${currentQ.picked !== null ? ' disabled' : ''}><b>${labelLetter}.</b> ${esc(q.options[origIdx])}</button>`;
              }).join('')}
            </div>
            `}
            <div id="sprint-result-slot">${currentQ.picked !== null ? buildFeedbackHTML(q, currentQ.correct, currentQ.confidence === 'guess', pInfo) : ''}</div>
          </div>
        `
      };
    }

    // Phase 3: Detective Agency Closing Dossier (Story Timeline + Learned Knowledge Loot + Hua Beat + Next Chapter!)
    if (state.chapterPhase === 'close') {
      const nextCh = chapters.find((x) => x.num === ch.num + 1);
      const pStyle = state.partnerChoices?.[ch.num];
      const styleCallback = pStyle === 0
        ? '（共同回憶筆記：你在本章選擇了「果斷出擊」風格——華特別喜歡你第一時間拍板查案的魄力！）'
        : pStyle === 1
          ? '（共同回憶筆記：你在本章選擇了「穩健求證」風格——華默默記下你把每個細節都看懂的細心！）'
          : '';
      return {
        picId: ch.pic,
        castPhoto: null,
        videoKey: 'private',
        voiceKey: 'streak',
        speaker: `華 · 第 ${String(ch.num).padStart(2, '0')} 章結案卷宗`,
        caption: ch.huaClose,
        html: `
          ${caseNavCollapseHtml}
          ${buildChapterBreadcrumbHTML(ch, 'close')}
          <div class="milestone-card">
            <div class="eyebrow">📁 偵探社結案卷宗 · 第 ${String(ch.num).padStart(2, '0')} 章破案（${esc(caseObj.title)}）</div>
            <h2>${esc(ch.title)}</h2>
            ${renderVnBubble('hua', String(ch.huaClose || '').replace(/^[「『]|[」』]$/g, ''), true)}
            ${styleCallback ? `<div class="causal-coord" style="margin:8px 0">${esc(styleCallback)}</div>` : ''}
            ${buildStoryTimelineHTML(ch, caseObj, chapters, casesMeta)}
            ${buildChapterLootHTML(ch)}
            <div class="evidence-box"><b>本章能力證據（${esc(ch.topic)}）</b>已完成 <b>${prog.done} / ${prog.total}</b> 個追蹤考點（已自動排入 7 天後換題獨立驗證，並收錄至「🗂 回顧牆」）。</div>
          </div>
          <div class="sticky-next">
            ${nextCh
              ? `<button type="button" class="primary" data-act="ch-next-chapter">進入第 ${String(nextCh.num).padStart(2, '0')} 章：${esc(nextCh.short)} →</button>`
              : '<button type="button" class="primary" data-act="go-sprint:ALL:0">全 22 章破關！進入考前連刷衝刺 →</button>'}
            <button type="button" class="secondary" data-act="pick-case:wall">🗂 看回顧牆</button>
            <button type="button" class="secondary" data-act="ch-start">再練本章</button>
          </div>
        `
      };
    }

    // Phase 1: Interactive Multi-Speaker VN Dialogue Theater!
    const totalLines = chScript.lines.length;
    const step = Math.max(0, Math.min(totalLines - 1, state.vnStep || 0));
    const atChoiceStage = step >= totalLines - 1;
    const choicePicked = state.vnChoice;
    const activeLine = chScript.lines[step];
    const activeCastForStage = activeLine && activeLine.who && castMap[activeLine.who] ? castMap[activeLine.who] : (activeLine?.who === 'hua' ? null : (useCastStage ? castInfo : null));
    const clue = chScript.interactiveClue || null;
    const clueFound = !clue || !!(state.clueFoundMap?.[ch.num] || (ch.num === 1 && state.ch1ClueFound));
    const pickedCellId = state.cluePickedMap?.[ch.num] || (ch.num === 1 ? state.ch1CluePicked : null);
    const lastClueCell = clue && pickedCellId ? clue.cells.find((c) => c.id === pickedCellId) : null;
    const firstOkCell = clue ? (clue.cells.find((c) => c.ok)?.id || clue.cells[0]?.id) : '';

    return {
      picId: ch.pic,
      castPhoto: activeCastForStage,
      videoKey: ch.video || 'case',
      voiceKey: 'hello',
      speaker: SPEAKER_META[activeLine?.who]?.name ? `${SPEAKER_META[activeLine.who].name} · ${caseObj.title}` : `華 · ${caseObj.title}`,
      caption: activeLine ? `「${activeLine.text}」` : ch.huaOpen,
      html: `
        ${caseNavCollapseHtml}
        ${buildChapterBreadcrumbHTML(ch, 'open')}
        <div class="card vn-stage" style="margin-top:0">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px">
            <span style="font-weight:750;font-size:0.94rem;color:var(--gold)">🎬 ${esc(ch.title)}</span>
            <span style="font-size:0.82rem;color:var(--muted);white-space:nowrap">對話 ${step + 1}/${totalLines}</span>
          </div>
          <div class="vn-log">
            ${chScript.lines.slice(0, step + 1).map((ln, i) => renderVnBubble(ln.who, ln.text, i === step && choicePicked === null)).join('')}
            ${atChoiceStage && clue ? `
              <div class="ch1-clue-box">
                <div class="eyebrow" style="margin-bottom:4px">📋 現場原始證據表（親自點出矛盾）</div>
                <p style="margin:0 0 8px;font-size:0.9rem">${esc(clue.prompt)}</p>
                <div class="ch1-clue-grid">
                  ${clue.cells.map((c) => {
                    const isPicked = pickedCellId === c.id;
                    const cls = isPicked ? (c.ok ? 'hit-ok' : 'hit-miss') : (clueFound && c.ok ? 'hit-ok' : '');
                    return `<button type="button" class="ch1-clue-cell ${cls}" data-act="ch-clue:${ch.num}:${c.id}">${esc(c.label)}</button>`;
                  }).join('')}
                </div>
                ${lastClueCell ? `<div class="feedback ${lastClueCell.ok ? '' : 'warn'}" style="margin-top:8px">${esc(lastClueCell.note)}</div>` : ''}
              </div>
            ` : ''}
            ${atChoiceStage && clueFound && choicePicked !== null && chScript.choices?.[choicePicked] ? `
              ${renderVnBubble('player', chScript.choices[choicePicked].label.replace(/^[「『]|[」』]$/g, ''), false)}
              ${renderVnBubble('hua', chScript.choices[choicePicked].reply, true)}
            ` : ''}
          </div>
          ${atChoiceStage && clueFound && choicePicked === null && chScript.choices?.length ? `
            <div class="vn-prompt-label">👇 輪到你回應，推進劇情：</div>
            <div class="vn-choices">
              ${chScript.choices.map((c, idx) => `<button type="button" class="choice-btn vn-choice-btn" data-act="vn-pick:${idx}">💬 ${esc(c.label)}</button>`).join('')}
            </div>
          ` : ''}
          ${atChoiceStage && clueFound && (choicePicked !== null || !chScript.choices?.length) ? `
            <div class="evidence-box" style="margin-top:10px"><b>🎯 本章調查任務（${esc(ch.topic)} · 已收集 ${prog.done}/${prog.total} 證據）</b>${esc(ch.goal)}</div>
          ` : ''}
        </div>
        <div class="sticky-next">
          ${!atChoiceStage ? `
            <button type="button" class="primary" data-act="vn-next">繼續對話（${step + 2}/${totalLines}）▶</button>
            <button type="button" class="secondary" data-act="ch-teach:0">進小教室</button>
          ` : !clueFound ? `
            <button type="button" class="secondary" style="flex:1" data-act="ch-clue:${ch.num}:${firstOkCell}">先幫我指出矛盾（或直接點上方表格）</button>
          ` : choicePicked === null && chScript.choices?.length ? `
            <button type="button" class="secondary" style="flex:1" data-act="ch-teach:0">或直接進入 ② 華的小教室 →</button>
          ` : `
            <button type="button" class="primary" data-act="ch-teach:0">📖 進入華的小教室（下一步：②）→</button>
            <button type="button" class="secondary" data-act="ch-start">⚡ 跳過，直接搜證</button>
          `}
        </div>
      `
    };
  }

  function renderLabsView() {
    const labs = getMods().LABS || [];
    if (!labs.length) {
      return {
        picId: 'g11', videoKey: 'lesson', voiceKey: 'hello',
        speaker: '華 · 資料鑑識實驗室', caption: '「正在開啟 10 個互動實驗室…」',
        html: '<div class="card"><p>載入互動實驗室中…</p></div>'
      };
    }
    const active = labs.find((l) => l.id === state.activeLabId) || labs[0];
    const choice = Math.min(state.labChoice || 0, active.options.length - 1);
    return {
      picId: 'g11', videoKey: 'lesson', voiceKey: 'hello',
      speaker: '華 · 資料鑑識實驗室', caption: '「點下面選項切換，親眼看看資料表怎麼變！」',
      html: `
        <div class="eyebrow">10 個免連網互動實驗</div>
        <h1 class="scene-title">⚗ ${esc(active.title)}</h1>
        <div class="filter-row" aria-label="選擇實驗">
          ${labs.map((l, i) => `<button type="button" class="filter-chip ${l.id === active.id ? 'active' : ''}" data-act="pick-lab:${l.id}">${i + 1}. ${esc(l.shortTitle || l.title)}</button>`).join('')}
        </div>
        <div class="card">
          <div class="eyebrow">對應考綱：${esc(active.topic)}</div>
          <p>${esc(active.scene)}</p>
          <div class="filter-row" style="margin-top:6px">
            ${active.options.map((opt, i) => `<button type="button" class="filter-chip ${choice === i ? 'active' : ''}" data-act="lab-opt:${i}">${esc(opt)}</button>`).join('')}
          </div>
          <div id="lab-live-out">${getMods().renderLabOutput(active.id, choice)}</div>
        </div>
        <div class="sticky-next">
          <button type="button" class="primary" data-act="go-sprint:${esc(active.topic)}:5">立刻刷 5 題「${esc(active.topic)}」實戰題 →</button>
        </div>
      `
    };
  }

  const DISTRICT_ICONS = {
    L211: '🧠', L212: '🏛️', L213: '⚙️',
    L221: '📊', L222: '🗄️', L223: '🔎', L224: '🚀'
  };

  function buildRadarSVG(distData) {
    const cx = 72, cy = 72, maxR = 48;
    const n = distData.length || 7;
    const pt = (i, r) => {
      const ang = -Math.PI / 2 + (i * 2 * Math.PI) / n;
      return [cx + r * Math.cos(ang), cy + r * Math.sin(ang)];
    };
    const rings = [0.33, 0.66, 1].map((frac) => {
      const pts = distData.map((_, i) => pt(i, maxR * frac).map((v) => v.toFixed(1)).join(',')).join(' ');
      return `<polygon points="${pts}" fill="none" stroke="var(--border)" stroke-width="1" opacity="0.65"/>`;
    }).join('');
    const axes = distData.map((_, i) => {
      const [x, y] = pt(i, maxR);
      return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="var(--border)" stroke-width="1" opacity="0.55"/>`;
    }).join('');
    const polyPts = distData.map((d, i) => {
      const ratio = d.total ? d.done / d.total : 0;
      const r = ratio > 0 ? Math.max(10, ratio * maxR) : 4;
      return pt(i, r).map((v) => v.toFixed(1)).join(',');
    }).join(' ');
    const dots = distData.map((d, i) => {
      const ratio = d.total ? d.done / d.total : 0;
      const r = ratio > 0 ? Math.max(10, ratio * maxR) : 4;
      const [x, y] = pt(i, r);
      const [lx, ly] = pt(i, maxR + 14);
      return `
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${ratio > 0 ? 3.5 : 2}" fill="${ratio >= 1 ? 'var(--gold)' : ratio > 0 ? 'var(--teal)' : 'var(--muted)'}"/>
        <text x="${lx.toFixed(1)}" y="${(ly + 3).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="700" fill="${ratio > 0 ? 'var(--ink)' : 'var(--muted)'}">${esc(d.code)}</text>
      `;
    }).join('');
    return `
      <svg class="map-radar" viewBox="0 0 144 144" role="img" aria-label="七大知識區域雷達圖">
        ${rings}
        ${axes}
        <polygon points="${polyPts}" fill="var(--teal)" fill-opacity="0.26" stroke="var(--teal)" stroke-width="2" stroke-linejoin="round"/>
        ${dots}
      </svg>
    `;
  }

  function renderMapBody(query) {
    const q = (query || '').trim().toLowerCase();
    let searchHtml = '';
    if (q && bankLoaded) {
      const seen = new Set();
      const hits = [];
      for (const item of BANK.items) {
        if (seen.has(item.baseId)) continue;
        if (`${item.name} ${item.topic} ${item.group} ${item.lesson} ${item.ask}`.toLowerCase().includes(q)) {
          seen.add(item.baseId);
          hits.push(item);
        }
        if (hits.length >= 25) break;
      }
      searchHtml = `
        <div class="card">
          <h2>搜尋結果（${hits.length} 個考點）</h2>
          ${hits.length ? hits.map((it) => `
            <div class="subtopic-row">
              <div><b>${esc(it.topic)} · ${esc(it.name)}</b><div style="font-size:0.84rem;color:var(--muted)">${esc(it.lesson)}</div></div>
              <button type="button" data-act="drawer-point:${esc(it.baseId)}">直接考</button>
            </div>
          `).join('') : '<p style="color:var(--muted)">找不到相符關鍵字，試試「混淆矩陣」、「SQL」、「RAG」。</p>'}
        </div>
      `;
    }

    const mastered = totalMastered();
    const totalPts = BANK.totalPoints || 202;
    const pct = Math.round((mastered / totalPts) * 100);
    const rank = pct >= 85 ? '🏆 首席數據偵探' : pct >= 50 ? '🔎 資深鑑識官' : pct >= 15 ? '🧭 現場調查員' : '🌱 實習偵探';

    const distData = BANK.districts.map((d) => {
      const st = districtStats(d.code);
      return { ...d, done: st.done, total: st.total, pct: st.total ? Math.round((st.done / st.total) * 100) : 0 };
    });
    const litCount = distData.filter((d) => d.done > 0).length;

    const districtsHtml = distData.map((d) => {
      const subTopics = BANK.topics.filter((t) => t.group === d.code);
      const isMastered = d.total > 0 && d.done >= d.total;
      const isActive = d.done > 0 && !isMastered;
      const statusText = isMastered ? '🏆 已制霸' : isActive ? `🔥 ${d.pct}%` : '🔒 待探索';
      return `
        <div class="map-district-card ${isMastered ? 'mastered' : isActive ? 'active-prog' : ''}">
          <div class="map-d-head">
            <div class="map-d-title">
              <span class="map-d-icon" aria-hidden="true">${DISTRICT_ICONS[d.code] || '📍'}</span>
              <div>
                <div class="map-d-name">${esc(d.name)}</div>
                <div class="map-d-code">${esc(d.code)} · ${subTopics.length} 主題</div>
              </div>
            </div>
            <span class="map-d-status">${statusText}</span>
          </div>
          <div class="map-d-meta">
            <span>已攻克 <b>${d.done}</b> / ${d.total} 考點</span>
            <span>${d.pct}%</span>
          </div>
          <div class="map-bar-track"><div class="map-bar-fill" style="width:${d.pct}%"></div></div>
          <div class="map-d-actions">
            <button type="button" class="primary" style="flex:1" data-act="drawer-sprint:${d.code}">開刷 ${esc(d.code)} →</button>
          </div>
          <details class="map-sub-details">
            <summary>▾ 展開 ${subTopics.length} 個子主題</summary>
            <div style="margin-top:5px">
              ${subTopics.map((t) => {
                const ts = topicStats(t);
                return `<div class="subtopic-row"><div><b>${esc(t.id)}</b> · ${esc(t.name)} <small style="color:var(--teal)">(${ts.done}/${ts.total})</small></div><button type="button" data-act="drawer-sprint:${t.id}">專攻</button></div>`;
              }).join('')}
            </div>
          </details>
        </div>
      `;
    }).join('');

    const rings = getExam()?.CAUSAL_RINGS || [];
    const curChObj = (getMods().CHAPTERS_22 || []).find((c) => c.num === (state.activeChapterNum || 1));
    const curRingId = curChObj ? getExam()?.ringForTopic?.(curChObj.topic)?.id : null;
    const ringStats = rings.map((r) => {
      const rTopics = BANK.topics.filter((t) => r.topics.includes(t.id));
      const ptIds = rTopics.flatMap((t) => t.pointIds);
      const total = ptIds.length || 1;
      const ms = getMasterySummary(ptIds);
      const verified = ms.mastered;
      const learned = ms.pending + ms.learning;
      const weak = ms.weak;
      const unseen = ms.unseen;
      return {
        r, total, count: ptIds.length, verified, learned, weak, unseen,
        vPct: Math.round((verified / total) * 100),
        lPct: Math.round((learned / total) * 100)
      };
    });
    const firstUnfinished = ringStats.find((s) => s.unseen > 0 || s.weak > 0) || ringStats[0];

    const causalHtml = rings.length ? `
      <div class="card" style="margin-bottom:10px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px">
          <h2 style="margin:0">🗺️ 5 階段循序漸進路線圖</h2>
          <span class="pill" style="margin:0">22 主題 · 202 考點（不考 L23）</span>
        </div>
        <div class="roadmap-intro">
          <b>一句話看懂全局：</b>iPAS 中級其實就考一件事——<b>如何從零把一個 AI 系統安全做上線。</b><br>
          <span style="color:var(--muted)">📖 故事模式採「倒敘破案」（先從第 1 案 99% 假報告切入）；想照基礎→進階穩紮穩打，就照下方 5 階段由上往下刷！</span>
        </div>
        ${firstUnfinished ? `
          <button type="button" class="primary" style="width:100%;margin:8px 0 10px" data-act="drawer-sprint:${firstUnfinished.r.id}">▶ 照循序漸進順序開刷（從階段 ${firstUnfinished.r.num} 開始）→</button>
        ` : ''}
        <div style="font-size:0.84rem;color:var(--muted);margin-bottom:8px">🟢 真正掌握 · 🟡 學習中／待驗證 · 🔴 需補強 · ⚪ 尚未學習</div>
        ${ringStats.map((st, idx) => {
          const { r, count, verified, learned, weak, unseen, vPct, lPct } = st;
          const isCurrentHere = r.id === curRingId || (learned + verified > 0 && idx === ringStats.findIndex((x) => x.learned + x.verified > 0));
          return `
            <div class="causal-ring ${isCurrentHere ? 'is-here' : ''}">
              <div class="causal-ring-head">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                  <span class="stage-level-tag">${esc(r.level || `階段 ${r.num}`)}</span>
                  <b>${esc(r.station)}</b>
                  ${isCurrentHere ? '<span class="stage-here-tag">📍 目前進度在此</span>' : ''}
                </div>
                <button type="button" class="mini-pill" data-act="drawer-sprint:${r.id}">開刷本階 →</button>
              </div>
              <div class="causal-ring-why">${esc(r.why || '')}</div>
              ${r.scope ? `<div class="stage-scope">涵蓋：${esc(r.scope)}</div>` : ''}
              <div class="tri-bar"><span class="tri-g" style="width:${vPct}%"></span><span class="tri-y" style="width:${lPct}%"></span></div>
              <div class="causal-ring-meta">
                <span>🟢 ${verified}</span>
                <span>🟡 ${learned}</span>
                ${weak > 0 ? `<span>🔴 ${weak}</span>` : ''}
                <span>⚪ ${unseen} / 共 ${count} 考點</span>
                ${r.cases ? `<span class="stage-case-tag">📖 對應故事：${esc(r.cases)}</span>` : ''}
              </div>
            </div>
            ${r.nextArrow ? `<div class="roadmap-connector"><span>↓</span> ${esc(r.nextArrow)}</div>` : ''}
          `;
        }).join('')}
      </div>
    ` : '';

    const chk = state.examChecklist || { brochure: false, cbt75: false, sealed: false };
    const bestL21 = Math.max(0, ...(state.cbtHistory || []).filter((x) => x.subject === 'L21').map((x) => x.score));
    const bestL22 = Math.max(0, ...(state.cbtHistory || []).filter((x) => x.subject === 'L22').map((x) => x.score));
    const cbtReady = chk.cbt75 || (bestL21 >= 75 && bestL22 >= 75);
    const checklistHtml = `
      <div class="card" style="margin-bottom:10px">
        <h2 style="margin:0 0 6px">📋 考前 3 步通關檢核卡</h2>
        <div style="font-size:0.84rem;color:var(--muted);margin-bottom:8px">把這 3 件真考門檻打勾，進 2027 年 4 月考場最有底氣：</div>
        <button type="button" class="check-row ${chk.brochure ? 'done' : ''}" data-act="toggle-check:brochure">
          <span>${chk.brochure ? '☑' : '☐'}</span>
          <span><b>1. 核對當期官方簡章與命題範圍</b><small>報考前至 iPAS 官網確認 116 年度 L21／L22 是否有增修條目</small></span>
        </button>
        <div style="margin:-2px 0 8px 26px;font-size:0.9rem"><a href="https://www.ipas.org.tw" target="_blank" rel="noopener noreferrer" style="color:var(--teal);text-decoration:underline">前往 iPAS 官方網站（ipas.org.tw）↗</a></div>
        <button type="button" class="check-row ${cbtReady ? 'done' : ''}" data-act="toggle-check:cbt75">
          <span>${cbtReady ? '☑' : '☐'}</span>
          <span><b>2. 手機 CBT 雙科模擬考皆達 ≥ 75 分</b><small>目前最高：L21 ${bestL21 || '—'} 分 · L22 ${bestL22 || '—'} 分（70 及格，75 分為安全綠燈）</small></span>
        </button>
        <button type="button" class="check-row ${chk.sealed ? 'done' : ''}" data-act="toggle-check:sealed">
          <span>${chk.sealed ? '☑' : '☐'}</span>
          <span><b>3. 考前 2 週至正式站完成「封存模考」盲測</b><small>正式站封存題目平時絕不外流，留給考前做最真實的一次實力校準</small></span>
        </button>
      </div>
    `;

    const mTab = state.mapTab || 'rings';
    return `
      <input type="search" id="map-search" class="search-input" value="${esc(query || '')}" placeholder="搜尋考點關鍵字（例如：混淆矩陣、JOIN、RAG、p值）...">
      ${searchHtml}
      <div class="map-hero">
        <div class="map-radar-wrap">${buildRadarSVG(distData)}</div>
        <div>
          <span class="map-rank-badge">${rank}</span>
          <div class="map-hero-pct">${mastered} <small style="font-size:0.95rem;font-weight:600;color:var(--muted)">/ ${totalPts} 考點 (${pct}%)</small></div>
          <div class="map-hero-sub">已點亮 <b>${litCount} / 7</b> 大考區 · 6 案 / 22 章 / 202 考點（點下方分頁一屏切換）</div>
          <div class="map-bar-track"><div class="map-bar-fill" style="width:${Math.max(pct, mastered > 0 ? 3 : 0)}%"></div></div>
        </div>
      </div>
      <div class="filter-row" role="tablist" aria-label="全貌地圖分頁" style="margin:8px 0 10px">
        <button type="button" role="tab" aria-selected="${mTab === 'rings'}" class="filter-chip ${mTab === 'rings' ? 'active' : ''}" data-act="map-tab:rings">🗺 5 階段路線</button>
        <button type="button" role="tab" aria-selected="${mTab === 'districts'}" class="filter-chip ${mTab === 'districts' ? 'active' : ''}" data-act="map-tab:districts">🏛 7 大考區 (22 主題)</button>
        <button type="button" role="tab" aria-selected="${mTab === 'checklist'}" class="filter-chip ${mTab === 'checklist' ? 'active' : ''}" data-act="map-tab:checklist">📋 考前檢核卡</button>
      </div>
      ${mTab === 'districts' ? `<div class="map-district-grid">${districtsHtml}</div>` : mTab === 'checklist' ? checklistHtml : causalHtml}
    `;
  }

  function openMapDrawer() {
    $('drawer-title').textContent = '全貌地圖 · 5 環因果、22 主題與考前檢核';
    $('drawer-body').innerHTML = renderMapBody('');
    $('drawer').showModal();
    if (!bankLoaded) ensureBankLoaded();
    if (!getExam()) ensureExamLoaded().then(() => { if ($('drawer').open) $('drawer-body').innerHTML = renderMapBody(''); });
  }

  function encodeSave() {
    try { return btoa(unescape(encodeURIComponent(JSON.stringify(state)))); } catch { return ''; }
  }

  function openHuaDrawer() {
    const unlocked = MILESTONES.filter((m) => state.totalSolved >= m.at || state.unlockedMilestones[m.at]);
    const moods = [
      { id: 'ALL', label: '全部 26 張' },
      { id: 'FAV', label: `♥ 最愛 (${state.favPics.length})` },
      { id: 'arrival', label: '報到' },
      { id: 'case', label: '查案' },
      { id: 'lesson', label: '教學' },
      { id: 'private', label: '私下' }
    ];
    const shownGallery = GALLERY.filter((g) => {
      if (state.moodFilter === 'ALL') return true;
      if (state.moodFilter === 'FAV') return state.favPics.includes(g.id);
      return g.mood === state.moodFilter;
    });
    const tab = state.huaSettingsTab || 'display';
    const tabs = [
      { id: 'display', label: '🎨 顯示與聲音' },
      { id: 'gallery', label: '📷 寫真集' },
      { id: 'memories', label: '📖 劇情與回憶' },
      { id: 'backup', label: '📅 考期與備份' }
    ];

    const displayHtml = `
      <div class="card">
        <h2>顯示、語音與省流量設定</h2>
        <div class="choice-list">
          <button type="button" class="choice-btn ${state.stealth ? 'picked' : ''}" data-act="toggle-stealth">${state.stealth ? '✓ 職場隱身：開（偽裝成 iPAS 學習筆記）' : '職場隱身：關（鍵盤 Esc 一秒切換）'}</button>
          <button type="button" class="choice-btn ${state.voiceEnabled ? 'picked' : ''}" data-act="toggle-voice">${state.voiceEnabled ? '✓ 華的台灣男聲語音：開' : '華的台灣男聲語音：靜音'}</button>
          <button type="button" class="choice-btn ${state.haptics !== false ? 'picked' : ''}" data-act="toggle-haptics">${state.haptics !== false ? '✓ 觸覺震動回饋：開（答對輕震／答錯雙震）' : '觸覺震動回饋：關'}</button>
          <button type="button" class="choice-btn ${state.dataSaver ? 'picked' : ''}" data-act="toggle-datasaver">${state.dataSaver ? '✓ 省流量模式：開（點了才播影片）' : '省流量模式：關（連勝自動播動作）'}</button>
          ${!isInstalledStandalone() ? '<button type="button" class="choice-btn" data-act="install-pwa">📲 安裝到手機桌面（全螢幕 App 模式）</button>' : ''}
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:8px">
          <button type="button" class="filter-chip ${state.theme === 'dark' ? 'active' : ''}" data-act="set-theme:dark">🌙 深色</button>
          <button type="button" class="filter-chip ${state.theme === 'light' ? 'active' : ''}" data-act="set-theme:light">☀ 淺色</button>
          <button type="button" class="filter-chip ${state.fontSize === 'md' ? 'active' : ''}" data-act="set-font:md">字：標準</button>
          <button type="button" class="filter-chip ${state.fontSize === 'lg' ? 'active' : ''}" data-act="set-font:lg">字：大</button>
          <button type="button" class="filter-chip ${state.fontSize === 'xl' ? 'active' : ''}" data-act="set-font:xl">字：超大</button>
        </div>
        <p style="font-size:0.84rem;color:var(--muted);margin-top:6px">桌機快捷鍵：<code>1~4</code>/<code>A~D</code> 作答 · <code>Enter</code> 下一題 · <code>H</code> 提示 · <code>Esc</code> 隱身</p>
      </div>
    `;

    const galleryHtml = `
      <div class="card">
        <h2>華的 26 張寫真集（輕量縮圖秒開 · ♥ 最愛輪播）</h2>
        <div class="filter-row">
          ${moods.map((m) => `<button type="button" class="filter-chip ${state.moodFilter === m.id ? 'active' : ''}" data-act="set-mood:${m.id}">${esc(m.label)}</button>`).join('')}
        </div>
        <button type="button" class="choice-btn ${!state.pinnedPic ? 'picked' : ''}" style="margin-bottom:7px" data-act="pin-pic:AUTO">${!state.pinnedPic ? '✓ 自動輪播中' : '恢復自動輪播（解除單張鎖定）'}</button>
        <div class="gallery-grid">
          ${(shownGallery.length ? shownGallery : GALLERY).map((g) => {
            const isFav = state.favPics.includes(g.id);
            return `
              <div class="gallery-card ${state.pinnedPic === g.id ? 'active-pic' : ''}">
                <img src="${ASSET_BASE + g.thumb}" alt="${esc(g.label)}" loading="lazy" style="object-position:${g.pos}" data-act="pin-pic:${g.id}">
                <div class="gallery-card-foot">
                  <span data-act="pin-pic:${g.id}">${esc(g.label)}</span>
                  <button type="button" class="fav-mini ${isFav ? 'on' : ''}" data-act="fav-pic:${g.id}">${isFav ? '♥' : '♡'}</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    const pChoiceEntries = Object.entries(state.partnerChoices || {});
    const decisiveCnt = pChoiceEntries.filter(([, v]) => v === 0).length;
    const methodicalCnt = pChoiceEntries.filter(([, v]) => v === 1).length;
    const bondStyle = !pChoiceEntries.length ? '初見搭檔（等待你的第一個調查抉擇）' : decisiveCnt >= methodicalCnt ? '⚡ 果斷行動派搭檔' : '🔎 穩健細心派搭檔';
    const doneChList = (getMods().CHAPTERS_22 || []).filter((c) => { const p = chapterTopicProgress(c.topic); return p.total > 0 && p.done >= p.total; });
    const memoriesHtml = `
      <div class="card">
        <h2>💛 與華的共同回憶時間軸</h2>
        <div class="evidence-box" style="margin-bottom:8px">
          <b>搭檔默契風格：${bondStyle}</b>
          已並肩破完 <b>${doneChList.length} / 22</b> 章 · 累計完成 <b>${state.totalSolved}</b> 題 · 私訊互動 <b>${Object.keys(state.chatReplies || {}).length}</b> 次
        </div>
        ${doneChList.length ? `<div style="font-size:0.86rem;color:var(--muted);margin-bottom:6px">已破案足跡：${doneChList.map((c) => `第${String(c.num).padStart(2, '0')}章《${esc(c.short)}》`).join(' → ')}</div>` : ''}
      </div>
      <div class="card">
        <h2>劇情目錄與重播（${unlocked.length}/${MILESTONES.length} 段）</h2>
        ${unlocked.length ? unlocked.map((m) => `
          <div class="story-row">
            <div><b>${esc(m.title)}</b><small>${esc(m.stage)} · 第 ${m.at} 題</small></div>
            <button type="button" data-act="replay-ms:${m.at}">重溫</button>
          </div>
        `).join('') : '<p style="color:var(--muted);font-size:0.9rem">累計解完第 5 題即解鎖第 1 段劇情！</p>'}
      </div>
    `;

    const backupHtml = `
      <div class="card">
        <h2>⏳ 目標考試日期設定（離破案倒數）</h2>
        <p style="font-size:0.88rem;color:var(--muted);margin-top:0">目前設定：<b>${esc(state.examDate || '2027-04-17')}</b>（距離破案還有 <b>${daysUntilExam()}</b> 天）</p>
        <label style="display:flex;align-items:center;gap:8px;font-size:0.92rem">
          <span>修改日期：</span>
          <input type="date" id="exam-date-input" value="${esc(state.examDate || '2027-04-17')}" style="padding:8px 10px;border-radius:10px;border:1px solid var(--border);background:var(--bg);color:var(--ink);font-size:0.95rem">
        </label>
      </div>
      <div class="card">
        <h2>存檔備份與還原（.json 或存檔碼）</h2>
        <div class="choice-list">
          <button type="button" class="primary" data-act="download-json">⬇ 下載進度備份檔（.json）</button>
          <button type="button" class="secondary" data-act="upload-json">⬆ 匯入 .json 備份檔</button>
        </div>
        <input type="file" id="json-file-input" accept="application/json,.json" class="hidden">
        <textarea id="save-code-input" class="save-code-box" readonly>${esc(encodeSave())}</textarea>
        <div class="choice-list">
          <button type="button" class="secondary" data-act="copy-save">複製存檔碼</button>
          <button type="button" class="secondary" data-act="import-save">貼上存檔碼還原</button>
          <button type="button" class="secondary" data-act="reset-story-only">只重玩第一案劇情（保留考點進度）</button>
          <button type="button" class="secondary" data-act="reset-all">清除全部本機進度</button>
        </div>
      </div>
    `;

    $('drawer-title').textContent = '設定 · 顯示、寫真、回憶與備份';
    $('drawer-body').innerHTML = `
      <div class="filter-row" role="tablist" aria-label="設定分頁" style="margin-bottom:10px">
        ${tabs.map((t) => `<button type="button" role="tab" aria-selected="${tab === t.id}" class="filter-chip ${tab === t.id ? 'active' : ''}" data-act="hua-tab:${t.id}">${t.label}</button>`).join('')}
      </div>
      ${tab === 'gallery' ? galleryHtml : tab === 'memories' ? memoriesHtml : tab === 'backup' ? backupHtml : displayHtml}
    `;
    if (!$('drawer').open) $('drawer').showModal();
  }

  // Persistent Shell DOM (P0-3): mount shell ONCE so photo never flashes or loses node identity!
  function ensureShellMounted() {
    if (shellMounted && $('shell-root') && $('story-col') && $('stage-photo-wrap')) return;
    $('app').innerHTML = `
      <div class="shell" id="shell-root">
        <aside class="stage-col" aria-label="華與目前場景">
          <div class="stage-photo-wrap" id="stage-photo-wrap">
            <img class="stage-photo" id="stage-photo" alt="華">
          </div>
          <div class="stage-caption">
            <div>
              <small id="stage-speaker"></small>
              <div class="stage-text" id="stage-text"></div>
            </div>
            <div class="stage-controls" id="stage-controls">
              <button type="button" data-act="next-pic" title="換張照片" aria-label="換張照片">🔄</button>
              <button type="button" id="btn-stage-play" data-act="play-once:private" title="播放動態動作" aria-label="播放動態動作">▶</button>
              <button type="button" id="btn-stage-speak" data-act="speak:hello" title="播放華的語音" aria-label="播放華的語音">🔊</button>
              <button type="button" id="btn-stage-zoom" data-act="photo:" title="放大檢視照片" aria-label="放大檢視照片">🔍</button>
            </div>
          </div>
        </aside>
        <section class="story-col" id="story-col"></section>
      </div>
    `;
    shellMounted = true;
    lastStageMediaMode = 'img';
  }

  function syncChromeAndStage(view) {
    applyPreferences();
    if (IS_STANDALONE && $('live-return')) $('live-return').classList.add('hidden');
    const isQuizFocus = !!(state.focusMode && (state.tab === 'sprint' || (state.tab === 'case1' && state.chapterPhase === 'play')));
    document.body.classList.toggle('focus-mode', isQuizFocus);

    const stealthBtn = $('btn-stealth');
    if (stealthBtn) {
      stealthBtn.classList.toggle('active', !!state.stealth);
      stealthBtn.textContent = state.stealth ? '顯示華' : '隱身';
    }
    const brandEl = document.querySelector('.brand');
    if (brandEl) brandEl.textContent = state.stealth ? 'iPAS 數據分析筆記' : '數據偵探社';

    const root = $('shell-root');
    if (root) {
      root.classList.toggle('stealth', !!(state.stealth || view.hideStage));
      // Dynamic stage sizing (#46): compact portrait in exam/CBT/labs to give content maximum room
      const isCompact = !state.stealth && (state.tab === 'cbt' || state.tab === 'exam_drill' || state.tab === 'labs');
      root.classList.toggle('compact-stage', isCompact);
    }

    const gItem = currentGalleryItem(view.picId);
    const castPhoto = !state.stealth && view.castPhoto ? view.castPhoto : null;
    const photoUrl = ASSET_BASE + (castPhoto ? castPhoto.file : gItem.file);
    const photoPos = (castPhoto ? castPhoto.pos : gItem.pos) || '50% 14%';
    const allowAutoVideo = !state.stealth && !castPhoto && state.motion && !state.dataSaver;
    const playVideoUrl = !state.stealth && !castPhoto && triggerVideoOnce && (triggerVideoOnce.startsWith('manual:') || allowAutoVideo)
      ? VIDEOS[triggerVideoOnce.replace('manual:', '')]
      : null;
    triggerVideoOnce = null;

    const wrap = $('stage-photo-wrap');
    if (playVideoUrl) {
      wrap.innerHTML = `<video class="stage-photo" id="stage-photo" src="${playVideoUrl}" poster="${photoUrl}" autoplay muted playsinline preload="metadata" style="--photo-pos:${photoPos}" data-act="photo:${photoUrl}"></video>`;
      lastStageMediaMode = 'video';
    } else {
      if (lastStageMediaMode !== 'img' || !$('stage-photo')) {
        wrap.innerHTML = `<img class="stage-photo" id="stage-photo" alt="華">`;
        lastStageMediaMode = 'img';
      }
      const img = $('stage-photo');
      if (img) {
        if (img.src !== photoUrl) img.src = photoUrl;
        img.alt = view.speaker || '華';
        if (img.style) img.style.objectPosition = photoPos;
        if (img.dataset) img.dataset.act = 'photo:' + photoUrl;
      }
    }

    if ($('stage-speaker')) $('stage-speaker').textContent = castPhoto ? `${castPhoto.name} · ${castPhoto.role}` : `${view.speaker} · ${gItem.label}`;
    // Eliminate duplicate dialogue caption on VN story views (#40)
    const stageTextEl = $('stage-text');
    if (stageTextEl) {
      const isVnStory = state.tab === 'case1' && state.activeCase !== 'wall' && ['open', 'teach', 'play', 'close'].includes(state.chapterPhase);
      if (isVnStory) {
        const moodHints = {
          open: '📍 現場調查中 · 依右側對話推進劇情',
          teach: '📖 案前小教室 · 隨時可滑動複習重點',
          play: '🔎 現場搜證中 · 破解線索累積獨立掌握',
          close: '📁 案件已整理進偵探社卷宗'
        };
        stageTextEl.textContent = moodHints[state.chapterPhase] || '';
      } else {
        stageTextEl.textContent = view.caption;
      }
    }
    if ($('btn-stage-play') && $('btn-stage-play').dataset) $('btn-stage-play').dataset.act = 'play-once:' + (view.videoKey || 'private');
    if ($('btn-stage-speak') && $('btn-stage-speak').dataset) $('btn-stage-speak').dataset.act = 'speak:' + (view.voiceKey || 'hello');
    if ($('btn-stage-zoom') && $('btn-stage-zoom').dataset) $('btn-stage-zoom').dataset.act = 'photo:' + photoUrl;

    if (pomodoroEndAt) {
      $('top-chapter').innerHTML = `<span class="pomo-pill">🍅 ${formatPomodoroLeft()}</span>`;
    } else {
      $('top-chapter').textContent = state.tab === 'sprint'
        ? `練功 · ${totalMastered()}/${BANK.totalPoints} 考點`
        : state.tab === 'case1'
          ? (state.stealth ? '實作案例（6 案）' : '六大案件與回顧牆')
          : state.tab === 'labs'
            ? '互動資料實驗室'
            : `全貌 · ${totalMastered()}/${BANK.totalPoints} 考點`;
    }

    const isPracticeTab = ['sprint', 'labs', 'cbt', 'mini', 'exam_drill'].includes(state.tab);
    $('bottom-bar').innerHTML = `
      <button type="button" class="${state.tab === 'home' ? 'active' : ''}" data-act="go-home">◇ 首頁</button>
      <button type="button" class="${state.tab === 'case1' ? 'active' : ''}" data-act="go-case1">◈ ${state.stealth ? '案例' : '破案'}</button>
      <button type="button" class="${isPracticeTab ? 'active' : ''}" data-act="go-sprint">⚡ 練功</button>
      <button type="button" data-act="open-map">🗺 全貌</button>
    `;
  }

  function unreadChatCount() {
    const chats = getGames()?.HUA_CHATS || [];
    return chats.filter((c) => state.totalSolved >= c.unlockAt && state.chatReplies[c.id] === undefined).length;
  }

  const KW_REGEX = /(資料洩漏|模型漂移|資料漂移|概念漂移|混淆矩陣|交叉驗證|信賴區間|時間序列|資料倉儲|移動平均|特徵工程|資料不平衡|非監督|監督式|半監督|強化學習|深度學習|神經網路|決策樹|隨機森林|梯度下降|學習率|正規化|標準化|過擬合|欠擬合|準確率|精確率|召回率|特異度|偽陽性|偽陰性|假陽性|假陰性|假名化|去識別|匿名化|可解釋|負責任|人工覆核|影子測試|資料治理|隱私保護|資料湖|關聯規則|主成分|降維|共線性|異質性|季節性|平穩性|時間點|標籤|特徵|未來\d*[天週月年]?|流失|預測|分類|迴歸|分群|離群|缺漏|補值|抽樣|檢定|顯著|相關|因果|偏差|變異|權重|門檻|閾值|向量|嵌入|幻覺|提示|微調|偏見|公平|合規|稽核|監控|回滾|風險|洩漏|假名|匿名|配對|獨立|索引|最可能|最適合|優先|不應|應取|應該|錯誤|不是|何者|主要|第一步|必須|不能|避免|防止|GROUP BY|ORDER BY|WINDOW|LEFT JOIN|INNER JOIN|OUTER JOIN|LEFT|INNER|HAVING|WHERE|JOIN|SQL|ETL|ELT|RAG|LLM|RMSE|MAE|MSE|MAPE|Recall|Precision|F1|ROC|AUC|PR|PCA|SVD|SHAP|LIME|KPI|ROI|A\/B|p\s*[=<＞>])/gi;

  function extractStemKeywords(text, item) {
    const raw = String(text || '');
    const found = new Set();
    const matches = raw.match(KW_REGEX) || [];
    matches.forEach((m) => found.add(m));
    if (item && item.name) {
      String(item.name).split(/[、與及／/（）()\s·\-]+/).forEach((tok) => {
        if (tok.length >= 2 && raw.includes(tok)) found.add(tok);
      });
    }
    if (!found.size) {
      const m1 = raw.match(/([\u4e00-\u9fffA-Za-z0-9]{2,5})(?=[？?])/);
      const m2 = raw.match(/^[\u4e00-\u9fffA-Za-z0-9]{2,5}/);
      if (m1) found.add(m1[1]);
      if (m2 && m2[0] !== m1?.[1]) found.add(m2[0]);
    }
    return [...found].sort((a, b) => b.length - a.length).slice(0, 6);
  }

  function renderStemHTML(text, highlight, item) {
    const applyHl = (str) => {
      const safe = esc(str);
      if (!highlight) return safe;
      const kws = extractStemKeywords(text, item);
      if (!kws.length) return safe;
      const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`(${kws.map((k) => escRe(esc(k))).join('|')})`, 'gi');
      return safe.replace(re, '<mark class="hl-kw">$1</mark>');
    };
    const raw = String(text || '');
    let tagHtml = '';
    let rest = raw;
    const tagMatch = rest.match(/^(【[^】]{1,28}】)\s*/);
    if (tagMatch) {
      tagHtml = `<span class="stem-scene-tag">${esc(tagMatch[1].slice(1, -1))}</span>`;
      rest = rest.slice(tagMatch[0].length);
    }
    // Split final question sentence (ending with ？ or ?) when stem has multiple clauses
    const parts = rest.split(/(?<=[。；！？!?])\s*/).filter(Boolean);
    if (parts.length >= 2) {
      const last = parts[parts.length - 1];
      const lead = parts.slice(0, -1).join('');
      if (/[？?]$/.test(last) || last.length <= 42) {
        return `${tagHtml}<span class="stem-body">${applyHl(lead)}</span><strong class="stem-ask">${applyHl(last)}</strong>`;
      }
    }
    return `${tagHtml}<span class="stem-ask-only">${applyHl(rest)}</span>`;
  }

  function openSkillsDrawer() {
    const g = getGames();
    if (!g) { ensureGamesLoaded().then(() => openSkillsDrawer()); return; }
    const castMap = getMods().CAST || {};
    $('drawer-title').textContent = '⚡ 呼叫偵探社夥伴實戰支援（免扣分）';
    $('drawer-body').innerHTML = `
      <div class="skill-grid">
        ${g.CAST_SKILLS.map((sk) => {
          const c = castMap[sk.id];
          const imgHtml = !state.stealth && c ? `<img src="${ASSET_BASE + c.file}" alt="${esc(sk.name)}">` : '';
          return `
            <button type="button" class="skill-card" data-act="use-skill:${sk.id}">
              ${imgHtml}
              <div>
                <b>${esc(sk.name)} · ${esc(sk.tag)}</b>
                <small>${esc(sk.desc)}</small>
              </div>
            </button>
          `;
        }).join('')}
      </div>
    `;
    $('drawer').showModal();
  }

  function renderChatView() {
    if (state.stealth) return renderHomeView();
    const chats = getGames()?.HUA_CHATS || [];
    if (!chats.length) {
      return { picId: 'g02', videoKey: 'private', voiceKey: 'hello', speaker: '華 · 私訊聊天室', caption: '「正在讀取訊息紀錄…」', html: '<div class="card"><p>載入華的私訊中…</p></div>' };
    }
    const unlocked = chats.filter((c) => state.totalSolved >= c.unlockAt);
    const active = unlocked.find((c) => c.id === state.activeChatId) || unlocked[0];
    const pickedIdx = state.chatReplies[active.id];
    const followIdx = state.chatFollowUps?.[active.id];
    const hasFollowUps = Array.isArray(active.followUps) && active.followUps.length > 0;
    const latestHuaLine = followIdx !== undefined && active.followUps?.[followIdx]
      ? active.followUps[followIdx].huaReply
      : pickedIdx !== undefined && active.replies?.[pickedIdx]
        ? active.replies[pickedIdx].huaReply
        : '看到訊息記得回我一下喔。';
    return {
      picId: active.pic || 'g02',
      videoKey: 'private',
      voiceKey: 'hello',
      speaker: `華 · 私訊（${active.time}）`,
      caption: '「' + latestHuaLine + '」',
      html: `
        <div class="filter-row" aria-label="切換私訊主題">
          ${chats.map((c) => {
            const ok = state.totalSolved >= c.unlockAt;
            const unread = ok && state.chatReplies[c.id] === undefined;
            return `<button type="button" class="filter-chip ${c.id === active.id ? 'active' : ''}" ${ok ? `data-act="chat-pick:${c.id}"` : 'disabled'}>${ok ? (unread ? '● ' : '✓ ') + esc(c.title.slice(0, 6)) : `🔒${c.unlockAt}題`}</button>`;
          }).join('')}
        </div>
        <div class="card">
          <div class="eyebrow">💬 華的偵探社私訊 · ${esc(active.time)}</div>
          <h2 style="margin-bottom:6px">${esc(active.title)}</h2>
          <div class="chat-stream">
            ${active.huaMsgs.map((m) => `<div class="chat-bubble hua"><b style="color:var(--gold);font-size:0.84rem">華</b><br>${esc(m)}</div>`).join('')}
            ${pickedIdx !== undefined && active.replies?.[pickedIdx] ? `
              <div class="chat-bubble me">${esc(active.replies[pickedIdx].label)}</div>
              <div class="chat-bubble hua"><b style="color:var(--gold);font-size:0.84rem">華</b><br>${esc(active.replies[pickedIdx].huaReply)}</div>
            ` : ''}
            ${followIdx !== undefined && active.followUps?.[followIdx] ? `
              <div class="chat-bubble me">${esc(active.followUps[followIdx].label)}</div>
              <div class="chat-bubble hua"><b style="color:var(--gold);font-size:0.84rem">華</b><br>${esc(active.followUps[followIdx].huaReply)}</div>
            ` : ''}
          </div>
          ${pickedIdx === undefined ? `
            <div class="choice-list" style="margin-top:10px">
              ${active.replies.map((r, i) => `<button type="button" class="choice-btn" data-act="chat-reply:${active.id}:${i}">回覆：${esc(r.label)}</button>`).join('')}
            </div>
          ` : hasFollowUps && followIdx === undefined ? `
            <div class="vn-prompt-label" style="margin-top:8px">💬 繼續跟華聊聊：</div>
            <div class="choice-list" style="margin-top:6px">
              ${active.followUps.map((f, i) => `<button type="button" class="choice-btn" data-act="chat-follow:${active.id}:${i}">回覆：${esc(f.label)}</button>`).join('')}
            </div>
          ` : `<div class="evidence-box"><b>✓ 已收入共同回憶（累計並肩解題 ${state.totalSolved} 題）</b>可在設定 →「📖 劇情與回憶」查看你們的共同回憶時間軸！</div>`}
        </div>
        <div class="sticky-next">
          <button type="button" class="primary" data-act="go-case1">回故事模式繼續破案 →</button>
          <button type="button" class="secondary" data-act="go-home">回首頁</button>
        </div>
      `
    };
  }

  function getSwipeDeck(g, weakOnly) {
    const all = (g?.SWIPE_CARDS || []).map((c, i) => ({ ...c, id: c.id || `sw${i + 1}` }));
    const studyMap = state.swipeNeedsStudy || {};
    if (weakOnly) return all.filter((c) => studyMap[c.id]);
    let deck = all;
    if (Array.isArray(state.swipeOrder) && state.swipeOrder.length === all.length) {
      const byId = Object.fromEntries(all.map((c) => [c.id, c]));
      const ordered = state.swipeOrder.map((id) => byId[id]).filter(Boolean);
      if (ordered.length === all.length) deck = ordered;
    }
    const grp = state.swipeGroup || 'ALL';
    if (grp === 'STATS') return deck.filter((c) => c.group === 'L221');
    if (grp === 'DATA') return deck.filter((c) => c.group === 'L222' || c.group === 'L223');
    if (grp === 'AI') return deck.filter((c) => c.group === 'L211' || c.group === 'L212' || c.group === 'L213' || c.group === 'L224');
    return deck;
  }

  function renderMiniView() {
    const g = getGames();
    if (!g) {
      return { picId: 'g11', videoKey: 'lesson', voiceKey: 'hello', speaker: '華 · 30 秒小遊戲', caption: '「正在準備快篩卡與連連看…」', html: '<div class="card"><p>載入小遊戲中…</p></div>' };
    }
    const allCards = getSwipeDeck(g, false);
    const weakCards = getSwipeDeck(g, true);
    const studyMap = state.swipeNeedsStudy || {};
    const matchWeakMap = state.matchNeedsStudy || {};
    const weakTerms = Object.values(matchWeakMap);
    const totalWeakMini = weakCards.length + weakTerms.length;
    const reasonLabel = { guess: '用猜的', unsure: '不確定', wrong: '答錯', manual: '待加強' };

    const modeTabs = `
      <div class="filter-row">
        <button type="button" class="filter-chip ${state.miniMode === 'swipe' ? 'active' : ''}" data-act="mini-mode:swipe">⚡ 真假快篩 (${allCards.length}題)</button>
        <button type="button" class="filter-chip ${state.miniMode === 'match' ? 'active' : ''}" data-act="mini-mode:match">🧩 名詞連連看 (${g.MATCH_SETS.length}組)</button>
        <button type="button" class="filter-chip ${state.miniMode === 'review' || state.miniMode === 'swipe-weak' ? 'active' : ''}" data-act="mini-mode:review">📌 待加強 (${totalWeakMini})</button>
      </div>
    `;

    if (state.miniMode === 'review') {
      return {
        picId: 'g11', videoKey: 'lesson', voiceKey: 'hello',
        speaker: `華 · 小遊戲待加強清單（${totalWeakMini} 筆）`,
        caption: totalWeakMini ? '「把配錯、猜對或不熟的觀念集中複習，練熟就移出清單！」' : '「目前待加強清單是空的！做快篩卡或連連看只要答錯、用猜的或手動標記，都會自動收錄在這裡。」',
        html: `
          ${modeTabs}
          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
              <h2 style="margin:0">📌 真假快篩待加強（${weakCards.length} 張）</h2>
              ${weakCards.length ? '<button type="button" class="primary" style="min-height:36px;padding:4px 12px" data-act="mini-mode:swipe-weak">⚡ 專刷這幾張 →</button>' : ''}
            </div>
            ${weakCards.length ? weakCards.map((c) => {
              const info = studyMap[c.id] || {};
              const tag = reasonLabel[info.reason] || '待加強';
              return `
                <div class="evidence-box" style="margin:8px 0">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px">
                    <span class="q-point-tag">${esc(c.group || 'iPAS')} · ${tag} · 答案：${c.ans ? '✓ 正確' : '✕ 陷阱'}</span>
                    <div style="display:flex;gap:5px">
                      ${c.group ? `<button type="button" class="mini-pill" data-act="go-sprint:${esc(c.group)}:0">練 ${esc(c.group)} 四選一</button>` : ''}
                      <button type="button" class="mini-pill teal-on" data-act="swipe-unmark:${esc(c.id)}">✓ 已學會移出</button>
                    </div>
                  </div>
                  <div style="font-weight:700;margin-bottom:4px">${esc(c.q)}</div>
                  <div style="color:var(--muted)">${esc(c.why)}</div>
                </div>
              `;
            }).join('') : '<p style="color:var(--muted)">目前沒有待加強快篩卡。</p>'}
          </div>
          <div class="card">
            <h2 style="margin-top:0">🧩 名詞連連看待加強（${weakTerms.length} 個術語）</h2>
            ${weakTerms.length ? weakTerms.map((t) => `
              <div class="evidence-box" style="margin:8px 0">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px">
                  <span class="q-point-tag">${esc(t.group || 'iPAS')} · ${t.misses ? `配錯 ${t.misses} 次` : '手動標記'}</span>
                  <div style="display:flex;gap:5px">
                    ${t.group ? `<button type="button" class="mini-pill" data-act="go-sprint:${esc(t.group)}:0">練 ${esc(t.group)} 四選一</button>` : ''}
                    <button type="button" class="mini-pill teal-on" data-act="match-unmark:${esc(t.term)}">✓ 已學會移出</button>
                  </div>
                </div>
                <div style="font-weight:800;margin-bottom:2px">${esc(t.term)}</div>
                <div style="color:var(--muted)">${esc(t.def)}</div>
              </div>
            `).join('') : '<p style="color:var(--muted)">目前沒有待加強名詞。在連連看配錯或手動標記不熟的術語，都會自動收錄在這裡！</p>'}
          </div>
          <div class="sticky-next">
            <button type="button" class="primary" data-act="mini-mode:swipe">回到真假快篩 (${allCards.length} 題) →</button>
            <button type="button" class="secondary" data-act="mini-mode:match">回名詞連連看 (${g.MATCH_SETS.length} 組)</button>
          </div>
        `
      };
    }

    if (state.miniMode === 'match') {
      const sets = g.MATCH_SETS;
      const setIdx = (state.matchSetIdx || 0) % sets.length;
      const curSet = sets[setIdx];
      const done = state.matchDone || [];
      const allDone = done.length >= curSet.pairs.length;
      const defOrder = [2, 0, 3, 1].filter((i) => i < curSet.pairs.length);
      return {
        picId: 'g11', videoKey: 'lesson', voiceKey: allDone ? 'streak' : 'hello',
        speaker: `華 · 名詞連連看（第 ${setIdx + 1}/${sets.length} 組）`,
        caption: allDone ? '「全數秒配成功！有猜到的詞也可以順手標記待加強喔！」' : '「先點左邊術語，再點右邊白話解釋把它消掉！配錯會自動記進待加強。」',
        html: `
          ${modeTabs}
          <div class="card">
            <div class="eyebrow">第 ${setIdx + 1} / ${sets.length} 組 · ${esc(curSet.title)}（已配對 ${done.length}/${curSet.pairs.length}）</div>
            ${state.matchLastErr ? `<div class="feedback warn" style="margin-bottom:8px"><b>✕ 配對不符（已自動記進「待加強」清單）</b><div>${esc(state.matchLastErr)}</div></div>` : ''}
            <div class="match-grid">
              <div style="display:grid;gap:8px">
                ${curSet.pairs.map((p, i) => `<button type="button" class="match-btn ${done.includes(i) ? 'matched' : state.matchSelTerm === i ? 'sel' : ''}" ${done.includes(i) ? 'disabled' : `data-act="match-term:${i}"`}>${esc(p.term)}</button>`).join('')}
              </div>
              <div style="display:grid;gap:8px">
                ${defOrder.map((origI) => `<button type="button" class="match-btn ${done.includes(origI) ? 'matched' : ''}" ${done.includes(origI) ? 'disabled' : `data-act="match-def:${origI}"`}>${esc(curSet.pairs[origI].def)}</button>`).join('')}
              </div>
            </div>
            ${allDone ? `
              <div class="feedback" style="margin-top:10px">
                <b>★ 本組全消完成！有哪幾個是剛才用猜的？可點下方直接標記待加強：</b>
                <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
                  ${curSet.pairs.map((p, i) => {
                    const flagged = !!matchWeakMap[p.term];
                    return `<button type="button" class="mini-pill ${flagged ? 'teal-on' : ''}" data-act="${flagged ? 'match-unmark:' + esc(p.term) : 'match-mark:' + setIdx + ':' + i}">${flagged ? '✓ 已收待加強：' : '📌 標記不熟：'}${esc(p.term)}</button>`;
                  }).join('')}
                </div>
              </div>
            ` : ''}
          </div>
          <div class="sticky-next">
            <button type="button" class="primary" data-act="match-set:${(setIdx + 1) % sets.length}">換下一組連連看（第 ${((setIdx + 1) % sets.length) + 1}/${sets.length} 組）→</button>
            ${totalWeakMini ? `<button type="button" class="secondary" data-act="mini-mode:review">📌 看待加強 (${totalWeakMini})</button>` : ''}
            <button type="button" class="secondary" data-act="go-home">回首頁</button>
          </div>
        `
      };
    }

    const isWeakMode = state.miniMode === 'swipe-weak';
    const cards = isWeakMode ? weakCards : allCards;
    if (!cards.length) {
      return {
        picId: 'g18', videoKey: 'case', voiceKey: 'streak',
        speaker: '華 · 待加強快篩全數清空！',
        caption: '「待加強清單已經全部清完囉！太厲害了！」',
        html: `
          ${modeTabs}
          <div class="card">
            <h2>🎉 待加強快篩已全數學會！</h2>
            <p>你可以重新洗牌挑戰全部 ${allCards.length} 張快篩卡，或進入 688 題四選一連刷。</p>
          </div>
          <div class="sticky-next">
            <button type="button" class="primary" data-act="swipe-shuffle">🔀 洗牌再刷 ${allCards.length} 張快篩卡</button>
            <button type="button" class="secondary" data-act="go-sprint:ALL:0">▶ 去刷 688 題四選一</button>
          </div>
        `
      };
    }

    const rawIdx = isWeakMode ? (state.swipeWeakIdx || 0) : (state.swipeIdx || 0);
    const idx = rawIdx % cards.length;
    const card = cards[idx];
    const last = state.swipeLast;
    const isFlagged = !!studyMap[card.id];
    const isEndOfDeck = idx === cards.length - 1;

    const sg = state.swipeGroup || 'ALL';
    const swipeDomainBar = !isWeakMode ? `
      <div class="filter-row" aria-label="篩選快篩主題" style="margin-bottom:6px">
        <button type="button" class="mini-pill ${sg === 'ALL' ? 'teal-on' : ''}" data-act="swipe-group:ALL">全部</button>
        <button type="button" class="mini-pill ${sg === 'STATS' ? 'teal-on' : ''}" data-act="swipe-group:STATS">📊 統計專訓</button>
        <button type="button" class="mini-pill ${sg === 'DATA' ? 'teal-on' : ''}" data-act="swipe-group:DATA">🗄 SQL 與資料</button>
        <button type="button" class="mini-pill ${sg === 'AI' ? 'teal-on' : ''}" data-act="swipe-group:AI">🤖 模型與治理</button>
      </div>
    ` : '';

    return {
      picId: 'g18', videoKey: 'case', voiceKey: last?.ok ? 'right1' : 'hello',
      speaker: `華 · ${isWeakMode ? '待加強複習' : '真假快篩'}（答對 ${state.swipeScore || 0}）`,
      caption: last
        ? (last.unsure ? '「不確定直接看解析最有效率！已幫你收進待加強清單。」' : last.ok ? (last.guessed ? '「猜對了！但我有幫你標記待加強，之後再確認一次更穩。」' : '「秒判命中！反應超快！」') : '「差一點踩雷！已自動收進待加強清單，看一眼原因就記住了。」')
        : '「30 秒快篩挑戰：這句話對還是錯？不確定也可以直接標記待加強！」',
      html: `
        ${modeTabs}
        ${swipeDomainBar}
        <div class="card">
          <div class="q-tools-row" style="margin-bottom:6px">
            <span class="eyebrow" style="margin:0">${isWeakMode ? '📌 待加強專刷 · ' : ''}第 ${idx + 1} / ${cards.length} 張 · ${esc(card.group || 'iPAS')} · 答對 ${state.swipeScore || 0}</span>
            <div class="q-mini-btns">
              ${!last ? `<button type="button" class="mini-pill ${state.swipeGuessFlag ? 'teal-on' : ''}" data-act="swipe-toggle-guess">？用猜的</button>` : ''}
              <button type="button" class="mini-pill" data-act="swipe-shuffle" title="重新隨機洗牌">🔀 洗牌</button>
            </div>
          </div>
          <div class="question-stem">${esc(card.q)}</div>
          ${!last ? `
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px">
              <button type="button" class="primary" data-act="swipe-ans:true">✓ 正確（說得對）</button>
              <button type="button" class="secondary" style="border-color:var(--warn);color:var(--warn)" data-act="swipe-ans:false">✕ 陷阱（說謊！）</button>
            </div>
            <button type="button" class="secondary" style="width:100%;margin-top:7px;min-height:36px;padding:6px 10px;font-size:0.95rem" data-act="swipe-ans:unsure">🤷 我其實不知道，直接看解析（加入待加強）</button>
          ` : `
            <div class="feedback ${last.ok && !last.unsure ? '' : 'warn'}">
              <b>${last.unsure ? '📌 已收進「待加強」清單！解答：' + (card.ans ? '正確' : '陷阱') : last.ok ? (last.guessed ? '✓ 猜對了！（已收進「待加強」清單）' : '✓ 秒判正確！') : '✕ 差一點踩雷！（已自動收進「待加強」清單）'}</b>
              <div>${esc(card.why)}</div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
                <button type="button" class="mini-pill ${isFlagged ? 'teal-on' : ''}" data-act="${isFlagged ? 'swipe-unmark:' + esc(card.id) : 'swipe-mark:' + esc(card.id)}">${isFlagged ? '✓ 已在待加強清單（點此移出）' : '📌 其實是猜的，加入待加強'}</button>
                ${card.group ? `<button type="button" class="mini-pill" data-act="go-sprint:${esc(card.group)}:0">去練 ${esc(card.group)} 四選一 →</button>` : ''}
              </div>
            </div>
            ${isEndOfDeck ? `
              <div class="evidence-box" style="margin-top:10px">
                <b>🎉 本輪 ${cards.length} 張快篩卡已刷完！</b>
                目前共有 <b>${weakCards.length}</b> 張收錄在「待加強清單」。你可以立刻複習弱點、重新洗牌再刷，或切到 688 題四選一連刷！
              </div>
            ` : ''}
          `}
        </div>
        ${last ? `
          <div class="sticky-next">
            ${isEndOfDeck
              ? `<button type="button" class="primary" data-act="swipe-shuffle">🔀 洗牌再刷 ${allCards.length} 張</button>${weakCards.length ? `<button type="button" class="secondary" data-act="mini-mode:review">📌 複習待加強 (${weakCards.length})</button>` : ''}<button type="button" class="secondary" data-act="go-sprint:ALL:0">▶ 刷 688 題四選一</button>`
              : `<button type="button" class="primary" data-act="swipe-next">下一張快篩卡 →</button><button type="button" class="secondary" data-act="go-home">回首頁</button>`}
          </div>
        ` : ''}
      `
    };
  }

  function getExamDrillPool() {
    const ex = getExam();
    if (!ex) return [];
    const all = [...(ex.COMPLEX_ITEMS || []), ...(ex.PYTHON_ITEMS || [])];
    const f = state.examDrillFilter || 'ALL';
    if (f === 'COMPLEX') return ex.COMPLEX_ITEMS || [];
    if (f === 'PYTHON') return ex.PYTHON_ITEMS || [];
    if (f === 'WEAK') return all.filter((it) => (state.examDrillWeak || {})[it.id]);
    return all;
  }

  function renderExamDrillView() {
    const ex = getExam();
    if (!ex) {
      return { picId: 'g11', videoKey: 'lesson', voiceKey: 'hello', speaker: '華 · 中級實戰特訓', caption: '「正在載入 40 道中級複合＋Python 程式特訓題…」', html: '<div class="card"><p>載入中級實戰特訓題庫中…</p></div>' };
    }
    const weakMap = state.examDrillWeak || {};
    const weakCnt = Object.keys(weakMap).length;
    const pool = getExamDrillPool();
    const filterRowHtml = `
      <div class="filter-row">
        <button type="button" class="filter-chip ${state.examDrillFilter === 'ALL' ? 'active' : ''}" data-act="exam-filter:ALL">全部 40 題</button>
        <button type="button" class="filter-chip ${state.examDrillFilter === 'COMPLEX' ? 'active' : ''}" data-act="exam-filter:COMPLEX">跨 5 環複合 (25)</button>
        <button type="button" class="filter-chip ${state.examDrillFilter === 'PYTHON' ? 'active' : ''}" data-act="exam-filter:PYTHON">Python 閱讀 (15)</button>
        <button type="button" class="filter-chip ${state.examDrillFilter === 'WEAK' ? 'active' : ''}" data-act="exam-filter:WEAK">📌 待加強 (${weakCnt})</button>
      </div>
    `;
    if (!pool.length) {
      return {
        picId: 'g11', videoKey: 'lesson', voiceKey: 'streak',
        speaker: '華 · 中級實戰特訓',
        caption: '「目前待加強特訓題已全部清空！回去挑戰全部 40 題吧！」',
        html: `
          <div class="eyebrow">🔥 中級真考實戰特訓 · 待加強清單</div>
          ${filterRowHtml}
          <div class="card"><h2>🎉 待加強特訓題目前是空的！</h2><p>在 40 題實戰特訓中只要答錯、點「？用猜的」或手動標記不熟，都會自動收錄在這裡。</p></div>
          <div class="sticky-next"><button type="button" class="primary" data-act="exam-filter:ALL">回到全部 40 題 →</button></div>
        `
      };
    }
    const idx = (state.examDrillIdx || 0) % pool.length;
    const it = pool[idx];
    const picked = state.examDrillPicked;
    const isPy = !!it.code;
    const zhouCast = getMods().CAST?.zhou || null;
    const letters = ['A', 'B', 'C', 'D'];
    const ok = picked !== null && picked === it.ans;
    const isWeak = !!weakMap[it.id];
    return {
      picId: isPy ? 'g18' : 'g11',
      castPhoto: isPy && !state.stealth && zhouCast ? zhouCast : null,
      videoKey: 'lesson',
      voiceKey: picked === null ? 'hello' : ok ? 'right1' : 'wrong',
      speaker: isPy ? '周明哲 · Python 程式白話特訓' : '華 · 跨 5 環複合長題特訓',
      caption: picked === null
        ? (isPy ? '「別怕程式碼，我一行一行翻成白話陪你看輸出！」' : '「中級最愛把 2~3 個環節綁在同一題，先找題幹真正的瓶頸！」')
        : (ok ? '「漂亮！這題就是真考場的節奏，直接拿下！」' : '「差一點踩雷！已自動收進待加強清單，看下方解析下次一定識破。」'),
      html: `
        <div class="eyebrow">🔥 中級真考實戰特訓 · 第 ${idx + 1} / ${pool.length} 題</div>
        ${filterRowHtml}
        <div class="card">
          <div class="q-tools-row" style="margin-bottom:6px">
            <span class="q-point-tag">${esc(it.rings || (isPy ? 'Python/Pandas 實戰' : '跨環節複合'))} · ${esc(it.topic)}</span>
            ${picked === null ? `<button type="button" class="mini-pill ${state.examDrillGuessFlag ? 'teal-on' : ''}" data-act="exam-toggle-guess">？用猜的</button>` : ''}
          </div>
          ${it.code ? `<pre class="lab-code">${esc(it.code)}</pre>` : ''}
          <div class="question-stem">${esc(it.ask)}</div>
          <div class="choice-list">
            ${it.options.map((opt, i) => {
              let cls = '';
              if (picked !== null) {
                if (i === it.ans) cls = 'correct';
                else if (i === picked) cls = 'wrong';
              }
              return `<button type="button" class="choice-btn ${cls}" data-act="exam-ans:${i}"${picked !== null ? ' disabled' : ''}><b>${letters[i]}.</b> ${esc(opt)}</button>`;
            }).join('')}
          </div>
          ${picked !== null ? `
            <div class="feedback ${ok ? '' : 'warn'}">
              <b>${ok ? (isWeak ? '✓ 猜對了（已收進「待加強」清單）' : '✓ 命中正解！') : `✕ 正解是 ${letters[it.ans]}（已自動收進「待加強」清單）`}</b>
              <p style="margin:4px 0">${esc(it.why)}</p>
              <div style="margin-top:8px">
                <button type="button" class="mini-pill ${isWeak ? 'teal-on' : ''}" data-act="${isWeak ? 'exam-unmark:' + esc(it.id) : 'exam-mark:' + esc(it.id)}">${isWeak ? '✓ 已在待加強（點此移出）' : '📌 其實是猜的，加入待加強'}</button>
              </div>
              ${it.scanTip ? `<div class="evidence-box" style="margin-top:6px"><b>🧭 5 環掃雷法</b>${esc(it.scanTip)}</div>` : ''}
              ${it.zhouTip ? `<div class="evidence-box" style="margin-top:6px"><b>💻 周明哲白話翻譯</b>${esc(it.zhouTip)}</div>` : ''}
            </div>
          ` : ''}
        </div>
        <div class="sticky-next">
          <button type="button" class="primary" data-act="exam-next">${picked !== null ? '下一題 →' : '跳過換下一題 →'}</button>
          <button type="button" class="secondary" data-act="go-cbt">去 CBT 模擬考</button>
          <button type="button" class="secondary" data-act="go-home">回首頁</button>
        </div>
      `
    };
  }

  function stopCbtTimer() {
    if (cbtTimerId) { clearInterval(cbtTimerId); cbtTimerId = null; }
  }

  function formatCbtClock(sec) {
    const s = Math.max(0, Math.floor(sec));
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  }

  function buildCbtPaper(subject, mode) {
    const ex = getExam() || { COMPLEX_ITEMS: [], PYTHON_ITEMS: [] };
    const ver = window.PLAY_VERIFY || { VERIFY_L21: [], VERIFY_L22: [] };
    const letters = ['A', 'B', 'C', 'D'];
    const paper = [];
    const seenAsk = new Set();
    const pushItem = (q) => {
      if (!q || seenAsk.has(q.ask)) return;
      seenAsk.add(q.ask);
      paper.push(q);
    };
    const shuffle = (arr) => {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };
    const shuffleItemOptions = (v) => {
      const idxs = shuffle([0, 1, 2, 3].filter((i) => i < (v.options || []).length));
      const newOpts = idxs.map((i) => v.options[i]);
      const newAns = idxs.indexOf(v.ans);
      return {
        id: v.id, baseId: null, topic: v.topic, code: v.code || null,
        ask: v.ask, options: newOpts, ans: newAns >= 0 ? newAns : 0,
        why: v.why, tag: '🛡️ 獨立新題 · ' + (v.tag || v.topic), fresh: true, independent: true
      };
    };

    const verifyPool = subject === 'L22' ? (ver.VERIFY_L22 || []) : (ver.VERIFY_L21 || []);
    for (const v of shuffle(verifyPool)) {
      pushItem(shuffleItemOptions(v));
    }

    // 100% Independent Verification Mode: strictly isolated 25 brand-new questions (#05)
    if (mode === 'verify') {
      return shuffle(paper.slice(0, 25));
    }

    if (subject === 'L22') {
      // L22 CBT 50: 25 independent + 12 Python + 8 complex + 5 unseen bank = 90% strictly independent!
      for (const p of shuffle(ex.PYTHON_ITEMS || []).slice(0, 12)) {
        pushItem({ id: p.id, baseId: null, topic: p.topic, code: p.code, ask: p.ask, options: p.options, ans: p.ans, why: p.why, tag: 'Python 程式閱讀', independent: true });
      }
      for (const c of shuffle((ex.COMPLEX_ITEMS || []).filter((x) => x.topic.startsWith('L22'))).slice(0, 8)) {
        pushItem({ id: c.id, baseId: null, topic: c.topic, code: null, ask: c.ask, options: c.options, ans: c.ans, why: c.why, tag: c.rings || '跨環複合', independent: true });
      }
    } else {
      // L21 CBT 50: 25 independent + 10 complex + 15 unseen bank = 70% strictly independent!
      for (const c of shuffle((ex.COMPLEX_ITEMS || []).filter((x) => x.topic.startsWith('L21'))).slice(0, 10)) {
        pushItem({ id: c.id, baseId: null, topic: c.topic, code: null, ask: c.ask, options: c.options, ans: c.ans, why: c.why, tag: c.rings || '跨環複合', independent: true });
      }
    }

    const bankItems = BANK.items.filter((q) => q.group.startsWith(subject));
    // Prioritize unseen variants so remaining slots avoid repeating daily drills (#05, #06)
    const unseenBank = shuffle(bankItems.filter((q) => !state.answeredItems[q.id]));
    const seenBank = shuffle(bankItems.filter((q) => !!state.answeredItems[q.id]));
    const bankPool = [...unseenBank, ...seenBank];
    const usedBase = new Set();
    for (const q of bankPool) {
      if (paper.length >= 50) break;
      if (usedBase.has(q.baseId)) continue;
      usedBase.add(q.baseId);
      const ansIdx = typeof q.correct === 'number' ? q.correct : letters.indexOf(q.correct);
      pushItem({ id: q.id, baseId: q.baseId, topic: q.topic, code: null, ask: q.ask, options: q.options, ans: ansIdx, why: q.why, tag: q.name, fresh: !state.answeredItems[q.id] });
    }
    for (const q of bankPool) {
      if (paper.length >= 50) break;
      const ansIdx = typeof q.correct === 'number' ? q.correct : letters.indexOf(q.correct);
      pushItem({ id: q.id, baseId: q.baseId, topic: q.topic, code: null, ask: q.ask, options: q.options, ans: ansIdx, why: q.why, tag: q.name, fresh: !state.answeredItems[q.id] });
    }
    return shuffle(paper.slice(0, 50));
  }

  function getQuestionDifficulty(q) {
    if (!q) return { label: '基礎理解', cls: 'diff-1' };
    const id = String(q.id || '');
    const ask = String(q.ask || '');
    if (id.includes('complex') || id.includes('py') || q.code || /同時|綜合|兼顧|跨/.test(ask)) {
      return { label: '跨考點整合', cls: 'diff-4' };
    }
    if (/^ch\d+-case/.test(id) || id.startsWith('ver-') || ask.length >= 55 || /現場|案例|情境|若.*則|假設|報表|模型/.test(ask)) {
      return { label: '情境分析', cls: 'diff-3' };
    }
    if (/[0-9%÷×=]|比較|差別|為何|應該|優先|最適合/.test(ask)) {
      return { label: '觀念應用', cls: 'diff-2' };
    }
    return { label: '基礎理解', cls: 'diff-1' };
  }

  function startCbtTicker() {
    stopCbtTimer();
    if (typeof setInterval !== 'function') return;
    let ticks = 0;
    cbtTimerId = setInterval(() => {
      if (!cbtSession || cbtSession.submitted) { stopCbtTimer(); return; }
      const remain = cbtSession.durationSec - Math.floor((Date.now() - cbtSession.startedAt) / 1000);
      const el = $('cbt-timer');
      if (el) el.textContent = formatCbtClock(remain);
      ticks += 1;
      if (ticks % 10 === 0) saveCbtSession();
      if (remain <= 0) submitCbtExam();
    }, 1000);
  }

  function startCbtExam(subject, mode) {
    stopCbtTimer();
    const items = buildCbtPaper(subject, mode);
    if (!items.length) return;
    cbtSession = {
      subject,
      mode: mode || 'full',
      items,
      answers: {},
      idx: 0,
      startedAt: Date.now(),
      durationSec: mode === 'verify' ? 2700 : 5400,
      submitted: false,
      result: null
    };
    saveCbtSession();
    startCbtTicker();
    state.tab = 'cbt';
    renderStory();
    scrollTop();
  }

  function submitCbtExam() {
    if (!cbtSession || cbtSession.submitted) return;
    stopCbtTimer();
    clearCbtSession();
    let right = 0;
    const topicMiss = {};
    const missedItems = [];
    cbtSession.items.forEach((it, i) => {
      const picked = cbtSession.answers[i];
      if (picked === it.ans) {
        right += 1;
      } else {
        topicMiss[it.topic] = (topicMiss[it.topic] || 0) + 1;
        missedItems.push({ num: i + 1, item: it, picked });
        if (it.baseId && !state.wrongQueue.includes(it.baseId)) {
          state.wrongQueue.unshift(it.baseId);
        } else if (it.id) {
          if (!state.examDrillWeak) state.examDrillWeak = {};
          state.examDrillWeak[it.id] = { at: Date.now(), reason: 'wrong' };
        }
      }
    });
    const total = cbtSession.items.length || 50;
    const score = Math.round((right / total) * 100);
    const weakTopics = Object.entries(topicMiss).sort((a, b) => b[1] - a[1]).slice(0, 3);
    cbtSession.submitted = true;
    cbtSession.result = { score, right, total, weakTopics, missedItems };
    state.cbtHistory = [
      { subject: cbtSession.subject, score, right, total, at: todayKey(), weakTopics: weakTopics.map(([t]) => t) },
      ...(state.cbtHistory || [])
    ].slice(0, 20);
    const bestL21 = Math.max(0, ...state.cbtHistory.filter((x) => x.subject === 'L21').map((x) => x.score));
    const bestL22 = Math.max(0, ...state.cbtHistory.filter((x) => x.subject === 'L22').map((x) => x.score));
    if (bestL21 >= 75 && bestL22 >= 75) {
      state.examChecklist = Object.assign({ brochure: false, cbt75: false, sealed: false }, state.examChecklist, { cbt75: true });
    }
    saveState();
    renderStory();
    scrollTop();
  }

  function renderCbtView() {
    if (!bankLoaded || !getExam()) {
      return { picId: 'g11', videoKey: 'lesson', voiceKey: 'hello', speaker: '華 · CBT 模擬考場', caption: '「正在組卷（50 題全真模擬考）…」', html: '<div class="card"><p>載入題庫組卷中…</p></div>' };
    }
    const letters = ['A', 'B', 'C', 'D'];
    // 1. In-Exam View (Pure CBT mode: hides Hua, disables hints/skills, live 90m timer)
    if (cbtSession && !cbtSession.submitted) {
      const it = cbtSession.items[cbtSession.idx];
      const answeredCount = Object.keys(cbtSession.answers).length;
      const remain = cbtSession.durationSec - Math.floor((Date.now() - cbtSession.startedAt) / 1000);
      const picked = cbtSession.answers[cbtSession.idx];
      return {
        picId: 'g11',
        hideStage: true,
        videoKey: 'lesson',
        voiceKey: 'hello',
        speaker: 'CBT 模擬考進行中',
        caption: '',
        html: `
          <div class="cbt-topbar">
            <span><b>${cbtSession.subject} CBT 模擬考</b> · 第 ${cbtSession.idx + 1} / ${cbtSession.items.length} 題（已答 ${answeredCount}）</span>
            <span class="cbt-timer" id="cbt-timer">⏱ ${formatCbtClock(remain)}</span>
          </div>
          <div class="card" style="margin-top:0">
            <div style="font-size:0.84rem;color:var(--muted);margin-bottom:6px">${esc(it.topic)} · 無提示／無支援／交卷才計分</div>
            ${it.code ? `<pre class="lab-code">${esc(it.code)}</pre>` : ''}
            <div class="question-stem">${esc(it.ask)}</div>
            <div class="choice-list">
              ${it.options.map((opt, i) => `<button type="button" class="choice-btn ${picked === i ? 'picked' : ''}" data-act="cbt-pick:${i}"><b>${letters[i]}.</b> ${esc(opt)}</button>`).join('')}
            </div>
          </div>
          <div class="sticky-next">
            <button type="button" class="secondary" data-act="cbt-nav:${Math.max(0, cbtSession.idx - 1)}"${cbtSession.idx === 0 ? ' disabled' : ''}>← 上一題</button>
            ${cbtSession.idx < cbtSession.items.length - 1
              ? `<button type="button" class="primary" data-act="cbt-nav:${cbtSession.idx + 1}">下一題 →</button>`
              : `<button type="button" class="primary" data-act="cbt-submit">交卷評分（已答 ${answeredCount}/${cbtSession.items.length}）</button>`}
            <button type="button" class="secondary" data-act="cbt-submit">直接交卷</button>
          </div>
          <details class="topic-details" style="margin-top:8px">
            <summary><span>快速跳題卡（已答 ${answeredCount} / ${cbtSession.items.length}）</span><span class="pill" style="margin:0">點擊跳題</span></summary>
            <div class="cbt-grid">
              ${cbtSession.items.map((_, i) => `<button type="button" class="cbt-dot ${i === cbtSession.idx ? 'cur' : ''} ${cbtSession.answers[i] !== undefined ? 'ans' : ''}" data-act="cbt-nav:${i}">${i + 1}</button>`).join('')}
            </div>
          </details>
        `
      };
    }

    // 2. Result View
    if (cbtSession && cbtSession.submitted && cbtSession.result) {
      const r = cbtSession.result;
      const green = r.score >= 75;
      const pass = r.score >= 70;
      const bestL21 = Math.max(0, ...(state.cbtHistory || []).filter((x) => x.subject === 'L21').map((x) => x.score));
      const bestL22 = Math.max(0, ...(state.cbtHistory || []).filter((x) => x.subject === 'L22').map((x) => x.score));
      const bothGreen = bestL21 >= 75 && bestL22 >= 75;
      return {
        picId: green ? 'g19' : pass ? 'g02' : 'g18',
        videoKey: green ? 'private' : 'lesson',
        voiceKey: green ? 'streak' : pass ? 'right1' : 'wrong',
        speaker: `華 · ${cbtSession.subject} 模擬考成績單`,
        caption: green
          ? `「${r.score} 分！超過 75 分安全綠燈了，你上真考場完全站得住腳！」`
          : pass
            ? `「${r.score} 分及格了！把下面最弱的 3 個主題再補 5 分，穩上 75 分綠燈！」`
            : `「${r.score} 分沒關係，錯題我已經幫你自動塞進弱點急救區，我們一起補回來！」`,
        html: `
          <div class="milestone-card">
            <div class="eyebrow">⏱ ${cbtSession.subject} CBT 50 題成績單</div>
            <h2>${r.score} 分（答對 ${r.right} / ${r.total} 題）· ${green ? '🟢 安全綠燈（≥75）' : pass ? '🟡 達及格線（≥70）' : '🔴 待補強（未達 70）'}</h2>
            <p>所有漏答與答錯的考點已自動送入「弱點急救」，下次連刷就會針對性出新變式題。</p>
            ${bothGreen ? `<div class="evidence-box"><b>🏆 雙科綠燈達成（L21 ${bestL21} 分 · L22 ${bestL22} 分）</b>你已經具備上考場實力！建議考前 2 週到正式站打一次「封存模考」盲測，做最後一次真實壓力校準。</div>` : ''}
          </div>
          ${r.weakTopics.length ? `
            <div class="card">
              <h2>🎯 本次最弱 3 個主題（一鍵特訓）</h2>
              ${r.weakTopics.map(([tid, cnt]) => {
                const tObj = BANK.topics.find((t) => t.id === tid);
                return `<div class="subtopic-row"><div><b>${esc(tid)}</b> · ${esc(tObj ? tObj.name : tid)} <small style="color:var(--warn)">錯 ${cnt} 題</small></div><button type="button" data-act="go-sprint:${esc(tid)}:5">特訓 5 題 →</button></div>`;
              }).join('')}
            </div>
          ` : ''}
          ${r.missedItems.length ? `
            <details class="topic-details">
              <summary><span>檢視本次錯題詳解（共 ${r.missedItems.length} 題）</span><span class="pill" style="margin:0">展開</span></summary>
              <div style="display:grid;gap:8px;margin-top:8px">
                ${r.missedItems.slice(0, 20).map((m) => `
                  <div class="evidence-box">
                    <b>第 ${m.num} 題（${esc(m.item.topic)}）· 正解 ${letters[m.item.ans]}${m.picked !== undefined ? ` / 你選 ${letters[m.picked]}` : ' / 未作答'}</b>
                    <div>${esc(m.item.ask)}</div>
                    <div style="color:var(--teal);margin-top:3px">${esc(m.item.why)}</div>
                  </div>
                `).join('')}
              </div>
            </details>
          ` : ''}
          <div class="sticky-next">
            <button type="button" class="primary" data-act="cbt-exit">回 CBT 考場大廳</button>
            <button type="button" class="secondary" data-act="go-home">回首頁</button>
          </div>
        `
      };
    }

    // 3. Lobby View
    const hist = state.cbtHistory || [];
    const bestL21 = Math.max(0, ...hist.filter((x) => x.subject === 'L21').map((x) => x.score));
    const bestL22 = Math.max(0, ...hist.filter((x) => x.subject === 'L22').map((x) => x.score));
    const bothGreen = bestL21 >= 75 && bestL22 >= 75;
    return {
      picId: bothGreen ? 'g19' : 'g11',
      videoKey: 'lesson',
      voiceKey: 'hello',
      speaker: '華 · CBT 電腦化模擬考場',
      caption: bothGreen ? '「雙科都穩過 75 分了！考前記得去正式站做最後一次封存盲測！」' : '「跟真考場一樣：每科 50 題單選、90 分鐘倒數、不給提示、70 分及格、75 分綠燈。」',
      html: `
        <div class="eyebrow">⏱ iPAS 中級 CBT 全真模擬考場（手機版・不碰正式站封存題）</div>
        <h1 class="scene-title">50 題 · 90 分鐘 · 雙科 ≥ 75 分綠燈</h1>
        ${bothGreen ? `<div class="milestone-card" style="margin-bottom:8px"><div class="eyebrow">🏆 雙科 75 分安全綠燈達成！</div><p>你的 L21 最高 <b>${bestL21} 分</b>、L22 最高 <b>${bestL22} 分</b>！現在可以安心在考前 2 週前往正式站打「封存模考」盲測驗收。</p></div>` : ''}
        <div class="stats-row" style="grid-template-columns:1fr 1fr">
          <div class="stat-box"><b>${bestL21 || '—'} 分</b><small>L21 最高（${bestL21 >= 75 ? '🟢 綠燈' : '目標 ≥75'}）</small></div>
          <div class="stat-box"><b>${bestL22 || '—'} 分</b><small>L22 最高（${bestL22 >= 75 ? '🟢 綠燈' : '目標 ≥75'}）</small></div>
        </div>
        <div class="hero-actions" style="margin-top:8px">
          <button type="button" class="hero-btn primary" data-act="cbt-start:L21">
            <b>⏱ 開始 L21 模擬考（50 題・90 分鐘）</b>
            <small>含 25 題獨立新題＋10 題跨環複合長題＋15 題未做變式（70% 獨立防背題）</small>
          </button>
          <button type="button" class="hero-btn" data-act="cbt-start:L22">
            <b>⏱ 開始 L22 模擬考（50 題・90 分鐘・含 Python）</b>
            <small>含 25 題獨立新題＋12 題 Python 閱讀＋8 題跨環長題（90% 獨立防背題）</small>
          </button>
          <button type="button" class="hero-btn" data-act="cbt-start:L21:verify">
            <b>🛡️ L21 獨立能力盲測（25 題・45 分鐘）</b>
            <small>100% 獨立專屬驗證題庫，絕不出現在日常連刷或故事模式</small>
          </button>
          <button type="button" class="hero-btn" data-act="cbt-start:L22:verify">
            <b>🛡️ L22 獨立能力盲測（25 題・45 分鐘）</b>
            <small>100% 獨立專屬驗證題庫，涵蓋統計、SQL、ETL、特徵與隱私治理</small>
          </button>
        </div>
        ${hist.length ? `
          <div class="card" style="margin-top:8px">
            <h2>歷次 CBT 模擬考紀錄</h2>
            ${hist.slice(0, 6).map((h) => `<div class="subtopic-row"><div><b>${esc(h.subject)}</b> · ${h.score} 分（${h.right}/${h.total}）</div><small style="color:${h.score >= 75 ? 'var(--teal)' : h.score >= 70 ? 'var(--gold)' : 'var(--warn)'}">${esc(h.at)}</small></div>`).join('')}
          </div>
        ` : ''}
        <div class="sticky-next"><button type="button" class="secondary" data-act="go-exam-drill">先做 40 題特訓</button><button type="button" class="secondary" data-act="go-home">回首頁</button></div>
      `
    };
  }

  function renderStory() {
    ensureShellMounted();
    const view = state.tab === 'sprint'
      ? renderSprintView()
      : state.tab === 'case1'
        ? renderCasesView()
        : state.tab === 'labs'
          ? renderLabsView()
          : state.tab === 'chat'
            ? renderChatView()
            : state.tab === 'mini'
              ? renderMiniView()
              : state.tab === 'exam_drill'
                ? renderExamDrillView()
                : state.tab === 'cbt'
                  ? renderCbtView()
                  : renderHomeView();
    syncChromeAndStage(view);
    $('story-col').innerHTML = view.html;
  }

  // Targeted in-place answer update (P0-3: ZERO stage rebuild, ZERO scroll jump!)
  function recordAnswer(chosenIdx) {
    if (!currentQ || currentQ.picked !== null) return;
    const letters = ['A', 'B', 'C', 'D'];
    const correctIdx = letters.indexOf(currentQ.item.correct);
    const ok = chosenIdx === correctIdx;
    const now = Date.now();
    const baseId = currentQ.item.baseId;
    const isGuess = currentQ.confidence === 'guess';

    currentQ.picked = chosenIdx;
    currentQ.correct = ok;
    state.totalSolved += 1;
    sprintCountInSession += 1;
    state.dailyLog[todayKey()] = (state.dailyLog[todayKey()] || 0) + 1;
    if (state.sessionGoal > 0) {
      state.sessionDone += 1;
      if (ok) state.sessionRight += 1;
    }

    const usedAssist = !!(currentQ.hintOpen || currentQ.highlightKw || currentQ.skillNote || (currentQ.eliminated && currentQ.eliminated.length) || currentQ.usedLearnGate);
    state.answeredItems[currentQ.item.id] = { correct: ok, at: now, guess: isGuess, assist: usedAssist };
    const prev = state.pointProgress[baseId] || { stage: 0, nextReviewAt: 0, lastItemId: null, wrongCount: 0, rightCount: 0, assistedRight: 0, indepRight: 0, lastAt: 0 };

    if (ok) {
      state.streak += 1;
      if (state.streak > state.bestStreak) state.bestStreak = state.streak;
      state.masteredPoints[baseId] = true;
      prev.rightCount += 1;
      prev.lastAt = now;
      prev.lastItemId = currentQ.item.id;
      prev.lastGuess = isGuess;
      prev.lastAssist = usedAssist;
      prev.lastWrong = false;

      if (isGuess) {
        prev.stage = 0;
        prev.nextReviewAt = now + DAY_MS;
        if (!state.wrongQueue.includes(baseId)) state.wrongQueue.push(baseId);
      } else if (usedAssist) {
        prev.stage = Math.max(prev.stage || 0, 0);
        prev.assistedRight = (prev.assistedRight || 0) + 1;
        prev.nextReviewAt = now + 2 * DAY_MS;
      } else if (currentQ.isDue || (prev.stage >= 1 && ((now - (prev.firstRightAt || now)) >= 5 * DAY_MS || (prev.indepRight || 0) >= 1))) {
        prev.stage = 2;
        prev.indepRight = (prev.indepRight || 0) + 1;
        prev.nextReviewAt = now + 14 * DAY_MS;
        state.wrongQueue = state.wrongQueue.filter((id) => id !== baseId);
      } else {
        prev.stage = Math.max(prev.stage || 0, 1);
        prev.indepRight = (prev.indepRight || 0) + 1;
        prev.firstRightAt = prev.firstRightAt || now;
        prev.nextReviewAt = now + 7 * DAY_MS;
        state.wrongQueue = state.wrongQueue.filter((id) => id !== baseId);
      }
      state.pointProgress[baseId] = prev;
      currentQ.huaMsg = STREAK_LINES[state.streak] || RIGHT_LINES[state.totalSolved % RIGHT_LINES.length];

      if (state.streak > 0 && state.streak % 3 === 0) {
        triggerVideoOnce = 'private';
        haptic([15, 25, 20]);
        sfx('streak');
        playVoice('streak');
      } else {
        haptic([12]);
        sfx('ok');
        playVoice(state.totalSolved % 2 === 0 ? 'right1' : 'right2');
      }
    } else {
      state.streak = 0;
      prev.wrongCount += 1;
      prev.stage = 0; // Dynamic downgrade (#19)
      prev.indepRight = 0;
      prev.firstRightAt = 0;
      prev.lastWrong = true;
      prev.lastAt = now;
      prev.lastItemId = currentQ.item.id;
      prev.lastGuess = false;
      prev.lastAssist = usedAssist;
      prev.nextReviewAt = now + DAY_MS;
      state.pointProgress[baseId] = prev;
      delete state.masteredPoints[baseId];
      if (!state.wrongQueue.includes(baseId)) state.wrongQueue.push(baseId);
      currentQ.huaMsg = WRONG_LINES[state.totalSolved % WRONG_LINES.length];
      haptic([28, 35, 28]);
      sfx('wrong');
      playVoice('wrong');
    }
    saveState();

    // Patch ONLY choice buttons + feedback slot + Hua caption in place!
    const choicesBox = $('sprint-choices');
    const resultSlot = $('sprint-result-slot');
    if (choicesBox && resultSlot && typeof choicesBox.querySelectorAll === 'function') {
      for (const btn of choicesBox.querySelectorAll('button')) {
        const orig = Number(btn.dataset.orig);
        btn.disabled = true;
        if (orig === correctIdx) btn.classList.add('correct');
        else if (orig === chosenIdx) btn.classList.add('wrong');
      }
      resultSlot.innerHTML = buildFeedbackHTML(currentQ.item, ok, isGuess, prev);
      if ($('stage-text')) $('stage-text').textContent = currentQ.huaMsg;
      if ($('stage-speaker')) $('stage-speaker').textContent = (ok ? '華 · 心動誇獎' : '華 · 陪你拆題') + ' · ' + currentGalleryItem(currentQ.picId).label;
      if (triggerVideoOnce) {
        syncChromeAndStage({ picId: currentQ.picId, videoKey: ok ? 'private' : 'lesson', voiceKey: ok ? 'right1' : 'wrong', speaker: ok ? '華 · 心動誇獎' : '華 · 陪你拆題', caption: currentQ.huaMsg });
      }
    } else {
      renderStory();
    }
  }

  function advanceNextQuestion(forceBaseId) {
    // Story Mode (22-Chapter full learning): stay inside chapter topic until all points mastered -> auto-close!
    if (state.tab === 'case1' && state.chapterPhase === 'play') {
      const chapters = getMods().CHAPTERS_22 || [];
      const ch = chapters.find((c) => c.num === state.activeChapterNum) || chapters[0];
      if (ch && !forceBaseId) {
        const prog = chapterTopicProgress(ch.topic);
        if (prog.total > 0 && prog.done >= prog.total) {
          state.chapterPhase = 'close';
          playVoice('milestone');
          saveState();
          renderStory();
          scrollTop();
          return;
        }
        currentQ = pickChapterQuestion(ch.topic, currentQ?.item?.id);
        saveState();
        renderStory();
        scrollTop();
        return;
      }
      if (forceBaseId) {
        currentQ = pickNextQuestion(currentQ?.item?.id, forceBaseId);
        saveState();
        renderStory();
        scrollTop();
        return;
      }
    }
    if (!forceBaseId && state.sessionGoal > 0 && state.sessionDone >= state.sessionGoal && !state.sessionFinished) {
      state.sessionFinished = true;
      saveState();
      renderStory();
      scrollTop();
      return;
    }
    const hit = MILESTONES.find((m) => state.totalSolved >= m.at && !state.unlockedMilestones[m.at]);
    if (!forceBaseId && hit && state.pendingMilestone !== hit.at && !state.stealth) {
      state.pendingMilestone = hit.at;
      triggerVideoOnce = 'private';
      playVoice('milestone');
      saveState();
      renderStory();
      scrollTop();
      return;
    }
    state.pendingMilestone = null;
    currentQ = pickNextQuestion(currentQ?.item?.id, forceBaseId);
    saveState();
    renderStory();
    scrollTop();
  }

  function downloadJsonBackup() {
    if (typeof Blob === 'undefined' || typeof URL === 'undefined') return;
    try {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `hua-detective-backup-${todayKey()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      state.lastBackupPromptAt = state.totalSolved;
      saveState();
      renderStory();
    } catch {}
  }

  let deferredInstallPrompt = null;
  const isInstalledStandalone = () =>
    window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

  function openInstallGuide() {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    $('drawer-title').textContent = '安裝到手機桌面';
    $('drawer-body').innerHTML = `
      <div class="card">
        <h2>${isIOS ? 'iPhone / iPad（Safari）安裝步驟' : 'Android（Chrome / Edge）安裝步驟'}</h2>
        ${isIOS
          ? '<p>1. 點 Safari 下方「分享」圖示。</p><p>2. 選「加入主畫面」→ 右上角「新增」。</p>'
          : '<p>1. 點瀏覽器右上角「⋮」選單。</p><p>2. 選「新增至主畫面」→「安裝」。</p>'}
      </div>
    `;
    $('drawer').showModal();
  }

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const [cmd, a, b] = btn.dataset.act.split(':');

    if (cmd === 'go-home') { state.tab = 'home'; state.pendingMilestone = null; saveState(); renderStory(); scrollTop(); return; }
    if (cmd === 'open-map') { openMapDrawer(); return; }
    if (cmd === 'go-sprint') { startSprint(a !== undefined ? a : state.districtFilter, b !== undefined ? Number(b) : undefined); return; }
    if (cmd === 'drawer-sprint') { $('drawer').close(); startSprint(a, 0); return; }
    if (cmd === 'drawer-point') {
      $('drawer').close();
      state.tab = 'sprint'; state.pendingMilestone = null;
      ensureBankLoaded().then(() => { currentQ = pickNextQuestion(null, a); saveState(); renderStory(); scrollTop(); });
      return;
    }
    if (cmd === 'toggle-filter-bar') { state.showFilterBar = !state.showFilterBar; saveState(); renderStory(); return; }
    if (cmd === 'set-filter') { state.showFilterBar = false; startSprint(a, 0); return; }
    if (cmd === 'go-case1') {
      state.tab = 'case1'; state.pendingMilestone = null;
      if (state.activeCase === 'wall') state.activeCase = 'case1';
      saveState(); renderStory(); scrollTop();
      ensureLabsLoaded().then(() => { if (state.tab === 'case1') renderStory(); });
      return;
    }
    if (cmd === 'pick-case') {
      if (!state.caseBookmarks) state.caseBookmarks = {};
      if (!state.chapterBookmarks) state.chapterBookmarks = {};
      // Save current case & chapter exact spot before leaving
      if (state.activeCase && state.activeCase !== 'wall') {
        state.caseBookmarks[state.activeCase] = {
          chapterNum: state.activeChapterNum || 1,
          phase: state.chapterPhase || 'open',
          vnStep: state.vnStep || 0,
          vnChoice: state.vnChoice ?? null,
          teachCardIdx: state.teachCardIdx || 0,
          teachQuizPicked: state.teachQuizPicked ?? null
        };
        state.chapterBookmarks[state.activeChapterNum || 1] = {
          vnStep: state.vnStep || 0,
          vnChoice: state.vnChoice ?? null,
          teachCardIdx: state.teachCardIdx || 0,
          teachQuizPicked: state.teachQuizPicked ?? null
        };
      }
      state.tab = 'case1'; state.activeCase = a; state.storyCastFocus = 'cast';
      const saved = a !== 'wall' ? state.caseBookmarks[a] : null;
      if (saved) {
        state.activeChapterNum = saved.chapterNum;
        state.chapterPhase = saved.phase || 'open';
        state.vnStep = saved.vnStep || 0;
        state.vnChoice = saved.vnChoice ?? null;
        state.teachCardIdx = saved.teachCardIdx || 0;
        state.teachQuizPicked = saved.teachQuizPicked ?? null;
      } else {
        state.chapterPhase = 'open';
        state.vnStep = 0; state.vnChoice = null; state.teachCardIdx = 0; state.teachQuizPicked = null;
        const chapters = getMods().CHAPTERS_22 || [];
        const firstCh = chapters.find((c) => c.caseId === a);
        if (firstCh) state.activeChapterNum = firstCh.num;
      }
      saveState();
      if (!window.PLAY_MODULES) {
        renderStory();
        ensureLabsLoaded().then(() => {
          if (!saved) {
            const chs = getMods().CHAPTERS_22 || [];
            const fc = chs.find((c) => c.caseId === a);
            if (fc) state.activeChapterNum = fc.num;
          }
          renderStory();
        });
      } else {
        renderStory(); scrollTop();
      }
      return;
    }
    if (cmd === 'pick-chapter') {
      if (!state.chapterBookmarks) state.chapterBookmarks = {};
      state.chapterBookmarks[state.activeChapterNum || 1] = {
        vnStep: state.vnStep || 0,
        vnChoice: state.vnChoice ?? null,
        teachCardIdx: state.teachCardIdx || 0,
        teachQuizPicked: state.teachQuizPicked ?? null
      };
      const n = Number(a);
      const chapters = getMods().CHAPTERS_22 || [];
      const ch = chapters.find((c) => c.num === n);
      if (ch) { state.activeChapterNum = ch.num; state.activeCase = ch.caseId; }
      const savedCh = state.chapterBookmarks[n];
      state.chapterPhase = 'open'; state.storyCastFocus = 'cast';
      state.vnStep = savedCh ? (savedCh.vnStep || 0) : 0;
      state.vnChoice = savedCh ? (savedCh.vnChoice ?? null) : null;
      state.teachCardIdx = savedCh ? (savedCh.teachCardIdx || 0) : 0;
      state.teachQuizPicked = savedCh ? (savedCh.teachQuizPicked ?? null) : null;
      saveState(); renderStory(); scrollTop(); return;
    }
    if (cmd === 'vn-next') {
      state.vnStep = (state.vnStep || 0) + 1;
      sfx('msg');
      saveState(); renderStory(); return;
    }
    if (cmd === 'vn-pick') {
      state.vnChoice = Number(a);
      if (!state.partnerChoices) state.partnerChoices = {};
      state.partnerChoices[state.activeChapterNum || 1] = Number(a);
      sfx('ok');
      saveState(); renderStory(); return;
    }
    if (cmd === 'teach-quiz') {
      state.teachQuizPicked = a === 'skip' ? 'skip' : Number(a);
      sfx('ok');
      saveState(); renderStory(); return;
    }
    if (cmd === 'ch-teach') {
      state.chapterPhase = 'teach';
      state.teachCardIdx = Number(a) || 0;
      saveState(); renderStory(); scrollTop();
      if (!bankLoaded) ensureBankLoaded().then(() => { if (state.chapterPhase === 'teach') renderStory(); });
      if (!window.PLAY_MODULES) ensureLabsLoaded().then(() => { if (state.chapterPhase === 'teach') renderStory(); });
      return;
    }
    if (cmd === 'ch-teach-done') {
      if (!state.taughtChapters) state.taughtChapters = {};
      state.taughtChapters[state.activeChapterNum || 1] = true;
      state.chapterPhase = 'play';
      const chapters = getMods().CHAPTERS_22 || [];
      const ch = chapters.find((c) => c.num === state.activeChapterNum) || chapters[0];
      if (!bankLoaded) {
        saveState(); renderStory();
        ensureBankLoaded().then(() => { if (ch) currentQ = pickChapterQuestion(ch.topic, null); renderStory(); });
        return;
      }
      if (ch) currentQ = pickChapterQuestion(ch.topic, null);
      saveState(); renderStory(); scrollTop(); return;
    }
    if (cmd === 'toggle-learn-first') {
      state.learnFirst = !state.learnFirst;
      if (currentQ && currentQ.picked === null) currentQ.lessonRead = !state.learnFirst;
      saveState(); renderStory(); return;
    }
    if (cmd === 'reveal-choices' && currentQ) {
      currentQ.lessonRead = true;
      currentQ.usedLearnGate = true;
      sfx('stamp');
      renderStory(); return;
    }
    if (cmd === 'ch-start') {
      state.chapterPhase = 'play';
      const chapters = getMods().CHAPTERS_22 || [];
      const ch = chapters.find((c) => c.num === state.activeChapterNum) || chapters[0];
      if (!bankLoaded) {
        saveState(); renderStory();
        ensureBankLoaded().then(() => { if (ch) currentQ = pickChapterQuestion(ch.topic, null); renderStory(); });
        return;
      }
      if (ch) currentQ = pickChapterQuestion(ch.topic, null);
      saveState(); renderStory(); scrollTop(); return;
    }
    if (cmd === 'ch-open') { state.chapterPhase = 'open'; saveState(); renderStory(); scrollTop(); return; }
    if (cmd === 'ch-close') { state.chapterPhase = 'close'; saveState(); renderStory(); scrollTop(); return; }
    if (cmd === 'ch-next-chapter') {
      const chapters = getMods().CHAPTERS_22 || [];
      const nextCh = chapters.find((c) => c.num === (state.activeChapterNum || 1) + 1);
      if (nextCh) {
        state.activeChapterNum = nextCh.num;
        state.activeCase = nextCh.caseId;
        state.chapterPhase = 'open';
        state.vnStep = 0; state.vnChoice = null; state.teachQuizPicked = null;
        state.storyCastFocus = 'cast';
        saveState(); renderStory(); scrollTop();
      }
      return;
    }
    if (cmd === 'go-labs') {
      state.tab = 'labs'; state.pendingMilestone = null; saveState();
      renderStory(); scrollTop();
      if (!window.PLAY_MODULES) ensureLabsLoaded().then(() => { if (state.tab === 'labs') renderStory(); });
      return;
    }
    if (cmd === 'pick-lab') { state.activeLabId = a; state.labChoice = 0; saveState(); renderStory(); return; }
    if (cmd === 'lab-opt') {
      state.labChoice = Number(a); saveState();
      const out = $('lab-live-out');
      if (out) { out.innerHTML = getMods().renderLabOutput(state.activeLabId, state.labChoice); renderStory(); }
      else renderStory();
      return;
    }

    // Targeted in-place toggles (P0-3: ZERO stage photo rebuild!)
    if (cmd === 'toggle-hint' && currentQ) {
      currentQ.hintOpen = !currentQ.hintOpen;
      const bEl = $('btn-hint-toggle');
      const slot = $('hint-panel-slot');
      if (bEl && slot) {
        bEl.classList.toggle('teal-on', currentQ.hintOpen);
        slot.innerHTML = currentQ.hintOpen && currentQ.item.lesson
          ? `<div class="hint-panel">${state.stealth ? esc(currentQ.item.lesson) : '華：「' + esc(currentQ.item.lesson) + '」'}</div>`
          : '';
      } else renderStory();
      return;
    }
    if (cmd === 'toggle-guess' && currentQ) {
      currentQ.confidence = currentQ.confidence === 'guess' ? 'sure' : 'guess';
      const bEl = $('btn-guess-toggle');
      if (bEl) bEl.classList.toggle('teal-on', currentQ.confidence === 'guess');
      else renderStory();
      return;
    }
    if (cmd === 'mark-guess-post' && a) {
      const baseId = a;
      if (!state.wrongQueue) state.wrongQueue = [];
      if (!state.wrongQueue.includes(baseId)) state.wrongQueue.push(baseId);
      const prev = state.pointProgress[baseId] || { stage: 0, right: 0, wrong: 0 };
      state.pointProgress[baseId] = { ...prev, stage: Math.min(prev.stage || 1, 1), nextDue: Date.now() + DAY_MS, lastGuess: true };
      if (currentQ && currentQ.item && currentQ.item.baseId === baseId) currentQ.confidence = 'guess';
      saveState();
      const slot = $('sprint-result-slot');
      if (slot && currentQ) slot.innerHTML = buildFeedbackHTML(currentQ.item, currentQ.correct, true, state.pointProgress[baseId]);
      else renderStory();
      return;
    }
    if (cmd === 'toggle-fav') {
      state.bookmarks[a] = !state.bookmarks[a];
      saveState();
      const bEl = $('btn-star-toggle');
      if (bEl) {
        bEl.classList.toggle('on', !!state.bookmarks[a]);
        bEl.textContent = state.bookmarks[a] ? '★' : '☆';
      } else renderStory();
      return;
    }
    if (cmd === 'next-pic') {
      if (state.tab === 'case1') {
        const chapters = getMods().CHAPTERS_22 || [];
        const ch = chapters.find((c) => c.num === state.activeChapterNum);
        const hasCast = !!(ch && ch.cast && getMods().CAST?.[ch.cast]);
        if (hasCast) {
          state.storyCastFocus = state.storyCastFocus === 'hua' ? 'cast' : 'hua';
          saveState(); renderStory(); return;
        }
      }
      state.pinnedPic = null; advancePhoto();
      const g = currentGalleryItem();
      if (currentQ) currentQ.picId = g.id;
      saveState();
      syncChromeAndStage({ picId: g.id, videoKey: 'private', voiceKey: 'hello', speaker: $('stage-speaker')?.textContent?.split(' · ')[0] || '華', caption: $('stage-text')?.textContent || '' });
      return;
    }
    if (cmd === 'play-once') {
      triggerVideoOnce = 'manual:' + (a || 'private');
      syncChromeAndStage({ picId: currentQ?.picId, videoKey: a || 'private', voiceKey: 'hello', speaker: $('stage-speaker')?.textContent?.split(' · ')[0] || '華', caption: $('stage-text')?.textContent || '' });
      return;
    }
    if (cmd === 'speak') { playVoice(a || 'hello'); return; }
    if (cmd === 'toggle-stealth') { state.stealth = !state.stealth; saveState(); if ($('drawer').open) openHuaDrawer(); renderStory(); return; }
    if (cmd === 'toggle-voice') { state.voiceEnabled = !state.voiceEnabled; saveState(); if ($('drawer').open) openHuaDrawer(); return; }
    if (cmd === 'toggle-haptics') { state.haptics = state.haptics === false ? true : false; if (state.haptics) haptic([15]); saveState(); if ($('drawer').open) openHuaDrawer(); return; }
    if (cmd === 'toggle-focus') { state.focusMode = !state.focusMode; haptic([10]); saveState(); renderStory(); return; }
    if (cmd === 'start-pomodoro') {
      startPomodoro(300);
      state.tab = 'sprint';
      state.sessionGoal = 0;
      state.sessionDone = 0;
      state.sessionRight = 0;
      state.sessionFinished = false;
      state.pendingMilestone = null;
      state.focusMode = true;
      saveState();
      if (!bankLoaded) ensureBankLoaded();
      else if (!currentQ) currentQ = pickNextQuestion(null);
      renderStory();
      scrollTop();
      return;
    }
    if (cmd === 'stop-pomodoro') { stopPomodoro(); pomodoroDoneBanner = false; renderStory(); return; }
    if (cmd === 'dismiss-pomodoro') { pomodoroDoneBanner = false; renderStory(); return; }
    if (cmd === 'toggle-datasaver') { state.dataSaver = !state.dataSaver; saveState(); openHuaDrawer(); return; }
    if (cmd === 'set-theme') { state.theme = a; saveState(); applyPreferences(); openHuaDrawer(); return; }
    if (cmd === 'set-font') { state.fontSize = a; saveState(); applyPreferences(); openHuaDrawer(); return; }
    if (cmd === 'set-mood') { state.moodFilter = a; state.picIdx = 0; saveState(); openHuaDrawer(); return; }
    if (cmd === 'fav-pic') {
      const idx = state.favPics.indexOf(a);
      if (idx >= 0) state.favPics.splice(idx, 1); else state.favPics.push(a);
      saveState(); openHuaDrawer(); return;
    }
    if (cmd === 'pin-pic') {
      if (a === 'AUTO') { state.pinnedPic = null; }
      else if (state.pinnedPic === a) { $('photo-img').src = ASSET_BASE + galleryById(a).file; $('photo-modal').showModal(); return; }
      else { state.pinnedPic = a; }
      saveState(); openHuaDrawer();
      syncChromeAndStage({ picId: currentGalleryItem().id, videoKey: 'private', voiceKey: 'hello', speaker: '華', caption: $('stage-text')?.textContent || '' });
      return;
    }
    if (cmd === 'install-pwa') {
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        deferredInstallPrompt = null;
      } else openInstallGuide();
      return;
    }
    if (cmd === 'replay-ms') {
      state.stealth = false; state.tab = 'sprint'; state.pendingMilestone = Number(a); triggerVideoOnce = 'private';
      $('drawer').close(); saveState(); renderStory(); scrollTop(); return;
    }
    if (cmd === 'photo') { $('photo-img').src = btn.dataset.act.slice(6); $('photo-modal').showModal(); return; }
    if (cmd === 'download-json') { downloadJsonBackup(); return; }
    if (cmd === 'dismiss-backup') { state.lastBackupPromptAt = state.totalSolved; saveState(); renderStory(); return; }
    if (cmd === 'upload-json') { const inp = $('json-file-input'); if (inp) inp.click(); return; }

    if (cmd === 'copy-save') {
      const code = encodeSave();
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(code).catch(() => {});
      btn.textContent = '✓ 已複製存檔碼';
      return;
    }
    if (cmd === 'import-save') {
      const raw = prompt('請貼上先前複製的存檔碼：');
      if (!raw) return;
      try {
        const parsed = JSON.parse(decodeURIComponent(escape(atob(raw.trim()))));
        if (!parsed || typeof parsed.totalSolved !== 'number') throw new Error('invalid');
        state = Object.assign(freshState(), parsed);
        currentQ = null; saveState(); $('drawer').close(); renderStory(); scrollTop();
      } catch { alert('存檔碼格式不正確。'); }
      return;
    }
    if (cmd === 'reset-story-only') {
      state.case1Step = 0; state.case1Done = false; state.case1Answered = {};
      state.activeCase = 'case1'; state.tab = 'case1'; state.pendingMilestone = null;
      saveState(); $('drawer').close(); renderStory(); scrollTop(); return;
    }

    if (cmd === 'ans') { recordAnswer(Number(a)); return; }
    if (cmd === 'next-q') { advanceNextQuestion(null); return; }
    if (cmd === 'same-point' && currentQ) { advanceNextQuestion(currentQ.item.baseId); return; }
    if (cmd === 'ms-pick') { state.unlockedMilestones[Number(a)] = { choiceIdx: Number(b) }; saveState(); renderStory(); return; }

    // === 30x Gamification Handlers ===
    if (cmd === 'go-chat') {
      state.tab = 'chat'; state.pendingMilestone = null; saveState(); renderStory(); scrollTop();
      if (!getGames()) ensureGamesLoaded().then(() => { if (state.tab === 'chat') renderStory(); });
      return;
    }
    if (cmd === 'chat-pick') { state.activeChatId = a; saveState(); renderStory(); return; }
    if (cmd === 'chat-reply') { state.chatReplies[a] = Number(b); sfx('msg'); saveState(); renderStory(); return; }

    if (cmd === 'go-mini') {
      state.tab = 'mini'; state.pendingMilestone = null; saveState(); renderStory(); scrollTop();
      if (!getGames()) ensureGamesLoaded().then(() => { if (state.tab === 'mini') renderStory(); });
      return;
    }

    // === Intermediate Exam Mastery: Causal Checklist, 40-Item Drill & CBT Simulator ===
    if (cmd === 'toggle-check') {
      if (!state.examChecklist) state.examChecklist = { brochure: false, cbt75: false, sealed: false };
      state.examChecklist[a] = !state.examChecklist[a];
      saveState();
      if ($('drawer').open) $('drawer-body').innerHTML = renderMapBody('');
      return;
    }
    if (cmd === 'go-exam-drill') {
      stopCbtTimer();
      state.tab = 'exam_drill'; state.pendingMilestone = null; state.examDrillPicked = null; saveState(); renderStory(); scrollTop();
      if (!getExam()) ensureExamLoaded().then(() => { if (state.tab === 'exam_drill') renderStory(); });
      return;
    }
    if (cmd === 'exam-filter') { state.examDrillFilter = a; state.examDrillIdx = 0; state.examDrillPicked = null; saveState(); renderStory(); return; }
    if (cmd === 'exam-ans') {
      if (state.examDrillPicked !== null) return;
      state.examDrillPicked = Number(a);
      const pool = getExamDrillPool();
      const it = pool[(state.examDrillIdx || 0) % Math.max(1, pool.length)];
      sfx(it && state.examDrillPicked === it.ans ? 'ok' : 'wrong');
      saveState(); renderStory(); return;
    }
    if (cmd === 'exam-next') { state.examDrillIdx = (state.examDrillIdx || 0) + 1; state.examDrillPicked = null; saveState(); renderStory(); scrollTop(); return; }

    if (cmd === 'retry-save') {
      saveState();
      renderStory();
      return;
    }
    if (cmd === 'open-hua-tab') {
      state.huaSettingsTab = a || 'display';
      openHuaDrawer();
      return;
    }
    if (cmd === 'go-cbt') {
      state.tab = 'cbt'; state.pendingMilestone = null; saveState(); renderStory(); scrollTop();
      Promise.all([ensureBankLoaded(), ensureExamLoaded(), ensureVerifyLoaded()]).then(() => { if (state.tab === 'cbt') renderStory(); });
      return;
    }
    if (cmd === 'cbt-resume') {
      if (!cbtSession) cbtSession = loadCbtSession();
      if (cbtSession && !cbtSession.submitted) {
        cbtSession.startedAt = Date.now();
        startCbtTicker();
      }
      state.tab = 'cbt'; state.pendingMilestone = null; saveState(); renderStory(); scrollTop();
      return;
    }
    if (cmd === 'cbt-start') {
      Promise.all([ensureBankLoaded(), ensureExamLoaded(), ensureVerifyLoaded()]).then(() => startCbtExam(a, b));
      return;
    }
    if (cmd === 'cbt-pick' && cbtSession && !cbtSession.submitted) {
      cbtSession.answers[cbtSession.idx] = Number(a);
      saveCbtSession();
      renderStory(); return;
    }
    if (cmd === 'cbt-nav' && cbtSession && !cbtSession.submitted) {
      cbtSession.idx = Math.max(0, Math.min(cbtSession.items.length - 1, Number(a)));
      saveCbtSession();
      renderStory(); scrollTop(); return;
    }
    if (cmd === 'cbt-submit' && cbtSession && !cbtSession.submitted) {
      submitCbtExam(); return;
    }
    if (cmd === 'cbt-exit') {
      if (cbtSession && !cbtSession.submitted) {
        if (!confirm('模擬考仍在進行中！要保留進度暫時離開（可從首頁續考），請按「取消」後點底部首頁；按「確定」將放棄本次模考並清除計時。')) return;
      }
      stopCbtTimer(); clearCbtSession(); cbtSession = null; state.tab = 'cbt'; renderStory(); scrollTop(); return;
    }
    if (cmd === 'mini-mode') {
      state.miniMode = a;
      state.swipeLast = null;
      state.swipeGuessFlag = false;
      if (a === 'swipe-weak') state.swipeWeakIdx = 0;
      saveState(); renderStory(); return;
    }
    if (cmd === 'swipe-toggle-guess') {
      state.swipeGuessFlag = !state.swipeGuessFlag;
      saveState(); renderStory(); return;
    }
    if (cmd === 'swipe-mark' && a) {
      if (!state.swipeNeedsStudy) state.swipeNeedsStudy = {};
      state.swipeNeedsStudy[a] = { at: Date.now(), reason: 'manual' };
      saveState(); renderStory(); return;
    }
    if (cmd === 'swipe-unmark' && a) {
      if (state.swipeNeedsStudy) delete state.swipeNeedsStudy[a];
      if (state.miniMode === 'swipe-weak') state.swipeLast = null;
      saveState(); renderStory(); return;
    }
    if (cmd === 'swipe-shuffle') {
      const g = getGames();
      const ids = (g?.SWIPE_CARDS || []).map((c, i) => c.id || `sw${i + 1}`);
      for (let i = ids.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [ids[i], ids[j]] = [ids[j], ids[i]];
      }
      state.swipeOrder = ids;
      state.miniMode = 'swipe';
      state.swipeIdx = 0;
      state.swipeLast = null;
      state.swipeGuessFlag = false;
      saveState(); renderStory(); scrollTop(); return;
    }
    if (cmd === 'swipe-ans') {
      const g = getGames();
      const isWeakMode = state.miniMode === 'swipe-weak';
      const cards = getSwipeDeck(g, isWeakMode);
      const rawIdx = isWeakMode ? (state.swipeWeakIdx || 0) : (state.swipeIdx || 0);
      const card = cards[rawIdx % cards.length];
      if (!card) return;
      if (!state.swipeNeedsStudy) state.swipeNeedsStudy = {};
      const guessed = !!state.swipeGuessFlag;
      if (a === 'unsure') {
        state.swipeNeedsStudy[card.id] = { at: Date.now(), reason: 'unsure' };
        state.swipeLast = { ok: false, unsure: true, guessed: true };
        sfx('stamp');
      } else {
        const ok = (a === 'true') === card.ans;
        if (ok) { state.swipeScore = (state.swipeScore || 0) + 1; sfx('ok'); } else { sfx('wrong'); }
        if (!ok) {
          state.swipeNeedsStudy[card.id] = { at: Date.now(), reason: 'wrong' };
        } else if (guessed) {
          state.swipeNeedsStudy[card.id] = { at: Date.now(), reason: 'guess' };
        }
        state.swipeLast = { ok, unsure: false, guessed };
      }
      state.swipeGuessFlag = false;
      saveState(); renderStory(); return;
    }
    if (cmd === 'swipe-next') {
      if (state.miniMode === 'swipe-weak') state.swipeWeakIdx = (state.swipeWeakIdx || 0) + 1;
      else state.swipeIdx = (state.swipeIdx || 0) + 1;
      state.swipeLast = null;
      state.swipeGuessFlag = false;
      saveState(); renderStory(); return;
    }
    if (cmd === 'match-term') { state.matchSelTerm = Number(a); state.matchLastErr = null; saveState(); renderStory(); return; }
    if (cmd === 'match-def') {
      if (state.matchSelTerm === null || state.matchSelTerm === undefined) return;
      const g = getGames();
      const sets = g?.MATCH_SETS || [];
      const curSet = sets[(state.matchSetIdx || 0) % Math.max(1, sets.length)];
      const defIdx = Number(a);
      if (state.matchSelTerm === defIdx) {
        if (!state.matchDone.includes(defIdx)) state.matchDone.push(defIdx);
        state.matchSelTerm = null;
        state.matchLastErr = null;
        sfx('ok');
      } else {
        const pair = curSet?.pairs?.[state.matchSelTerm];
        if (pair) {
          if (!state.matchNeedsStudy) state.matchNeedsStudy = {};
          const prev = state.matchNeedsStudy[pair.term] || { term: pair.term, def: pair.def, group: curSet.group || 'iPAS', misses: 0 };
          state.matchNeedsStudy[pair.term] = { ...prev, misses: (prev.misses || 0) + 1, at: Date.now() };
          state.matchLastErr = `「${pair.term}」不是那個意思，再想想看！（已收進待加強清單）`;
        }
        state.matchSelTerm = null;
        sfx('wrong');
      }
      saveState(); renderStory(); return;
    }
    if (cmd === 'match-mark') {
      const g = getGames();
      const curSet = g?.MATCH_SETS?.[Number(a)];
      const pair = curSet?.pairs?.[Number(b)];
      if (pair) {
        if (!state.matchNeedsStudy) state.matchNeedsStudy = {};
        const prev = state.matchNeedsStudy[pair.term] || { term: pair.term, def: pair.def, group: curSet.group || 'iPAS', misses: 0 };
        state.matchNeedsStudy[pair.term] = { ...prev, at: Date.now() };
      }
      saveState(); renderStory(); return;
    }
    if (cmd === 'match-unmark' && a) {
      if (state.matchNeedsStudy) delete state.matchNeedsStudy[a];
      saveState(); renderStory(); return;
    }
    if (cmd === 'match-set') { state.matchSetIdx = Number(a); state.matchSelTerm = null; state.matchDone = []; state.matchLastErr = null; saveState(); renderStory(); return; }

    if (cmd === 'open-spot') {
      state.tab = 'case1'; if (state.activeCase === 'wall') state.activeCase = 'case1'; state.chapterPhase = 'spot'; saveState(); renderStory(); scrollTop();
      if (!getGames()) ensureGamesLoaded().then(() => { if (state.chapterPhase === 'spot') renderStory(); });
      return;
    }
    if (cmd === 'spot-tap') {
      if (!state.spotFound[a]) state.spotFound[a] = {};
      state.spotFound[a][b] = true;
      const spot = getGames()?.SPOT_CASES?.[a];
      const ln = spot?.lines?.find((x) => x.id === b);
      sfx(ln?.lie ? 'stamp' : 'ok');
      saveState(); renderStory(); return;
    }

    if (cmd === 'open-boss') {
      state.tab = 'case1'; if (state.activeCase === 'wall') state.activeCase = 'case1'; state.chapterPhase = 'boss'; saveState(); renderStory(); scrollTop();
      if (!getGames()) ensureGamesLoaded().then(() => { if (state.chapterPhase === 'boss') renderStory(); });
      return;
    }
    if (cmd === 'boss-hit') {
      const boss = getGames()?.BOSS_BATTLES?.[a];
      if (!boss) return;
      const bp = state.bossProgress[a] || { round: 0, won: false, lastMsg: null, wrongMsg: null };
      const rd = boss.rounds[Math.min(bp.round, boss.rounds.length - 1)];
      if (Number(b) === rd.ans) {
        sfx('objection');
        bp.lastMsg = rd.counter;
        bp.wrongMsg = null;
        bp.round += 1;
        if (bp.round >= boss.rounds.length) { bp.won = true; playVoice('streak'); }
      } else {
        sfx('wrong');
        bp.wrongMsg = '這張證據牌力道不夠——再看一次對方話術的漏洞，換張牌拍桌反駁！';
      }
      state.bossProgress[a] = bp;
      saveState(); renderStory(); return;
    }
    if (cmd === 'boss-reset') { state.bossProgress[a] = { round: 0, won: false, lastMsg: null, wrongMsg: null }; saveState(); renderStory(); return; }

    if (cmd === 'open-skills') { openSkillsDrawer(); return; }
    if (cmd === 'use-skill' && currentQ) {
      const g = getGames();
      const q = currentQ.item;
      const letters = ['A', 'B', 'C', 'D'];
      const correctIdx = letters.indexOf(q.correct);
      if (a === 'zhou') {
        const wrongs = currentQ.order.filter((i) => i !== correctIdx);
        currentQ.eliminated = wrongs.slice(0, 2);
        currentQ.skillNote = '周明哲：「我幫你把 2 個明顯不合理的干擾選項劃掉了，剩下兩個很好判！」';
      } else if (a === 'chen') {
        currentQ.highlightKw = true;
        const kws = extractStemKeywords(q.ask, q);
        currentQ.skillNote = kws.length
          ? `陳啟文：「我已畫出關鍵字【${kws.slice(0, 4).join('】【')}】，答案線索就藏在這些條件裡！」`
          : '陳啟文：「注意我幫你畫起來的關鍵字，答案線索就藏在裡面。」';
      } else if (a === 'lin') {
        currentQ.skillNote = '林書宇：「白話重點：' + (q.lesson || q.name) + '」';
      } else if (a === 'shen') {
        currentQ.skillNote = (g?.TOPIC_MANTRAS?.[q.group]) || '沈教授：「先看問題目標、再查資料品質與驗證隔離！」';
      } else if (a === 'guo') {
        currentQ.skillNote = '郭志遠：「從企業治理底線看：高影響決策必保留人工覆核、回滾與合規界線。」';
      }
      sfx('stamp');
      $('drawer').close();
      const castInfo = getMods().CAST?.[a];
      renderStory();
      if (castInfo && !state.stealth) {
        syncChromeAndStage({ picId: currentQ.picId, castPhoto: castInfo, videoKey: 'case', voiceKey: 'hello', speaker: castInfo.name, caption: currentQ.skillNote });
      }
      return;
    }

    if (cmd === 'hua-tab' && a) {
      state.huaSettingsTab = a;
      saveState();
      openHuaDrawer();
      return;
    }

    if (cmd === 'ch-clue' && a && b) {
      const chNum = Number(a);
      if (!state.cluePickedMap) state.cluePickedMap = {};
      if (!state.clueFoundMap) state.clueFoundMap = {};
      state.cluePickedMap[chNum] = b;
      const script = getMods().CHAPTER_SCRIPTS?.[chNum];
      const cell = script?.interactiveClue?.cells?.find((c) => c.id === b);
      if (cell?.ok) {
        state.clueFoundMap[chNum] = true;
        if (chNum === 1) state.ch1ClueFound = true;
        sfx('ok');
      } else {
        sfx('stamp');
      }
      saveState();
      renderStory();
      return;
    }

    if (cmd === 'map-tab' && a) {
      state.mapTab = a;
      saveState();
      const inp = $('map-search');
      $('drawer-body').innerHTML = renderMapBody(inp ? inp.value : '');
      return;
    }

    if (cmd === 'chat-follow' && a) {
      if (!state.chatFollowUps) state.chatFollowUps = {};
      state.chatFollowUps[a] = Number(b);
      sfx('msg');
      saveState();
      renderStory();
      return;
    }

    if (cmd === 'swipe-group' && a) {
      state.swipeGroup = a;
      state.swipeIdx = 0;
      state.swipeLast = null;
      saveState();
      renderStory();
      return;
    }

    if (cmd === 'ch1-clue' && a) {
      state.ch1CluePicked = a;
      if (a === 'tp' || a === 'fn') {
        state.ch1ClueFound = true;
        sfx('ok');
      } else {
        sfx('stamp');
      }
      saveState();
      renderStory();
      return;
    }

    if (cmd === 'ch3-rollout' && a) {
      state.ch3RolloutMode = a;
      sfx('ok');
      saveState();
      renderStory();
      return;
    }

    if (cmd === 'ch-sim' && a && b !== undefined) {
      if (!state.chSimModes) state.chSimModes = {};
      state.chSimModes[Number(a)] = /^\d+$/.test(b) ? Number(b) : b;
      sfx('ok');
      saveState();
      renderStory();
      return;
    }

    if (cmd === 'reset-all') {
      if (confirm('要清除這台裝置上的所有試玩與連刷紀錄嗎？')) {
        state = freshState(); currentQ = null; sprintCountInSession = 0;
        clearCbtSession();
        saveState(); $('drawer').close(); renderStory(); scrollTop();
      }
    }
  });

  document.addEventListener('input', (e) => {
    if (e.target && e.target.id === 'map-search') {
      const val = e.target.value;
      $('drawer-body').innerHTML = renderMapBody(val);
      const inp = $('map-search');
      if (inp) { inp.focus(); inp.setSelectionRange(val.length, val.length); }
      return;
    }
    if (e.target && e.target.id === 'ch1-threshold-slider') {
      const val = Number(e.target.value) || 50;
      state.ch1Threshold = val;
      const valEl = $('ch1-threshold-val');
      if (valEl) valEl.textContent = (val / 100).toFixed(2);
      const liveEl = $('ch1-sim-live');
      if (liveEl) liveEl.innerHTML = buildCh1SimBodyHTML(val);
      saveState();
      return;
    }
    if (e.target && e.target.id === 'ch2-vol-slider') {
      const val = Number(e.target.value) || 1800;
      state.ch2MonthlyVol = val;
      const valEl = $('ch2-vol-val');
      if (valEl) valEl.textContent = `${val.toLocaleString()} 件／月`;
      const liveEl = $('ch2-sim-live');
      if (liveEl) liveEl.innerHTML = buildCh2TcoSimHTML(val);
      saveState();
      return;
    }
    if (e.target && e.target.id === 'ch12-outlier-slider') {
      const val = Number(e.target.value) || 900;
      state.statsOutlierVal = val;
      const valEl = $('ch12-outlier-val');
      if (valEl) valEl.textContent = `${val} 萬`;
      const liveEl = $('ch12-sim-live');
      if (liveEl) liveEl.innerHTML = buildCh12OutlierSimHTML(val);
      saveState();
      return;
    }
    if (e.target && e.target.id === 'ch14-pval-slider') {
      const val = Number(e.target.value) || 3;
      state.statsPVal = val;
      const valEl = $('ch14-pval-val');
      if (valEl) valEl.textContent = (val / 100).toFixed(3);
      const liveEl = $('ch14-sim-live');
      if (liveEl) liveEl.innerHTML = buildCh14PvalSimHTML(val);
      saveState();
    }
  });

  document.addEventListener('change', (e) => {
    if (e.target && e.target.id === 'exam-date-input' && e.target.value) {
      state.examDate = e.target.value;
      saveState();
      openHuaDrawer();
      renderStory();
      return;
    }
    if (e.target && e.target.id === 'json-file-input' && e.target.files && e.target.files[0]) {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || ''));
          if (!parsed || typeof parsed.totalSolved !== 'number') throw new Error('invalid');
          state = Object.assign(freshState(), parsed);
          currentQ = null; saveState(); $('drawer').close(); renderStory(); scrollTop();
        } catch { alert('備份檔格式不正確。'); }
      };
      reader.readAsText(e.target.files[0]);
    }
  });

  document.addEventListener('keydown', (e) => {
    const tag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.key === 'Escape') {
      if ($('drawer') && $('drawer').open) return;
      if ($('photo-modal') && $('photo-modal').open) return;
      state.stealth = !state.stealth; saveState(); renderStory(); return;
    }
    if (state.tab !== 'sprint' || state.pendingMilestone || state.sessionFinished || !currentQ) return;
    const k = e.key.toLowerCase();
    if (k === 'h') {
      currentQ.hintOpen = !currentQ.hintOpen;
      const slot = $('hint-panel-slot');
      if (slot) slot.innerHTML = currentQ.hintOpen && currentQ.item.lesson ? `<div class="hint-panel">${esc(currentQ.item.lesson)}</div>` : '';
      return;
    }
    if (currentQ.picked === null) {
      const map = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, b: 1, c: 2, d: 3 };
      if (k in map && map[k] < currentQ.order.length) recordAnswer(currentQ.order[map[k]]);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      advanceNextQuestion(null);
    }
  });

  $('btn-home').onclick = () => {
    if (state.tab === 'cbt' && cbtSession && !cbtSession.done) {
      if (!confirm('模擬考仍在進行中！離開後會自動保存目前作答與剩餘時間，回首頁可隨時續考。確定先暫離考場嗎？')) return;
      if (cbtTimerId) { clearInterval(cbtTimerId); cbtTimerId = null; }
      saveCbtSession();
    }
    state.tab = 'home'; state.pendingMilestone = null; saveState(); renderStory(); scrollTop();
  };
  $('btn-hua').onclick = openHuaDrawer;
  if ($('btn-stealth')) $('btn-stealth').onclick = () => { state.stealth = !state.stealth; saveState(); renderStory(); };
  $('drawer-close').onclick = () => $('drawer').close();
  $('photo-close').onclick = () => $('photo-modal').close();

  // Active study time tracker (#21): counts active interaction seconds per day, excludes hidden tab & idle > 90s
  lastActivityAt = Date.now();
  const markActive = () => { lastActivityAt = Date.now(); };
  ['click', 'keydown', 'touchstart', 'input'].forEach((ev) => document.addEventListener(ev, markActive, { passive: true }));
  setInterval(() => {
    if (document.hidden) return;
    if (Date.now() - lastActivityAt > 90000) return;
    if (!state.studyTimeLog) state.studyTimeLog = {};
    const tk = todayKey();
    state.studyTimeLog[tk] = (state.studyTimeLog[tk] || 0) + 15;
    saveState();
  }, 15000);

  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstallPrompt = e; });
  window.addEventListener('appinstalled', () => { deferredInstallPrompt = null; });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
  }

  // Instant first paint on Home from tiny study-meta.js, then warm-load bank, labs & games in background!
  renderStory();
  ensureBankLoaded().then(() => {
    if (state.tab === 'sprint' && !currentQ) {
      currentQ = pickNextQuestion(null);
      renderStory();
    }
  });
  ensureLabsLoaded().then(() => { if (state.tab === 'case1' || state.tab === 'labs') renderStory(); });
  ensureGamesLoaded().then(() => { if (state.tab === 'home' || state.tab === 'chat' || state.tab === 'mini' || state.chapterPhase === 'spot' || state.chapterPhase === 'boss') renderStory(); });
  ensureExamLoaded().then(() => { if (state.tab === 'case1' || state.tab === 'exam_drill' || state.tab === 'cbt') renderStory(); });
})();
