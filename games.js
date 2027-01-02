/*
 * ゲーム一覧（サイトに常に表示される「組み込みゲーム」）
 *
 * ■ ゲームを追加する
 *   1. games/<id>/index.html にゲームを置く
 *   2. 下の配列に 1 件追加する
 *
 * ■ ゲームを削除する
 *   1. 下の配列から該当行を消す
 *   2. games/<id>/ フォルダを消す
 *
 * ゲームの中身を更新したら、スマホの古いキャッシュを使わせないための番号の更新が必要です。
 * 公開前に python3 tools/build.py --bump を動かせば、番号と versions.js がまとめてそろいます。
 *
 * サイト上の「管理」画面からも追加・削除できます（その場合はこのブラウザだけに保存されます）。
 */
window.GAMES_VERSION = "344";

/* 管理画面のパスワード（SHA-256 ハッシュ。パスワードそのものは書かない）
 * 変更するには: "mini-game-arcade:" + 新しいパスワード を SHA-256 にかけた値に置き換える */
window.ADMIN_PASSWORD_HASH = "c7793f384cf22b066d54f9b21c81c3cb8ef8c240488cfd3654c551c5dc2c0534";

window.GAMES = [
  {
    id: "golden-egg-chase-king",
    title: "Golden Egg Chase King",
    description: "牧場を駆け回る金の卵を追いかけろ！60秒でコンボをつなげてハイスコアを狙う。",
    path: "games/golden-egg-chase-king/index.html",
    emoji: "🥚",
    color: "#7cc24a",
    accent: "#ffc928"
  },
  {
    id: "fart-candle-king",
    title: "Fart Candle King",
    description: "誕生日の歌が終わるまでに、おならでロウソクを全部消せ！ガマンしすぎるとガス爆発で宇宙まで飛ぶ、3Dおバカパーティー。全10面。",
    path: "games/fart-candle-king/index.html",
    emoji: "🕯️",
    color: "#2d1838",
    accent: "#ff5a8f"
  },
  {
    id: "30-second-panic-king",
    title: "30 Second Panic King",
    description: "時計は3秒で消える。30.00秒だと思った瞬間にSTOP！いちばん近い人の勝ち。",
    path: "games/30-second-panic-king/index.html",
    emoji: "⏱️",
    color: "#1d1147",
    accent: "#ffd400"
  },
  {
    id: "frypan-ronin",
    title: "Frypan Ronin",
    description: "フライパン一本で台所に押し寄せる敵をぶっ飛ばせ！叩く・蹴る・受ける・避けるのコンボアクション。",
    path: "games/frypan-ronin/index.html",
    emoji: "🍳",
    color: "#1a2027",
    accent: "#00bfdc"
  },
  {
    id: "nonsense-barber",
    title: "ナンセンス理髪店",
    description: "ネギを刺せ？ちょんまげ？無茶な注文に応えて髪を仕上げ、5日間で伝説の店を目指せ！",
    path: "games/nonsense-barber/index.html",
    emoji: "💈",
    color: "#de3340",
    accent: "#edf3f8"
  },
  {
    id: "sky-slide-king",
    title: "Sky Slide King",
    description: "天空の浮き輪スライダーを滑り降りろ！タイム・飛距離・AIレース・親子対戦で遊べる3Dスライダー。",
    path: "games/sky-slide-king/index.html",
    emoji: "🛟",
    color: "#1e6fd9",
    accent: "#9fe3ff"
  },
  {
    id: "shoe-kick-king",
    title: "靴飛ばし王",
    description: "長押しでパワーをためて靴を蹴り飛ばせ！誰が一番遠くまで飛ばせるか勝負。",
    path: "games/shoe-kick-king/index.html",
    emoji: "👟",
    color: "#2f7d32",
    accent: "#ffd23d"
  },
  {
    id: "croc-jaw-king",
    title: "Croc Jaw King",
    description: "巨大ワニと一本勝負！銛を投げて巻き上げ、顎が開いたら顎打ちで仕留めろ。",
    path: "games/croc-jaw-king/index.html",
    emoji: "🐊",
    color: "#2e4a2b",
    accent: "#9be36b"
  },
  {
    id: "slap-king",
    title: "SLAP KING",
    description: "ビンタ王決定戦！連勝で強敵が出るKING MODEと、飛距離を競うFLY MODE。",
    path: "games/slap-king/index.html",
    emoji: "✋",
    color: "#c2185b",
    accent: "#ffd0e0"
  },
  {
    id: "tuna-spear-king",
    title: "Tuna Spear King",
    description: "巨大マグロと一本勝負！狙って銛を投げ、船ごと引きずられる前に巻き上げろ。",
    path: "games/tuna-spear-king/index.html",
    emoji: "🐟",
    color: "#0b3c6e",
    accent: "#5ad1ff"
  },
  {
    id: "slippery-log-king",
    title: "Slippery Log King",
    description: "ツルツルの丸太を走り抜けて最後の旗をつかめ！左右スライドでバランスを保とう。",
    path: "games/slippery-log-king/index.html",
    emoji: "🪵",
    color: "#6d4c2f",
    accent: "#ffcf6b"
  },
  {
    id: "toilet-panic-king",
    title: "Toilet Panic King",
    description: "月まで踏ん張れ！ためて発射を連続して空高く。ギリギリを攻めるほどコンボアップ。",
    path: "games/toilet-panic-king/index.html",
    emoji: "🚽",
    color: "#26355f",
    accent: "#ffe066"
  },
  {
    id: "kyuri-card-game",
    title: "キュウリ斬りトランプ",
    description: "夜の和食カウンターでトランプを投げ、キュウリを注文どおりにスライス。目指せAAAの一皿。",
    path: "games/kyuri-card-game/index.html",
    emoji: "🥒",
    color: "#2e7d4f",
    accent: "#c8f2a0"
  },
  {
    id: "smoke-ring-bar",
    title: "スモークリング・バー",
    description: "押して吸って、離して輪を吐く。小さい輪で大きい輪をくぐらせて金の輪を狙え。",
    path: "games/smoke-ring-bar/index.html",
    emoji: "💨",
    color: "#3a2a24",
    accent: "#f2c48d"
  },
  {
    id: "plane-landing-king",
    title: "Plane Landing King",
    description: "着陸は真剣、滑走路はふざけている。草原から空母、夜の摩天楼、雲上の王宮まで、3Dの空をぴったり降りろ。",
    path: "games/plane-landing-king/index.html",
    emoji: "✈️",
    color: "#2b4f7a",
    accent: "#ffb547"
  },
  {
    id: "burger-tower",
    title: "BURGER TOWER",
    description: "タップで具をぴったり重ねて天空の100段へ！できたバーガーは図鑑に集まる。",
    path: "games/burger-tower/index.html",
    emoji: "🍔",
    color: "#e0662d",
    accent: "#ffd36b"
  },
  {
    id: "fuwafuwa-rocket-king",
    title: "ふわふわロケット KING",
    description: "長押しで力をため、離して発射！ふわふわロケットでどこまで高く行けるか。",
    path: "games/fuwafuwa-rocket-king/index.html",
    emoji: "🚀",
    color: "#3b3f9e",
    accent: "#ffb3e6"
  },
  {
    id: "chicken-race",
    title: "チキンレース",
    description: "崖のふちに一番近く止まった人の勝ち！ブレーキのタイミングで勝負する度胸ゲーム。",
    path: "games/chicken-race/index.html",
    emoji: "🚗",
    color: "#b23a2a",
    accent: "#ffd166"
  },
  {
    id: "kangaroo-fight-king",
    title: "Kangaroo Fight King",
    description: "ふさふさ3Dカンガルーのボクシング！パンチ・キック・見切り・必殺RUSHで王座へ。場外KOもリプレイも。",
    path: "games/kangaroo-fight-king/index.html",
    emoji: "🦘",
    color: "#8a4b1f",
    accent: "#ffc078",
    noAudioHelper: true
  },
  {
    id: "hanataba-darts",
    title: "花束ダーツ",
    description: "花を選んで上にスワイプ、花束に投げて刺そう。注文どおりの花束を作れ。",
    path: "games/hanataba-darts/index.html",
    emoji: "💐",
    color: "#b8406a",
    accent: "#ffd6e5"
  },
  {
    id: "shoot-king",
    title: "SHOOT KING",
    description: "タップでシュート！クセのあるゴールキーパーたちの弱点を見抜いてゴールを決めろ。",
    path: "games/shoot-king/index.html",
    emoji: "⚽",
    color: "#1f7a3d",
    accent: "#e9ff70"
  },
  {
    id: "downhill-king",
    title: "Downhill King",
    description: "草原・紅葉・雪山・峡谷・嵐の峰、5つのコースを駆け下りろ！3位以内で次の山が解放されるダウンヒルレース。",
    path: "games/downhill-king/index.html",
    emoji: "🚵",
    color: "#2f6d3a",
    accent: "#ffd23d"
  },
  {
    id: "one-noodle-king",
    title: "ONE NOODLE KING",
    description: "一杯に一本だけの長寿麺を、切らずに最後まですすりきれ！長押しの加減が勝負。",
    path: "games/one-noodle-king/index.html",
    emoji: "🍜",
    color: "#b8322a",
    accent: "#ffe0a3"
  },
  {
    id: "bounce-king",
    title: "Bounce King",
    description: "トランポリンでリングに合わせてタップ！5回バウンドでパワーをためて、どこまで遠くへ飛べるか挑戦。",
    path: "games/bounce-king/index.html",
    emoji: "🤸",
    color: "#43b3ff",
    accent: "#ffd23f"
  },
  {
    id: "cliff-fly",
    title: "CLIFF FLY",
    description: "長押しで助走、崖ぎわで跳んで滑空！風と上昇気流にのって、どこまで遠くへ飛べるか挑戦。",
    path: "games/cliff-fly/index.html",
    emoji: "🪂",
    color: "#3a7bd5",
    accent: "#ffd23f"
  },
  {
    id: "gyro-spin-king",
    title: "GYRO SPIN KING",
    description: "巨大リングの中で回転！30秒で何回転できる？速すぎるとバランスを失う人間ジャイロ回転王。",
    path: "games/gyro-spin-king/index.html",
    emoji: "🎡",
    color: "#5b2a86",
    accent: "#ffcf4a"
  },
  {
    id: "slap-king-usa",
    title: "SLAP KING USA",
    description: "力をためて、狙って、一気にスワイプ！自分の一撃で会場全体を爆発させろ。",
    path: "games/slap-king-usa/index.html",
    emoji: "🇺🇸",
    color: "#1d3a8a",
    accent: "#e8344e"
  },
  {
    id: "flap",
    title: "FLAP! ハエたたき",
    description: "たった30秒。飛び回るハエを何匹たたける？コンボと命中率で称号が決まる。",
    path: "games/flap/index.html",
    emoji: "🪰",
    color: "#d8483f",
    accent: "#fff3c4"
  },
  {
    id: "toro-king",
    title: "TORO KING",
    description: "突進する猛牛をギリギリでかわせ！マントで誘導しながら何回連続で避けられるか。",
    path: "games/toro-king/index.html",
    emoji: "🐂",
    color: "#b3201f",
    accent: "#ffcc33"
  },
  {
    id: "dodge-king",
    title: "DODGE KING",
    description: "避けろ！捕れ！投げ返せ！ 個性派8チームに挑む本格3Dドッジボール。金色のタイミングで投げ、神キャッチで必殺FIRE BALL。勝った相手には「鬼」で再挑戦。連勝モードとリプレイつき。",
    path: "games/dodge-king/index.html",
    emoji: "🏐",
    color: "#1f6f8b",
    accent: "#ff7a3d"
  },
  {
    id: "popcorn-panic-king",
    title: "Popcorn Panic King",
    description: "ポップコーン屋を切り盛りしろ！バターからキュウリ味まで、お客さんの好みに合わせて作って売りまくれ。",
    path: "games/popcorn-panic-king/index.html",
    emoji: "🍿",
    color: "#c0392b",
    accent: "#ffe066"
  },
  {
    id: "boulder-king",
    title: "BOULDER KING",
    description: "タップでホールドに手を伸ばし、重心とスタミナを管理しながら頂上をつかめ！ボルダリングゲーム。",
    path: "games/boulder-king/index.html",
    emoji: "🧗",
    color: "#4a5d3a",
    accent: "#ff9f43"
  },
  {
    id: "tokyo-sky-king",
    title: "TOKYO SKY KING",
    description: "ビルの谷間をすり抜けて羽田に降りろ！X-100で地球一周、飛行ロボSG-1で宇宙の衛星バトルも。",
    path: "games/tokyo-sky-king/index.html",
    emoji: "🗼",
    color: "#1b2f5c",
    accent: "#ff8a3d"
  },
  {
    id: "bottle-spin-king",
    title: "BOTTLE SPIN KING",
    description: "スワイプして瓶を回せ！狙ったマスに倒すソロと、2〜6人で遊べるパーティーモード。",
    path: "games/bottle-spin-king/index.html",
    emoji: "🍾",
    color: "#2b7a4b",
    accent: "#ffd23f"
  },
  {
    id: "sky-tree-king",
    title: "SKY TREE KING",
    description: "大きな木を登れ、雲を越えろ、月の上まで！枝から枝へジャンプして発見アルバムを埋めよう。",
    path: "games/sky-tree-king/index.html",
    emoji: "🌳",
    color: "#2f7d4a",
    accent: "#ffe27a"
  },
  {
    id: "swing-board-king",
    title: "SWING BOARD KING",
    description: "揺れるボードの上で体重移動！何秒乗っていられる？耐久・トリック・親子対決の3モード。",
    path: "games/swing-board-king/index.html",
    emoji: "🛹",
    color: "#7b3fa0",
    accent: "#ffd23f"
  },
  {
    id: "hurdles-400m",
    title: "400mハードル 決勝",
    description: "スタジアムのトラックを一人称で疾走！10台のハードルを跳び越え、スタミナを残して表彰台を狙え。",
    path: "games/hurdles-400m/index.html",
    emoji: "🏃",
    color: "#b5382c",
    accent: "#ffe066"
  },
  {
    id: "javelin",
    title: "やり投げ 決勝 2X",
    description: "夜のスタジアムで8人の決勝！連打で助走、長押しで角度を決めて投てき。3投のベストでメダルを争え。",
    path: "games/javelin/index.html",
    emoji: "🎯",
    color: "#0d1d3a",
    accent: "#ffc83d"
  },
  {
    id: "diving-10m",
    title: "10m高飛び込み 決勝",
    description: "タイミングよく踏み切り、長押しで回転、離して真っすぐ入水！審判7人が採点するオリンピック形式の決勝。",
    path: "games/diving-10m/index.html",
    emoji: "🤿",
    color: "#0f5d8c",
    accent: "#7fe3ff"
  },
  {
    id: "fuji-earth-dive-king",
    title: "FUJI EARTH DIVE KING",
    description: "富士山の上空から火口へ飛び込み、地球の中心6,371kmをめざす3Dダイブ！ひび岩を砕き、紙一重でかわして無敵の流星ダイブを発動。洞窟には宝箱とおかしな住人が待つ",
    path: "games/fuji-earth-dive-king/index.html",
    noAudioHelper: true,
    emoji: "🌋",
    color: "#7a2a1e",
    accent: "#ffc83d"
  },
  {
    id: "slap-spin-king",
    title: "SLAP SPIN KING",
    description: "回転する腕ガードのすき間を見切ってビンタ！ヘリコプター化やタコ化など、ハプニング満載のタイミングゲーム。",
    path: "games/slap-spin-king/index.html",
    emoji: "🌀",
    color: "#8a1f6a",
    accent: "#ffd23f"
  },
  {
    id: "cliff-descent-king",
    title: "CLIFF DESCENT KING",
    description: "乗客18人を乗せたバスで断崖絶壁を時速100kmで駆け下りる3D爆走ゲーム！ブレーキはちょん押しだけ。崖ぎわ走行・ドリフト・ギリギリのすれ違いで最高ランクAAAを目指そう。運転席視点あり。",
    path: "games/cliff-descent-king/index.html",
    emoji: "🚌",
    color: "#3a4a52",
    accent: "#ffb020"
  },
  {
    id: "durian-catch-king",
    title: "DURIAN CATCH KING",
    description: "高さ51mの木から落ちるドリアンを麻袋でキャッチ！落ちる瞬間に振り出して包み込め。",
    path: "games/durian-catch-king/index.html",
    emoji: "🍈",
    color: "#1f3a2a",
    accent: "#c8e04a"
  },
  {
    id: "honey-cliff-king",
    title: "HONEY CLIFF KING",
    description: "崖にぶら下がって命がけの蜂蜜採り。欲張るほど帰れなくなる、ロープアクション。",
    path: "games/honey-cliff-king/index.html",
    emoji: "🍯",
    color: "#6a4a1a",
    accent: "#ffc23d"
  },
  {
    id: "drill-earth-king",
    title: "DRILL EARTH KING",
    description: "ドリルで地球を掘り進め！燃料と熱を管理し、コンボでDRILL FEVER。資源を集めて最深記録へ。",
    path: "games/drill-earth-king/index.html",
    emoji: "⛏️",
    color: "#3a2a20",
    accent: "#ff8a3d"
  },
  {
    id: "tenwari-ronin",
    title: "天割り浪人",
    description: "夜空から降る隕石を斬撃・突進・天割りで斬り払え！七つの地を旅する3D浪人アクション。見切りと連撃でAAAランクを目指せ。",
    path: "games/tenwari-ronin/index.html",
    emoji: "⚔️",
    color: "#141a33",
    accent: "#e0263f"
  },
  {
    id: "sky-wire-king",
    title: "SKY WIRE KING",
    description: "地上300mの超高層ビル綱渡り！バランス棒を傾けて突風に耐え、一本のワイヤーを渡りきれ。",
    path: "games/sky-wire-king/index.html",
    emoji: "🏙️",
    color: "#0b1230",
    accent: "#ffd23f"
  },
  {
    id: "pasta-snap-king",
    title: "PASTA SNAP KING",
    description: "スパゲッティ1本を、ど真ん中でパキッと割れ！ツイストモードでは予想外のバラバラ大惨事も。",
    path: "games/pasta-snap-king/index.html",
    emoji: "🍝",
    color: "#FFF1D2",
    accent: "#E5452B"
  },
  {
    id: "hair-cut-king",
    title: "HAIR CUT KING",
    description: "前髪をまっすぐ切りそろえろ！切りすぎると大泣き、完璧ならドヤ顔。鏡チェックで結果は一目瞭然。",
    path: "games/hair-cut-king/index.html",
    emoji: "✂️",
    color: "#1d6f66",
    accent: "#ff3d6e"
  },
  {
    id: "happiness-gun-king",
    title: "HAPPINESS GUN KING",
    description: "落ち込んだ人を撃って笑顔にしろ！昼の大通りから年末イルミネーションまで5ステージ。頭の上のマークに合わせて、4つの銃を持ち替えよう。目標の人数を笑顔にして★を3つ集めろ。",
    path: "games/happiness-gun-king/index.html",
    emoji: "😄",
    color: "#3a96fa",
    accent: "#ffe14d"
  },
  {
    id: "buttobi-king-queue",
    title: "ぶっとびKING 大行列編",
    description: "連打で助走、リングが重なる瞬間にタップして全力シュート！800人の大行列を何人ぶっとばせるか。",
    path: "games/buttobi-king-queue/index.html",
    emoji: "⚽",
    color: "#16602f",
    accent: "#ffd23f"
  },
  {
    id: "draw-roll-king",
    title: "DRAW & ROLL KING",
    description: "自分で描いた乗り物でコースを走れ！形と車輪の位置が走りを決める。バランスとブーストで3つのコースを攻略。",
    path: "games/draw-roll-king/index.html",
    emoji: "🛞",
    color: "#2b2560",
    accent: "#ffd84a"
  },
  {
    id: "dance-sync-king",
    title: "DANCE SYNC KING",
    description: "ビートに合わせてダンスをシンクロさせろ！ロボットか美女ダンサー（MUSE）を選んで、タイミングよく決めるリズムダンスゲーム。",
    path: "games/dance-sync-king/index.html",
    emoji: "💃",
    color: "#1a1440",
    accent: "#ff4fd8"
  },
  {
    id: "wig-panic-king",
    title: "WIG PANIC KING",
    description: "カツラを守れ！でも守っていることは絶対にバレるな！突風・鳥・ジェットコースター・巨大扇風機に150秒耐える爆笑サバイバル。",
    path: "games/wig-panic-king/index.html",
    emoji: "💇",
    color: "#2a2358",
    accent: "#ffb21f"
  },
  {
    id: "natto-chaos-king",
    title: "NATTO CHAOS KING",
    description: "納豆を混ぜて粘りを出し、糸をどこまでも伸ばせ！街も空も宇宙も巻き込む大混乱。限界を超えたら…どんな結末が待っている？",
    path: "games/natto-chaos-king/index.html",
    emoji: "🫘",
    color: "#2b1b5a",
    accent: "#ffd23f"
  },
  {
    id: "data-leak-king",
    title: "DATA LEAK KING",
    description: "たった1通の誤送信から、地球がログイン画面になるまで。瞬間判断・ドラッグ救出・連打阻止で情報漏えいの大惨事を食い止めろ！",
    path: "games/data-leak-king/index.html",
    emoji: "📧",
    color: "#0d1230",
    accent: "#ffd60a"
  },
  {
    id: "pig-slice-king",
    title: "PIG SLICE KING",
    description: "どんな刀でも描け。自分で振れ。常識を斬れ。自分で描いた刀でブタを斬る、カオスな試し斬りゲーム。",
    path: "games/pig-slice-king/index.html",
    emoji: "🐷",
    color: "#3a1020",
    accent: "#f39aac"
  },
  {
    id: "draw-throw-king",
    title: "DRAW & THROW KING",
    description: "描いた落書きが、物理で飛ぶ。線1本でもOK。描いて、引っぱって、離すだけ。速さも破壊力も桁違いのカオス投てきゲーム。",
    path: "games/draw-throw-king/index.html",
    emoji: "🎯",
    color: "#1c2a4a",
    accent: "#ffcf3a"
  },
  {
    id: "raijin-x1-dam",
    title: "RAIJIN X1 ダムアタック",
    description: "高さ58m・傾斜78°の絶壁ダムを駆け上がれ！連打で加速、頂上ギリギリで蹴って宙を舞い、回転を決めて滑り降りる3Dアクション。",
    path: "games/raijin-x1-dam/index.html",
    emoji: "⚡",
    color: "#0b1a2a",
    accent: "#38e0ff"
  },
  {
    id: "suika-band",
    title: "スイカに輪ゴム、どこまで巻ける？",
    description: "スイカに輪ゴムを1本ずつ巻いていく。割れる前にやめれば記録、割れたらゼロ。限界は毎回ちがう度胸試しチキンレース。",
    path: "games/suika-band/index.html",
    emoji: "🍉",
    color: "#14532d",
    accent: "#ff4d5e"
  },
  {
    id: "mosquito-room",
    title: "蚊を倒したかっただけなのに",
    description: "タップで蚊を退治。倒すほど武器は鉛筆、スリッパ、フライパン、打ち上げ花火へと大げさになり、部屋はボロボロに。女王蚊が待つ3夜の挑戦と、こわした物の図鑑つき。被害額はいくら？",
    path: "games/mosquito-room/index.html",
    emoji: "🏚️",
    color: "#2a2438",
    accent: "#ffcf4a"
  },
  {
    id: "moon-slice-king",
    title: "月斬り王 MOON SLICE KING",
    description: "落書きした線が、そのまま月の切り口になる。刀を描いて、光る輪が重なる瞬間にスワイプで一刀両断。溶岩、月見たまご、バームクーヘン…月の中身は15種。十五夜の道、連斬、自由斬り。",
    path: "games/moon-slice-king/index.html",
    noAudioHelper: true,
    emoji: "🌕",
    color: "#0c1030",
    accent: "#f6e27a"
  },
  {
    id: "giant-swing-king",
    title: "GIANT SWING KING",
    description: "巨大ブランコを漕いで加速し、最高のタイミングで手を離して遠くへ飛べ！ぶんぶん回る遠心力の勢いを味方につける、タイミング勝負。",
    path: "games/giant-swing-king/index.html",
    emoji: "🎪",
    color: "#1d1b2f",
    accent: "#ffb347"
  },
  {
    id: "high-bar-king",
    title: "HIGH BAR KING 鉄棒飛翔王",
    description: "回れ！飛べ！掴め！鉄棒の大車輪で勢いをつけ、空中で宙返り・ひねりを決めて次の鉄棒をキャッチ。限界速度で空を駆ける3Dアクション。",
    path: "games/high-bar-king/index.html",
    emoji: "🤸",
    color: "#14284a",
    accent: "#ffcf3a"
  },
  {
    id: "eyelash-king",
    title: "Eyelash King つけまつげ王",
    description: "その1mmが、運命を変える。お客さんの目につけまつげを貼る、ミリ単位の職人ゲーム。ズレ具合で点数とカオススコアが決まる。",
    path: "games/eyelash-king/index.html",
    emoji: "👁️",
    color: "#3a1030",
    accent: "#ff7ab8"
  },
  {
    id: "long-curve-king",
    title: "LONG CURVE KING 超長距離・高速覚醒魔球王",
    description: "300m先のゴールへ、自分だけの魔球を描け。指で描いた弧がそのまま空を曲がり、壁もコンテナもビルも回り込む。7つの3Dステージと★21個、エンドレス・デイリー・フリープレイ。",
    path: "games/long-curve-king/index.html",
    emoji: "⚽",
    color: "#0b1a2a",
    accent: "#ffd23f"
  },
  {
    id: "crossing-king",
    title: "CROSSING KING 踏切パニック王",
    description: "たった一本のレバーで街の運命を握れ！遮断機を操って電車と車をさばく3D。NORMALは3分の踏切管理、CHAOSは遮断機を開け放って大惨事。",
    path: "games/crossing-king/index.html",
    emoji: "🚧",
    color: "#2b2013",
    accent: "#ffcf3a"
  },
  {
    id: "blow-dart-forest",
    title: "BLOW DART KING 森の雷狩り",
    description: "飛び出す動物を雷の吹き矢で仕留めろ！息をためて離して発射、ためきると電撃の矢が獲物に連鎖。朝→夕→夜の90秒、最後に森のヌシが現れる。",
    path: "games/blow-dart-forest/index.html",
    emoji: "⚡",
    color: "#1f4a2a",
    accent: "#ffe14d"
  },
  {
    id: "hyaku-legs-king",
    title: "100 LEGS KING 百足暴走王",
    description: "100人の足首を紐でつないだ紅組を操り、白組AIより先に100mを走り切れ！左右の足をリズムよく交互に出す、一歩間違えば全員大暴走の3Dレース。",
    path: "games/hyaku-legs-king/index.html",
    emoji: "🦶",
    color: "#7a1020",
    accent: "#ffd23f"
  },
  {
    id: "jump-rope-king",
    title: "縄跳び王 JUMP ROPE KING",
    description: "跳べ！加速しろ！人間の限界を超えろ！普通の縄跳びから超高速、超人へ。縄が足元に来る直前にタップ、長押しで多重跳び、空中スワイプで宙返り。",
    path: "games/jump-rope-king/index.html",
    noAudioHelper: true, // iPhone Safari: the portal audio helper stops taps from reaching this game
    emoji: "🪢",
    color: "#14284a",
    accent: "#ffd23f"
  },
  {
    id: "mochi-dash-king",
    title: "MOCHI DASH KING 餅伸ばし疾走王",
    description: "長押しで走るほど餅が伸びる！でも張力が100になると切れる。指を離して張力を下げつつ、日本橋から120秒、餅を切らさず走り切れ。",
    path: "games/mochi-dash-king/index.html",
    noAudioHelper: true, // window-level taps like Jump Rope King: keep the iPhone Safari audio helper off
    emoji: "🍡",
    color: "#2a1a2a",
    accent: "#ffd23f"
  },
  {
    id: "thumb-wrestling-king",
    title: "THUMB WRESTLING KING 3D指相撲王",
    description: "顔つき親指たちの大一番！「！」が出たらかわして、フラついたスキに「おさえる」。3つ数えて勝ちだ。サラリーマンから親指神まで8人の番付、★で増えるきせかえ、どこまで続くか百人抜き。操作れんしゅうつき。",
    path: "games/thumb-wrestling-king/index.html",
    noAudioHelper: true, // canvas pointer input: keep the iPhone Safari audio helper off (game unlocks audio itself)
    emoji: "👍",
    color: "#2a160c",
    accent: "#ffd23f"
  },
  {
    id: "tsunami-shot-king",
    title: "TSUNAMI SHOT KING 津波撃退魔球王",
    description: "画面をなぞってシュート！炎龍・白虎・竜巻・絶対零度・雷神・ブラックホール…形で変わる必殺魔球で、巨大津波から街を守れ。",
    path: "games/tsunami-shot-king/index.html",
    noAudioHelper: true, // canvas pointer input: game unlocks its own audio
    emoji: "🌊",
    color: "#06222f",
    accent: "#3fd8ff"
  },
  {
    id: "air-slash-king",
    title: "空斬王 AIR SLASH KING",
    description: "空気を斬れ、その反動で飛べ！光の輪が重なる瞬間にスワイプ。育った斬撃に乗って、海から宇宙まで80kmを駆けぬける。黒い壁は横によけ、道をふさぐ大物は引きつけて一刀両断。6段階の進化と15種類の結末。",
    path: "games/air-slash-king/index.html",
    noAudioHelper: true, // canvas pointer input: game unlocks its own audio
    emoji: "🗡️",
    color: "#0f3352",
    accent: "#e2402a"
  },
  {
    id: "spring-run-king",
    title: "SPRING RUN KING バネ人間爆走王",
    description: "両足がバネの男が全10コースを爆走！長押しでちぢめて大ジャンプ、着地の瞬間に押せばさらに加速。みどりのカベを蹴り、連続成功でハイパースプリング。最後は町をまるごと飛びこえてゴール！",
    path: "games/spring-run-king/index.html",
    noAudioHelper: true, // pointer/space input: game unlocks its own audio
    emoji: "🌀",
    color: "#10213f",
    accent: "#ff6a1a"
  },
  {
    id: "sky-ring-king",
    title: "SKY RING KING 天空吊り輪王",
    description: "地上1,000mの空に並ぶ30個の吊り輪。押し続けてこぎ、離して飛び、緑に光った瞬間につかめ！PERFECTを繋いで天空のゴールへ。",
    path: "games/sky-ring-king/index.html",
    noAudioHelper: true, // canvas pointer input: game unlocks its own audio
    emoji: "🤸",
    color: "#0b2550",
    accent: "#ffc83d"
  },
  {
    id: "water-ski-king",
    title: "WATER SKI KING 水上スキー王",
    description: "ボートに引かれて海・渓谷・激流・洞窟を爆走！ロープを操り、ジャンプと空中技、木箱も岩も氷壁も粉砕。高さ100mの滝を飛び出し、最後は覚醒して逆にボートを牽引する時速1,000kmの全8ステージ。",
    path: "games/water-ski-king/index.html",
    noAudioHelper: true, // canvas pointer input: game unlocks its own audio
    emoji: "🌊",
    color: "#06121f",
    accent: "#3ee6ff"
  },
  {
    id: "zombie-panic-king",
    title: "ZOMBIE PANIC KING ゾンビパニック王",
    description: "1体のゾンビから街ぜんぶを感染させろ！噛まれた人間は仲間になって次々と噛みつく。100体合体の巨大ゾンビで車も屋台も吹き飛ばし、包囲作戦で挟み撃ち。公園から人口1,000人の巨大都市まで全6ステージ、90秒の感染パニック。",
    path: "games/zombie-panic-king/index.html",
    noAudioHelper: true, // canvas pointer input: game unlocks its own audio
    emoji: "🧟",
    color: "#1d1430",
    accent: "#a8f03c"
  },
  {
    id: "table-leg-king",
    title: "TABLE LEG KING テーブルレッグ王",
    description: "長さがバラバラな机の脚をノコギリで切って完璧に水平にせよ！左右スワイプで切断、速く切ればブレる精密作業。水のコップ・高級花瓶・昼寝中の猫・8本脚・傾斜床の全6ステージ。切りすぎると机はちゃぶ台、まな板へ…。",
    path: "games/table-leg-king/index.html",
    noAudioHelper: true, // canvas pointer input: game unlocks its own audio
    emoji: "🪚",
    color: "#2b1a10",
    accent: "#ffc93c"
  },
  {
    id: "orange-crush-king",
    title: "ORANGE CRUSH KING オレンジ握り潰し王",
    description: "素手でオレンジを握り潰してジュースに！左右の手で握り、リズム良く搾ればコンボ、両手全力で高圧ジェット。コップで受けてお客様に提供し★評価を集めろ。握力を鍛えて直径8cmから20mの究極オレンジまで搾り尽くせ。",
    path: "games/orange-crush-king/index.html",
    noAudioHelper: true, // canvas pointer input: game unlocks its own audio
    emoji: "🍊",
    color: "#1d0d07",
    accent: "#ff8a00"
  },
  {
    id: "toilet-dash-king",
    title: "TOILET DASH KING トイレダッシュ王",
    description: "突然の腹痛！我慢ゲージが尽きる前に迷路のような商店街を駆け抜けてトイレへ。ダッシュは速いが便意アップ、お尻を締めれば腹痛の波をしのげる。通行人や箱にぶつかると我慢が急減。最後に待つのは100人待ちの行列…！",
    path: "games/toilet-dash-king/index.html",
    noAudioHelper: true, // canvas pointer input: game unlocks its own audio
    emoji: "🚽",
    color: "#0b1a4a",
    accent: "#1f5fff"
  },
  {
    id: "kanpai-king",
    title: "KANPAI KING 乾杯王",
    description: "居酒屋の飲み会で、みんなのジョッキと乾杯！ 酔うほど手元がふらつく3D物理コメディ。最後は巨大ジョッキの社長と大乾杯",
    path: "games/kanpai-king/index.html",
    noAudioHelper: true, // canvas pointer input: game unlocks its own audio
    emoji: "🍺",
    color: "#1c0f0a",
    accent: "#f4a614"
  },
  {
    id: "snowball-pitch-king",
    title: "SNOWBALL PITCH KING 雪玉投手王",
    description: "雪玉を全力投球！ 100mから10kmまで飛ばして、当てた悪者を巨大雪だるまに変える3Dアクション。竜巻・100分裂・雪崩・隕石の必殺球も",
    path: "games/snowball-pitch-king/index.html",
    noAudioHelper: true, // canvas pointer input: game unlocks its own audio
    emoji: "☃️",
    color: "#0a1a33",
    accent: "#ff2d48"
  },
  {
    id: "propose-king",
    title: "PROPOSE KING プロポーズ王",
    description: "タキシードで全力疾走→片膝スライディング！ 彼女の80cm手前でピタッと止まってプロポーズする3Dコメディ。結婚式場から宇宙まで6ステージ、失敗ネタ12種",
    path: "games/propose-king/index.html",
    noAudioHelper: true, // canvas pointer input: game unlocks its own audio
    emoji: "💍",
    color: "#4a0619",
    accent: "#f6c453"
  },
  {
    id: "sneeze-king",
    title: "SNEEZE KING くしゃみ王",
    description: "くしゃみの反動で、東京の空へ飛び出せ！長押しでためて95〜100%で離すとPERFECT発射。空中でもう一発くしゃみをすれば再加速し、音速も超える。ビルの谷間を抜け、低空で看板や車を壊してコンボをつなぎ、着地するまでの距離と得点を競う。",
    path: "games/sneeze-king/index.html",
    noAudioHelper: true, // canvas pointer input: game unlocks its own audio
    emoji: "🤧",
    color: "#2f7fe0",
    accent: "#ffd400"
  },
  {
    id: "shuriken-king",
    title: "SHURIKEN KING 手裏剣王",
    description: "迫る影忍を手裏剣で迎え撃つ3Dアクション！ 竹林・雪の山寺・炎の城下・血月の天守の全四幕。飛んでくる刃を弾き返し、大将の構えを崩して奥義「千刃嵐」で決めろ。終わりなき「無限の陣」もあり",
    path: "games/shuriken-king/index.html",
    noAudioHelper: true, // canvas pointer input: game unlocks its own audio
    emoji: "🥷",
    color: "#060a11",
    accent: "#ed3020"
  },
  {
    id: "crocodile-king",
    title: "CROCODILE KING ワニ王",
    description: "夜の沼でワニの口に手を入れ、奥の黄金の宝石を奪え！ 閉じるふりに騙されず5個集めた先に待つのは……",
    path: "games/crocodile-king/index.html",
    noAudioHelper: true, // canvas pointer input: game unlocks its own audio
    emoji: "🐊",
    color: "#08161a",
    accent: "#ffc93c"
  },
  {
    id: "neon-jump-king",
    title: "NEON JUMP KING 夜光縄跳び王",
    description: "暗い鏡張りスタジオで光る縄を跳べ！ ワンタップのリズム縄跳び。成功を重ねると縄が夜光・虹・火炎・雷・黄金・銀河へ進化する3Dアクション",
    path: "games/neon-jump-king/index.html",
    noAudioHelper: true, // own start button unlocks its audio
    emoji: "🪢",
    color: "#040605",
    accent: "#4dff7a"
  },
  {
    id: "hot-carry-king",
    title: "HOT CARRY KING 激熱運搬王",
    description: "熱々の焼き芋を左右の手で持ち替えながら100mダッシュ！ 手が真っ赤になる前に渡すほど加速する、ワンタップのタイミングゲーム",
    path: "games/hot-carry-king/index.html",
    noAudioHelper: true, // canvas pointer input: game unlocks its own audio
    emoji: "🍠",
    color: "#ff4d14",
    accent: "#ffd23f"
  },
  {
    id: "future-me",
    title: "FUTURE ME 10年後の私",
    description: "毎日の過ごし方を入力して10年後へタイムワープ！ 未来の自分と対面し、習慣を変えた2つの未来を3Dで見比べる人生シミュレーター",
    path: "games/future-me/index.html",
    emoji: "⏳",
    color: "#0b1a1f",
    accent: "#ff6b5b"
  },
  {
    id: "happiness-score",
    title: "HAPPINESS SCORE 幸せスコア",
    description: "8つの質問・約60秒で、あなたが幸せを感じる条件を見つける診断。残業や転職など「もしも」の選択で1年後〜10年後のスコアを試せる",
    path: "games/happiness-score/index.html",
    emoji: "☀️",
    color: "#ffcf33",
    accent: "#d9532f"
  },
  {
    id: "balloon-king-3d",
    title: "BALLOON KING 3D 風船王",
    description: "風船にぶら下がって空の島々を渡る3Dアドベンチャー。風を読んでコースを進め、最高到達記録に挑め",
    path: "games/balloon-king-3d/index.html",
    noAudioHelper: true, // canvas/pointer input: game unlocks its own audio
    emoji: "🎈",
    color: "#6ec6ff",
    accent: "#ff5a5f"
  },
  {
    id: "rugby-king",
    title: "RUGBY KING ラグビー王",
    description: "17-20、ラストワンプレー。トライで逆転！ 雨・雪・ナイターの10会場、10チームを勝ち抜く3Dラグビー。突進・フェイント・覚醒で突破し、★30個を集めよう",
    path: "games/rugby-king/index.html",
    noAudioHelper: true, // canvas pointer/swipe input: game unlocks its own audio
    emoji: "🏉",
    color: "#061832",
    accent: "#ffcc33"
  },
  {
    id: "umbrella-slide-king",
    title: "UMBRELLA SLIDE KING 傘すべり王",
    description: "黄色い傘で凍った坂の街を滑り、3,000m先の会社へ出勤！ 傘を開いてドリフト、溜めて加速、200km/hを超えたら空も飛べる。10種類の結末を集める3Dアクション",
    path: "games/umbrella-slide-king/index.html",
    noAudioHelper: true, // canvas pointer input: game unlocks its own audio
    emoji: "☂️",
    color: "#10141b",
    accent: "#ffd21a"
  },
  {
    id: "ramen-king-3d",
    title: "RAMEN KING 3D 拉麺王",
    description: "5席の屋台から100席のラーメン帝国へ！ 麺をゆで、湯切りし、スープと具をのせて配膳。人を雇い、設備やロボットをそろえて店を大きくする3Dラーメン店経営ゲーム",
    path: "games/ramen-king-3d/index.html",
    noAudioHelper: true, // canvas pointer input: game unlocks its own audio
    emoji: "🍜",
    color: "#8d0c14",
    accent: "#ffc31f"
  },
  {
    id: "bag-surf-king",
    title: "BAG SURF KING 通勤カバン滑走王",
    description: "遅刻まで80秒、通勤カバンに乗って雪の街を5km滑走！中身を捨てるほど軽く速くなり、カバンはボード→スキー→車輪→ロケットに変形。盾や翼も使いこなし、9つの結末を集めろ",
    path: "games/bag-surf-king/index.html",
    noAudioHelper: true, // slide steering + long press + swipe up: keep the iPhone Safari audio helper off (game unlocks audio itself)
    emoji: "💼",
    color: "#0c2430",
    accent: "#ff8a2b"
  },
  {
    id: "sky-pedal",
    title: "SKY PEDAL 空とぶ自転車",
    description: "丘をかけ下りて空へ！ 雲海・空の街・夕陽の海・星の海をこえて月まで。光の輪と上昇気流、鳥のなかまと飛ぶ3Dフライトゲーム",
    path: "games/sky-pedal/index.html",
    noAudioHelper: true, // drag-anywhere touch steering: keep the iPhone Safari audio helper off (game unlocks audio itself)
    emoji: "🚲",
    color: "#8ab4e6",
    accent: "#ffd166"
  },
  {
    id: "ski-drift-king",
    title: "SKI DRIFT KING",
    description: "雪山は巨大なドリフトコース！ 画面の左右を長押しして、S字ドリフトで標高差1,500mを滑り降りる3Dスキー。全5レベル",
    path: "games/ski-drift-king/index.html",
    noAudioHelper: true, // full-screen hold-to-drift touch input: keep the iPhone Safari audio helper off (game unlocks audio itself)
    emoji: "⛷️",
    color: "#0a1a30",
    accent: "#ff5a1f"
  },
  {
    id: "ice-slide-king",
    title: "ICE SLIDE KING 氷上滑走王",
    description: "始業まであとわずか。近道はまさかの凍った湖！ 革靴で氷上1,000mを滑りきれ。左右タップで重心を取り、横風に耐えるバランスゲーム",
    path: "games/ice-slide-king/index.html",
    noAudioHelper: true, // tap-to-steer buttons: keep the iPhone Safari audio helper off (game unlocks audio itself)
    emoji: "🧊",
    color: "#075bd0",
    accent: "#ffdb35"
  },
  {
    id: "wheelchair-drift-king",
    title: "WHEELCHAIR DRIFT KING",
    description: "電動レーシング車椅子で標高900mの山頂から全長8kmの連続ヘアピンを駆け下りろ！ドリフト・ブースト・片輪走行・ジャンプで7台のライバルと競う3Dダウンヒル",
    path: "games/wheelchair-drift-king/index.html",
    noAudioHelper: true, // full-screen slide steering + DRIFT/BOOST buttons: keep the iPhone Safari audio helper off (game unlocks audio itself)
    emoji: "♿",
    color: "#0a1622",
    accent: "#ffe14d"
  },
  {
    id: "snow-drift-king",
    title: "SNOW DRIFT KING",
    description: "NISSAN GT-R GT3、PORSCHE 911 GT3 R、BMW M4 GT3、GR SUPRA GT500、APEX 37 GTで雪山を攻める3Dドリフトレース！粉雪高原・白銀峠・竜牙峠の3コースで、レース・タイムアタック・ドリフトの3モードに挑め",
    path: "games/snow-drift-king/index.html",
    noAudioHelper: true, // slide steering + pedal buttons: keep the iPhone Safari audio helper off (game unlocks audio itself)
    emoji: "🏎️",
    color: "#0b1420",
    accent: "#bcff12"
  },
  {
    id: "scooter-luge-king",
    title: "SCOOTER LUGE KING",
    description: "寝そべりスクーターで山岳コースを駆け下りるダウンヒルレース！方向ボールでステア、減速・JUMP・BOOSTを使いこなして21人のライバルを抜き去れ",
    path: "games/scooter-luge-king/index.html",
    noAudioHelper: true, // steering ball + action buttons: keep the iPhone Safari audio helper off (game unlocks audio itself)
    emoji: "🛴",
    color: "#10141b",
    accent: "#c6ff1a"
  },
  {
    id: "sumo-king-3d",
    title: "SUMO KING 3D 相撲キング",
    description: "小さな力士で巨漢に挑む3D相撲！突進をかわして技を発動、最大4連発でつなげ。魅せるほどランクはCからAAAへ、AAで覚醒。12の決まり手はリプレイで披露、俵際は連打で残せ",
    path: "games/sumo-king-3d/index.html",
    noAudioHelper: true, // action buttons + tap timing on the ring: keep the iPhone Safari audio helper off (game unlocks audio itself)
    emoji: "🤼",
    color: "#140a0b",
    accent: "#ffcf4a"
  },
  {
    id: "factory-king",
    title: "FACTORY KING",
    description: "町工場を世界企業へ育てる経営カードゲーム！毎月最大3枚のカードで設備や人に投資し、生産と価格を決めて受注を狙え。AI企業3社と36か月勝負、資金ショートに気をつけろ",
    path: "games/factory-king/index.html",
    emoji: "🏭",
    color: "#14474f",
    accent: "#f5c93c"
  },
  {
    id: "pacific-storm-king",
    title: "PACIFIC STORM KING 3D",
    description: "30mの波。300mの貨物船。生き残れるか？舵で船首を波へ向け、傾いたらバラスト、沈みそうなら積荷を投棄。暴風雨と雷の太平洋を、日本からアメリカまで横断せよ。",
    path: "games/pacific-storm-king/index.html",
    noAudioHelper: true,
    emoji: "🚢",
    color: "#06201f",
    accent: "#ff5a2b"
  },
  {
    id: "ant-survival-king",
    title: "ANT SURVIVAL KING アリ生存王",
    description: "パンくずを巣まで運べ！歩道を渡るアリに、巨大な靴が次々と降ってくる3Dサバイバル。影を見てよけるか、縮んで靴底の溝に潜るか。靴に乗れば一気に進め、縮まずにかわすほど高得点。",
    path: "games/ant-survival-king/index.html",
    noAudioHelper: true,
    emoji: "🐜",
    color: "#a8431f",
    accent: "#ffd45c"
  },
  {
    id: "paper-escape-king",
    title: "PAPER ESCAPE KING 紙の大脱走",
    description: "A4の紙になって、オフィスを追ってくる巨大シュレッダーから逃げ切れ！タップで紙飛行機、長押しで紙ボールに変形して障害物を突破。ちぎれるほど速く、点も高くなる3D脱出ラン。結末は4種類。",
    path: "games/paper-escape-king/index.html",
    noAudioHelper: true,
    emoji: "📄",
    color: "#2450c8",
    accent: "#ffd23c"
  },
  {
    id: "washer-escape",
    title: "洗濯機から脱出せよ WASHING MACHINE ESCAPE",
    description: "回る洗濯機の中から、ゴム人形を生きて脱出させろ！押してつかみ、スワイプでねらい、線が緑になったら離して飛ぶ3D物理アクション。脱出したら次は壁が焼ける乾燥機。2面あわせて6つの出口を探せ。",
    path: "games/washer-escape/index.html",
    noAudioHelper: true,
    emoji: "🧺",
    color: "#e8432d",
    accent: "#ffd21f"
  },
  {
    id: "ice-cube-escape",
    title: "ICE CUBE ESCAPE 氷の大脱出",
    description: "溶けていく氷になって、炎のフライパンから逃げ切れ！大きいうちに肉だんごを押すか、溶けて小さくなってすき間を抜けるか。脱出した先はまさかのミキサー。刃をよけて果物を押し込み、極上の一杯になれ。",
    path: "games/ice-cube-escape/index.html",
    noAudioHelper: true,
    emoji: "🧊",
    color: "#b3381d",
    accent: "#bdf0ff"
  },
  {
    id: "goken-karate",
    title: "剛拳空手 GŌKEN KARATE",
    description: "拳ひとつで、機械の武者に挑め。突き・蹴り・受け・避けをつないで戦う3D空手アクション。武器が光った瞬間に受ければ「払い」、そこから突けば一撃必殺。矢も打ち返せる。白帯から師範まで、夜の道場・竹林・雪の寺・炎の城・天守をめぐる全10試合と、極意を選んで進む百人組手。",
    path: "games/goken-karate/index.html",
    noAudioHelper: true,
    emoji: "🥋",
    color: "#5a1410",
    accent: "#ffb52e"
  },
  {
    id: "fish-advance-king",
    title: "FISH ADVANCE KING",
    description: "6cmの小魚から、16mの古代ザメへ。自分より小さい魚を食べて大きくなる3D海中サバイバル。サンゴ礁、海藻の森、沈没船、外洋、そして水深1,100mの深海へと、進化しながら5つの海を渡る。大きい魚に狙われたら、とびかかる瞬間にダッシュでかわせ。成長すれば立場は逆転し、追ってきた相手も食べられる。各海の主は、ウツボ、オニカマス、シュモクザメ、シャチ、ダイオウイカ。突進をかわし、疲れたすきにかみついて倒せ。ボールを倒した先の魚に体が自然に向かい、ダッシュで飛びつく。巨大化、時間停止、磁石の真珠と、地図に現れる金の魚も見逃すな。評価はSからCの4段階。スマホは左のボールと右のダッシュ、PCはキーボードで遊べる。",
    path: "games/fish-advance-king/index.html",
    noAudioHelper: true,
    emoji: "🐟",
    color: "#04465c",
    accent: "#ff7a45"
  },
  {
    id: "cliff-road-king",
    title: "CLIFF ROAD KING",
    description: "標高2,000mの断崖絶壁で、ライバル車19台を崖から落とす3D物理サバイバル。ボールをすべらせて寄せ、時速140km超で体当たり。曲がりながらブレーキで後輪を流し、アクセルで立て直す本格ドリフト。崖側の相手は落としやすいが、攻めるほど自分も崖に近づく。ガードレールの山道から、九十九折り、絶壁道路、雲海の尾根へと、道幅は12mから5mまで狭くなる。最後は外側から崩れ落ちる山頂の足場で決戦だ。攻撃型、逃走型、重量級、そして岩を積んだ大型ダンプのボスが待つ。落ちた瞬間は、負けても見せ場のリプレイになる。車は4種類、最高27,800点。スマホはハンドルのボールとアクセル・ブレーキ、PCはキーボードで操作。",
    path: "games/cliff-road-king/index.html",
    noAudioHelper: true,
    emoji: "⛰️",
    color: "#4a3a2c",
    accent: "#ffcb1f"
  },
  {
    id: "autobahn-king",
    title: "AUTOBAHN KING",
    description: "時速500kmの向こう側まで駆け抜ける3Dレース。LEVEL 1はドイツの速度無制限の高速道路、LEVEL 2はニューヨークの空中高速。光のつり橋、摩天楼の谷間、高架電車の街、花火の上がるネオン街を走る。緑に光る荷台へ突っ込めば、車列を飛び越える大ジャンプ。体当たりしてくるパトカーをかわし、車のすぐ横をすり抜けてブーストをため、コースごとに5人のライバルを倒せ。車は5台、星は全部で30個。今日は何km/h出せる？",
    path: "games/autobahn-king/index.html",
    noAudioHelper: true,
    emoji: "🏎️",
    color: "#3a1d3f",
    accent: "#ffc21a"
  },
  {
    id: "tokyo-police-chase-king-2",
    title: "TOKYO POLICE CHASE KING 2",
    description: "白バイの次はパトカーだ！ 「TOKYO HIGHWAY KING」の夜の高速道路を舞台に、暴走車を県境までに確保せよ。後ろからの体当たり、横から押してスピン、壁への押しつけで弱らせる。ヘリ、スパイク、封鎖の応援も呼べる。急ブレーキのハリネズミ、荷物を落とすトラックのクマなど、暴走車は6種類。一般車にぶつけると始末書が増えるぞ。サイレンと無線の声つき、全6任務。",
    path: "games/tokyo-police-chase-king-2/index.html",
    noAudioHelper: true,
    emoji: "🚓",
    color: "#12306e",
    accent: "#ff4436"
  },
  {
    id: "janken-fight-king",
    title: "JANKEN FIGHT KING",
    description: "巨大なグー・チョキ・パーを飛ばし合う3Dじゃんけんバトル。飛んでくる手に、勝つ手で打ち返せ。返すたびに速く重くなり、ラリーが続くほど一撃が大きくなる。ぎりぎりまで引きつける「後出し」は威力が上がり、早すぎると相手に余裕を渡す。同じ手がぶつかれば「あいこで、しょ！」の読み合い。飛ばした手を途中で変える「変わり手」、全部に勝つ必殺「グチョパ砲」も使える。相手が追い込まれると大技の連続じゃんけんが来る。倒れる寸前には「最後のじゃんけん」で、とどめも大逆転もある。グーばかりの石頭から後出しの王まで、癖の違う5人を勝ち抜く。相手ごとに星が3つ。スマホは3つのボタン、PCはキーボードで操作。",
    path: "games/janken-fight-king/index.html",
    noAudioHelper: true,
    emoji: "✌️",
    color: "#4a1c4e",
    accent: "#ffc21a"
  },
  {
    id: "word-fight-king",
    title: "WORD FIGHT KING",
    description: "口から飛び出す巨大な文字で殴り合う、60秒の口喧嘩バトル。タップで小さい言葉を連打、長押しで巨大な言葉を溜めて発射。相手の言葉は自分の言葉で撃ち落とせる。頭や腹をねらい、怒りがたまったら必殺の「ああああ！」で街の向こうまで吹き飛ばせ。大きい言葉ほど窓が割れ、看板が落ち、街の被害額もふくらむ。頭と腹のガード、崩し、ぴったり防御からの反撃で読み合う。KOの瞬間は動画で共有できる。連打型、溜め型、防御型の3人と対戦。",
    path: "games/word-fight-king/index.html",
    noAudioHelper: true,
    emoji: "🗯️",
    color: "#16224f",
    accent: "#ffc21a"
  },
  {
    id: "one-cut-kebab",
    title: "一削ケバブ｜ONE CUT KEBAB",
    description: "回転する巨大なケバブ肉を、指一本のひと削りで注文どおりの重さに切れるか。刃を研ぎ、上から下へ削り、はかりに乗るまで重さは分からない。鉄板で焼き、ソースと野菜を重ねてお客さんへ。味、香り、食感、見た目、温かさまで採点される。何回かに分けて切る、60秒勝負、いちばん長く切る、重さとお釣りの計算など6つのモードつき。",
    path: "games/one-cut-kebab/index.html",
    noAudioHelper: true,
    emoji: "🥙",
    color: "#7a1a12",
    accent: "#ff9a2e"
  },
  {
    id: "tokyo-highway-king-3",
    title: "TOKYO HIGHWAY KING 3",
    description: "平らな高速道路が、目の前で空へ巻き上がって巨大な渦になる。重力がねじれた空間を、壁も天井も走り抜けるレース。頭の上に逆さまの街が浮かぶコースもある。カーブは速すぎると外へふくらむ。ブレーキで抑えるか、ドリフトで抜けるか。前の車の後ろで加速し、ニトロで一気に抜き去れ。ライバル5台と順位を争う、青空、夕焼け、雲海、雷雲、夜の5コース。崩れる道から逃げるおまけの無限崩壊つき。",
    path: "games/tokyo-highway-king-3/index.html",
    noAudioHelper: true,
    emoji: "🌀",
    color: "#2a0f3f",
    accent: "#ff6a1a"
  },
  {
    id: "tokyo-highway-king-2",
    title: "TOKYO HIGHWAY KING 2",
    description: "最高時速500km！ 夜の東京で、クセの強いライバル5台と競争だ。一般車をすれすれでかわしてニトロをため、一気に加速して抜き去れ。暗くて狭い地下の近道か、ニトロゲートが並ぶ空中ルートか。分岐の選び方が勝負を分ける。体当たりではじき出すのもアリ。トンネル、海上大橋、豪雨など全6ステージ。車に迫ると時間がゆっくりになり、コース全体の地図も見られる。6つの王冠を集めて王になれ！",
    path: "games/tokyo-highway-king-2/index.html",
    noAudioHelper: true,
    emoji: "🏎️",
    color: "#0a2a70",
    accent: "#38e0ff"
  },
  {
    id: "tokyo-highway-king",
    title: "TOKYO HIGHWAY KING",
    description: "夜の東京、時速350km。ネオンの高速道路で車の間をすり抜け、ライバルを抜いてゴールへ！ ギリギリで抜くほどボーナス。でも飛ばしすぎると、一般車にまぎれた覆面パトカーが目を覚ます。減速して見逃してもらうか、ニトロで振り切るか。海上大橋、地下、豪雨など全6ステージ。3つの視点とリプレイつき。",
    path: "games/tokyo-highway-king/index.html",
    noAudioHelper: true,
    emoji: "🌃",
    color: "#07482f",
    accent: "#ff9a1f"
  },
  {
    id: "christmas-gift-escape",
    title: "CHRISTMAS GIFT ESCAPE 3D",
    description: "クリスマスプレゼントにも、逃げる権利がある！ 手足の生えたプレゼントになって、社員だらけのオフィスから大脱走。金のベルを集めて出口を開けよう。台車や掃除機に乗ったり、ゴミ箱に隠れたり、巨大化したり。追っ手は最大300人、サンタまで回収に来る。全5ステージ＋無限逃走モード。",
    path: "games/christmas-gift-escape/index.html",
    noAudioHelper: true,
    emoji: "🎁",
    color: "#7d0a1c",
    accent: "#ffc94d"
  },
  {
    id: "ice-ball-master",
    title: "ICE BALL MASTER 3D",
    description: "四角い氷を削って、100万円の一杯をつくろう。大包丁で角をスパッと落とし、ナイフで削って布で磨くと、氷がどんどん透き通る。丸氷からハート、ダイヤ、バラ、龍まで全10種。お客の注文に応え、最後の一削りに賭ければ価格2倍、外せば真っ二つ！（ウイスキーを注ぐ場面があります）",
    path: "games/ice-ball-master/index.html",
    noAudioHelper: true,
    emoji: "🧊",
    color: "#24090a",
    accent: "#a9e4f3"
  },
  {
    id: "drift-parking-king",
    title: "DRIFT PARKING KING",
    description: "絶対に無理そうな隙間へ、ドリフトで駐車！高級車の間、地下駐車場、走るトラックの荷台、閉まるエレベーター、空中180°まで全10レベル。「押す・離す・止める」の3つのタイミングで星3つを狙おう。ゲーム内修理代も記録に残ります。失敗しても「2秒前からやり直す」と原因の解説つき。車は4台、リプレイも見られます。",
    path: "games/drift-parking-king/index.html",
    noAudioHelper: true,
    emoji: "🅿️",
    color: "#101a0d",
    accent: "#b8ff12"
  },
  {
    id: "kurukuru-anime",
    title: "くるくるアニメ工房",
    description: "円盤に絵をかいて回すと、絵が動きだす！1コマかくだけで全部のコマが動く「まほうペン」、なぞって覚えるレッスン8つ、コマを直してアニメを完成させるパズル24問。全部のコマを自分でかく「プロモード」には、前のコマのすかし・コピー・ぬりつぶしつき。作品は幕のあく劇場で上映して、GIFで保存できます。",
    path: "games/kurukuru-anime/index.html",
    noAudioHelper: true,
    emoji: "🎡",
    color: "#23735a",
    accent: "#ffc93c"
  },
  {
    id: "mosquito-fighter-king",
    title: "蚊撃墜王 MOSQUITO FIGHTER KING",
    description: "全長5cmの戦闘機で、昼寝中の父を蚊から守れ！夏の居間を飛びまわる60秒の3D空中戦。機銃は自動、追尾ミサイルと電撃で群れを一掃し、最後は巨大蚊KINGと対決。家具を壊すと修理費がふくらみます。機体2種、速さ3段階、オチは4種類。",
    path: "games/mosquito-fighter-king/index.html",
    noAudioHelper: true,
    emoji: "🦟",
    color: "#d62a17",
    accent: "#ffcb1f"
  },
  {
    id: "love-gun-king",
    title: "LOVE GUN KING",
    description: "独身の人を撃つと、相性の合う相手が光る。続けて撃てば両想い、間違えると恋の逃走劇！公園、ビーチ、花火の遊園地、雪の聖夜、丘のチャペルの5ステージで★を集めろ。",
    path: "games/love-gun-king/index.html",
    emoji: "💘",
    color: "#c8405f",
    accent: "#ffd98a"
  },
  {
    id: "dance-gun-king",
    title: "DANCE GUN KING",
    description: "ビートに合わせて撃て！曲はステージごとに変わり、BPM104から138まで。ぴったりならPERFECT。ネオン街、ビーチ、夏祭り、宇宙、夢のアリーナの5会場を踊らせろ。",
    path: "games/dance-gun-king/index.html",
    emoji: "🕺",
    color: "#3a1a86",
    accent: "#ff5ad0"
  },
  {
    id: "phone-break-king",
    title: "PHONE BREAK KING",
    description: "みんなスマホに夢中。📱マークの人だけを撃つと、鳥ダンスやゴリラダンスを踊りだす！普通の人は撃っちゃダメ。駅前から花火大会まで5ステージ、街をダンスパーティーに変えろ。",
    path: "games/phone-break-king/index.html",
    emoji: "📱",
    color: "#12907f",
    accent: "#ffd23f"
  },
  {
    id: "card-slash-king",
    title: "トランプ斬撃王 CARD SLASH KING",
    description: "トランプをはじいて投げ、部屋のゴキブリを一掃！♥は炎、♦は雷、♠は氷、♣は風。氷で凍らせ、風で砕き、JOKERのブラックホールで大掃除。巨大ゴキブリが待つ3夜の挑戦。",
    path: "games/card-slash-king/index.html",
    emoji: "🃏",
    color: "#2a2f45",
    accent: "#ffd23f"
  },
  {
    id: "blow-dart-king",
    title: "吹き矢王 BLOW DART KING",
    description: "押して狙い、離して発射。部屋を飛びまわるハエを吹き矢で撃ち落とせ！ためてMAXなら周りごと、部屋ごと吹き飛ぶ。おくりものを撃つと特別な矢。ボスバエが待つ3夜の挑戦。",
    path: "games/blow-dart-king/index.html",
    emoji: "🎯",
    color: "#2f5fa8",
    accent: "#ffcf4a"
  },
  {
    id: "office-patrol-king",
    title: "OFFICE PATROL KING",
    description: "超小型ヘリでオフィスを飛び、居眠り社員を見つけて起こせ！寝たふり、まぶたに目を描いた人、机の下にかくれた人。仕事中の人を撃つと減点。目覚まし弾、冷水ミサイル、くすぐりレーザーなど6つの武器で、100人の全社会議まで5ステージ。寝息に合わせて撃つ共振ショット、部長の見回り、48種の変顔図鑑も。",
    path: "games/office-patrol-king/index.html",
    emoji: "🚁",
    color: "#ffd400",
    accent: "#d8341f"
  },
  {
    id: "crazy-mouse-king",
    title: "CRAZY MOUSE KING",
    description: "ネズミ1匹 vs 社員60人、90秒の下克上。オフィスを走り回って机や複合機をなぎ倒すと、被害総額がどんどん積み上がる。部長のカツラを奪い、コーヒーで超覚醒、能力を合体させ、最後は巨大化して社員を追いかける3Dドタバタアクション。結末は4種類。",
    path: "games/crazy-mouse-king/index.html",
    emoji: "🐭",
    color: "#ffc91f",
    accent: "#f0382b"
  },
  {
    id: "mosquito-battle-king",
    title: "MOSQUITO BATTLE KING",
    description: "一匹の蚊になって巨大な人間と真っ向勝負の3Dアクション。刺して吸血、閃で紙一重の回避、瞬間移動と時間減速、最後は究極必殺技「時空無双」。人間は6段階で怒り狂い、最後は動きが1.5倍の大暴走。制限時間180秒。腕に自信があるなら最終決戦「蚊取り師範」との三本勝負へ",
    path: "games/mosquito-battle-king/index.html",
    emoji: "🦟",
    color: "#e8213c",
    accent: "#ffc93c",
  },
  {
    id: "dragon-flight-king",
    title: "DRAGON FLIGHT KING",
    description: "飛竜に乗って夕暮れの東京を飛ぶ60秒の3Dフライト。ビルの壁すれすれを抜けるほど高得点、続ければコンボ倍率が最大6倍。急降下で加速し、縮小で路地へ、巨大化でビルを粉砕、最後は黄金龍に覚醒して時速2,000km。広い空から嵐、紅い空まで全5レベル",
    path: "games/dragon-flight-king/index.html",
    emoji: "🐉",
    color: "#ff4f2e",
    accent: "#ffc84d",
  },
  {
    id: "t-rex-hunter-king",
    title: "T-REX HUNTER KING",
    description: "東京の街を襲う全長40mのティラノサウルスに、光の剣を持つ女性戦士が挑む3Dボスバトル。突進をビルに誘導して気絶させ、崩れた瓦礫をかけ上がって必殺の「天墜斬」。直前のガードで恐竜の体勢を崩せる。瞬間移動、ワイヤー、時間停止、女神覚醒も。制限時間5分、難しさは3段階",
    path: "games/t-rex-hunter-king/index.html",
    emoji: "🦖",
    color: "#e8321f",
    accent: "#ffc447",
  },
  {
    id: "cake-empire-king",
    title: "CAKE EMPIRE KING",
    description: "小さなケーキ屋1軒から世界1,000店舗をめざす、かわいい3Dの会社経営ゲーム。CAKE SHOP KINGの第2弾。作る数と値段を決め、出店、人材、新商品、工場、物流、海外進出へ。学年に合わせて計算や説明が変わり、大人向けの上級もある。自動で保存され、続きから遊べる",
    path: "games/cake-empire-king/index.html",
    emoji: "🍰",
    color: "#d92f56",
    accent: "#ffd23e",
  },
  {
    id: "joust-king",
    title: "JOUST KING 3D",
    description: "中世の競技場で馬を走らせ、巨大な長棒で相手の騎士を数百メートル吹き飛ばす3D物理ゲーム。押したまま狙い、輪が金色になった瞬間に離して突く片手操作。城壁や鐘楼、火薬樽、石柱ドミノに突っ込む珍事件つき。7つの種目と5種類の長棒",
    path: "games/joust-king/index.html",
    emoji: "🐴",
    color: "#c4141c",
    accent: "#ffcd45",
  },
  {
    id: "basket-king",
    title: "1 ON 1 BASKET KING",
    description: "1対1の3Dストリートバスケ。相手が傾いた逆へ切り返して転ばせ、ダンクとブロックで先に11点を取る。ゲージがたまると青い稲妻のZONEに突入。攻め方を読んで守りを変えてくる5人の相手を倒し、王座を奪え",
    path: "games/basket-king/index.html",
    emoji: "🏀",
    color: "#f2541b",
    accent: "#f5c93a",
  },
  {
    id: "desert-rally-king",
    title: "DESERT RALLY KING 3D",
    description: "黄金の砂丘を最高300km/hで駆けるラリーレース。連続カーブをドリフトで抜けてブーストをため、巨大砂丘から数百メートルの大ジャンプ。空中で車体を地面と平行に合わせれば完璧な着地で加速する。後ろから迫る巨大砂嵐を振り切り、9台のライバルを抜け。運転席からの視点とコース地図つき。ガレージで車の色も選べる",
    path: "games/desert-rally-king/index.html",
    emoji: "🏜️",
    color: "#d9822b",
    accent: "#f0441c",
  },
  {
    id: "seal-slide-king",
    title: "SEAL SLIDE KING",
    description: "ゴマフアザラシの背中に乗って、3,000mの雪山を一気にすべり降りる3Dアクション。小型・高速・巨大に変形し、着地の瞬間のジャンプでぽよんと大跳躍。魚を5匹食べればおならジェット、追ってくる雪崩には波乗り、黄金覚醒で最高500km/h。安全・高速・超危険の3つの道と、隠しルートがある",
    path: "games/seal-slide-king/index.html",
    emoji: "🦭",
    color: "#2f6fb5",
    accent: "#ffc91f",
  },
  {
    id: "goat-climb-king",
    title: "GOAT CLIMB KING",
    description: "ヤギの背中に乗って、標高3,000mの絶壁を駆け上がる3Dクライミングアクション。長押しの溜めジャンプで最大100m、落ちてくる岩は蹴って足場に。グリップが切れる前に黄金の草で回復し、雷ボタンの黄金覚醒で時速200km。安全・技術・最短の3つのルートと、草原から氷の絶壁まで5つのエリアがある",
    path: "games/goat-climb-king/index.html",
    emoji: "🐐",
    color: "#7a6a55",
    accent: "#e23a24",
  },
  {
    id: "goat-fight-king",
    title: "GOAT FIGHT KING",
    description: "体重50kgの白ヤギで、500kgの巨大黒ヤギを崖から落とせ！頭突き、溜めて突進、空からの天空頭突き。引きつけてかわせばカウンター、角と角がぶつかれば力比べ。足場は外側から崩れ、落ちても一度だけ壁を蹴って戻れる。3本先取、強さは4段階、決着はリプレイで見られる3D格闘アクション",
    path: "games/goat-fight-king/index.html",
    emoji: "🐐",
    color: "#5a4335",
    accent: "#d8321c",
  },
  {
    id: "dolphin-surf-king",
    title: "DOLPHIN SURF KING",
    description: "イルカの背に乗って、5,000m先の夕日の島へ。後ろから迫る巨大波、サメの群れ、波のトンネル、海底洞窟、そしてメガロドン。もぐって、飛んで、100mの巨大波の頂上から黄金ジャンプで突き抜けろ！",
    path: "games/dolphin-surf-king/index.html",
    emoji: "🐬",
    color: "#04324f",
    accent: "#ff5a1f",
  },
  {
    id: "year-end-cleaning-king",
    title: "YEAR END CLEANING KING",
    description: "年末の一軒家を120秒でピカピカに。約600個のゴミを吸うほど掃除機が進化し、最後はブラックホールに！ ただし強くしすぎると、こたつやテレビまで吸い込んでしまう。猫のいたずら、ゴミ雪崩、一年分のホコリ大魔王。家具を守りきって新年を迎えろ",
    path: "games/year-end-cleaning-king/index.html",
    emoji: "🧹",
    color: "#d92f21",
    accent: "#ffc72e",
  },
  {
    id: "tokyo-police-chase-king",
    title: "TOKYO POLICE CHASE KING",
    description: "白バイで夜の湾岸高速へ緊急出動。急減速、フェイント、トラックの陰。動きを覚えて逃げる暴走車を、時速250km超で追い詰めろ。暗いトンネルと豪雨を抜け、応援部隊と挟んで3分で確保。一般車を巻き込まずに100点のSSSを狙え",
    path: "games/tokyo-police-chase-king/index.html",
    noAudioHelper: true,
    emoji: "🏍️",
    color: "#0a1024",
    accent: "#e8141c",
  },
  {
    id: "grassland-horse-king",
    title: "GRASSLAND HORSE KING",
    description: "広大な草原を馬で駆け、野生馬と並んで走って仲間にする。ムチの拍を合わせて時速100km超、峡谷は大ジャンプで越えろ。オオカミ、激流、雷雨を抜け、100頭の群れを率いて夕日の丘へ。敵なしの自由走行もあり",
    path: "games/grassland-horse-king/index.html",
    noAudioHelper: true,
    emoji: "🐎",
    color: "#4a7a2e",
    accent: "#f0a83a"
  },
  {
    id: "traffic-police-king",
    title: "TRAFFIC POLICE KING 3D",
    description: "信号が故障した大型交差点のど真ん中に立ち、STOP・GO・警笛で車と歩行者をさばけ。逃走車の追跡、ビル火災と消防車隊、救急車、子供の集団横断、突然の豪雨。180秒を事故ゼロで守り抜いてSSSを狙え",
    path: "games/traffic-police-king/index.html",
    noAudioHelper: true,
    emoji: "🚦",
    color: "#0b4ea2",
    accent: "#ffd400"
  },
  {
    id: "road-rage-king",
    title: "ROAD RAGE KING",
    description: "夕暮れの高速道路を、怒るほど巨大化する煽り車から逃げる3Dアクション。大きなバックミラーで背後の怪物を見ながら、追い抜いた車を盾にして車間を開け、3km先の安全地帯を目指す。赤い帯は突進の合図、ブーストで一気に引き離せ。最後は3倍の怪物になる。",
    path: "games/road-rage-king/index.html",
    noAudioHelper: true,
    emoji: "😡",
    color: "#2a0a10",
    accent: "#ff2a17"
  },
  {
    id: "back-street-king",
    title: "BACK STREET KING",
    description: "ギアが壊れてバックしか入らない小さな車で、巨大なバスに追われながらカラフルな坂の街を駆け下りる約90秒の3Dコメディ。広い角はバックドリフト、最後は大ジャンプ。バスを見れば離せるが、その間は道が見えない。運転手が追ってくる理由は、結末で。",
    path: "games/back-street-king/index.html",
    noAudioHelper: true,
    emoji: "🚌",
    color: "#1f6fb5",
    accent: "#ffcb2e"
  },
  {
    id: "negima-king",
    title: "NEGIMA KING",
    description: "落ちてくる鶏もも肉と長ネギを、10cmの串で交互に受け止める60秒の3D焼き鳥アクション。炭火の輪が赤く光ったらタップで返し、タレを付けて提供。3人のお客様が食べて点数と感想をくれる。極上を何本焼けるか。",
    path: "games/negima-king/index.html",
    noAudioHelper: true,
    emoji: "🍢",
    color: "#2a0f08",
    accent: "#e2331c"
  },
  {
    id: "amber-king",
    title: "AMBER KING",
    description: "落とした樹脂で昆虫を閉じ込め、5000万年後の琥珀を磨き上げる3Dゲーム。長押しで磨くほど値段は上がるが、熱がたまれば割れ、削りすぎれば化石に届いて0円。どこで止めて鑑定する？ 成功も失敗も琥珀図鑑に残る。",
    path: "games/amber-king/index.html",
    noAudioHelper: true,
    emoji: "🟠",
    color: "#10251b",
    accent: "#ffb531"
  },
  {
    id: "nova-strike",
    title: "NOVA STRIKE",
    description: "地球の軌道で敵の艦隊を迎え撃つ3Dシューティング。ドラッグで飛び、ロールでかわし、ゲージがたまればNOVA BURSTで一掃。3ウェーブ目は巨大戦艦ガルーダが待つ。15の惑星をめぐる自由飛行つき。",
    path: "games/nova-strike/index.html",
    noAudioHelper: true,
    emoji: "🚀",
    color: "#020712",
    accent: "#ff5727"
  },
  {
    id: "zipper-king",
    title: "ZIPPER KING",
    description: "パンパンのスーツケースを閉める1ボタンゲーム。赤いつまみを長押しで引き、シャツの袖やクマの耳が挟まったら離す。張力が100%になるとパンク！閉めきるまでのタイムを競う。",
    path: "games/zipper-king/index.html",
    noAudioHelper: true,
    emoji: "🧳",
    color: "#a6e6ed",
    accent: "#ff5146"
  },
  {
    id: "kakizome-king",
    title: "書き初め王",
    description: "指で漢字を一文字書いて、2027年の運勢を占う書き初め。筆順どおりになぞる「お手本」つきで、筆の速さや形が点数とおみくじになる。テーマは福・金・愛・夢・勝・縁の6つ。作品は年賀状の画像にして保存できる。",
    path: "games/kakizome-king/index.html",
    noAudioHelper: true,
    emoji: "🖌️",
    color: "#eedab6",
    accent: "#be3320"
  }
];
