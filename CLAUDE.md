# 9999m ―ほりほり深淵― 開発メモ

スマホのブラウザで遊ぶ、2D横スクロールの地下発掘アクション。目的は「7時間のフライト中、オフラインで夢中になれるゲーム」。進め方は同じ作者の「閃迅」（nakamura-G/senjin）と同じ。

**このファイルには「決まり」と「どこに何があるか」だけを書く。** 今の仕様は docs/spec.md、変えた理由は docs/changelog.md、案は docs/ideas.md。

## 進め方の前提
- 返答は日本語で、短く、結論から。専門用語は言い換える。
- 作者は iPhone だけで遊ぶ（PCはWindows、Macなし）。**タッチだけで成立**させる。探検は横画面。縦では案内を出すが、タイトル・拠点・設定は縦でも使える。
- 公開は GitHub Pages（`main` のルート）。作者はホーム画面のアプリを**タスクキルして開き直すだけ**で更新を受け取る。この流れを壊さない。
- `main` に直接コミットしてよい。コミットの作者は `nakamura-G <nakamura-G@users.noreply.github.com>`。
- 大きな見た目の変更は、実装前に案を見せる。
- ネットに一切頼らない。外部ライブラリ・画像・音声ファイル・ビルド工程なし。

## 毎回の手順（プッシュ前に必ず）
1. 版を上げる：`index.html` の `Ver x.y` と `src/data.js` の `VERSION`（同じ数字）。タイトル左下に出る。
2. `service-worker.js` の `VERSION = 'horihori-vNN'` を1つ上げる。`src/` にファイルを足したら `FILES` にも足す。
3. `node --test`（約20秒。データの欠け・地形・保存・状態の流れ・道具の全分岐・自動プレイ）。
4. 見た目や動きを変えたら `python3 tools/shot.py '[["click","#go"],["wait",800],["shot","/tmp/a.png"]]'` で撮って目で見る。`error box: none` を確認。
5. docs/changelog.md に「何を・なぜ」。仕様が変わったら docs/spec.md。案は docs/ideas.md。

その部分を変えたときだけ（どれも **ALL OK 必須**）：
- `python3 tools/check_layout.py` … 開始画面・探検中のボタン・CSS
- `python3 tools/check_play.py` … 操作・練習・結果・保存と再開（指の操作だけで通す）
- `python3 tools/check_update.py` … オフライン用の仕組み・読み込むファイルの増減

## ファイル
- `src/data.js` 中身のデータ（素材・地層・現場・道具・研究・化石・勘・契約）。**足すときはまずここ**
- `src/terrain.js` 地形の生成、砂と水の流れ、地形の保存 ／ `src/rng.js` 種つき乱数
- `src/game-state.js` 探検1回の進行（`Run`）と拠点の売買・転生 ／ `src/tools.js` 道具12種の働き ／ `src/player.js` 動き ／ `src/creatures.js` 生き物
- `src/contracts.js` 契約 ／ `src/museum.js` 値段・セット・発掘率・巨大骨格の形 ／ `src/save-data.js` セーブ
- `src/render.js` 描画 ／ `src/textures.js` 素材の絵 ／ `src/art.js` 主人公・道具・化石などの絵 ／ `src/audio.js` 音
- `src/input.js` 操作 ／ `src/ui.js` 拠点の画面 ／ `src/main.js` 起動と切り替え
- `tests/bot.mjs` 自動プレイ（バランス確認にも使う） ／ `tools/make_icons.py` アイコン

`game-state`・`terrain`・`tools`・`player`・`creatures` は画面（DOM）に触らない。出来事は `R.emit(種類, 中身)` で出し、`render.js` の `event` と `audio.js` の `event` と `main.js` の `events` が受ける。`emit` の中身に `k` という名前は使わない（種類と衝突する）。

## 守る設計
- 圧力は「構造安定度」だけ。酸素・電池・時間制限を足さない。生き物や罠の被害も安定度で受ける。
- 自動化は運ぶ・分ける・調べるだけ。掘る・見つけるはさせない。
- 強化は、段階ごとに新しい性質と代償を付ける。数字だけの強化を作らない。
- 崩落しても、発見・骨格・発掘率・研究ポイントは失わない。
- 3択（勘）は中継所に着いたときだけ。掘っている最中に割り込ませない。

## はまりどころ
- `[hidden]{display:none!important}` を消さない。
- iOSは復帰直後に古い画面の大きさを返す → `Renderer.fit` を0.5秒ごと＋復帰時に数回呼ぶ。
- 指を離した合図の取りこぼし → `touchend` で残り0本なら全部解く（`input.js`）。
- 押した瞬間に働く道具（爆弾・位相ドリルなど `TAP`）は、タッチでは**離した瞬間**に使う。
- 遊んでいる最中に新しい版が入っても読み込み直さない（タイトルのときだけ）。
