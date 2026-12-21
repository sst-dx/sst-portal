-- 発行した見積書・請求書PDF（documents バケット）を非公開にする。
-- 読み書きのポリシー（documents_bucket_select / insert / update、すべて authenticated のみ）は既にあるので追加しない。
-- 先にポータル（署名付きURLで開く版）を公開してから当てること。
update storage.buckets set public = false where id = 'documents';
-- 取り消すとき: update storage.buckets set public = true where id = 'documents';
