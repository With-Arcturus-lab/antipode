# Antipode 開発ガイド

[README](README.md) に戻る · [ローカル起動](#ローカル起動) · [自動テスト](#自動テスト) · [スマホ確認](#スマホ確認) · [配信確認](#配信確認) · [切り戻し](#切り戻し)

## 変更する場所を探す

入口は [index.html](index.html) です。画面のHTMLに加えて、同じファイルの中にボタンの処理、アプリの状態、保存、Supabaseとのやり取りが残っています。たとえば「招待ボタンの文言」は `famViewInvite`、「再発行中に古い一覧が届く」は `family/menu-requests.js` から調べます。

右列は [tests/](tests/) 内のファイル名です。複数の機能にまたがる変更では、関係する行を合わせて確認します。

| 変更したい機能 | 主なファイルと探す目印 | 関連テスト |
| --- | --- | --- |
| タイトル・絵本・星の子 | `index.html` の `openStory`、`firstOut`、`startTutor`、`tutEnd`。外の招待から入る経路も確認 | `story.test.cjs`、`tutorial-entry.test.cjs` |
| あいことば・引き継ぎ | `index.html` の `WORDS`、入力候補と `linkTo`。認証やアカウント作成は別途テスト版で確認 | `passphrase.test.cjs` |
| 画面の移動・演出の停止 | [scenes.js](scenes.js) が切り替えの順序と予約を管理。各画面の出入りは `index.html` の `go` 周辺。[画面ごとの役割](README.md#画面を切り替えるとき) | `scenes.test.cjs` |
| 見た目・レイアウト | [app.css](app.css) が共通、[travel/guide.css](travel/guide.css) が旅の紹介。読み込み順、HTMLのクラス、JSから変える寸法も確認 | `styles.test.cjs` |
| 外で向き合う・手動の向き | [geo.js](geo.js) は方角・距離・近距離判定。[sensors.js](sensors.js) は許可・方位・測位。入力や案内、ハグの成立判定は `index.html` | `geo.test.cjs`、`sensors.test.cjs`、`manual-heading.test.cjs` |
| 音・動物 | [audio.js](audio.js) がBGMと効果音、[animals.js](animals.js) がコマ再生。鳴らすタイミングや動きの選択は `index.html`。[しぐさの追加](README.md#動物のしぐさを追加するとき) | `audio.test.cjs`、`animals.test.cjs` |
| 季節・月・行事 | [calendar.js](calendar.js) が日付から判定。背景選択と `EVENT_MODES` は `index.html`。[季節や行事を指定した確認](README.md#季節月行事を確認するとき) | `calendar.test.cjs` |
| 出会い・談話室・在室の同期 | [realtime.js](realtime.js) は接続・購読・解除。送受信する内容、星の描画、こだまは `index.html`。[再接続の確認](README.md#リアルタイム通信を確認するとき) | `realtime.test.cjs`、`coffee-stars.test.cjs` |
| とっておきの部屋・招待 | `index.html` の `openFam`、`famViewList`、`famViewInvite` と、必要時に読み込む [family/menu-requests.js](family/menu-requests.js)。画面を離れた後の応答、再発行と再取得の順序を確認 | `family-menu.test.cjs`、`family-menu-loading.test.cjs`、`family-session.test.cjs` |
| 旅先・絵はがき | `index.html` の `CITIES` が場所の基準。[travel/catalog.js](travel/catalog.js) がJSONを読み込み検査し、[travel/guide.js](travel/guide.js) が紹介や切手の詳細を表示。[旅先の追加手順](travel/README.md)・[作画の記録](travel/ARTWORK.md) | `travel.test.cjs` |
| スタンプ帳・取得日 | [travel/album.js](travel/album.js) は一覧と同期のタイミング。`index.html` の `addStamp` が記録し、`pullRecords` がカレンダーと切手をまとめて取得 | `stamp-sync.test.cjs`、`travel.test.cjs` |

- 画像・音声は主にルート、旅の画像は `travel/illustrations/` と `travel/stamps/`、READMEの画面例は `docs/` にあります。利用条件は [READMEの素材に関する説明](README.md#著作権素材の利用について) を確認します。
- [リリースノート画面](releases/index.html) の内容は [releases/releases.js](releases/releases.js) にあります。画面は日本語固定で、旧翻訳辞書 `lang_*.js` は保管しています。
- [アカウント関連のSQL](supabase_account.sql) や [過去の修正SQL](fix_link_device_null.sql) はローカル起動に不要です。DBの変更は対象環境・影響・復旧方法を別途確認します。

## ローカル起動

ビルドや `npm install` は不要です。以下は macOS のターミナルで、Git、Python 3、Node.js を使う例です。コマンドは各リポジトリのルートで実行します。

**最初に環境を分けます。** [本番用リポジトリ](https://github.com/With-Arcturus-lab/antipode) と [テスト用リポジトリ](https://github.com/With-Arcturus-lab/antipode-test) は、別々の `config.js` を使います。ローカルでも読み込んだ設定の接続先が有効です。`?test` は確認用の道具、`?debug=1` はデバッグ表示などに使い、どちらも接続先は変えません。

両リポジトリを同じ親フォルダの `antipode/` と `antipode-test/` に用意し、テスト側は確認済みの `main` にしておきます。本番側の作業ブランチで、**確認したい変更をコミットしてから**次を実行します。未コミットの編集は入りません。

```sh
(
  set -e
  tmp=$(mktemp -d)
  mkdir "$tmp/site"
  git archive --format=tar --output="$tmp/app.tar" HEAD -- . ':(exclude)config.js'
  tar -xf "$tmp/app.tar" -C "$tmp/site"
  git -C ../antipode-test show HEAD:config.js > "$tmp/site/config.js"
  grep -q "name: 'test'" "$tmp/site/config.js"
  python3 -m http.server 8000 --bind 127.0.0.1 --directory "$tmp/site"
)
```

[ローカルの画面](http://127.0.0.1:8000/) を専用のブラウザプロファイルで開き、上部に「テスト版」と出ることを確認します。表示されなければ操作を止め、テスト側のブランチと設定を確認してください。起動後の操作はテスト環境に記録され得ます。終了は Ctrl+C。変更を取り込むときは再度実行します。手元の両リポジトリの設定ファイルは書き換えません。

## 自動テスト

Node.js の標準テストランナーを使います。たとえば部屋のメニューを直すときは、まず次を実行します。

```sh
node --test tests/family-menu.test.cjs tests/family-menu-loading.test.cjs tests/family-session.test.cjs
```

変更ごとに全件を実行し、失敗・スキップの有無を確認します。配信先ごとにコードが異なる場合は両方で実行します。

```sh
node --test tests/*.test.cjs
git diff --check
git diff --cached --check
```

新しいファイルはステージしてから差分も確認します。コミット後は、分岐元が `origin/main` の場合、`git diff --check origin/main...HEAD` でPR全体を確認できます。自動テストは通信や端末を模擬するため、実際の同期・権限・音・表示の確認は別に行います。

## 変更を分ける

- ファイル移動、挙動の修正、新機能はそれぞれ独立して確認・切り戻しができる差分にします。移動時は読み込み順、パス、テストが参照する箇所も一緒に直します。
- 通信の修正では「開く → 閉じる → 開き直す → 古い応答が届く」をテストにします。別端末での更新、失敗、タイムアウトも含め、前の画面の応答が今の画面を変えないか確認します。
- `localStorage` のキーと保存形式、既存の招待URL、以前の言語のあいことばを維持します。場所IDは翻訳前の `cc + '-' + n` です。表示名を変えても取得日や一覧から外れた場所の記録を失わないようにします。
- PRには対象Issue、変更範囲、実行したテストと結果、確認した環境・端末、未確認事項を残します。接続情報、実際の招待URL、QRコード、あいことば、位置情報をログや画像に含めません。

## スマホ確認

配信の了承を得たテスト版を HTTPS で開きます。iPhone Safari では「テスト版」の表示を確かめ、テスト専用のアカウントで変更箇所とその前後を確認します。

| 場面 | 確認すること |
| --- | --- |
| 起動・復帰 | 新規と既存の両方で自室に入れる。縦横の回転やバックグラウンドからの復帰後も、ボタンが押せて音や動きが二重にならない |
| 外・星の子 | 位置情報の許可・見送り、コンパスの許可・拒否を分けて試す。練習のスキップ、手動操作、設定からの再練習、招待での入室を確認 |
| 談話室・とっておきの部屋 | 別アカウントの2端末で入退室と再接続を確認。とっておきの部屋ではハグ後に同じ部屋へ戻れる。メニューを開き直しても、再発行した招待のQR・コピー・共有が一致する |
| 旅・記録 | 閲覧だけでは許可を求めない。向いた後の切手と初回取得日が、再読み込み後や同じアカウントの別端末でも残る |

## 配信確認

1. 反映前に対象のリポジトリ、ブランチ、現在公開中の正常なコミットIDを記録します。テスト側には独自の差分があるため、変更した部分だけを適用し、`config.js` の差分がないことを確認します。JSやCSSを更新するときは `index.html` の `?v=` と、動的に読む `loadFamMenu` などの参照も確認します。
2. テスト版で確認し、了承を得てから本番のPRをマージします。各環境で対象の `main` のコミットと GitHub Actions の Pages 配信成功を照合します。テスト版の公開と本番マージは別の操作です。
3. 対象リポジトリで `git fetch origin` を実行し、`origin/main` がその配信コミットを指していることを確認します。以下はテスト版の例です。本番を確認するときは本番のリポジトリで `base` の末尾を `/antipode/` に変えます。

```sh
(
  set -e
  rev=$(git rev-parse origin/main)
  base=https://with-arcturus-lab.github.io/antipode-test/
  check=$(mktemp -d)
  for asset in index.html 'config.js?v=1' 'family/menu-requests.js?v=4'
  do
    file=${asset%%\?*}
    curl -fsS "$base$asset" -o "$check/file"
    test "$(git hash-object "$check/file")" = "$(git rev-parse "$rev:$file")"
    echo "一致 $file"
  done
)
```

`asset` の一覧はその版のHTMLやJSが実際に要求するパスに合わせ、変更したJS・CSS・JSON・画像も加えます。すべて「一致」と出ることを確認します。途中で止まったら、対象コミット、パスの大文字小文字、配信状況、キャッシュを確認します。ブラウザでも再読み込みし、開発者ツールで読込失敗や例外がないか、変更した画面を開いて確認します。文書だけの変更は GitHub 上でリンク・図・表示も確認します。

## 切り戻し

配信後に問題が出たら、次の反映を止め、発生環境、再現手順、問題のコミットと直前の正常なコミットを特定します。テスト版だけの問題なら対象はテスト側です。

未コミットの変更がないことを `git status --short` で確認します。次は **最新の1コミットが対象で、親が1つの場合**（Squash マージを含む）の例です。履歴と差分を確認してから実行します。

```sh
git fetch origin
git log -2 --oneline origin/main
git show --stat origin/main
```

```sh
git switch -c rollback/last-change origin/main
git revert --no-edit HEAD
git diff --exit-code origin/main^ HEAD
node --test tests/*.test.cjs
```

差分が空なら、直前のファイル構成に戻っています。別の変更が後から入っている場合や親が複数ある場合はこの例を使わず、残す変更と戻す差分を確認します。競合で中断した場合は `git revert --abort` で取り消して見直せます。

切り戻しもPRでレビューし、了承を得てから対象環境へ反映します。配信ファイルの照合、問題の再現手順、既存記録の読み込みを再確認します。コードを戻してもDBや端末の保存データは戻りません。復旧のために設定や利用者の記録を上書きしないでください。
