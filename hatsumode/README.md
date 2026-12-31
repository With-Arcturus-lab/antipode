# 星空の初詣

[企画と見本（#100）](https://github.com/With-Arcturus-lab/antipode/issues/100) に沿ったテスト版。毎年、日本時間（Asia/Tokyo）で1月1日0時から1月16日0時の直前まで。談話室の餅つきや正月飾りとは別に判定する。

「この場所を向く」を押した時点の日本時間で参拝年と参拝日を記録する。1月15日中に押した場合は、許可の確認やお祈りの途中で16日になっても、そのまま完了すれば15日付の絵馬を受け取れる。紹介を開いただけの場合や、途中で閉じて中断した場合は、16日以降に新しく参拝を始めることはできない。同じ年に同じ場所で受け取った絵馬があれば初回の記録を保つ。

## 確認手順

[元日プレビュー](https://with-arcturus-lab.github.io/antipode-test/?hatsumode=2027) で自室左側の窓際にある絵馬を開く。テスト環境だけがこの指定を受け付ける。初詣の中だけを2027年1月1日として扱い、端末時計、旅行、通常の初詣の記録には影響しない。

1. 参拝先14か所の一覧や紹介では位置情報やコンパスを要求しない。「この場所を向く」で初めて必要な許可を求める。許可を断った場合は記録しない。
2. 位置と方角がそろい、目標の±25度以内に1秒いると合図が鳴る。PCなどで方位センサーが反応しないときは、ドラッグや左右キーで向く。位置は既存センサーと同じ0.01度単位なので、1km未満では向きを問わない。
3. 合図の後はスマホを下ろしてもよい。画面を閉じた場合は中断し、裏に回った時間は判定に含めない。
4. 「Xでシェア」から投稿文と共通のリンクカードを確認する。「Xの投稿画面を開く」を選んだ場合だけXへ進み、投稿の確定は本人が行う。社寺名・参拝日・実在の参拝先の背景はX用カードに入れない。画面の絵馬・保存画像・端末共有はすべて「謹賀新年」の見出しで、参拝先の風景と参拝日は残す。ファイル名は「Antipode-2027-ema.png」のように年を入れ、社寺名は入れない。社寺名は参拝先の選択・紹介と記録一覧で確認できる。[カードの更新手順](../share/README.md)も参照。
5. 同じ場所を再訪してもその年の最初の日付・動物が残る。自室左上の「今日のきろく」を開き「これまでの絵馬を見る」から再表示できる。

## 機種変更とアカウント同期

旧端末で通信できる状態で一度開き、自室左上の「今日のきろく」→「これまでの絵馬を見る」で同期が終わるまで待つ。新端末では同じ環境の「おかえり」からユーザーIDとあいことばで入り、同じ画面を開く。元日プレビュー同士でも確認できる。通常の絵馬とは分けて保存する。テスト版と本番の間では移行しない。

- 年・参拝先・1月の参拝日・動物をアカウント別に保存し、絵は各端末で描く。画像、現在地、願い事は送信しない。保存したPNGそのものは端末に残る。
- 同年・同じ参拝先では最も早い日とそのときの動物が残る。同日の場合はサーバーの記録を優先。別アカウントへ明示的に端末をつなぐ場合も、既存のスタンプ帳と同じ合算ルールを使う。アカウントを削除すると絵馬も消える。
- 旧版の端末内の記録や通信が切れた間の絵馬は、ログイン時・オンライン復帰時・履歴を開いたときなどに再送する。同期に失敗した場合は旧端末のサイトデータを消さず、接続を確認し再度開く。同期前に旧端末のデータを失うと復元できない。
- データベースの新規導入には `setup.sql` を既存のアカウント関連機能のあとに一度だけ適用する。テスト用Supabaseには適用済み。専用の非公開テーブルへの直接アクセスは許可せず、同期関数で端末の認証とアカウントの一致を検査する。絵馬だけを持つアカウントも未使用アカウントの整理から除く。参拝先や動物を追加するときは保存先の制約も合わせて更新する。

## 構成

- `catalog.js` は参拝先、開催日、年単位の記録と投稿文。参拝先のIDと絵の位置を保つ。
- `sync.js` は未送信分の引き継ぎ、復元、重複の統合。初詣用の常時接続は追加しない。
- `visit.js` は参拝中のセンサーと時間管理。既存の `geo.js` と `sensors.js` を使用。
- `art.js` は960×960の透過PNGの合成。干支と動物は別々に選択。
- `event.js` と `event.css` は画面と操作。#51と同じく、画像共有に対応する端末と手動添付の両方に対応。
- `node --test tests/*.test.cjs` で全体を確認する。センサーと共有先アプリの挙動は実機でも確かめる。

## 画像の制作記録

2026年12月31日（日本時間）、OpenAIの画像生成ツールとAntipodeのキャラクター・背景資料、オーナー確認済みの出雲大社の絵馬見本を使用。下記は制作指示の要約。配信用にはWebPに変換した。参拝先の風景は創作したイメージで、全ての建物を正確に再現したものではない。

| 素材 | 制作指示 |
| --- | --- |
| approach.webp | 紺色の星空、雪の参道、温かな石灯籠と遠くの拝殿。中央の階段の上に木製の賽銭箱を追加。 |
| wood.webp | 見本の赤い紐、木目、輪郭を残して無地の絵馬を作成。 |
| entrance.webp | 自室の窓際専用。オーナー提供の富士山と梅の絵馬を112×112の透過WebPに変換。 |
| places.webp | 左から右、上から下へ一覧の順に14か所。雪の針葉樹、白狐、三重塔、木の鳥居、大提灯、だるま、大楠、宇治橋の朝日、千本鳥居、反橋、大しめ縄、海の鳥居、梅、沖縄の赤瓦と海。 |
| prayer.webp | 見本のひつじとタヌキ、既存の仲間たちを、目を閉じて手や翼を合わせたポーズに。 |
| zodiac.webp | 十二支を子から亥まで同じタッチで並べる。巳は手足のないとぐろ、卯は黒で鼻と手足の先が白い。未年は見本に近い prayer.webp のひつじを優先。 |

明治神宮の鳥居は、花の紋に見える3つの装飾を無地の長方形の金具に変更。画像生成ツールで作成した金具の部分だけを差し替え、ほかの13か所の絵は維持した。

## 参拝先の紹介リンク

2026年12月31日確認。紹介画面から、自治体・観光団体・国の解説を別タブで開く。下表の「掲載条件」は各運営元が公表しているリンクの規定。原則自由の範囲で案内元を明示し、先方の画像やロゴ、本文の転載、画面への埋め込みはしない。各社寺・掲載元による公認や提携を示すものではない。

| 参拝先 | 紹介ページ | 掲載条件 |
| --- | --- | --- |
| 北海道神宮 | [北海道神宮｜ようこそさっぽろ](https://www.sapporo.travel/spot/facility/hokkaido_shrine/) | [各ページ可](https://www.sapporo.travel/info/about/copyright/) |
| 竹駒神社 | [竹駒神社｜宮城まるごと探訪](https://www.miyagi-kankou.or.jp/theme/detail.php?id=12041) | [画像直リンク・埋め込み不可](https://www.miyagi-kankou.or.jp/page/sitepolicy/) |
| 成田山新勝寺 | [三重塔｜千葉県ホームページ](https://www.pref.chiba.lg.jp/kyouiku/bunkazai/bunkazai/n111-025-3.html) | [県名明記・独立表示](https://www.pref.chiba.lg.jp/homepage/about-site/link.html) |
| 明治神宮 | [本殿｜文化遺産オンライン](https://online.bunka.go.jp/heritages/detail/583373) | [原則自由・事前連絡不要](https://online.bunka.go.jp/about) |
| 浅草寺 | [二天門｜文化遺産オンライン](https://online.bunka.go.jp/heritages/detail/121557) | [原則自由・事前連絡不要](https://online.bunka.go.jp/about) |
| 川崎大師 | [川崎大師｜川崎市ホームページ](https://www.city.kawasaki.jp/880/page/0000000032.html) | [市名明記・連絡不要](https://www.city.kawasaki.jp/main/site_policy/0000000027.html) |
| 熱田神宮 | [熱田神宮｜名古屋市](https://www.city.nagoya.jp/kankou/kankouinfo/1013766/1013767/1013811/1013824.html) | [提供元明記・独立表示](https://www.city.nagoya.jp/about/1017985.html) |
| 伊勢神宮 | [伊勢神宮｜国土交通省ウェブサイト](https://www.mlit.go.jp/tagengo-db/H30-00745.html) | [省名明記・別窓](https://www.mlit.go.jp/link.html) |
| 伏見稲荷大社 | [千本鳥居｜京都市伏見区](https://www.city.kyoto.lg.jp/fushimi/page/0000105213.html) | [テキストリンク・原則自由](https://www.city.kyoto.lg.jp/main/site_policy/0000000005.html) |
| 住吉大社 | [反橋｜大阪市ホームページ](https://www.city.osaka.lg.jp/kensetsu/page/0000030558.html) | [市名明記・独立表示](https://www.city.osaka.lg.jp/main/site_policy/0000000122.html) |
| 出雲大社 | [出雲大社｜島根県ホームページ](https://www1.pref.shimane.lg.jp/life/bunka/bunkazai/shiseki/shisekidesu/shiseki09.html) | [県名明記・連絡不要](https://www.pref.shimane.lg.jp/cl.html) |
| 厳島神社 | [大鳥居｜文化遺産オンライン](https://online.bunka.go.jp/heritages/detail/176412) | [原則自由・事前連絡不要](https://online.bunka.go.jp/about) |
| 太宰府天満宮 | [太宰府天満宮｜太宰府市](https://www.city.dazaifu.lg.jp/site/kanko/11449.html) | [市への連絡不要](https://www.city.dazaifu.lg.jp/soshiki/2/2370.html) |
| 波上宮 | [波上宮｜おきなわ物語](https://www.okinawastory.jp/spot/1306) | [テキストリンク・連絡不要](https://www.okinawastory.jp/page/site) |

差し替え時は、個別ページへのリンク可否、申請や報告の要否、表示条件と実際の遷移先を確認する。アプリでの閲覧や参拝先選択だけでは紹介先へ通信しない。リンクには位置・参拝日・アカウント・プレビューの情報を付けない。

## 方角の目安に使った座標の参照先

各項目の位置欄を確認し、施設の代表点を登録。伊勢神宮は内宮を使用。

- [北海道神宮](https://ja.wikipedia.org/wiki/北海道神宮)
- [竹駒神社](https://ja.wikipedia.org/wiki/竹駒神社)
- [成田山新勝寺](https://ja.wikipedia.org/wiki/成田山新勝寺)
- [明治神宮](https://ja.wikipedia.org/wiki/明治神宮)
- [浅草寺](https://ja.wikipedia.org/wiki/浅草寺)
- [川崎大師](https://ja.wikipedia.org/wiki/川崎大師)
- [熱田神宮](https://ja.wikipedia.org/wiki/熱田神宮)
- [伊勢神宮 内宮](https://ja.wikipedia.org/wiki/皇大神宮)
- [伏見稲荷大社](https://ja.wikipedia.org/wiki/伏見稲荷大社)
- [住吉大社](https://ja.wikipedia.org/wiki/住吉大社)
- [出雲大社](https://ja.wikipedia.org/wiki/出雲大社)
- [厳島神社](https://ja.wikipedia.org/wiki/厳島神社)
- [太宰府天満宮](https://ja.wikipedia.org/wiki/太宰府天満宮)
- [波上宮](https://ja.wikipedia.org/wiki/波上宮)
