# 見た目の確認環境（見本データと Web での撮影）

デザインを作り直すときに、本物らしい名刺の見本データを入れて、Web 版の画面を 390×844 @3x で撮るための手順。
**ローカル専用**。本番の D1 / R2 には触らない。

## 0. 準備（最初の 1 回）

```sh
npm --prefix backend ci
npm --prefix frontend ci
npx --prefix frontend playwright install chromium   # 失敗しても、入っている Chrome / Edge を使う
```

`backend/.dev.vars`（git に入らない）を作る。Web 版をいろいろなポートで開くので、localhost の全ポートを許可する。

```sh
BETTER_AUTH_SECRET=<32文字以上のランダムな文字列>
AUTH_TRUSTED_ORIGINS="http://localhost:*,http://127.0.0.1:*"
```

ローカルの D1 にテーブルを作る: `npm --prefix backend run db:init`

## 1. backend を動かす（8787）

```sh
npm --prefix backend run dev        # = wrangler dev --local（http://127.0.0.1:8787）
```

すでに 8787 で動いていれば（ほかのワーカーが起動済みなど）、それをそのまま使う。2 つ目は起動しない。

## 2. 見本データを入れる

```sh
node frontend/scripts/seed-design.mjs --local
```

- `--local` が無いと何もしない。API が localhost / 127.0.0.1 以外なら止まる。
- 何度流してもよい（見本アカウントの名刺を消して作り直す。交換も一緒に作り直される）。
- 8787 の backend が**別のワークツリーで**動いているときは、メール確認済みにする SQL をその D1 に流すため
  `--persist-to <そのワークツリー>/backend/.wrangler/state` を付ける（API への登録はどちらでも同じ）。

入るもの:

| アカウント | パスワード | 名刺 | アルバム |
| --- | --- | --- | --- |
| `design-a@flocka.local`（山田 花子） | `flocka-design-1` | 写真部 / デザイン研究会 | 6 枚（2026年8月〜12月、メモ・場所あり） |
| `design-b@flocka.local`（佐藤 蓮） | `flocka-design-1` | 佐藤 蓮 / 佐藤 蓮（軽音） | 4 枚 |

ほかに相手役のアカウント（Kenji Tanaka・渡辺 さくら・中村 拓海・Mio Kobayashi、パスワード同じ）がある。
A と B はお互いの名刺を交換済み。

名刺の画像は `frontend/scripts/sample-cards/*.jpg`（910×550）。作り直すときは
`node frontend/scripts/make-sample-cards.mjs`（HTML/CSS で描いて Playwright で撮る）。

## 3. Web 版を動かす

ポートはワーカーごとに別の番号にする（例: 交換 8101、アルバム 8102、作成 8103、認証 8104）。

```sh
cd frontend
npx expo start --web --port 8101
```

- `CI=1` を付けるとファイルの変更を読み直さなくなるので付けない。
- `EXPO_PUBLIC_API_URL` を指定しなければ `http://127.0.0.1:8787` に繋がる。
- Web では `expo-secure-store` が使えないので、トークンは `utils/api/token.web.ts` で localStorage に置く（開発用）。

## 4. 撮る

```sh
cd frontend
node scripts/shoot.mjs 8101 /home /correction "/card-detail?id={exchange}"
node scripts/shoot.mjs 8104 /sign-in /sign-up --account none
```

- 既定はアカウント A でログインした状態（API でトークンを取り、localStorage に入れてから開く）。
  `--account b` で B、`--account none` でログインしていない状態。
- 画像は `%TEMP%/flocka-shots/<port>/<番号>-<パス>.png`。`--out <dir>` で変えられる。`--wait <ms>` で開いてから撮るまでの待ち（既定 1200）。
- パスの中の置き換え:
  - `{exchange}` `{exchange2}` … アルバムの 1・2 枚目の交換 ID
  - `{card}` `{card2}` … 自分の名刺の 1・2 枚目の ID
  - `{qr}` … 相手（渡辺 さくら）の名刺の交換用 QR の中身（読み取り後の確認画面に使う）
- パスの後ろに `|` で操作を続けられる: `click:<表示されている文字>` `wait:<ms>` `fill:<placeholder>=<値>` `press:<キー>` `scroll:<px>`
  - 例: `"/home|click:読み取る|wait:800"`
- **Git Bash から動かすときは** `/home` が `C:/Program Files/Git/home` に書き換わるので、`MSYS_NO_PATHCONV=1` を付ける（PowerShell なら不要）。

一覧画像（コンタクトシート）:

```sh
node scripts/contact-sheet.mjs <画像のフォルダ> <出力.png> --cols 6 --title "見出し"
```

### 画面とパス

| 画面 | パス |
| --- | --- |
| 交換（見せる） | `/home` |
| 交換（読み取る） | `"/home\|click:読み取る\|wait:800"` |
| アルバム | `/correction` |
| 詳細 | `"/card-detail?id={exchange}"` |
| 読み取り後の確認 | `"/card-preview?qrData={qr}&selectedCardId={card}&selectedCardName=写真部"` |
| 読み取り（単独画面） | `/scan-qr` |
| マイページ | `/my-page` |
| 作成 1 写真 / 2 名前 / 3 リンク / 4 確認 | `/card-upload` `/card-upload-flow/input-basic-info` `/card-upload-flow/input-links` `"/card-upload-flow/review?name=山田 花子&bio=写真部"` |
| 編集 | `"/edit-card?id={card}"` |
| はじめ / ログイン / 新規登録 | `/` `/sign-in` `/sign-up`（`--account none`） |
| メール確認 | `"/sign-up-auth?email=design-a@flocka.local"`（`--account none`） |
| パスワード再設定（メール送信 / 新しいパスワード） | `/forgot-password` `"/reset-password?token=sample"`（`--account none`） |

### Web で撮れないもの

- **カメラ**（交換の「読み取る」、`/scan-qr`）: ヘッドレスのブラウザにカメラが無いので「カメラの許可が必要です」の画面になる。
  枠や下のボタンの見た目は撮れるが、カメラ映像の上に重ねた見え方は実機で確かめる。
- **写真の選択・撮影**（作成の 1 ステップ目、編集の「画像を変更」）: ファイル選択のダイアログは撮れない。選んだ後の状態は確認画面（review）に `imageUri` を渡せば近い見た目になる。
- **Android 固有の見え方**: Web と iOS は背景ぼかし（backdrop-filter / BlurView）を使い、Android はぼかし無しで白 72% の面になる。
  Android の見え方はエミュレーターで確かめる（Web では再現しない）。
- ハプティクス・通知・近くの人（BLE）は Web では動かない。

## Android で気をつけること（Pixel 9 / Expo Go で確認）

- `Pressable` の `style` に関数（`({ pressed }) => ...`）を渡すときは `@/components/glass/Pressable` を使う。
  react-native の `Pressable` のままだと、NativeWind の変換で関数の style が捨てられ、ボタンの地や高さが消える（Web では起きない）。
- キーボードで下の主ボタンを押し上げる画面は `components/layout/KeyboardAvoidingArea` を使う。
  `KeyboardAvoidingView` の `height` は、edge-to-edge だとキーボードを閉じた後に下に空きが残る。
  app.json は `softwareKeyboardLayoutMode: pan` なので、入力欄が画面の下の方にある画面（受け取る前のメモなど）では、
  その欄の `onFocus` で `ref` の `reserve()` を呼び、キーボードが出る前に下を空けておく（pan と二重にずれない）。
- 同じ画面のまま別の名刺に替わる（詳細を A → B → A と開く）と、Android の expo-image が何も描かなくなることがある。
  `MeishiCard` と `CardBackdrop` は画像ごとに作り直すようにしてある。画像を直接 `expo-image` で出すときも `key` に URL を付ける。
- すりガラス（`GlassSurface`）には Android で影（elevation）を付けない。半透明の面に影が透けて灰色の板に見える。`GlassSurface` が自動で外す。
- モーダルは `statusBarTranslucent navigationBarTranslucent` を付け、下のナビゲーションバーの所まで地を描く。
