# コンフリクト解消シミュレーション コマンド履歴

1. リポジトリ作成・初期化
   git init

2. 初期ファイル作成・コミット
   echo "Hello World" > index.txt
   git add index.txt
   git commit -m "Initial commit"

3. feature/A ブランチ作成・移動・編集・コミット
   git switch -c feature/A

# index.txt を "Hello Feature A" に編集

git add index.txt
git commit -m "Update index.txt on feature/A"

4. main ブランチへ戻り、同じ行を編集・コミット
   git switch main

# index.txt を "Hello Main Update" に編集

git add index.txt
git commit -m "Update index.txt on main"

5. コンフリクト発生
   git merge feature/A
   git status # both modified: index.txt を確認

6. コンフリクトマーカー（<<<<<<<, =======, >>>>>>>）を削除し、残す内容に修正して保存

7. マージ完了
   git add index.txt
   git commit -m "Resolve merge conflict between main and feature/A"
