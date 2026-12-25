# 9999m ―ほりほり深淵―

掘って、吸って、見つける。オフラインで遊べる地下発掘アクション。HTML / CSS / JavaScript（ES Modules）と Canvas 2D だけで動き、インストールもビルドも要りません。

## 遊び方（PC）
```
python3 -m http.server 8000
```
を、このフォルダで実行し、ブラウザで `http://localhost:8000/` を開きます（`index.html` を直接ダブルクリックしても動きません）。

## 同じWi-Fiのスマートフォンで開く
PCのIPアドレスを調べ（Windowsは `ipconfig`、Macは `ipconfig getifaddr en0`）、スマートフォンで `http://<PCのIP>:8000/` を開きます。
この開き方では、ブラウザの決まりによりオフライン保存は働きません（httpsが必要）。

## 公開する
GitHub Pages・Netlify・Cloudflare Pages に、このフォルダをそのまま置けば動きます。GitHub Pages は Settings → Pages で Branch を `main`、フォルダを `/(root)` にします。

## ホーム画面に追加してオフラインで遊ぶ
1. 公開したURL（https）を開く。iPhoneは Safari の共有ボタン →「ホーム画面に追加」。Androidは Chrome のメニュー →「ホーム画面に追加」。
2. ネットにつながった状態で、**ホーム画面のアイコンから一度起動**する。これで全部のデータが端末に保存され、以後は機内モードでも起動できます。
3. 更新は、アプリを終了して開き直すだけ。タイトル左下の `Ver` で確かめられます。

セーブは端末の中だけにあります。Safariで開いたときと、ホーム画面のアプリとでは、セーブは別です。設定 →「文字列で書き出す」で移せます。長く開かないと端末が消すことがあるので、出発前に一度開いておくと安心です。

## 操作
| | タッチ | PC | ゲームパッド |
|---|---|---|---|
| 移動 | 画面の左側 | A / D | 左スティック |
| 跳ぶ | 上向き矢印か、左を上へはじく | W / Space | A |
| 壁を登る | 左を壁の斜め上へ倒したまま | 壁へ向けて W | 左スティックを斜め上 |
| 駆ける | 二重の矢印 | Shift | B |
| 狙う・使う | 画面の右側を押したまま | マウス・左クリック | 右スティック・RT |
| 持ち替え | 右の道具 | 1〜3 / Q・E | X / LB・RB |
| 支柱 | 柱のボタン | F | Y |
| 地上へ | 右上の「地上へ」長押し | R 長押し | Back 長押し |
| 一時停止 | 右上 | Esc | Start |

爆弾と位相ドリルは、狙って指を離すと使います。

## テスト
```
node --test                       # 追加インストールなし
python3 tools/check_layout.py     # 以下は playwright と Chrome が必要（開発用）
python3 tools/check_play.py
python3 tools/check_update.py
```
