# SST ポータル（砂辺松福テント）— Claude Code 引き継ぎメモ

## 基本
- 持ち主：Issei（沖縄のDXコンサル）。日本語で、短く、平易に話す。音声入力が多い。
- 本体：`portal_v12.html`（React 18 + Babel Standalone の単一ファイル）
- GitHub：`sst-dx/sst-portal`（main に push すると GitHub Pages に公開される）
- 公開URL：https://sst-dx.github.io/sst-portal/portal_v12.html
- Supabase プロジェクト：`wnqattkapqirjscjwtat`（Proプラン。実運用中の実データあり）
- 使うのは主にPC。実案件で料金をもらって運用中なので、壊さないこと。

## 現状
最終更新：2026-12-14（作業が一区切りつくたびにこの欄を更新し、commit・push する。キー・トークン・URLの秘密の部分は書かない）

### できたこと
- 「顧客管理」「案件管理」の「フェーズ2で開発予定」表示を削除。公開済み。
- 段階1 納品予定日・住所（地図ボタン、一覧に納品予定）。公開済み。
- 段階2 ダッシュボード（未対応・対応中・納品完了・月内の納品予定・売上目標・見込み金額・上位5件）。公開済み。
- 段階3 ステータス整理（見積作成済み・受注を追加、受注／キャンセルボタン、キャンセル理由6択、見積発行時の自動変更を経過ログに「自動」と記録）。公開済み。
- 段階4 見積書メール送信ボタン（Gmail の下書きを開く。件名・本文は QUOTE_MAIL_SUBJECT / QUOTE_MAIL_BODY）。公開済み。
- ダッシュボードの月切り替え・月別の売上一覧・売上実績と達成率。見込み金額を「納品予定日がその月」に変更。
- LINE通知の「受付」に登録した人の表示名を出す修正。
- 段階5 カレンダーから訪問予定を取り込む：未着手。
- ログイン後の画面での動作確認（段階1〜4）：本人の確認待ち。

### 決まったこと
- 旧「見積作成中」13件は「対応中」のままでよい。
- 「返答待ち」は残す。「納品完了」と「完了」は同じものとして統一。
- 見込み金額は「納品予定日がその月」の案件（キャンセル除く）で数える。
- 月別売上は sales テーブルの売上日（sale_date）の月で集計。テント・鉄工・その他に分ける。
- 段階5：読むカレンダーは「issei」（仕事の予定だけ）。場所（location）も保存してよい。非公開URLは Supabase の Secrets（CALENDAR_ICS_URL）に本人が登録する。訪問予定が「issei」に表示されることは確認済み。

### 未決のこと
- 「返答待ち」にも受注／キャンセルボタンを付けるか。
- テスト用データの扱い（仮の売上目標 monthly_targets、段階3のテスト用見積書・案件）。
- 「対応中」「納品完了」カードを月で絞るか（今は全期間）。

### DB・Supabase で変えたもの
- migration 20261214000001：projects に納品予定日・住所の列。
- migration 20261214000002：monthly_targets テーブル（売上目標・見込みの手入力）。
- migration 20261214000003：projects にキャンセル理由の列。ステータスに「見積作成済み」「受注」。旧「見積作成中」13件→「対応中」（経過ログ13件）。
- Edge Function notify-new-project：受付者名の引き方を変更（Verify JWT は ON のまま）。
- トリガー：変更なし（trg_project_number、trg_notify_new_project）。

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
