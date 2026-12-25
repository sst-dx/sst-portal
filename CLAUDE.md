# SST ポータル（砂辺松福テント）— Claude Code 引き継ぎメモ

## 基本
- 持ち主：Issei（沖縄のDXコンサル）。日本語で、短く、平易に話す。音声入力が多い。
- 本体：`portal_v12.html`（React 18 + Babel Standalone の単一ファイル）
- GitHub：`sst-dx/sst-portal`（main に push すると GitHub Pages に公開される）
- 公開URL：https://sst-dx.github.io/sst-portal/portal_v12.html
- Supabase プロジェクト：`wnqattkapqirjscjwtat`（Proプラン。実運用中の実データあり）
- 使うのは主にPC。実案件で料金をもらって運用中なので、壊さないこと。

## 現状
最終更新：2026-12-25（作業が一区切りつくたびにこの欄を更新し、commit・push する。キー・トークン・URLの秘密の部分は書かない）

### できたこと
- 「顧客管理」「案件管理」の「フェーズ2で開発予定」表示を削除。公開済み。
- 段階1 納品予定日・住所（地図ボタン、一覧に納品予定）。公開済み。
- 段階2 ダッシュボード（未対応・対応中・納品完了・月内の納品予定・売上目標・見込み金額・上位5件）。公開済み。
- 段階3 ステータス整理（見積作成済み・受注を追加、受注／キャンセルボタン、キャンセル理由6択、見積発行時の自動変更を経過ログに「自動」と記録）。公開済み。
- 段階4 見積書メール送信ボタン（Gmail の下書きを開く。件名・本文は QUOTE_MAIL_SUBJECT / QUOTE_MAIL_BODY）。公開済み。
- ダッシュボードの月切り替え・月別の売上一覧・売上実績と達成率。見込み金額を「納品予定日がその月」に変更。
- LINE通知の「受付」に登録した人の表示名を出す修正。
- リース見積の修正（2026-12-18 公開）：編集で値引き・端数処理が戻る／発行履歴のPDFの税1円ずれ（税込合計から税抜を逆算）／同じ名前の手入力品を別行で扱う／数量の小数（全角可）／品目ごとの備考（items[].memo）。
- 積み込み指示書を案件から出す（2026-12-18 公開）：顧客管理の案件履歴・案件編集に「🔆 積み込み指示書」ボタン。その案件に紐づく最新のリース見積から作る。案件は loading_sheets.payload.projectId に保存（列は追加なし）、経過ログに「積み込み指示書を発行」。
- 石川さんの改修メモ（2026-12-21 公開）：リース見積の物品リストで数を打ち込み・▼で選べる（カートにも▼）／設営・撤去費の既定を「別の項目（末尾に一式）」に、書き方3択を左の設定に、右のプレビューにも反映、発行時に documents.snapshot.setupDisplayMode を保存（記録のない古い見積は「込み」で表示）／案件編集に「更新したことを社内LINEで知らせる」（外すと更新リクエストに x-sst-notify: off、経過ログ「更新（LINE通知なし）」）／案件の更新通知に「担当：○○」。
- 見積の金額計算の総点検と直し（2026-12-21 公開、本人のOKあり）：端数値引きの部品 RoundingAdjust を「税抜の値引き＋目標額ぴったり」に統一（exclForTarget / taxFor）。生地は端数調整を税抜で保存（snapshot.adjustBasis='excl'、targetTotal）し、以前の見積は発行した合計のまま端数調整の行だけ税抜で表示。オーニングの見積書が開けない不具合（未定義の変数）と、税込目標額の重複欄を削除。パウロの端数値引きの元の額を修正。リースの自動端数処理で合計が○○,999円になる場合を修正、数量が小数のときの明細の1円未満のずれを修正（leaseParts）。請求書を見積から作るときの1円ずれを修正。
- 発行済みの見積の編集（2026-12-21 公開、本人のOKあり・「版を残す」形）：生地・自由・パウロ・オーニング・鉄工・カーテンも履歴から開いて直せる。発行すると新しい documents の行を作り、前の版とPDFは残す。document_logs の「再発行」（doc_id→new_doc_id）で版をつなぎ、発行履歴・案件の見積一覧に「新しい版あり」「改訂版」の印。編集できるかは docCanEdit（生地は snapshot のある12/8以降、取り込みPDFは不可）。鉄工・カーテンも発行すると documents に残す（iron_estimate / curtain_estimate、snapshot）。自由見積も snapshot を保存（以前のものは明細の文字から作り直し、敬称は「御中」）。案件管理の見積一覧に「✏️ 編集」、顧客管理の案件履歴に「📄 見積」。案件・顧客画面からの編集は window.__sstEditDoc。
- 見積書・請求書PDFを非公開に（2026-12-21 公開、本人のOKあり）：documents バケットを public=false（migration 20261221000002）。読み書きポリシーは authenticated のみ（既存）。pdf_url は発行時の公開URL形式のまま保存・書き換えなしで、画面の「PDFを開く」3か所（見積書送信・見積書詳細・案件の見積一覧）は openDocPdf が保存パスを取り出して createSignedUrl(5分) で開く。新しくPDFのリンクを作るときは href だけにせず onClick={pdfClick(url)} を付ける。旧ファイル portal_v12.htm / portal_v12_test.html のPDFリンクは開けなくなる。
- ポータル整理 第1弾（2026-12-22 公開、本人のOK「両方反映する」）：上のメニューを「ホーム・案件・お客様・書類・数字」と「＋ 見積を作る」に（見積の種類と案件をモーダルで選ぶ。案件を選ぶと宛名と案件の紐づけが最初から入る：window.__quoteFor → qfName() と QuoteLinkBox）。今いる画面をアドレスの # に残す（APP_PAGES、ログイン用の # は触らない）。「数字」＝テント・鉄工管理と売上管理をタブで1画面に（中身はそのまま）。数字を押すと内訳（DrillModal：案件か売上伝票の一覧、行を押すと案件を開く）。案件の編集画面にタブ「概要・見積・ファイル・経過」（QuotesModal / FilesModal に inline を追加）、見積タブから「この案件の見積を作る」。発行履歴の詳細に「案件を開く」（window.__sstGo）。
- ポータル整理 第2弾（2026-12-22 公開、本人のOK「公開する」）：書類（発行履歴）に検索・期間・「自分が出した分」、作り直した見積は新しい版の下にたたむ（▸ 前の版を見る）。案件の一覧は最初「進行中」（完了・キャンセル以外）を表示し、月・並べ替え・種別・内部制作の登録は「絞り込み・並べ替え」の中へ。ボタン名「＋ 問い合わせを登録」。ホームは「今日やること」：担当が決まっていない／返事を待って7日以上／自分の進行中の案件（担当営業と表示名の一致）を上に、見積のカード3枚を外した。
- 案件の更新通知でステータスの変更をLINEに流さない（2026-12-22 本人決定・Edge Function notify-project-edit v4、Verify JWT は ON のまま）：ステータスとキャンセル理由だけの更新は送らない。ほかの項目も変わったときは、その項目だけを載せる（format.ts の QUIET）。
- 請求書を見積書と同じ書式に（2026-12-25 公開、本人のOK「公開する」）：「この見積から請求書を作る」（doc_type invoice）の PDF を FreePrintContent から InvoicePrintContent に変更。BillHead（題名「請求書」・請求日）＋BillTotalBox（ご請求金額）＋お振込先（BillPaymentInfo、右寄せ）＋「請求明細」＋備考は下。発注確認欄と「上記金額は税込価格です」は外した。明細は「○○円」表記（保存済みの¥表記も表示時に invYen で変換）。履歴の表示は invoiceSums（snapshot.invLines の合計を税抜に）。リースの請求書（lease_invoice）は以前から同じ書式。自由見積の見積書（FreePrintContent）は別書式のまま。
- 段階5 カレンダーから訪問予定を取り込む：未着手。
- ログイン後の画面での動作確認（段階1〜4）：本人の確認待ち。

### 決まったこと
- 旧「見積作成中」13件は「対応中」のままでよい。
- 「返答待ち」は残す。「納品完了」と「完了」は同じものとして統一。
- 見込み金額は「納品予定日がその月」の案件（キャンセル除く）で数える。
- 月別売上は sales テーブルの売上日（sale_date）の月で集計。テント・鉄工・その他に分ける。
- 段階5：読むカレンダーは「issei」（仕事の予定だけ）。場所（location）も保存してよい。非公開URLは Supabase の Secrets（CALENDAR_ICS_URL）に本人が登録する。訪問予定が「issei」に表示されることは確認済み。

- リース見積の延長料（2日以上でマスター品目に料金表どおり自動で付く、PDFは「物品に込み」表示）は当面このまま（2026-12-21 本人）。

### 未決のこと
- 案件管理・顧客管理・発行履歴の見積の出し方の整理（本人の希望、2026-12-21）：案件を中心に同じ見積画面を出す／発行履歴は絞り込み・古い版を新しい版の下にまとめる、の案を出した。
- 「返答待ち」にも受注／キャンセルボタンを付けるか。
- テスト用データの扱い（仮の売上目標 monthly_targets、段階3のテスト用見積書・案件）。
- 「対応中」「納品完了」カードを月で絞るか（今は全期間）。
- リース見積14件のうち案件に紐づくのは2件だけ（積み込み指示書ボタンは紐づいた案件でのみ使える）。

### DB・Supabase で変えたもの
- migration 20261214000001：projects に納品予定日・住所の列。
- migration 20261214000002：monthly_targets テーブル（売上目標・見込みの手入力）。
- migration 20261214000003：projects にキャンセル理由の列。ステータスに「見積作成済み」「受注」。旧「見積作成中」13件→「対応中」（経過ログ13件）。
- Edge Function notify-new-project：受付者名の引き方を変更（Verify JWT は ON のまま）。
- トリガー：変更なし（trg_project_number、trg_notify_new_project）。
- 2026-12-21（別のチャットで作成、ここに記録）：案件の更新通知。trg_notify_project_edit（文単位）→ project_edit_notices → Edge Function notify-project-edit → LINE（LINE_GROUP_ID があればグループ宛て）。ソースは supabase/functions/notify-project-edit。
- migration 20261221000001：sst_edit_notify_wanted()（request.headers の x-sst-notify が off なら false）をトリガーの WHEN に。notify_project_edit の items に hq_staff を追加。Edge Function notify-project-edit v3（担当：○○、Verify JWT は ON のまま）。

### 担当外（触らない）
- sales テーブルへの売上データ取り込み（2026年11月分を取り込み中）。別のチャットが担当。読むのはよいが書き換えない。

### 次にやること
1. 段階5：visits テーブル、Edge Function、定期実行。
2. 本人による画面確認（段階1〜4、ダッシュボードの月切り替え、LINE通知の受付名）。

## 守ること（重要）
- LINEのチャネルアクセストークン、Supabaseのキー類は、チャットにもファイルにも書かない。`supabase secrets set` で本人が端末に入力する。
- Edge Function の「Verify JWT」は ON のまま。OFFにしない。
- お客さん向けLINE公式アカウント（@249vwixs）には触らない。
- 本番データを消す・書き換える前は、対象と件数を本人に確認する。
- 規約の同意、カード入力、アカウント作成などは本人が行う。
- 画面を変えたら、公開後に実際に開いて確認する。

## 反映の流れ
1. `portal_v12.html` を編集
2. `git commit` → `git push`（main）
3. 公開URLで確認（ブラウザは強制再読込）

## できていること
- 案件管理 / 売上 / 顧客管理 / 案件ごとの📎添付 / 新規問い合わせ登録
- 生地見積り → 顧客登録・案件自動作成・見積の紐づけ
- 新着案件（`projects.confirmed_at/confirmed_by`、確認ボタン、経過ログ）
- 過去の見積PDF 16件を15案件に紐づけ済み
- **新着案件のLINE通知（今回完成・動作確認済み）**

## LINE社内通知のしくみ
- LINE：プロバイダー「砂辺松福テント 社内」／チャネル「SST社内通知」（Channel ID 2013136459、公式アカウント @436zcraa）
- 社内の人は「SST社内通知」を友だち追加すると通知を受け取れる（全員に一斉送信＝broadcast）。
- 流れ：`projects` に insert → Postgres トリガー `trg_notify_new_project`（pg_net）→ Edge Function `notify-new-project` → LINE Messaging API `/v2/bot/message/broadcast`
- 二重送信防止：`projects.line_notified_at` が null の行だけ更新して送る。LINE送信に失敗したら null に戻す。
- シークレット：`LINE_CHANNEL_TOKEN`（Supabase の Edge Function Secrets）
- 注意：トリガー関数にはanonキーを埋め込んで Authorization に使っている。
- 受付者名：`projects.created_by`（既定値 auth.uid()）から `auth.admin.getUserById` で表示名（user_metadata.display_name）を引いて「受付：」に出す。関数のソースは `supabase/functions/notify-new-project/index.ts`。

## これからやること（候補）
- 見積の紐づけを リース / 鉄工 / その他の見積ページにも広げる
- 顧客管理の「案件履歴」
- 請求書の発行
- 売上112件と案件の突き合わせ（任意）
- 佐久本工機・琉球造船の不一致の確認
- 後回し：案件削除 / 拠点フィールド / 名寄せ / 重複 SMT-2026-00134

## 書き方の制約（過去に踏んだもの）
- Babel Standalone で落ちないように：ファイルを大きくしすぎない、テンプレートリテラルやアロー関数の使い方に注意（過去にクラッシュあり）。変更後は必ず実画面で確認。
