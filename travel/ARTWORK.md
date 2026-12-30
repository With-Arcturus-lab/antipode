# 「世界を向く」絵はがきと切手の制作記録

この台帳には36か所の絵はがきと切手、計72点の制作記録を収録しています。最初の4都市は生成時の指示文の原文と[元絵の出どころ](#元絵の出どころ)を、[追加6か所](#追加6か所の制作記録)は制作資料に残る指示の要約を掲載しています。札幌以降の18か所は[制作記録と改訂履歴](#札幌以降の制作記録)にまとめました。[ホバートとマナウスの制作記録](#ホバートとマナウスの制作記録)と[ウランバートルからパースまでの6か所](#ウランバートルからパースまでの6か所)は末尾にあります。

| 旅先 | 絵はがき | 切手 |
| --- | --- | --- |
| リスボン | [絵はがき](illustrations/lisbon-momonga.png) | [切手](stamps/lisbon-momonga-stamp.webp) |
| パリ | [絵はがき](illustrations/paris-yamane.png) | [切手](stamps/paris-yamane-stamp.webp) |
| エディンバラ | [絵はがき](illustrations/edinburgh-usagi.png) | [切手](stamps/edinburgh-stamp.webp) |
| ロンドン | [絵はがき](illustrations/london-shimaenaga.png) | [切手](stamps/london-shimaenaga-stamp.webp) |
| サントリーニ島 | [絵はがき](illustrations/santorini.png) | [切手](stamps/santorini-stamp.webp) |
| ヴェネツィア | [絵はがき](illustrations/venice.png) | [切手](stamps/venice-stamp.webp) |
| カッパドキア | [絵はがき](illustrations/cappadocia.png) | [切手](stamps/cappadocia-stamp.webp) |
| ウユニ | [絵はがき](illustrations/uyuni.png) | [切手](stamps/uyuni-stamp.webp) |
| 那覇 | [絵はがき](illustrations/naha.png) | [切手](stamps/naha-stamp.webp) |
| ロヴァニエミ | [絵はがき](illustrations/rovaniemi.png) | [切手](stamps/rovaniemi-stamp.webp) |
| 札幌 | [絵はがき](illustrations/sapporo.png) | [切手](stamps/sapporo-stamp.webp) |
| シンガポール | [絵はがき](illustrations/singapore.png) | [切手](stamps/singapore-stamp.webp) |
| マラケシュ | [絵はがき](illustrations/marrakesh.png) | [切手](stamps/marrakesh-stamp.webp) |
| ニューヨーク | [絵はがき](illustrations/newyork.png) | [切手](stamps/newyork-stamp.webp) |
| クイーンズタウン | [絵はがき](illustrations/queenstown.png) | [切手](stamps/queenstown-stamp.webp) |
| カイロ | [絵はがき](illustrations/cairo.png) | [切手](stamps/cairo-stamp.webp) |
| ナイロビ | [絵はがき](illustrations/nairobi.png) | [切手](stamps/nairobi-stamp.webp) |
| タヒチ | [絵はがき](illustrations/tahiti.png) | [切手](stamps/tahiti-stamp.webp) |
| ハバナ | [絵はがき](illustrations/havana.png) | [切手](stamps/havana-stamp.webp) |
| クスコ | [絵はがき](illustrations/cusco.png) | [切手](stamps/cusco-stamp.webp) |
| イグアスの滝 | [絵はがき](illustrations/iguazu.png) | [切手](stamps/iguazu-stamp.webp) |
| 昭和基地 | [絵はがき](illustrations/syowa.png) | [切手](stamps/syowa-stamp.webp) |
| 九份 | [絵はがき](illustrations/jiufen.png) | [切手](stamps/jiufen-stamp.webp) |
| プラハ | [絵はがき](illustrations/prague.png) | [切手](stamps/prague-stamp.webp) |
| バンフ | [絵はがき](illustrations/banff.png) | [切手](stamps/banff-stamp.webp) |
| ツェルマット | [絵はがき](illustrations/zermatt.png) | [切手](stamps/zermatt-stamp.webp) |
| ホイアン | [絵はがき](illustrations/hoian.png) | [切手](stamps/hoian-stamp.webp) |
| グアナファト | [絵はがき](illustrations/guanajuato.png) | [切手](stamps/guanajuato-stamp.webp) |
| ホバート | [絵はがき](illustrations/hobart.png) | [切手](stamps/hobart-stamp.webp) |
| マナウス | [絵はがき](illustrations/manaus.png) | [切手](stamps/manaus-stamp.webp) |
| ウランバートル | [絵はがき](illustrations/ulaanbaatar.png) | [切手](stamps/ulaanbaatar-stamp.webp) |
| 香港 | [絵はがき](illustrations/hongkong.png) | [切手](stamps/hongkong-stamp.webp) |
| アディスアベバ | [絵はがき](illustrations/addisababa.png) | [切手](stamps/addisababa-stamp.webp) |
| イエローナイフ | [絵はがき](illustrations/yellowknife.png) | [切手](stamps/yellowknife-stamp.webp) |
| リマ | [絵はがき](illustrations/lima.png) | [切手](stamps/lima-stamp.webp) |
| パース | [絵はがき](illustrations/perth.png) | [切手](stamps/perth-stamp.webp) |

## リスボン

### リスボンの絵はがき

- 画像　[illustrations/lisbon-momonga.png](illustrations/lisbon-momonga.png)
- 制作日　2026-12-30（日本時間）
- 使用ツール　Codex 内蔵の画像生成ツール（image_gen）、Node.js の sharp（合成・縮小・書き出し）
- 書き出し　358 × 165 px、PNG

既存の風景画をもとに背景を生成し、カメラを構えるモモンガの原画（`02_four_directions/03_momonga/03_camera/left.png`）を描き直さずに合成しました。

**合成手順**　透過余白を含む 512 px 四方の原画を 222 px 四方に縮小し、1847 × 851 px の背景の左上から右に 1122 px、下に 559 px の位置に原画の左上を合わせました。

**背景の生成指示文（原文）**

> Edit this Antipode Lisbon pixel-art postcard into a pristine high-resolution environment layer for a layered panoramic postcard. Recreate the supplied scene as faithfully as possible at high resolution in exactly the same extra wide 2.17:1 aspect ratio, a full-bleed rectangular image, square corners. Preserve the cosy indigo Lisbon evening, antique lantern on left, yellow and cream vintage tram going uphill on inset steel rails in bottom left third, buildings with terracotta roofs and tiny glowing windows, twin-towered church, distant bridge, deep blue Tagus and tiny reflections, the panoramic vista down the hill. Beautiful deliberate old 16-bit game pixel clusters, clear staircase edges and restrained shading in cobalt blue and golden amber. Lisbon street details like blue and ivory azulejo tiles near ground level, small hot pink bougainvillea blossoms on a balcony. IMPORTANT for the layout: the cream stone wall running along the RIGHT of the tram in the near foreground has a clean, broad, EMPTY flat top lit warmly, with visible top surface passing 67% across and 88% down the entire image. Keep this stone ledge bare, clear of flowers or fixtures in that spot, with dark greenery or shadow immediately behind so a separate little sprite can be placed there later. No character now. This is the landscape layer alone. No people, animals, silhouettes, cars, signs, lettering, stars as graphic icons, numbers, frames, darkened corners, blur, smooth painting, illustration border or UI.

### リスボンの切手

- 画像　[stamps/lisbon-momonga-stamp.webp](stamps/lisbon-momonga-stamp.webp)
- 制作日　2026-12-30（日本時間）
- 使用ツール　Codex 内蔵の画像生成ツール（image_gen）、Node.js の sharp（縮小・書き出し）
- 書き出し　512 × 512 px、透過 WebP

[リスボンの元の切手](#リスボンの元絵)と、絵はがきに使ったカメラを構えるモモンガの原画を参照し、切手の構図に合わせてキャラクターを描き直しました。

**画像の生成指示文（原文）**

> Precise-object-edit. Image 1 is the existing square collectible stamp of this city. Image 2 shows the exact little mascot to incorporate within its illustration. Create the matching 'travelling friends' edition of the Antipode stamp in the original's crisp 16-bit pixel art. The only new event is this happy little animal within the scene. Lisbon. Keep the iconic golden yellow vintage tram as the big main subject on the LEFT and center. Preserve its number plate reading precisely "28", cream roof, golden headlamp, curving rails, deep cobalt starry sky, terracotta roofs, distant lights and pink flowers from the original. A little cream stone ledge comes in from the RIGHT edge of the scene in the lower right foreground. Perch just ONE small Japanese flying squirrel sprite from image 2 on that ledge looking LEFT and photographing the tram. Its entire body should be only around 20-22% of the full stamp width. Keep it well inside the picture area and below the horizon, over the lower right roof area. The squirrel is the passenger of this story. EXACTLY copy that left profile, a single round dusty rosy taupe puff with one visible round pink-centred ear, ONE closed happy chevron eye and a tiny nose in profile, pale cream cheek and belly, tiny tucked feet, furry tail at bottom right. The little warm brown camera points left, held between its tiny paws with its strap curving around its body. Preserve the exact mascot shape in image 2 without inventing any anatomy. No separate head, no long limbs. Keep the existing six uppercase letters "LISBOA" in cream chunky pixel type centered below between the two gold four-point stars. No text except LISBOA and 28.
> Copy image 1's complete original SQUARE stamp shape and design verbatim: front-on, no tilt, cream perforated paper, dark navy pixel outline with all FOUR sides and ALL corners fully visible, evenly spaced pixel-cut scallops, fine ochre gold inner rule, a dark navy name band at bottom in original position, no objects overlapping its text. Keep a narrow transparent safety margin around the entire serrated edge. Transparent alpha outside the stamp AND in each indentation. No opaque background or checkerboard. Everything inside printed area is opaque. Big clean stepped pixel shapes, warm lighting, dark crisp outlines, no photo, blur, smooth vector edges, vignette or drop shadow. No other animals, labels, logos, marks, postmarks, signatures or extra text. One centered stamp by itself.

## パリ

### パリの絵はがき

- 画像　[illustrations/paris-yamane.png](illustrations/paris-yamane.png)
- 制作日　2026-12-30（日本時間）
- 使用ツール　Codex 内蔵の画像生成ツール（image_gen）、Node.js の sharp（合成・縮小・書き出し）
- 書き出し　358 × 165 px、PNG

既存の風景画をもとに背景を生成し、絵はがきを見せるヤマネの原画（`01_original/04_yamane/06_postcard.png`）を描き直さずに合成しました。

**合成手順**　透過余白を含む 512 px 四方の原画を 211 px 四方に縮小し、1847 × 851 px の背景の左上から右に 52 px、下に 408 px の位置に原画の左上を合わせました。

**背景の生成指示文（原文）**

> Edit the supplied panoramic pixel-art postcard of Paris into a finished landscape layer. Keep its exact 2.17:1 wide panoramic framing and the same architecture, tree framing the scene on the left, spring sun dappling green bouquiniste book boxes, honey-coloured stone embankment, black lamppost, arched bridge and Notre-Dame across the shimmering turquoise Seine. Delicate sunlight on the open cream book pages, a few drifting pink blossom petals over the water. Important small change: prepare an empty little perch beside the open cream book. Under the green bookstall lid, let the stack of three horizontal red and ochre books on the LEFT be a touch wider and LOWER, with the top book a clear horizontal surface, dark blue and teal spines immediately behind it. Enough empty space for a tiny mascot to sit on top of the red books later. Keep the open book propped to its right. The shelf and this stack are EMPTY, add no character. Preserve this gentle clear spring morning, vibrant wide scenic view, deliberate crisp 16-bit pixel clusters, light and shadow in distinct stepped pixels as reference, no brushwork. No people, animals, figures, visible words, letters, signage, numbers, logos, frames or UI. One full-bleed rectangle to the edges; no added inset.

### パリの切手

- 画像　[stamps/paris-yamane-stamp.webp](stamps/paris-yamane-stamp.webp)
- 制作日　2026-12-30（日本時間）
- 使用ツール　Codex 内蔵の画像生成ツール（image_gen）、Node.js の sharp（縮小・書き出し）
- 書き出し　512 × 512 px、透過 WebP

従来のパリの切手と、絵はがきに使った絵はがきを見せるヤマネの原画を参照し、切手の構図に合わせてキャラクターを描き直しました。

**画像の生成指示文（原文）**

> Precise-object-edit. Image 1 is the existing square collectible stamp of this city. Image 2 shows the exact little mascot to incorporate within its illustration. Create the matching 'travelling friends' edition of the Antipode stamp in the original's crisp 16-bit pixel art. The only new event is this happy little animal within the scene. Paris. Retain the beautiful blue spring sky, blossoming tree, green bookstall and open cream book, Notre-Dame's twin towers, stone bridge and turquoise water. The green bookstall is the main subject. Add ONE tiny happy golden Japanese dormouse seated on a small stack of two horizontal red books immediately LEFT OF the open ivory book within the green box. Make room for this by replacing a few left upright books with the little stack, leaving some colorful book spines and the propped open book clearly visible. The animal is about 20-22% of the full stamp width. Keep its outline distinct from the books. EXACTLY match the sprite in image 2, including its face, color and pose: a single fluffy golden caramel ball, rounded pink inside ears, a dark brown forehead stripe tapering down to a point, cream cheeks and belly, two smiling ^ ^ closed eyes, no nose or mouth, tiny paws, two little feet. It is proudly showing its miniature postcard of green hills with cream margins to the viewer. No separate head, no long limbs. No lettering on books or postcard. Preserve the five uppercase letters "PARIS" in cream chunky pixel type centered below between the two gold four-point stars. No text except PARIS.
> Copy image 1's complete original SQUARE stamp shape and design verbatim: front-on, no tilt, cream perforated paper, dark navy pixel outline with all FOUR sides and ALL corners fully visible, evenly spaced pixel-cut scallops, fine ochre gold inner rule, a dark navy name band at bottom in original position, no objects overlapping its text. Keep a narrow transparent safety margin around the entire serrated edge. Transparent alpha outside the stamp AND in each indentation. No opaque background or checkerboard. Everything inside printed area is opaque. Big clean stepped pixel shapes, warm lighting, dark crisp outlines, no photo, blur, smooth vector edges, vignette or drop shadow. No other animals, labels, logos, marks, postmarks, signatures or extra text. One centered stamp by itself.

## エディンバラ

### エディンバラの絵はがき

- 画像　[illustrations/edinburgh-usagi.png](illustrations/edinburgh-usagi.png)
- 制作日　2026-12-30（日本時間）
- 使用ツール　Codex 内蔵の画像生成ツール（image_gen）、Node.js の sharp（縮小・書き出し）
- 書き出し　358 × 165 px、PNG

元のエディンバラの風景画と「旅する五匹のふわふわ動物たち」の5行目・3列目にいるカメラを持ったノウサギを参照し、風景にノウサギを描き加えました。

**画像の生成指示文（原文）**

> Use case: compositing, high-fidelity edit of image 1, the panoramic pixel-art Edinburgh postcard. Keep the exact full-width scene, proportions of the green bench, castle, sky, streetlamp, colours and framing unchanged.
> Place just ONE copy of the tiny camera-holding mascot sprite supplied in image 2, perched on the green bench seat near bottom left, centred at x=17%, feet at y=82.5%. The sprite is small, about a THIRD the width of the bench, only 4.3% of the whole landscape width (about 80 pixels wide on an 1847-pixel canvas and 100 pixels tall to ear tips). 
> Most important: match the actual sprite in image 2 precisely as if pasted and scaled proportionately, including its camera. Preserve the compact front-facing happy rabbit mascot exactly. A single almost perfect circular ball of dusty pink-tan fur with two light pink inner ears sticking up above the ball, cream oval on its lower half, two tiny joyful black curved closed chevron eyes above a tiny brown camera with one round lens, two round mitten paws holding it to its belly and two tiny nubs for feet. Both eyes and BOTH ears showing. No distinct head, no neck, no muzzle, no mouth, no nose, no shoulders, no visible legs. It is a perfectly round fluffy single puff with ears, NOT a realistic hare. Do not redesign the character or turn it into profile. Match its colour and proportions. A tiny contact shadow directly beneath it. 
> Everything else stays identical to image 1. Return one full-bleed extra-wide 2.17:1 horizontal landscape scene, keep the same crisp blocky 16-bit pixels. No labels, type, panels, border, additional characters, sticker outlines, zoom or crop.

### エディンバラの切手

- 画像　[stamps/edinburgh-stamp.webp](stamps/edinburgh-stamp.webp)
- 制作日　2026-12-30（日本時間）
- 使用ツール　Codex 内蔵の画像生成ツール（image_gen）、Node.js の sharp（縮小・書き出し）
- 書き出し　512 × 512 px、透過 WebP

元のエディンバラ城の切手と、カメラを持ったノウサギの原画（05_usagi/03_camera.png）を参照し、お城を背に自撮りをする構図に仕上げました。

**画像の生成指示文（原文）**

> Precise-object-edit. Image 1 is our existing Edinburgh 16-bit pixel art stamp, image 2 is the exact Antipode Japanese hare mascot. Create ONE square collectible postage stamp by editing image 1. The picture IS the little rabbit's own travel selfie with Edinburgh Castle in warm autumn light!
> Keep the original sunlit buildings, castle on rocky crag, cloud shapes in lilac and peach, and burnt orange autumn foliage. In the LOWER RIGHT foreground of the illustration add just ONE round Japanese hare like the one in image 2, very close to the lens as if it is taking this picture itself. It pops up from behind the gold line above the nameplate, occupying about a third of the stamp's width. Cute slightly off-centre pose with a small tilt toward the left, both long ears fully in the frame; one little round paw held near cheek in joyful greeting, the other reaching toward the lens at the bottom right corner in foreshortened selfie perspective. No visible camera or phone as we see from the selfie camera's viewpoint. Keep the castle silhouette clear. Make this feel like an unposed happy souvenir photo. A few original autumn leaves visible below. No other figures.
> Match the exact soft, lovable simplicity of the animal from image 2. Head and body form ONE round dusty mushroom pink fluffy ball with two chunky long ears with pink insides. Tiny pair of close together black smiling upward chevron eyes ^ ^. NO mouth, nose, muzzle, whiskers or eyebrows. Cream fur patch on tummy. Tiny round mitten paws, no fingers or long arms, no accessories. Integrate its stepped dark contours and shading into the same chunky 16-bit pixel art.
> Keep ALL of the stamp's original graphic design intact, flat and straight-on with square proportions, perfectly even cream paper teeth, dark navy pixel outlines around all four sides, gold inner border, original navy title band at bottom with the exact nine capital letters "EDINBURGH" in cream pixel lettering centered between two gold four-point stars. Keep all illustration inside its gold frame. No other words, postmark, values, logos, panels, shadows or decoration. Whole square with every edge visible and a narrow transparent safety margin on four sides. True transparency around the paper and within the notches, no opaque background or checkerboard.

## ロンドン

### ロンドンの絵はがき

- 画像　[illustrations/london-shimaenaga.png](illustrations/london-shimaenaga.png)
- 制作日　2026-12-30（日本時間）
- 使用ツール　Codex 内蔵の画像生成ツール（image_gen）、Node.js の sharp（縮小・書き出し）
- 書き出し　358 × 165 px、PNG

元のロンドンの風景画と、キャラクターの四方向の原画にあるシマエナガの後ろ姿を参照しました。川沿いの石の上に、羽を広げてテムズ川を眺めるシマエナガを描き加えました。

**画像の生成指示文（原文）**

> Precise-object-edit, a very small local change to our original Antipode postcard. Image 1 is the exact FULL-WIDTH London postcard to edit. Image 2 is the original rear-view sprite of our fluffy white Japanese long-tailed tit.
> Place just ONE little bird from image 2, BACK TURNED TO US, perched on the nearest stone parapet along the riverside footpath. Seat it on the bare stone ledge in the gap between the pink flowers and the bench, directly beneath the clock tower, with its feet touching the golden top edge of the wall about 42% from left and 83% down. It gazes across the Thames toward the sparkling water and clock tower, like a little traveler sharing our view. It's a small delightful discovery within the landscape: about 5% of the full canvas width. Keep the identical plump single snowy cream-white fluffy round silhouette, warm light catching its top, two tiny chestnut wings with dark ends, tiny charcoal tail in center and feet, no ears. Show joy through the pose: tip the head a bit, its two tiny wings lifted slightly out to the sides with delight. No visible face, no eyes on the back, no human details, no accessories. Add a little contact shadow on the ledge. Match the exact stepped pixels, outline and limited warm shading of the existing 16-bit pixel art, no smooth rendering.
> Preserve EVERYTHING ELSE as closely as possible, same wide horizontal 2.17:1 framing, same clock tower, glowing skyline, river reflections, same distant small red double-decker with EMPTY lit windows, same bridge, sky, tree, flowers, lamp, empty bench and wet paving. No zoom, no crop, no characters inside the bus, no other animals or people, no logos, no text, no hearts, no symbols, no frames or overlays.

### ロンドンの切手

- 画像　[stamps/london-shimaenaga-stamp.webp](stamps/london-shimaenaga-stamp.webp)
- 制作日　2026-12-30（日本時間）
- 使用ツール　Codex 内蔵の画像生成ツール（image_gen）、Node.js の sharp（縮小・書き出し）
- 書き出し　512 × 512 px、透過 WebP

元のロンドンの切手と、カメラを持ったシマエナガの原画（02_shimaenaga/03_camera.png）を参照しました。赤いバスと時計塔を背景に、右下でシマエナガがカメラを構えています。

**画像の生成指示文（原文）**

> Precise-object-edit. Image 1 is the exact existing Antipode LONDON square stamp to edit. Image 2 is the character reference, our cheerful little white Japanese long-tailed tit holding a camera. Return ONE transparent square pixel-art postage stamp. Preserve the exact visual design of image 1. Change only the lower right part of the illustrated scene to add the character from image 2.
> In the near foreground, in the lower right corner inside the picture window beneath the clock tower, place ONE smiling bird, facing us and cradling its tiny vintage brown camera, just like image 2. A charming vacation photo moment. Let the bird fill about 25% of the full canvas width. Its face and camera should be clear at small size. The very bottom of its fluffy body can be cropped by the existing horizontal gold rule above the name band, a close foreground portrait safely in front of the scene. Keep the whole character INSIDE the picture area. Do not cover the bus front, tower, clock or lettering. Keep the bus windows empty.
> Match the supplied sprite faithfully: one single plump round snow-white silhouette with no neck, no ears, tiny dark triangular beak, simple joyful closed eyes like two short upward arcs, chestnut wings with darker tips holding the camera. Tiny stepped cream and peach highlights from street lights, crisp square pixel clusters and warm brown pixel outline. Keep it simple. No extra limbs, no clothing, no text on the camera, no other characters.
> Retain the large scarlet double-decker, two round glowing headlamps, streetlamp, wet reflections, Thames, illuminated clock tower, indigo sky and stars. Preserve the original bold 16-bit pixel art. Retain the exact full square stamp outline perfectly straight and front-on, cream paper with regular stepped perforations on all four edges, navy outlines, fine gold border, and the bottom navy name band reading exactly "LONDON" in widely spaced uppercase cream pixel letters with a gold four-point star on each side. All four corners visible, equal narrow transparent margins. True transparent alpha outside and in the notches only, solid opaque artwork inside. No tilt, shadow, mockup, background, watermark, extra lettering or numbers.

## 追加6か所の制作記録

制作資料の `manifest.json` にある12点の記録をもとに、制作日・ツール・参照画像・指示の内容をまとめました。生成時の指示は要約のみが残っており、下記では重複した表現を整理しています。モデル名は記録されていません。

制作時の確認は、各地の検索結果1件との目視比較までです。逆画像検索、権利確認、本番への採用承認は未完了です。

2026年12月30日、テスト版の切手6枚を Node.js の sharp で WebP に再圧縮しました。画像の再生成やサイズ変更は行わず、透明度は全画素で元の配信用ファイルと一致することを確認しました。容量は 1 KB を 1,000 バイトとして記載しています。

### サントリーニ島

#### サントリーニ島の絵はがき

- 画像　[illustrations/santorini.png](illustrations/santorini.png)
- 素材ID　`antipode-santorini-illustration-20261230`
- 制作日　2026-12-30
- 使用ツール　ChatGPT Image Generation
- キャラクター　シマエナガ
- 参照画像　[リスボンの絵はがき](illustrations/lisbon-momonga.png)、オーナー提供の5匹の横向きシート
- 原画　`illustrations/santorini.png`（1847 × 851 px、PNG）
- 配信用　358 × 165 px、PNG

**生成時の指示（要約）**

白い家並みと青いドームが見えるサントリーニ島で、シマエナガが夕日を眺める。キャラクターは原画の丸い体形を保つ。リスボンの絵はがきに横長の構図とドットの密度をそろえる。文字や枠は入れない。

#### サントリーニ島の切手

- 画像　[stamps/santorini-stamp.webp](stamps/santorini-stamp.webp)
- 素材ID　`antipode-santorini-stamp-20261230`
- 制作日　2026-12-30
- 使用ツール　ChatGPT Image Generation
- キャラクター　シマエナガ
- 参照画像　[リスボンの切手](stamps/lisbon-momonga-stamp.webp)、オーナー提供の5匹の横向きシート
- 原画　`stamps/santorini.png`（1254 × 1254 px、PNG）
- 配信用　512 × 512 px、透過 WebP（品質 95、317.2 KB → 117.1 KB）

**生成時の指示（要約）**

白い家並みと青いドームが見えるサントリーニ島で、シマエナガが夕日を眺める。キャラクターは原画の丸い体形を保つ。リスボンの切手に枠とドットの密度をそろえる。地名帯は「SANTORINI」とし、目打ちのくぼみを透過させる。

### ヴェネツィア

#### ヴェネツィアの絵はがき

- 画像　[illustrations/venice.png](illustrations/venice.png)
- 素材ID　`antipode-venice-illustration-20261230`
- 制作日　2026-12-30
- 使用ツール　ChatGPT Image Generation
- キャラクター　モモンガ
- 参照画像　[リスボンの絵はがき](illustrations/lisbon-momonga.png)、オーナー提供の5匹の横向きシート
- 原画　`illustrations/venice.png`（1847 × 851 px、PNG）
- 配信用　358 × 165 px、PNG

**生成時の指示（要約）**

モモンガが運河を行くゴンドラからヴェネツィアの街並みを楽しむ。キャラクターは原画の丸い体形を保つ。リスボンの絵はがきに横長の構図とドットの密度をそろえる。文字や枠は入れない。

#### ヴェネツィアの切手

- 画像　[stamps/venice-stamp.webp](stamps/venice-stamp.webp)
- 素材ID　`antipode-venice-stamp-20261230`
- 制作日　2026-12-30
- 使用ツール　ChatGPT Image Generation
- キャラクター　モモンガ
- 参照画像　[リスボンの切手](stamps/lisbon-momonga-stamp.webp)、オーナー提供の5匹の横向きシート
- 原画　`stamps/venice.png`（1254 × 1254 px、PNG）
- 配信用　512 × 512 px、透過 WebP（品質 90、351.8 KB → 116.1 KB）

**生成時の指示（要約）**

モモンガが運河を行くゴンドラからヴェネツィアの街並みを楽しむ。キャラクターは原画の丸い体形を保つ。リスボンの切手に枠とドットの密度をそろえる。地名帯は「VENEZIA」とし、目打ちのくぼみを透過させる。

### カッパドキア

#### カッパドキアの絵はがき

- 画像　[illustrations/cappadocia.png](illustrations/cappadocia.png)
- 素材ID　`antipode-cappadocia-illustration-20261230`
- 制作日　2026-12-30
- 使用ツール　ChatGPT Image Generation
- キャラクター　タヌキ
- 参照画像　[リスボンの絵はがき](illustrations/lisbon-momonga.png)、オーナー提供の5匹の横向きシート
- 原画　`illustrations/cappadocia.png`（1847 × 851 px、PNG）
- 配信用　358 × 165 px、PNG

**生成時の指示（要約）**

タヌキが気球から朝焼けに染まるカッパドキアの奇岩の谷を眺める。キャラクターは原画の丸い体形を保つ。リスボンの絵はがきに横長の構図とドットの密度をそろえる。文字や枠は入れない。

#### カッパドキアの切手

- 画像　[stamps/cappadocia-stamp.webp](stamps/cappadocia-stamp.webp)
- 素材ID　`antipode-cappadocia-stamp-20261230`
- 制作日　2026-12-30
- 使用ツール　ChatGPT Image Generation
- キャラクター　タヌキ
- 参照画像　[リスボンの切手](stamps/lisbon-momonga-stamp.webp)、オーナー提供の5匹の横向きシート
- 原画　`stamps/cappadocia.png`（1254 × 1254 px、PNG）
- 配信用　512 × 512 px、透過 WebP（品質 93、328.1 KB → 119.3 KB）

**生成時の指示（要約）**

タヌキが気球から朝焼けに染まるカッパドキアの奇岩の谷を眺める。キャラクターは原画の丸い体形を保つ。リスボンの切手に枠とドットの密度をそろえる。地名帯は「CAPPADOCIA」とし、目打ちのくぼみを透過させる。

### ウユニ

#### ウユニの絵はがき

- 画像　[illustrations/uyuni.png](illustrations/uyuni.png)
- 素材ID　`antipode-uyuni-illustration-20261230`
- 制作日　2026-12-30
- 使用ツール　ChatGPT Image Generation
- キャラクター　イリオモテヤマネコ
- 参照画像　[リスボンの絵はがき](illustrations/lisbon-momonga.png)、オーナー提供の沖縄の2匹の四方向シート
- 原画　`illustrations/uyuni.png`（1847 × 851 px、PNG）
- 配信用　358 × 165 px、PNG

**生成時の指示（要約）**

空を映すウユニ塩原で、イリオモテヤマネコがカメラを構える。キャラクターは原画の丸い体形を保つ。リスボンの絵はがきに横長の構図とドットの密度をそろえる。文字や枠は入れない。

#### ウユニの切手

- 画像　[stamps/uyuni-stamp.webp](stamps/uyuni-stamp.webp)
- 素材ID　`antipode-uyuni-stamp-20261230`
- 制作日　2026-12-30
- 使用ツール　ChatGPT Image Generation
- キャラクター　イリオモテヤマネコ
- 参照画像　[リスボンの切手](stamps/lisbon-momonga-stamp.webp)、オーナー提供の沖縄の2匹の四方向シート
- 原画　`stamps/uyuni.png`（1254 × 1254 px、PNG）
- 配信用　512 × 512 px、透過 WebP（品質 94、327.8 KB → 113.8 KB）

**生成時の指示（要約）**

空を映すウユニ塩原で、イリオモテヤマネコがカメラを構える。キャラクターは原画の丸い体形を保つ。リスボンの切手に枠とドットの密度をそろえる。地名帯は「UYUNI」とし、目打ちのくぼみを透過させる。

### 那覇

#### 那覇の絵はがき

- 画像　[illustrations/naha.png](illustrations/naha.png)
- 素材ID　`antipode-naha-illustration-20261230`
- 制作日　2026-12-30
- 使用ツール　ChatGPT Image Generation
- キャラクター　ヤンバルクイナ
- 参照画像　[リスボンの絵はがき](illustrations/lisbon-momonga.png)、オーナー提供の沖縄の2匹の四方向シート
- 原画　`illustrations/naha.png`（1847 × 851 px、PNG）
- 配信用　358 × 165 px、PNG

**生成時の指示（要約）**

赤瓦と花に囲まれた那覇・首里の石畳で、ヤンバルクイナがシーサーを見上げる。キャラクターは原画の丸い体形を保つ。リスボンの絵はがきに横長の構図とドットの密度をそろえる。文字や枠は入れない。

#### 那覇の切手

- 画像　[stamps/naha-stamp.webp](stamps/naha-stamp.webp)
- 素材ID　`antipode-naha-stamp-20261230`
- 制作日　2026-12-30
- 使用ツール　ChatGPT Image Generation
- キャラクター　ヤンバルクイナ
- 参照画像　[リスボンの切手](stamps/lisbon-momonga-stamp.webp)、オーナー提供の沖縄の2匹の四方向シート
- 原画　`stamps/naha.png`（1254 × 1254 px、PNG）
- 配信用　512 × 512 px、透過 WebP（品質 87、375.0 KB → 115.5 KB）

**生成時の指示（要約）**

赤瓦と花に囲まれた那覇・首里の石畳で、ヤンバルクイナがシーサーを見上げる。キャラクターは原画の丸い体形を保つ。リスボンの切手に枠とドットの密度をそろえる。地名帯は「NAHA」とし、目打ちのくぼみを透過させる。

### ロヴァニエミ

#### ロヴァニエミの絵はがき

- 画像　[illustrations/rovaniemi.png](illustrations/rovaniemi.png)
- 素材ID　`antipode-rovaniemi-illustration-20261230`
- 制作日　2026-12-30
- 使用ツール　ChatGPT Image Generation
- キャラクター　ノウサギ
- 参照画像　[リスボンの絵はがき](illustrations/lisbon-momonga.png)、オーナー提供の5匹の横向きシート
- 原画　`illustrations/rovaniemi.png`（1847 × 851 px、PNG）
- 配信用　358 × 165 px、PNG

**生成時の指示（要約）**

雪のロヴァニエミに並ぶ木の家々と、小さな贈りものを抱えるノウサギを描く。キャラクターは原画の丸い体形を保つ。リスボンの絵はがきに横長の構図とドットの密度をそろえる。文字や枠は入れない。

#### ロヴァニエミの切手

- 画像　[stamps/rovaniemi-stamp.webp](stamps/rovaniemi-stamp.webp)
- 素材ID　`antipode-rovaniemi-stamp-20261230`
- 制作日　2026-12-30
- 使用ツール　ChatGPT Image Generation
- キャラクター　ノウサギ
- 参照画像　[リスボンの切手](stamps/lisbon-momonga-stamp.webp)、オーナー提供の5匹の横向きシート
- 原画　`stamps/rovaniemi.png`（1254 × 1254 px、PNG）
- 配信用　512 × 512 px、透過 WebP（品質 92、348.9 KB → 116.7 KB）

**生成時の指示（要約）**

雪のロヴァニエミに並ぶ木の家々と、小さな贈りものを抱えるノウサギを描く。キャラクターは原画の丸い体形を保つ。リスボンの切手に枠とドットの密度をそろえる。地名帯は「ROVANIEMI」とし、目打ちのくぼみを透過させる。

## 札幌以降の制作記録

2026-12-30（日本時間）。制作資料とテスト版の配信ファイルを照合した。内容は構図・制作指示の要約。紹介文の出典は旅先の事実確認用で、画像の利用許諾を示すものではない。ここでは本番承認や逆画像検索の完了を意味しない。

配信用の絵はがきは358 × 165 pxのPNG、切手は512 × 512 pxの外周透過WebP。容量は配信用ファイルのバイト数。原画の寸法は制作資料にあるもののみ記載する。

### 札幌からクイーンズタウンまでの5か所

提供資料 Antipode_travel_next6_stamps_postcards の manifest.json による。制作日は2026-12-30。ChatGPT Image Generation（モデル名未記録）で、リスボンの絵はがき・切手と提供された動物の横向きシートを参照。丸い体形を守り、風景画と目打ちのある地名入り切手を別構図にした。

#### 札幌

- 場所ID　`JP-札幌`　シマエナガ　掲載候補
- 絵はがき　[illustrations/sapporo.png](illustrations/sapporo.png)（123,416 バイト）　素材ID `antipode-sapporo-illustration-20261230`、原画 1847 × 851 px。札幌の雪景色と雪の城を眺めるマフラー姿のシマエナガ。
- 切手　[stamps/sapporo-stamp.webp](stamps/sapporo-stamp.webp)（117,798 バイト）　素材ID `antipode-sapporo-stamp-20261230`、原画 1254 × 1254 px。雪の城とさっぽろテレビ塔を背景に旅するシマエナガの切手。
- 旅先の出典　[雪まつりの歴史](https://www.snowfes.com/about/history/?stt_lang=en)

#### シンガポール

- 場所ID　`SG-シンガポール`　ヤンバルクイナ　掲載候補
- 絵はがき　[illustrations/singapore.png](illustrations/singapore.png)（133,992 バイト）　素材ID `antipode-singapore-illustration-20261230`、原画 1848 × 851 px。光るスーパーツリーをカメラとともに楽しむヤンバルクイナ。
- 切手　[stamps/singapore-stamp.webp](stamps/singapore-stamp.webp)（119,352 バイト）　素材ID `antipode-singapore-stamp-20261230`、原画 1254 × 1254 px。夕刻のスーパーツリーとカメラを持つヤンバルクイナの切手。
- 旅先の出典　[スーパーツリーの植物](https://www.gardensbythebay.com.sg/en/learn-with-us/explore-resources/articles/supertree-grove-and-supertree-observatory.html)

#### マラケシュ

- 場所ID　`MA-マラケシュ`　モモンガ　掲載候補
- 絵はがき　[illustrations/marrakesh.png](illustrations/marrakesh.png)（129,121 バイト）　素材ID `antipode-marrakesh-illustration-20261230`、原画 1847 × 851 px。幾何学模様のタイルが彩るマラケシュの中庭でミントティーを楽しむモモンガ。
- 切手　[stamps/marrakesh-stamp.webp](stamps/marrakesh-stamp.webp)（117,648 バイト）　素材ID `antipode-marrakesh-stamp-20261230`、原画 1254 × 1254 px。マラケシュの中庭でミントティーを飲むモモンガの切手。
- 旅先の出典　[ミントティーとおもてなし](https://www.visitmorocco.com/en/travel-info/food-drinks)

#### ニューヨーク

- 場所ID　`US-ニューヨーク`　ヤマネ　本番掲載
- 絵はがき　[illustrations/newyork.png](illustrations/newyork.png)（157,121 バイト）　素材ID `antipode-newyork-illustration-20261230-v2`、原画 1835 × 857 px。秋のブルックリン橋を眺めながらベーグルを楽しむヤマネ。
- 切手　[stamps/newyork-stamp.webp](stamps/newyork-stamp.webp)（117,190 バイト）　素材ID `antipode-newyork-stamp-20261230-v2`、原画 1254 × 1254 px。ブルックリン橋とベーグルを持つヤマネのニューヨーク切手。
- 旅先の出典　[ブルックリン橋の歴史](https://www.nyc.gov/html/dot/html/infrastructure/brooklyn-bridge.shtml)
- 出典の変更　ブルックリン橋のリンクをニューヨーク市交通局の現行ページに変更。
- 2026-12-30 改訂　旧版（`antipode-newyork-illustration-20261230`、原画 1847 × 851 px、配信用 133,171 バイト）から絵はがきのみ描き直し。川辺の低い位置から橋桁を見上げ、左にフェリー、右の木のベンチにベーグルを持つヤマネを置いた。対岸の街並みはイメージ。切手と本文は従来どおり。
- 制作　OpenAI 内蔵画像生成（モデル名非表示）。Antipode の左向きヤマネと `icon_yamane.png` を姿と毛色、東京とロンドンを画風の見本に使用。ヤマネも背景と一緒に再描画。中央を基準に最近傍法で 358 × 165 px に縮小。原画とアプリ表示で手足、耳、ベーグル、橋の見切れを確認。
- 利用条件の確認　2026-12-30 に上記の市交通局の案内と[市の利用規約](https://www.nyc.gov/main/terms-of-use)、[撮影許可の案内](https://www.nyc.gov/site/mome/permits/when-permit-required.page)を確認。橋を独自に描いたアプリ用の絵の掲載・商用利用に固有の条件は記載を確認できず。現地撮影は行わず、市の写真やロゴは使用していない。
- 目視比較　2026-12-30 に画像検索「Brooklyn Bridge looking up underneath bench ferry autumn New York illustration」を実施。[橋の下の広場の図](https://newyorkyimby.com/2020/05/new-public-plaza-under-the-brooklyn-bridge-expected-to-break-ground-this-fall.html)では左に橋脚、下に木々や街灯が並ぶ。新作は水面と対岸のビルを広く見せた。[旧版との比較に使ったポスター](https://www.etsy.com/jp/listing/4582247309/nyyk-zhinovuintjinyykuposut)と共通していた左の紅葉と街灯、鉄柵の並びを外した。検索結果の範囲での確認。画像や画像URLを検索サービスに渡す逆画像検索は未実施。テスト版 68d0923 で表示を確認後、ニューヨークの絵はがきのみ本番反映の承認を得た。

- 2026-12-30 切手改訂（本番）　旧版（`antipode-newyork-stamp-20261230`、117,674 バイト）の川岸のベンチと街灯を外し、橋の歩道から石造りの二連アーチを正面に見上げる構図に変更した。右下にはベーグルを持つヤマネ、足元には秋の落ち葉を描いた。石のアーチと歩道は[市交通局の資料](https://www.nyc.gov/html/dot/html/infrastructure/brooklyn-bridge.shtml)で確認。景観はイメージ。
- 切手の制作　OpenAI 内蔵画像生成（モデル名非表示）。旧版のニューヨーク切手、`icon_yamane.png`、リスボンの切手を参照してヤマネと風景を描き直した。配信用は絵柄を最近傍法で縮小し、既存の目打ち、枠、地名帯に合わせた。外周を含む透明度は全画素で旧版と一致。44 px と 200 px の明暗背景、スタンプ帳と拡大表示で確認した。
- 切手の確認　上記の市の規約と撮影案内には、独自に描いた収集用デジタル切手の掲載・商用利用について固有の条件を確認できなかった。現地撮影や第三者の画像の転用はしていない。2026-12-30 に「Brooklyn Bridge arches walkway cables front view New York travel postage stamp illustration」で画像検索し、検索結果を目視比較した。[橋を正面から描いた絵はがき](https://ephemeralnewyork.wordpress.com/wp-content/uploads/2012/01/brooklynbridgecablescard.jpg)は太いケーブルの間を人が歩き、橋塔は奥に小さく見える。新作は二つのアーチを大きく描き、木の歩道にヤマネを置いた。逆画像検索は未実施。テスト版 3755d6a での確認後、切手の本番反映の承認を得た。

#### クイーンズタウン

- 場所ID　`NZ-クイーンズタウン`　イリオモテヤマネコ　掲載候補
- 絵はがき　[illustrations/queenstown.png](illustrations/queenstown.png)（132,413 バイト）　素材ID `antipode-queenstown-illustration-20261230`、原画 1847 × 851 px。ワカティプ湖の桟橋から蒸気船を眺めるイリオモテヤマネコ。
- 切手　[stamps/queenstown-stamp.webp](stamps/queenstown-stamp.webp)（118,368 バイト）　素材ID `antipode-queenstown-stamp-20261230`、原画 1254 × 1254 px。クイーンズタウンの湖と蒸気船、双眼鏡を持つイリオモテヤマネコの切手。
- 旅先の出典　[蒸気船TSSアーンスロー](https://www.queenstownnz.co.nz/stories/post/things-you-may-not-know-about-the-tss-earnslaw/)

### カイロから昭和基地までの7か所

Antipode_23-30 の manifest.json、records/places.json、records/cairo.json による。背景と枠はリスボンの作例を参照し、OpenAI image_gen で制作。原画の動物を合成し、船べりや車体との重なりを調整した。

2026-12-30 の色修正では、7組について、既存アイコンと image_gen の配色見本を照らし合わせ、元の動物レイヤーの範囲だけを調整した。背景原画と配置は維持した。sharp で再出力し、切手の全画素の透明度が修正前と一致することを確認した。WebP再圧縮による微小な色差はある。

#### カイロ

- 場所ID　`EG-カイロ`　ニホンノウサギ　掲載候補
- 絵はがき　[illustrations/cairo.png](illustrations/cairo.png)（163,940 バイト）　原画合成、原画 1848 × 851 px。ナイル川の帆船の赤いクッションに座り、川面に映る夕日を眺めるノウサギ。対岸にはカイロの街と塔。
- 切手　[stamps/cairo-stamp.webp](stamps/cairo-stamp.webp)（116,736 バイト）　原画合成、原画 1254 × 1254 px。夕暮れのカイロで、白い帆を張った船の先に座るノウサギ。
- 旅先の出典　[カイロとギザ](https://www.experienceegypt.eg/en/city/1/le-caire-et-gizeh)
- 色の基準　`icon_usagi.png`。

#### ナイロビ

- 場所ID　`KE-ナイロビ`　イリオモテヤマネコ　掲載候補
- 絵はがき　[illustrations/nairobi.png](illustrations/nairobi.png)（161,622 バイト）　原画合成、原画 1846 × 852 px。アカシアの木の下を歩くキリンと遠くの高層ビル。右の岩場でイリオモテヤマネコが双眼鏡を手にしている。
- 切手　[stamps/nairobi-stamp.webp](stamps/nairobi-stamp.webp)（118,006 バイト）　原画合成、原画 1254 × 1254 px。朝の草原でキリンと向き合う、双眼鏡を持ったイリオモテヤマネコ。
- 旅先の出典　[ナイロビ国立公園](https://kws.go.ke/park/nairobi-national-park/)
- 色の基準　`icon_iriomote.png`。

#### タヒチ

- 場所ID　`PF-タヒチ`　ヤンバルクイナ　掲載候補
- 絵はがき　[illustrations/tahiti.png](illustrations/tahiti.png)（162,781 バイト）　原画合成、原画 1846 × 852 px。緑の山と青い海の間に続く黒い砂浜。波打ち際を帽子姿のヤンバルクイナが歩く。
- 切手　[stamps/tahiti-stamp.webp](stamps/tahiti-stamp.webp)（116,996 バイト）　原画合成、原画 1254 × 1254 px。赤いハイビスカスのそばで、帽子をかぶったヤンバルクイナが大きな波を見ている。
- 旅先の出典　[タハルウ・ビーチ](https://www.tahititourisme.com/natural-heritage/taharuu-beach/)
- 色の基準　`icon_yanbaru.png`。

#### ハバナ

- 場所ID　`CU-ハバナ`　ヤマネ　掲載候補
- 絵はがき　[illustrations/havana.png](illustrations/havana.png)（164,806 バイト）　原画合成、原画 1846 × 852 px。海沿いに続くハバナの通り。帽子をかぶったヤマネが桃色のクラシックカーに乗っている。
- 切手　[stamps/havana-stamp.webp](stamps/havana-stamp.webp)（115,704 バイト）　原画合成、原画 1254 × 1254 px。ハバナのカラフルな街並みと、桃色のオープンカーから顔をのぞかせるヤマネ。
- 旅先の出典　[ハバナの乗り物](https://www.cuba.travel/destinos/la-habana/transporte)
- 色の基準　`icon_yamane.png`。オレンジ色の毛と耳の後ろから背中に伸びる濃い茶色のしまを明瞭にした。

#### クスコ

- 場所ID　`PE-クスコ`　イリオモテヤマネコ　掲載候補
- 絵はがき　[illustrations/cusco.png](illustrations/cusco.png)（169,857 バイト）　原画合成、原画 1844 × 853 px。坂道の先にクスコの広場と山並み。イリオモテヤマネコが色鮮やかな織物の上で地図を広げている。
- 切手　[stamps/cusco-stamp.webp](stamps/cusco-stamp.webp)（119,738 バイト）　原画合成、原画 1254 × 1254 px。クスコの織物店の前で地図を開くイリオモテヤマネコ。
- 旅先の出典　[クスコの歴史地区](https://www.peru.travel/experiences/city-tour-in-cusco-s-historic-center)
- 色の基準　`icon_iriomote.png`。

#### イグアスの滝

- 場所ID　`AR-イグアスの滝`　ヤンバルクイナ　掲載候補
- 絵はがき　[illustrations/iguazu.png](illustrations/iguazu.png)（168,437 バイト）　原画合成、原画 1846 × 852 px。森の奥まで続く幾筋もの滝と虹。左手の展望台で、かばんを下げたヤンバルクイナが立ち止まる。
- 切手　[stamps/iguazu-stamp.webp](stamps/iguazu-stamp.webp)（118,170 バイト）　原画合成、原画 1254 × 1254 px。虹のかかるイグアスの滝を展望台から眺めるヤンバルクイナ。
- 旅先の出典　[イグアス国立公園](https://www.argentina.travel/en/news/ultimate-guide-for-a-getaway-in-the-iguazu-national-park)
- 色の基準　`icon_yanbaru.png`。

#### 昭和基地

- 場所ID　`AQ-昭和基地`　ヤマネ　掲載候補
- 絵はがき　[illustrations/syowa.png](illustrations/syowa.png)（149,405 バイト）　原画合成、原画 1846 × 852 px。緑のオーロラが広がる南極の夜。温かなランプと湯気の立つカップの間で、ヤマネが絵はがきを見つめる。
- 切手　[stamps/syowa-stamp.webp](stamps/syowa-stamp.webp)（110,980 バイト）　原画合成、原画 1254 × 1254 px。オーロラと赤い昭和基地を望む窓辺で絵はがきを持つヤマネ。
- 旅先の出典　[昭和基地内分室（PDF）](https://www.post.japanpost.jp/notification/pressrelease/2024/03_tokyo/1017_01_02.pdf)、[オーロラの観測](https://nipr-blog.nipr.ac.jp/jare/20261007post-758.html)、[昭和基地について](https://www.nipr.ac.jp/antarctic/english/jarestations/)
- 色の基準　`icon_yamane.png`。オレンジ色の毛と耳の後ろから背中に伸びる濃い茶色のしまを明瞭にした。

### 九份からグアナファトまでの6か所

Antipode_17-22 の manifest.json と records/masters.json による。既存5枚は提供済みの修正素材を使用し、元の生成日や生成指示は推定しない。新作7枚は2026-12-30に OpenAI image_gen で背景を制作し、原画の動物と小物を重ねた。九份とプラハの切手のみ配信用に再圧縮した。九份、バンフ、ホイアン、グアナファトは地球儀の一覧にも追加した。

#### 九份

- 場所ID　`TW-九份`　ニホンモモンガ　掲載候補
- 絵はがき　[illustrations/jiufen.png](illustrations/jiufen.png)（137,498 バイト）　提供済み素材。赤いちょうちんがともる九份の茶屋。窓辺のモモンガの向こうに山と街の明かりが広がる。
- 切手　[stamps/jiufen-stamp.webp](stamps/jiufen-stamp.webp)（118,346 バイト）　提供済み素材。九份の石段を見下ろす茶屋でお茶を飲むモモンガ。
- 旅先の出典　[九份茶坊](https://newtaipei.travel/en/shop/detail/208614)

#### プラハ

- 場所ID　`CZ-プラハ`　ニホンノウサギ　掲載候補
- 絵はがき　[illustrations/prague.png](illustrations/prague.png)（151,689 バイト）　新作、原画 1847 × 852 px。夕日に染まるプラハのカレル橋と丘の城。川沿いの石の上でノウサギが地図を広げる。
- 切手　[stamps/prague-stamp.webp](stamps/prague-stamp.webp)（119,730 バイト）　提供済み素材。カレル橋の塔のそばで地図を読むノウサギ。
- 旅先の出典　[カレル橋](https://prague.eu/en/objevujte/charles-bridge-karluv-most)

#### バンフ

- 場所ID　`CA-バンフ`　シマエナガ　掲載候補
- 絵はがき　[illustrations/banff.png](illustrations/banff.png)（167,166 バイト）　提供済み素材。雪山と針葉樹の森を映す青緑のモレーン湖。手前の岩にシマエナガが座っている。
- 切手　[stamps/banff-stamp.webp](stamps/banff-stamp.webp)（117,364 バイト）　新作、原画 1254 × 1254 px。岩の上からモレーン湖と雪山を眺めるシマエナガ。
- 旅先の出典　[モレーン湖](https://www.banfflakelouise.com/experiences/moraine-lake)
- 修正（2026-12-30）　絵はがきと切手の舟と水面の映り込みを除き、image_gen で補った湖面を元の画像に部分合成した。シマエナガ・山・枠の構図と切手の透過を維持し、日英の文面と代替テキストを合わせた。
- 利用条件　[バンフ国立公園の許可案内](https://parks.canada.ca/pn-np/ab/banff/info/permis-permit)では現地での撮影に許可が必要な場合がある。今回の独自の風景画の公開については同案内で許可条項の記載を確認できず。

#### ツェルマット

- 場所ID　`CH-ツェルマット`　ホンドタヌキ　掲載候補
- 絵はがき　[illustrations/zermatt.png](illustrations/zermatt.png)（141,570 バイト）　提供済み素材。木の家々の向こうにそびえるマッターホルン。赤い帽子のタヌキがベンチで地図を見る。
- 切手　[stamps/zermatt-stamp.webp](stamps/zermatt-stamp.webp)（119,986 バイト）　新作、原画 1254 × 1254 px。ツェルマットのベンチで地図を広げる赤い帽子のタヌキ。
- 旅先の出典　[マッターホルンの撮影スポット](https://zermatt.swiss/en/discover-experience/villages/zermatt/photopoints)

#### ホイアン

- 場所ID　`VN-ホイアン`　ヤマネ　掲載候補
- 絵はがき　[illustrations/hoian.png](illustrations/hoian.png)（157,313 バイト）　新作、原画 1847 × 851 px。夜のホイアン。川沿いに黄色い家々が並び、小舟のヤマネがランタンを手にしている。
- 切手　[stamps/hoian-stamp.webp](stamps/hoian-stamp.webp)（116,420 バイト）　新作、原画 1254 × 1254 px。ホイアンの川岸でランタンを持つヤマネ。対岸には明かりのともる家々が並ぶ。
- 旅先の出典　[ホイアンの街歩き](https://vietnam.travel/things-to-do/7-things-to-do-hoi-an/)

#### グアナファト

- 場所ID　`MX-グアナファト`　イリオモテヤマネコ　掲載候補
- 絵はがき　[illustrations/guanajuato.png](illustrations/guanajuato.png)（166,239 バイト）　新作、原画 1847 × 851 px。山あいの色とりどりの家々と黄色い教会。見晴らしのよい石垣でイリオモテヤマネコが絵を描く。
- 切手　[stamps/guanajuato-stamp.webp](stamps/guanajuato-stamp.webp)（115,810 バイト）　新作、原画 1254 × 1254 px。グアナファトの街を丘から描くイリオモテヤマネコ。
- 旅先の出典　[ピピラ記念碑](https://guanajuato.mx/ciudad-patrimonio/atractivos/monumento-al-pipila/)

## 元絵の出どころ

### リスボンの元絵

- **風景（`lisbon.png`）**　オーナーによると、Figma AI で制作し、特定の作品をまねる指示はしていません。制作日と指示文の原文は未確認です。
- **切手（`lisboa-tram-28.png`）**　オーナーによると、Figma AI などの画像生成AIで制作（2026-12-30 確認）。制作日と指示文の原文は未確認

### パリ・エディンバラ・ロンドンの元絵

3都市の風景はリスボンの風景を、切手はリスボンの切手を見本にして生成しました。制作日は制作記録にある原画の保存日です。各指示文は保存していた英語の原文です。

切手の指示文には、リスボンの切手を “user-made” と記した箇所があります。これは生成時の指示文の表現です。参照した切手の制作経緯については、オーナーの説明を[リスボンの元絵](#リスボンの元絵)に記録しています。

#### パリの元の風景

- 原画　`paris.png`
- 制作日　2026-12-29（日本時間）
- 使用ツール　Codex 内蔵の画像生成ツール（`image_gen`）
- 参照画像　`lisbon.png`

<details>
<summary>生成時の指示文（原文）</summary>

> Create one NEW, full-bleed, very wide 2.17:1 landscape 16-bit PIXEL ART scene for a small illustrated postcard in Antipode. Use the supplied Lisbon scene as style reference only: imitate its deliberate hard square pixel clusters, stair-stepped silhouettes, dark outlines, dithered shading and warm tiny lights, same visual density as 358x165 pixel art blown up by nearest neighbour. Never use soft brush strokes, realism, blur, 3D or vector. Completely replace the setting, no trams, no Lisbon architecture. This should feel like a window into a quiet city with inviting lived-in details. Foreground, middle distance, far distance. Absolutely NO human figures, animals, lettering, numbers, logos, UI, borders, frame, postage stamp or captions. Keep key landmarks and objects inside the middle 70 percent vertically for a wide horizontal crop. PARIS in clear early spring morning light. On the left bank, a bouquiniste's hinged dark green rectangular book boxes sit directly on top of a pale stone wall lining the quay. In the left foreground ONE open green box with its raised green lid shelters delightful little rows of well-loved ochre, burgundy, teal clothbound books, an open ivory book propped up, no visible words. More green boxes recede in perspective. Fresh green leaves and a few soft pink blossoms frame the sky. Across the gently glinting pale turquoise Seine at centre-right the twin flat-topped towers and round rose window of Notre-Dame de Paris rise above its island, with a low stone arched bridge in the middle distance. Warm limestone and grey zinc Parisian roofs, a few golden-lit windows. Turquoise, buttery morning sunlight. No Eiffel tower, no signs or posters.

</details>

#### パリの元の切手

- 原画　`paris-stamp.png`
- 制作日　2026-12-29（日本時間）
- 使用ツール　Codex 内蔵の画像生成ツール（`image_gen`）
- 参照画像　`lisboa-tram-28.png`

<details>
<summary>生成時の指示文（原文）</summary>

> Use the attached user-made Lisbon postage stamp as a precise SERIES TEMPLATE. Make ONE NEW SQUARE collectible city stamp. Keep the frame design, straight-on square geometry and proportions, grid density, warmth and pixel craft extremely consistent. True transparent alpha background outside every perforation. Full shape entirely in view, centred level, no rotation, no mockup, no backing, no extra shadow. Occupy almost the whole square with 2% clear padding. Eleven regular stepped teeth per edge in creamy vanilla paper with ink-navy contour. Slim nested gold, cream and navy keylines. Lower navy strip occupying about 8% of the height inside the frame, ivory widely spaced uppercase pixel slab-serif city name centred between TWO tiny gold four-point stars like the reference. No lettering anywhere else, no logos, postal marks or route numbers. Match the REAL CHUNKY SQUARE PIXEL CLUSTERS, deliberate hard stairsteps, small 16-bit pixel-art palette with deep dark outlines, NO smooth vector curves or painterly drawing. One bold foreground subject readable at 44px. All content inside the picture and the city name must change. Remove every Lisbon element including the tram, number, tram wires, Portuguese roofs, and old label. The ONLY text is "PARIS". A sunny early spring view of a Paris bouquiniste's open dark emerald-green book box attached to the pale limestone parapet along the Seine. Its prominent raised hinged green lid forms a sloping little roof above bright rows of old red, ochre and blue book spines, a single large open ivory book tilted towards us in the foreground. The iconic twin square Gothic towers and round rose window of the west face of Notre-Dame de Paris, seen smaller across the turquoise river, appear in the space above to the right. One arch of a stone bridge in the distance. Fresh leaves, hints of pink blossoms and a light powder-blue sky. Make the books and open green box unmistakable. No letters or marks on books. No other label.

</details>

#### エディンバラの元の風景

- 原画　`edinburgh.png`
- 制作日　2026-12-29（日本時間）
- 使用ツール　Codex 内蔵の画像生成ツール（`image_gen`）
- 参照画像　`lisbon.png`

<details>
<summary>生成時の指示文（原文）</summary>

> Create one NEW, full-bleed, very wide 2.17:1 landscape 16-bit PIXEL ART scene for a small illustrated postcard in Antipode. Use the supplied Lisbon scene as style reference only: imitate its deliberate hard square pixel clusters, stair-stepped silhouettes, dark outlines, dithered shading and warm tiny lights, same visual density as 358x165 pixel art blown up by nearest neighbour. Never use soft brush strokes, realism, blur, 3D or vector. Completely replace the setting, no trams, no Lisbon architecture. This should feel like a window into a quiet city with inviting lived-in details. Foreground, middle distance, far distance. Absolutely NO human figures, animals, lettering, numbers, logos, UI, borders, frame, postage stamp or captions. Keep key landmarks and objects inside the middle 70 percent vertically for a wide horizontal crop. EDINBURGH, Scotland. Looking south from a quiet lamp-lined path in West Princes Street Gardens, late autumn in warm slanting afternoon light. Frame the view with russet, copper and golden leaves, a single empty green bench and black cast-iron lamp beside a path at lower left. A bold rugged grass and basalt crag rises beyond, and the real Edinburgh Castle sits on its summit middle centre. Broad historical Scottish sandstone fortress in north aspect with the long rectangular barracks and rows of windows to right, clustered gables, round half-moon battery and one small slate crown spire to left. No fantasy castle. Blue-violet retreating rain clouds with a broad band of pale apricot light behind the stone. Hazy layers of old slate rooftops on the left descending to the city. Mossy greens, plum shadows, honey windows. A still autumn afternoon.

</details>

#### エディンバラの元の切手

- 原画　`edinburgh-stamp.png`
- 制作日　2026-12-29（日本時間）
- 使用ツール　Codex 内蔵の画像生成ツール（`image_gen`）
- 参照画像　`lisboa-tram-28.png`

<details>
<summary>生成時の指示文（原文）</summary>

> Use the attached user-made Lisbon postage stamp as a precise SERIES TEMPLATE. Make ONE NEW SQUARE collectible city stamp. Keep the frame design, straight-on square geometry and proportions, grid density, warmth and pixel craft extremely consistent. True transparent alpha background outside every perforation. Full shape entirely in view, centred level, no rotation, no mockup, no backing, no extra shadow. Occupy almost the whole square with 2% clear padding. Eleven regular stepped teeth per edge in creamy vanilla paper with ink-navy contour. Slim nested gold, cream and navy keylines. Lower navy strip occupying about 8% of the height inside the frame, ivory widely spaced uppercase pixel slab-serif city name centred between TWO tiny gold four-point stars like the reference. No lettering anywhere else, no logos, postal marks or route numbers. Match the REAL CHUNKY SQUARE PIXEL CLUSTERS, deliberate hard stairsteps, small 16-bit pixel-art palette with deep dark outlines, NO smooth vector curves or painterly drawing. One bold foreground subject readable at 44px. All content inside the picture and the city name must change. Remove every Lisbon element including the tram, number, tram wires, Portuguese roofs, and old label. The ONLY text is "EDINBURGH", carefully spell all nine letters E D I N B U R G H in ivory slab pixel capitals. Picture: the unmistakable Scottish EDINBURGH CASTLE itself, viewed from the north. Bold, broad, recognisable ashlar stone fortress rising from rugged dark Castle Rock, long tall block of honey sandstone barracks with strict rows of tiny windows on the right, clustered gabled roofs and turreted Palace with one small dark slate spire on the left and centre. Silvery low peach afternoon sunlight touches its stone. Strong silhouette dominates the entire picture against cloud streaks in a wistful blue-violet sky, a few amber windows. Purple heather and copper autumn leaves at the very bottom corners. No fairytale turrets, no banner, no text besides EDINBURGH.

</details>

#### ロンドンの元の風景

- 原画　`london.png`
- 制作日　2026-12-29（日本時間）
- 使用ツール　Codex 内蔵の画像生成ツール（`image_gen`）
- 参照画像　`lisbon.png`

<details>
<summary>生成時の指示文（原文）</summary>

> Create one NEW, full-bleed, very wide 2.17:1 landscape 16-bit PIXEL ART scene for a small illustrated postcard in Antipode. Use the supplied Lisbon scene as style reference only: imitate its deliberate hard square pixel clusters, stair-stepped silhouettes, dark outlines, dithered shading and warm tiny lights, same visual density as 358x165 pixel art blown up by nearest neighbour. Never use soft brush strokes, realism, blur, 3D or vector. Completely replace the setting, no trams, no Lisbon architecture. This should feel like a window into a quiet city with inviting lived-in details. Foreground, middle distance, far distance. Absolutely NO human figures, animals, lettering, numbers, logos, UI, borders, frame, postage stamp or captions. Keep key landmarks and objects inside the middle 70 percent vertically for a wide horizontal crop. LONDON from the South Bank of the Thames at an intimate dusky blue hour just after rain. Look diagonally along green Westminster Bridge from the right foreground back towards the Palace of Westminster stretching on the left. A single unmistakable scarlet, vintage, London double-decker bus (two separate rows of warm windows, black rubber wheels) in the middle distance in side view driving on the bridge towards the right. One ornate green triple lantern at the near right edge. The Gothic Elizabeth Tower with luminous ivory clock, dark pointed spire and golden stone stands just left of centre on the far bank to the right of the palace, most of the tower within the frame. Long broken amber and red reflections ripple in dark royal blue water below the graceful arches. Lavender rose sliver on horizon, indigo rain clouds clearing. Visible wet pavement, no rails, no cables.

</details>

#### ロンドンの元の切手

- 原画　`london-stamp.png`
- 制作日　2026-12-29（日本時間）
- 使用ツール　Codex 内蔵の画像生成ツール（`image_gen`）
- 参照画像　`lisboa-tram-28.png`

<details>
<summary>生成時の指示文（原文）</summary>

> Use the attached user-made Lisbon postage stamp as a precise SERIES TEMPLATE. Make ONE NEW SQUARE collectible city stamp. Keep the frame design, straight-on square geometry and proportions, grid density, warmth and pixel craft extremely consistent. True transparent alpha background outside every perforation. Full shape entirely in view, centred level, no rotation, no mockup, no backing, no extra shadow. Occupy almost the whole square with 2% clear padding. Eleven regular stepped teeth per edge in creamy vanilla paper with ink-navy contour. Slim nested gold, cream and navy keylines. Lower navy strip occupying about 8% of the height inside the frame, ivory widely spaced uppercase pixel slab-serif city name centred between TWO tiny gold four-point stars like the reference. No lettering anywhere else, no logos, postal marks or route numbers. Match the REAL CHUNKY SQUARE PIXEL CLUSTERS, deliberate hard stairsteps, small 16-bit pixel-art palette with deep dark outlines, NO smooth vector curves or painterly drawing. One bold foreground subject readable at 44px. All content inside the picture and the city name must change. Remove every Lisbon element including the tram, number, tram wires, Portuguese roofs, and old label. The ONLY text is "LONDON". Picture: a distinctive vintage scarlet London DOUBLE-DECKER BUS with two rows of golden window light, two round headlights and a small black grille. Large three-quarter front left view on rubber tyres, driving towards us on a rain-glossed Westminster Bridge at indigo twilight, one old brass-lit green lamp on the left, Elizabeth Tower with its glowing clock and spire smaller but distinct at upper right, sliver of Thames. The red bus is the vibrant heart of this little scene. Absolutely no rails, tram cables or words on bus.

</details>

## ホバートとマナウスの制作記録

2026-12-30（日本時間）。ウルルとリオデジャネイロをホバートとマナウスに入れ替えた。旧IDの取得履歴は消去も移し替えもせず、スタンプ帳の件数は現在の地点を対象とする。

### ホバート

- 場所ID　`AU-ホバート`　ホンドタヌキ　[位置と現地時間](https://www.geonames.org/postal-codes/337031/AU-7001-hobart.html)
- [絵はがき](illustrations/hobart.png)（147,261 バイト）　原画 1836 × 857 px。港に灯りがともる頃、左手前の木箱に腰かけたタヌキがフィッシュ＆チップスを食べる。右には赤い漁船と水面に映る倉庫の灯り。
- [切手](stamps/hobart-stamp.webp)（116,760 バイト）　原画 1254 × 1254 px。紙包みを抱えたタヌキと赤い漁船を夕空の下に配する。地名帯は HOBART。
- 旅先の出典　[タスマニア州政府観光局のシーフード案内](https://www.discovertasmania.com.au/experiences/stories/top-seafood-experiences/)
- 制作前の確認　[ホバート市の撮影案内](https://www.hobartcity.com.au/Development-and-Business/Business-information-and-support/Permits-licences-and-registrations/Filming-in-Hobart)は、コンスティテューション・ドックでの写真・映像撮影について港湾管理者への確認を求めている。今回は現地撮影を行わず、特定の店名・船名・看板を入れない港の情景にした。

### マナウス

- 場所ID　`BR-マナウス`　ホンドタヌキ　[位置と現地時間](https://www.geonames.org/3663517/manaus.html)
- [絵はがき](illustrations/manaus.png)（150,941 バイト）　原画 1839 × 855 px。舟の右手前のベンチからタヌキが見つめるのは、朝日に光る二色の川。向こう岸には森、遠くには白い船。
- [切手](stamps/manaus-stamp.webp)（119,242 バイト）　原画 1254 × 1254 px。左の舟のタヌキと右のピンクのアマゾンカワイルカが顔を合わせる。地名帯は MANAUS。
- 旅先の出典　[Visit Brasil のマナウス案内](https://www.visitbrasil.com/en/location/manaus/)と[ブラジル政府公開資料の合流点の説明](https://dominiopublico.mec.gov.br/pesquisa/DetalheObraDownload.do?co_midia=2&co_obra=84418&select_action=#page=5)
- 制作前の確認　[ブラジル国立歴史芸術遺産院の許可案内](https://www.gov.br/iphan/pt-br/servicos/autorizacoes-e-fiscalizacoes/autorizacoes)では保護対象への工事などを扱っている。川の色、森、舟、動物を題材とし、建造物・民族意匠・事業者のロゴを使っていない。

### 共通の制作・確認方法

- 調べた公開情報の範囲では、この二つの風景を独自に描いたイラストの掲載に固有の許可条件は確認できなかった。許諾の取得や法的な保証を示すものではない。
- Antipode のタヌキ原画（正面・側面・おやつ）、東京とロンドンの絵はがき、リスボンの切手を用途ごとに参照して image_gen で4点を個別に生成した。外部の写真・絵は入力していない。sharp の最近傍補間で絵はがきは中央基準の358 × 165 px PNG、切手は512 × 512 px 透過WebP（品質93）にした。明暗2背景で44 pxと200 pxの切手を見比べ、320 pxと390 px幅で両地点の切手と絵はがきを確認した。
- 制作後に地名と題材のキーワードだけで検索し、表示されたサムネイルを目視で比較した。ホバートの港の絵には船団を正面から描く例、マナウスには二色の川の左手前に観光船、奥に街と橋を置く例、カワイルカには水中で横向きに描く例があった。港の漁船や二色の川など共通の題材はあるが、確認した範囲で主役と背景の配置まで酷似する例は見当たらなかった。画像やURLを送る逆画像検索は行っていない。

## ウランバートルからパースまでの6か所

2026-12-30（日本時間）。既存の6地点に各1組を追加。場所ID、位置、取得日は変更せず、掲載済みの30組の順序を保った。

- 原画は Antipode の動物原画と、絵はがきは東京・ロンドン、切手はリスボンの作例を用途別に参照し、image_gen で個別に生成。第三者の絵や写真は入力していない。景観は各地の特徴を組み合わせた創作。
- 作画前に調べた公開情報の範囲では、下記の題材を独自に描いた絵はがき・収集用デジタル切手のアプリ掲載や商用利用について、個別許可を求める記載を確認できず。現地の撮影や他者の画像の利用とは区別した。権利の保証や許諾取得を意味しない。
- 地名・題材のキーワードだけで Bing 画像検索を行い、結果のサムネイルを目視比較。確認範囲では主役と背景の配置まで酷似する作品は見当たらなかった。素材やURLを外部に渡す逆画像検索は未実施。テスト版 `4a2c6c1` の確認後、6組の本番反映を承認。
- sharp の最近傍補間で358 × 165 px のPNGと512 × 512 px の透過WebPに書き出した。動物を拡大し、切手の外周透過、地名と目打ちを確認。44 pxと200 pxの明暗2背景、画面幅320 pxと390 pxで表示を点検した。

### ウランバートル

- 場所ID　`MN-ウランバートル`　タヌキ　切手表記 ULAANBAATAR
- [絵はがき](illustrations/ulaanbaatar.png)（140,428 バイト）　原画 1843 × 853 px。ウランバートル郊外の草原。左に白いゲルが二つ並び、右で茶色い馬とタヌキが鼻先を寄せている。
- [切手](stamps/ulaanbaatar-stamp.webp)（117,020 バイト）　原画 1254 × 1254 px。白いゲルの前で顔を寄せ合う茶色い馬とタヌキの切手。
- 旅先の出典　[ユネスコ「ゲルのつくり」](https://ich.unesco.org/en/RL/traditional-craftsmanship-of-the-mongol-ger-and-its-associated-customs-00872)
- [利用条件の確認先](https://legalinfo.mn/mn/edtl/16531498267681)　草原のゲルの丸い形と馬を題材とし、実在の宿泊施設、既存の絵柄、伝統の装飾模様を写さない。 法令サイトは検索時の公開抜粋を参照。本文の全条項は未確認。
- 目視比較　「Mongolia ger horse steppe illustration」で検索。[掲載例](https://as2.ftcdn.net/v2/jpg/10/01/64/93/1000_F_1001649335_2EOnXZSBozKw0mVx5EN1K31IHGFZauyQ.jpg)には左に馬、右に大きなゲルを置いた例があった。今回の絵はがきは左の二つのゲルから右へ道を曲げ、馬とタヌキが鼻先を寄せる。切手は馬の顔を大きく寄せた。

### 香港

- 場所ID　`HK-香港`　ノウサギ　切手表記 HONG KONG
- [絵はがき](illustrations/hongkong.png)（165,912 バイト）　原画 1832 × 858 px。雨上がりの香港。ネオンが映る坂道の屋台の前で、帽子をかぶったノウサギがエッグワッフルを手にしている。
- [切手](stamps/hongkong-stamp.webp)（116,424 バイト）　原画 1254 × 1254 px。街の明かりを背に、丸い粒が連なるエッグワッフルを抱えて笑うノウサギの切手。
- 旅先の出典　[香港政府観光局「香港の屋台のおやつ」](https://www.discoverhongkong.com/eng/food-and-drink/must-try-street-food-in-hong-kong.html)
- [利用条件の確認先](https://www.ipd.gov.hk/filemanager/ipd/en/share/publications/Lets-Protect-IP-Learning-Guidebook-e.pdf#page=6)　香港知識産権署の知的財産の案内を参照。看板、商標、包装紙の図案を使わず、架空の路地と屋台にした。
- 目視比較　「Hong Kong egg waffle street illustration」で検索。[掲載例](https://static.vecteezy.com/system/resources/previews/038/439/457/original/hand-drawn-delicious-hong-kong-street-dessert-snack-egg-waffles-with-ice-cream-illustration-vector.jpg)ではアイスを盛ったワッフル単体の絵があった。今回は屋台と雨にぬれた道を背景に、ノウサギの手元にプレーンのワッフルを置いた。

### アディスアベバ

- 場所ID　`ET-アディスアベバ`　ヤンバルクイナ　切手表記 ADDIS ABABA
- [絵はがき](illustrations/addisababa.png)（158,060 バイト）　原画 1844 × 853 px。アディスアベバの街と丘を見渡す窓辺。ヤンバルクイナが、土のポットのそばでコーヒーの湯気にくちばしを寄せる。
- [切手](stamps/addisababa-stamp.webp)（116,642 バイト）　原画 1254 × 1254 px。コーヒーの赤い実の下に、ヤンバルクイナと湯気の立つカップ、土のポットが並ぶ切手。
- 旅先の出典　[ユネスコ「エチオピアのコーヒーのいれ方」](https://www.unesco.org/en/articles/brewing-heritage-ethiopia-advances-file-preparation-traditional-coffee-ceremony-unesco-intangible)
- [利用条件の確認先](https://laws.moj.gov.et/registries/view/1617/am#page=7)　文化遺産の扱いに配慮し、特定の工芸品や儀礼の再現を避けた。無地の土のポット、豆、カップで香りを描いた。 法令サイトは検索時の公開抜粋を参照。本文の全条項は未確認。
- 目視比較　「Ethiopian jebena coffee window art print」で検索。[掲載例](https://i.etsystatic.com/63644759/r/il/1ffdf5/8154045574/il_fullxfull.8154045574_f864.jpg)では上から器に注ぐ手と三つのカップの例があった。今回は横から見た鳥と一つのカップ、卓上のポットを街の見える場所に配した。

### イエローナイフ

- 場所ID　`CA-イエローナイフ`　モモンガ　切手表記 YELLOWKNIFE
- [絵はがき](illustrations/yellowknife.png)（151,192 バイト）　原画 1846 × 852 px。イエローナイフの湖畔。足跡の先で赤いマフラーのモモンガが雪に寝転び、夜空に広がる緑のオーロラを見上げる。
- [切手](stamps/yellowknife-stamp.webp)（110,466 バイト）　原画 1254 × 1254 px。雪の中で赤いマフラーのモモンガが、木立の上を曲がりくねる緑のオーロラを見上げる切手。
- 改訂　絵はがきのモモンガを両耳が見える向きにし、頭と胴が一体の丸い姿に局所修正。指定範囲外の原画の画素が修正前と一致することを確認。
- 切手改訂（2026-12-30）　モモンガの胴を短く丸くし、右下の足跡を雪の小さなくぼみに変更。
- 旅先の出典　[ノースウエスト準州観光局「オーロラの色と高さ」](https://spectacularnwt.com/story/the-northern-lights-by-the-numbers/)
- [利用条件の確認先](https://www.yellowknife.ca/filming-in-yellowknife)　市の案内は市有地での商業撮影等が対象。現地撮影は行わず、観光施設の建物や看板を使わずに湖畔と空を描いた。
- 目視比較　「yellowknife aurora snow illustration poster」で検索。[掲載例](https://i.etsystatic.com/59754408/r/il/1d8782/7670913685/il_1080xN.7670913685_2ayx.jpg)では市街地のシルエットに多色の光を重ねる縦長ポスターがあった。今回は雪の上のモモンガ、木立、横に広がる緑の光で構成した。

### リマ

- 場所ID　`PE-リマ`　ヤマネ　切手表記 LIMA
- [絵はがき](illustrations/lima.png)（150,632 バイト）　原画 1839 × 855 px。リマの海沿いの崖。ヤマネが風に目をきゅっと閉じ、頭上の麦わら帽子と赤いパラグライダーが空に浮かぶ。
- [切手](stamps/lima-stamp.webp)（116,140 バイト）　原画 1254 × 1254 px。リマの崖の上で、ヤマネの帽子と赤いパラグライダーが海風に乗る切手。
- 改訂　絵はがきのヤマネの目を風にきゅっと閉じた表情に局所修正。指定範囲外の原画の画素が修正前と一致することを確認。
- 切手改訂（2026-12-30）　ヤマネの横顔の目だけを、風にきゅっと閉じた「＜」形に変更。
- 旅先の出典　[ペルー政府観光庁「リマの海岸を飛ぶパラグライダー」](https://www.peru.travel/experiences/paragliding-in-lima)
- [利用条件の確認先](https://www.miraflores.gob.pe/miraflores-autorizo-mas-de-250-activaciones-en-espacios-publicos-durante-este-ano/)　ミラフローレス区の案内は公共空間での撮影・イベント等が対象。現地撮影は行わず、遊歩道の彫刻、事業者のマーク、特定の建物を描かない。
- 目視比較　「Lima miraflores paragliding cliffs illustration」で検索。[掲載例](https://cdn.fodors.com/assets/destinations/88/paragliding-miraflores-coastline-miraflores-lima-peru_980x650.jpg)では複数の機体が逆光の海上に並ぶ写真があった。今回は左に一機、右に風に浮くヤマネの帽子を置き、二つの弧を見せた。

### パース

- 場所ID　`AU-パース`　シマエナガ　切手表記 PERTH
- [絵はがき](illustrations/perth.png)（140,902 バイト）　原画 1836 × 857 px。朝のスワン川。岸辺の杭にとまる白いシマエナガに、赤いくちばしのコクチョウが泳いで近づく。
- [切手](stamps/perth-stamp.webp)（119,398 バイト）　原画 1254 × 1254 px。川辺で小さなシマエナガと大きなコクチョウが向かい合う切手。
- 旅先の出典　[オーストラリア博物館「コクチョウの羽とくちばし」](https://australian.museum/learn/animals/birds/black-swan/)
- [利用条件の確認先](https://perth.wa.gov.au/businesses/film-friendly-perth)　市の案内はロケ撮影等が対象。現地撮影は行わず、州の紋章や団体のロゴを使わずに生きた鳥の姿を描いた。
- 目視比較　「Perth Swan River black swan city illustration」で検索。[掲載例](https://i.etsystatic.com/64252757/r/il/b400b0/7911036778/il_794xN.7911036778_7tot.jpg)では街の文字と複数の黒い鳥を組み合わせた旅行ポスターがあった。今回は白と黒の二羽が水辺で目を合わせる場面にした。
