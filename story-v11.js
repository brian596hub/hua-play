'use strict';
(function () {
  const STORAGE_KEY = 'hua_detective_v20_save';
  const ASSET_BASE = window.PLAY_ASSET_BASE || '/';
  const IS_STANDALONE = !!window.PLAY_STANDALONE;
  const BANK = window.STUDY_BANK || { districts: [], topics: [], items: [], totalPoints: 202 };

  // 26 distinct Hua photos (shirtless / sheer shirt / romantic life scenes first)
  const GALLERY = [
    { id: 'g01', label: '健身後微汗', file: 'gallery/g01.webp', pos: '50% 16%', mood: 'private' },
    { id: 'g02', label: '清晨半透白襯衫', file: 'gallery/g02.webp', pos: '50% 16%', mood: 'arrival' },
    { id: 'g03', label: '深夜沙發近距離', file: 'gallery/g03.webp', pos: '50% 18%', mood: 'private' },
    { id: 'g04', label: '洗完澡擦頭髮', file: 'gallery/g04.webp', pos: '50% 16%', mood: 'private' },
    { id: 'g05', label: '陽台夜景開襟襯衫', file: 'gallery/g05.webp', pos: '50% 16%', mood: 'case' },
    { id: 'g06', label: '週末床邊晨光', file: 'gallery/g06.webp', pos: '50% 16%', mood: 'private' },
    { id: 'g07', label: '河岸黃昏伸手', file: 'gallery/g07.webp', pos: '50% 16%', mood: 'private' },
    { id: 'g08', label: '雨夜微濕襯衫', file: 'gallery/g08.webp', pos: '50% 16%', mood: 'case' },
    { id: 'g17', label: '裸上身做蛋餅', file: 'gallery/g17.webp', pos: '50% 16%', mood: 'private' },
    { id: 'g18', label: '深夜桌燈陪讀', file: 'gallery/g18.webp', pos: '50% 16%', mood: 'lesson' },
    { id: 'g19', label: '海邊半透白紗襯衫', file: 'gallery/g19.webp', pos: '50% 16%', mood: 'private' },
    { id: 'g20', label: '晨光伸展身材線條', file: 'gallery/g20.webp', pos: '50% 16%', mood: 'arrival' },
    { id: 'g21', label: '燭光微醺半透襯衫', file: 'gallery/g21.webp', pos: '50% 16%', mood: 'private' },
    { id: 'g22', label: '雨天窗邊閱讀', file: 'gallery/g22.webp', pos: '50% 16%', mood: 'lesson' },
    { id: 'g09', label: '沙發遞熱咖啡', file: 'gallery/g09.webp', pos: '50% 16%', mood: 'private' },
    { id: 'g10', label: '雨夜偵探社裸上身', file: 'gallery/g10.webp', pos: '52% 16%', mood: 'case' },
    { id: 'g11', label: '陽光白板教學', file: 'gallery/g11.webp', pos: '31% 16%', mood: 'lesson' },
    { id: 'g12', label: '雨夜燭光客廳', file: 'gallery/g12.webp', pos: '50% 18%', mood: 'private' },
    { id: 'g13', label: '全身精壯短褲', file: 'gallery/g13.webp', pos: '50% 14%', mood: 'private' },
    { id: 'g14', label: '偵探社報到直式', file: 'gallery/g14.webp', pos: '50% 16%', mood: 'arrival' },
    { id: 'g15', label: '並肩查案直式', file: 'gallery/g15.webp', pos: '50% 16%', mood: 'case' },
    { id: 'g16', label: '咖啡邀約直式', file: 'gallery/g16.webp', pos: '50% 16%', mood: 'private' },
    { id: 'g23', label: '偵探社方形寫真', file: 'gallery/g23.webp', pos: '50% 16%', mood: 'arrival' },
    { id: 'g24', label: '查案專注寫真', file: 'gallery/g24.webp', pos: '50% 16%', mood: 'case' },
    { id: 'g25', label: '面對面教學寫真', file: 'gallery/g25.webp', pos: '42% 16%', mood: 'lesson' },
    { id: 'g26', label: '暖光咖啡寫真', file: 'gallery/g26.webp', pos: '50% 16%', mood: 'private' }
  ];

  // One-shot 6s videos (no awkward boomerang loop! Plays once smoothly on celebration or manual tap)
  const VIDEOS = {
    arrival: ASSET_BASE + 'video/arrival.mp4',
    case: ASSET_BASE + 'video/case.mp4',
    lesson: ASSET_BASE + 'video/lesson.mp4',
    private: ASSET_BASE + 'video/private.mp4'
  };

  // 40 full story & slow-burn romance milestones (5 -> 200 questions, every 5 questions!)
  // Covers all 6 main cases + 8 romance stages from Story Bible V0.18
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

  // Fast-paced Case 1 (No fake choices! Step 1: 1-screen briefing -> Step 2: real evidence immediately)
  const CASE1_STEPS = [
    {
      id: 'brief',
      eyebrow: '序章速覽 · 第 1 步（看懂全貌）',
      title: '一份「99% 正確」的危險報告',
      pic: 'g02',
      video: 'arrival',
      huaLine: '「整間辦公室都在等下班，只有你停下來問那份 99% 到底安不安全。走，我們直接看原始資料。」',
      body: `
        <div class="card">
          <p><b>2035 年，數據之城。</b>你在企業負責 AI 專案整合，星期五傍晚收到一份「曙光計畫金融審核模組」報告——封面寫著<b>「準確率 99%，建議明天全面上線」</b>，備註卻藏著一句「試行期間仍有異常交易未被攔截」。</p>
          <p>你提出追查後，遇見受市府委託的獨立調查員<b>華</b>。你們調閱了原始 1,000 筆測試資料，華邀請你成為偵探社搭檔，一起用 <b>iPAS L22（分類評估）＋ L21（風險治理）</b>拆穿這份報告。</p>
        </div>
        <div class="evidence-box"><b>本案 3 大實戰目標（約 3–5 分鐘）</b>1. 拆穿 99% 準確率陷阱（Accuracy vs Recall）<br>2. 用 2×2 混淆矩陣揪出缺失的誤報數（FP / Precision）<br>3. 提出安全上線方案（暫緩 / 影子測試 / 人工覆核與回滾）</div>
      `,
      nextLabel: '第 2 步：直接打開第一份原始證據 →'
    },
    {
      id: 'ev1',
      eyebrow: '第一案 · 證據 1 / 3（L22402 分類模型評估）',
      title: '99% 的真相：原模型原始測試表',
      pic: 'g10',
      video: 'case',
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
      pic: 'g11',
      video: 'lesson',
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
      pic: 'g05',
      video: 'private',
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
    10: '「連對 10 題！這狀態去考四月那場試，完全穩了，考完我帶你去慶祝！」'
  };

  const WRONG_LINES = [
    '「沒事，過來一點，我把出題的陷阱指給你看——過幾題換一張新題讓你扳回一城。」',
    '「別急，練習時踩雷最划算。有我在旁邊陪你拆，這題下次一定穩。」',
    '「差一點點而已！先看下面這句解析，你已經離正解超近了。」'
  ];

  function freshState() {
    return {
      tab: 'home', // 'home' | 'sprint' | 'case1'
      focusRead: false,
      stealth: false, // 公開場合一鍵隱身模式
      motion: true, // 答對/連勝時播一次 6 秒動作影片（不鬼打牆循環）
      pinnedPic: null, // 若使用者在寫真集手動鎖定某張圖
      picIdx: 0,
      districtFilter: 'ALL',
      masteredPoints: {},
      answeredItems: {},
      wrongQueue: [],
      totalSolved: 0,
      streak: 0,
      bestStreak: 0,
      unlockedMilestones: {},
      pendingMilestone: null,
      case1Step: 0,
      case1Done: false,
      case1Answered: {}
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
    } catch {}
  }

  let state = loadState();
  let currentQ = null;
  let sprintCountInSession = 0;
  let triggerVideoOnce = null; // 單次觸發播放影片（不重複循環）

  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function galleryById(id) {
    return GALLERY.find((g) => g.id === id) || GALLERY[0];
  }

  function currentGalleryItem(preferredId) {
    if (state.pinnedPic) return galleryById(state.pinnedPic);
    if (preferredId) return galleryById(preferredId);
    return GALLERY[state.picIdx % GALLERY.length];
  }

  function advancePhoto() {
    if (!state.pinnedPic) {
      state.picIdx = (state.picIdx + 1) % GALLERY.length;
    }
  }

  function greetingByHour() {
    const h = new Date().getHours();
    if (h < 11) return '早安。咖啡剛泡好，趁早上頭腦清楚，先陪我解幾題？';
    if (h < 14) return '午休辛苦了。花 5 分鐘跟我看幾張證據，順便看看我。';
    if (h < 19) return '下午好。考點我都替你排好了，想什麼時候開始都行。';
    return '下班辛苦了。不用勉強，靠過來一點，想連刷幾題我都陪你。';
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

    if (state.wrongQueue.length && sprintCountInSession > 0 && sprintCountInSession % 3 === 0) {
      const targetBase = state.wrongQueue[0];
      const candidates = list.filter((q) => q.baseId === targetBase && q.id !== excludeItemId);
      if (candidates.length) {
        const fresh = candidates.find((q) => !state.answeredItems[q.id]) || candidates[0];
        return wrapQuestion(fresh, true);
      }
    }

    const unmasteredUnseen = list.filter((q) => !state.masteredPoints[q.baseId] && !state.answeredItems[q.id] && q.id !== excludeItemId);
    if (unmasteredUnseen.length) return wrapQuestion(unmasteredUnseen[0], false);

    const unseen = list.filter((q) => !state.answeredItems[q.id] && q.id !== excludeItemId);
    if (unseen.length) return wrapQuestion(unseen[0], false);

    const sorted = [...list].filter((q) => q.id !== excludeItemId).sort((a, b) => (state.answeredItems[a.id]?.at || 0) - (state.answeredItems[b.id]?.at || 0));
    return wrapQuestion(sorted[0] || list[0], false);
  }

  function wrapQuestion(item, isRetry) {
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
      isRetry,
      picked: null,
      correct: null,
      picId: currentGalleryItem().id,
      huaMsg: isRetry
        ? '「還記得剛才那題的陷阱嗎？我換了一張新題，這次你一定能抓到。」'
        : '「先把題幹的關鍵條件看清楚。不確定可以點開『華的 30 秒白話觀念』。」'
    };
  }

  function startSprint(filter) {
    if (filter !== undefined) state.districtFilter = filter;
    state.tab = 'sprint';
    state.pendingMilestone = null;
    triggerVideoOnce = null;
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
    const unlockedCount = Object.keys(state.unlockedMilestones).length;

    return {
      picId: currentGalleryItem().id,
      videoKey: 'arrival',
      speaker: '華 · 數據偵探社',
      caption: '「' + greetingByHour() + '」',
      html: `
        <div class="eyebrow">${state.stealth ? 'iPAS AI 應用規劃師中級 · L21＋L22 總覽' : '2035 數據之城 · 世界觀與備考全貌'}</div>
        <h1 class="scene-title">${state.stealth ? 'L21＋L22 考點總覽與練習' : '今天，和華一起拿下考點'}</h1>
        <div class="card">
          ${state.stealth ? '' : '<p><b>世界觀定位：</b>你與偵探「華」聯手調查數據之城 6 大 AI 事故。每解 5 題推進一段主線與戀愛劇情（共 40 段），同時紮實累積 <b>iPAS 中級（L21＋L22）</b>實戰力。</p>'}
          <div class="stats-row">
            <div class="stat-box"><b>${mastered} / ${BANK.totalPoints}</b><small>已攻克考點（${pct}%）</small></div>
            <div class="stat-box"><b>${state.totalSolved} 題</b><small>累計實戰 · 連勝 ${state.streak}</small></div>
            <div class="stat-box"><b>${state.stealth ? wrongCount + ' 題' : unlockedCount + ' / ' + MILESTONES.length}</b><small>${state.stealth ? '錯題待複習' : '已解鎖華的劇情'}</small></div>
          </div>
          ${!state.stealth && nextMilestone ? `<p style="font-size:13px;color:var(--gold);margin-top:6px">◇ 再解 <b>${remainToNext} 題</b>，解鎖第 ${MILESTONES.indexOf(nextMilestone) + 1} 段劇情：《${esc(nextMilestone.title)}》（${esc(nextMilestone.stage)}）</p>` : ''}
        </div>

        <div class="hero-actions">
          <button type="button" class="hero-btn primary" data-act="go-sprint:ALL">
            <b>▶ ${state.stealth ? '開始無縫連刷練習' : '開始和華無縫連刷（第 2 步直接開學）'}</b>
            <small>202 考點 · ${BANK.items.length} 道變式題，答完一鍵下一題，永不中斷</small>
          </button>
          <button type="button" class="hero-btn" data-act="go-case1">
            <b>◈ ${state.stealth ? '案例實作：分類模型評估與風險治理' : '跟華破第一案：《不可能的交易》（3–5 分鐘快讀版）'}</b>
            <small>${state.case1Done ? '已完成 · 可隨時重看 3 張原始數據表' : '2 步直達 99% 異常交易原始表、混淆矩陣與風險管控'}</small>
          </button>
        </div>

        <div class="card">
          <h2>先看全貌，想學哪一區直接點進去連刷</h2>
          <p style="font-size:13px;color:var(--muted)">L21（AI 技術與導入）＋ L22（機率統計、資料工程與應用），7 大區域、22 主題。</p>
          <div class="district-grid">
            ${BANK.districts.map((d) => {
              const st = districtStats(d.code);
              const isFocus = d.code === 'L224' || d.code === 'L212';
              return `
                <button type="button" class="district-btn ${isFocus ? 'active-area' : ''}" data-act="go-sprint:${d.code}">
                  <b>${esc(d.code)} · ${esc(d.name)}</b>
                  <small>${esc(d.desc)}</small>
                  <span class="pill">已攻克 ${st.done} / ${st.total} 考點 · 開刷 →</span>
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
    if (!ms || state.stealth) {
      state.pendingMilestone = null;
      return renderSprint();
    }
    const picked = state.unlockedMilestones[ms.at]?.choiceIdx;
    return {
      picId: ms.pic,
      videoKey: 'private',
      speaker: '華 · ' + ms.stage + '（累計 ' + ms.at + ' 題）',
      caption: '「辛苦了，喘口氣再繼續。這段時間只屬於我們。」',
      html: `
        <div class="milestone-card">
          <div class="eyebrow">★ 劇情解鎖 · ${esc(ms.stage)}</div>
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
    if (state.pendingMilestone && !state.stealth) return renderMilestone();
    if (!currentQ) currentQ = pickNextQuestion(null);
    const q = currentQ.item;
    const topicObj = BANK.topics.find((t) => t.id === q.topic);
    const distObj = BANK.districts.find((d) => d.code === q.group);
    const letters = ['A', 'B', 'C', 'D'];
    const correctIndex = letters.indexOf(q.correct);
    const nextMs = MILESTONES.find((m) => !state.unlockedMilestones[m.at]);
    const toNext = nextMs ? Math.max(1, nextMs.at - state.totalSolved) : null;
    const videoKey = currentQ.picked === null ? 'case' : currentQ.correct ? 'private' : 'lesson';

    const filters = [
      { id: 'ALL', label: '全部綜合' },
      { id: 'L21', label: '只刷 L21' },
      { id: 'L22', label: '只刷 L22' },
      ...BANK.districts.map((d) => ({ id: d.code, label: d.name }))
    ];

    return {
      picId: currentQ.picId,
      videoKey,
      speaker: currentQ.picked === null ? '華 · 並肩查案中' : currentQ.correct ? '華 · 心動誇獎' : '華 · 陪你拆題',
      caption: currentQ.huaMsg,
      html: `
        <div class="filter-row" aria-label="切換學習範圍">
          ${filters.map((f) => `<button type="button" class="filter-chip ${state.districtFilter === f.id ? 'active' : ''}" data-act="set-filter:${f.id}">${esc(f.label)}</button>`).join('')}
        </div>
        <div class="progress-strip">
          <span><b>${esc(q.topic)}</b> · ${esc(distObj?.name || q.group)} · ${esc(topicObj?.name || '')}</span>
          <span>連勝 <b>${state.streak}</b>${!state.stealth && toNext ? ` · 再 ${toNext} 題解鎖新劇情` : ''}</span>
        </div>
        <div class="card">
          <div class="eyebrow">${currentQ.isRetry ? '↺ 錯題回馬槍（換一張變式重戰）' : '考點：' + esc(q.name)}</div>
          ${q.lesson ? `
            <details class="hint-box">
              <summary>${state.stealth ? '展開 30 秒核心觀念提示' : '先看華的 30 秒白話觀念（想先學再答就點開）'}</summary>
              <p>${state.stealth ? esc(q.lesson) : '華：「' + esc(q.lesson) + '」'}</p>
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
      picId: st.pic,
      videoKey: st.video,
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
                <b>${isRight ? '✓ 證據判讀命中！' : '關鍵提示（可直接點正確答案確認）'}</b>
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
        <p>共 <b>7 大區域 · 22 主題 · ${BANK.totalPoints} 考點 · ${BANK.items.length} 道非封存變式題</b>。點任一區域馬上開始連刷。</p>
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

  function encodeSave() {
    try {
      const json = JSON.stringify(state);
      return btoa(unescape(encodeURIComponent(json)));
    } catch { return ''; }
  }

  function openHuaDrawer() {
    const unlocked = MILESTONES.filter((m) => state.totalSolved >= m.at || state.unlockedMilestones[m.at]);
    $('drawer-title').textContent = '華的寫真集（26 張）· 劇情重播 · 存檔備份';
    $('drawer-body').innerHTML = `
      <div class="card">
        <h2>顯示與互動設定</h2>
        <div class="choice-list">
          <button type="button" class="choice-btn ${state.stealth ? 'picked' : ''}" data-act="toggle-stealth">${state.stealth ? '✓ 公開場合隱身模式：開（華已完全隱藏）' : '公開場合隱身模式：關（顯示華陪伴）'}</button>
          <button type="button" class="choice-btn ${state.motion ? 'picked' : ''}" data-act="toggle-motion">${state.motion ? '✓ 答對／連勝播一次 6 秒動作（不鬼打牆回放）' : '動態演出：關（純 26 張寫真輪播）'}</button>
          <button type="button" class="choice-btn ${!state.pinnedPic ? 'picked' : ''}" data-act="pin-pic:AUTO">${!state.pinnedPic ? '✓ 26 張寫真自動輪播（每題換新圖）' : '恢復 26 張寫真自動輪播'}</button>
        </div>
      </div>

      <div class="card">
        <h2>華的 26 張寫真集（點一下鎖定陪伴／再點可全螢幕看）</h2>
        <div class="gallery-grid">
          ${GALLERY.map((g) => `
            <button type="button" class="gallery-card ${state.pinnedPic === g.id ? 'active-pic' : ''}" data-act="pin-pic:${g.id}">
              <img src="${ASSET_BASE + g.file}" alt="${esc(g.label)}" loading="lazy" style="object-position:${g.pos}">
              <span>${esc(g.label)}</span>
            </button>
          `).join('')}
        </div>
      </div>

      <div class="card">
        <h2>劇情目錄與重播（已解鎖 ${unlocked.length} / ${MILESTONES.length} 段，不洗考點進度）</h2>
        <p style="font-size:12.5px;color:var(--muted)">涵蓋六大案件＋華的 8 階段慢熱戀愛（每 5 題一路解鎖到 200 題）。點「重溫」可隨時跳回該段互動。</p>
        ${unlocked.length ? unlocked.map((m) => `
          <div class="story-row">
            <div><b>${esc(m.title)}</b><small>${esc(m.stage)} · 第 ${m.at} 題解鎖</small></div>
            <button type="button" data-act="replay-ms:${m.at}">重溫</button>
          </div>
        `).join('') : '<p style="color:var(--muted);font-size:13px">累計解完第 5 題即解鎖第 1 段劇情！</p>'}
      </div>

      <div class="card">
        <h2>存檔備份與跨裝置還原</h2>
        <p style="font-size:12.5px;color:var(--muted)">換手機或清快取前可複製下方存檔碼保存；貼上舊存檔碼即可瞬間還原所有進度。</p>
        <textarea id="save-code-input" class="save-code-box" readonly>${esc(encodeSave())}</textarea>
        <div class="choice-list">
          <button type="button" class="secondary" data-act="copy-save">一鍵複製我的存檔碼</button>
          <button type="button" class="secondary" data-act="import-save">貼上存檔碼還原進度</button>
          <button type="button" class="secondary" data-act="reset-story-only">只重玩第一案劇情（保留 202 考點進度）</button>
          <button type="button" class="secondary" data-act="reset-all">清除全部本機進度（從頭開始）</button>
        </div>
      </div>
    `;
    $('drawer').showModal();
  }

  function render() {
    if (IS_STANDALONE) $('live-return').classList.add('hidden');
    const stealthBtn = $('btn-stealth');
    if (stealthBtn) {
      stealthBtn.classList.toggle('active', !!state.stealth);
      stealthBtn.textContent = state.stealth ? '顯示華' : '隱身';
    }
    const brandEl = document.querySelector('.brand');
    if (brandEl) brandEl.textContent = state.stealth ? 'iPAS 中級備考' : '數據偵探社';

    const view = state.tab === 'sprint' ? renderSprint() : state.tab === 'case1' ? renderCase1() : renderHome();
    const gItem = currentGalleryItem(view.picId);
    const photoUrl = ASSET_BASE + gItem.file;
    const photoPos = gItem.pos || '50% 16%';
    const playVideoUrl = !state.stealth && state.motion && triggerVideoOnce && VIDEOS[triggerVideoOnce] ? VIDEOS[triggerVideoOnce] : null;
    // Consume one-shot trigger so video plays once and doesn't boomerang-loop
    triggerVideoOnce = null;

    const mediaHtml = playVideoUrl
      ? `<video class="stage-photo" src="${playVideoUrl}" poster="${photoUrl}" autoplay muted playsinline preload="auto" style="--photo-pos:${photoPos}" data-act="photo:${photoUrl}"></video>`
      : `<img class="stage-photo" src="${photoUrl}" alt="${esc(view.speaker)}" style="--photo-pos:${photoPos}" data-act="photo:${photoUrl}">`;

    $('top-chapter').textContent = state.tab === 'sprint'
      ? `無縫連刷 · ${totalMastered()}/${BANK.totalPoints} 考點`
      : state.tab === 'case1'
        ? (state.stealth ? '案例實作 · 分類與風險' : '第一案 · 不可能的交易')
        : `全貌總覽 · ${totalMastered()}/${BANK.totalPoints} 考點`;

    $('app').innerHTML = `
      <div class="shell ${state.focusRead ? 'focus-read' : ''} ${state.stealth ? 'stealth' : ''}">
        <aside class="stage-col" aria-label="華與目前場景">
          <div class="stage-photo-wrap">
            ${mediaHtml}
            <div class="stage-actions">
              <button type="button" data-act="next-pic">換張華</button>
              <button type="button" data-act="play-once:${view.videoKey || 'private'}">▶ 播動作</button>
              <button type="button" data-act="photo:${photoUrl}">放大</button>
            </div>
          </div>
          <div class="stage-caption">
            <small>${esc(view.speaker)} · ${esc(gItem.label)}</small>
            ${esc(view.caption)}
          </div>
        </aside>
        <section class="story-col">${view.html}</section>
      </div>
    `;

    $('bottom-bar').innerHTML = `
      <button type="button" class="${state.tab === 'home' ? 'active' : ''}" data-act="go-home">◇ 全貌</button>
      <button type="button" class="${state.tab === 'sprint' ? 'active' : ''}" data-act="go-sprint">▶ 無縫連刷</button>
      <button type="button" class="${state.tab === 'case1' ? 'active' : ''}" data-act="go-case1">◈ ${state.stealth ? '實作案例' : '第一案'}</button>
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
    if (cmd === 'toggle-stealth') { state.stealth = !state.stealth; saveState(); if ($('drawer').open) openHuaDrawer(); render(); return; }
    if (cmd === 'toggle-motion') { state.motion = !state.motion; saveState(); openHuaDrawer(); render(); return; }
    if (cmd === 'next-pic') { state.pinnedPic = null; state.picIdx = (state.picIdx + 1) % GALLERY.length; if (currentQ) currentQ.picId = GALLERY[state.picIdx].id; saveState(); render(); return; }
    if (cmd === 'play-once') { triggerVideoOnce = a || 'private'; render(); return; }
    if (cmd === 'pin-pic') {
      if (a === 'AUTO') { state.pinnedPic = null; }
      else if (state.pinnedPic === a) { $('photo-img').src = ASSET_BASE + galleryById(a).file; $('photo-modal').showModal(); return; }
      else { state.pinnedPic = a; }
      saveState(); openHuaDrawer(); render(); return;
    }
    if (cmd === 'replay-ms') {
      state.stealth = false;
      state.tab = 'sprint';
      state.pendingMilestone = Number(a);
      triggerVideoOnce = 'private';
      $('drawer').close();
      saveState(); render(); scrollTop(); return;
    }
    if (cmd === 'photo') { $('photo-img').src = btn.dataset.act.slice(6); $('photo-modal').showModal(); return; }

    if (cmd === 'copy-save') {
      const code = encodeSave();
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(code).catch(() => {});
      btn.textContent = '✓ 已複製存檔碼！可貼到記事本保存';
      return;
    }
    if (cmd === 'import-save') {
      const raw = prompt('請貼上先前複製的存檔碼：');
      if (!raw) return;
      try {
        const parsed = JSON.parse(decodeURIComponent(escape(atob(raw.trim()))));
        if (!parsed || typeof parsed.totalSolved !== 'number') throw new Error('invalid');
        state = Object.assign(freshState(), parsed);
        currentQ = null;
        saveState();
        $('drawer').close();
        render();
        scrollTop();
      } catch {
        alert('存檔碼格式不正確，請確認是否完整複製。');
      }
      return;
    }
    if (cmd === 'reset-story-only') {
      state.case1Step = 0; state.case1Done = false; state.case1Answered = {};
      state.tab = 'case1'; state.pendingMilestone = null;
      saveState(); $('drawer').close(); render(); scrollTop(); return;
    }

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
        // Play a celebratory 6s video ONCE on streaks (3, 5, 8, 10...) without looping!
        if (state.streak > 0 && state.streak % 3 === 0) triggerVideoOnce = 'private';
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
      const hit = MILESTONES.find((m) => state.totalSolved >= m.at && !state.unlockedMilestones[m.at]);
      if (hit && state.pendingMilestone !== hit.at && !state.stealth) {
        state.pendingMilestone = hit.at;
        triggerVideoOnce = 'private';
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
  if ($('btn-stealth')) $('btn-stealth').onclick = () => { state.stealth = !state.stealth; saveState(); render(); };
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
