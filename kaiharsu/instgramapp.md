# Instagram 新機能設計書：コミュニティ（グループ）機能

## 1. 機能要件

既存のInstagramのユーザー体験を損なわず、共通の趣味や関心事を持つユーザー同士が交流できるグループ機能を実現するための要件です。

- **コミュニティの作成・編集・削除**: ユーザーは任意のコミュニティ名、説明文、アイコン画像、公開範囲（公開／承認制）を設定して新規作成でき、作成者（管理者）は設定の変更および削除ができる。
- **コミュニティの検索・一覧表示**: ユーザーはキーワードやカテゴリで公開コミュニティを検索でき、おすすめや参加中のコミュニティ一覧を閲覧できる。
- **コミュニティへの参加・脱退**: 公開コミュニティには即時参加でき、承認制コミュニティには参加リクエストを送信し、管理者の承認を経て参加できる。また、任意のタイミングで脱退できる。
- **コミュニティ内限定投稿（フィード表示）**: コミュニティメンバーは、そのコミュニティ内のみで閲覧・コメント・いいねが可能な写真やテキストを投稿できる。
- **メンバー管理・モデレーション**: コミュニティの管理者は、メンバーにモデレーター権限を付与したり、規約違反となる投稿の削除や悪質なユーザーの強制退会（BAN）を行える。
- **通知機能**: 参加リクエストの承認結果、コミュニティ内での新規投稿や自分の投稿へのコメント時にプッシュ通知・アプリ内通知を受け取れる。

---

## 2. 非機能要件

大規模なトラフィックとプライバシー保護が求められるSNSの特性を踏まえた要件です。

- **パフォーマンス（レスポンス速度・スケーラビリティ）**
  - コミュニティ内のタイムライン取得APIは、平均レスポンスタイム **200ms以内**（95パーセンタイルで500ms以内）を維持すること。
  - 人気コミュニティへのアクセス集中や同時接続数 **10万リクエスト/秒** に耐えられるよう、DBのリードレプリカ分散およびRedis等によるキャッシュ機構を導入すること。
- **セキュリティ・プライバシー保護**
  - すべてのAPI通信はTLS 1.3以上で暗号化し、認証には有効期限付きのJWT（JSON Web Token）またはOAuth 2.0を使用すること。
  - 非公開（承認制）コミュニティの投稿データやメンバー一覧は、認可チェック（RBAC：ロールベースアクセス制御）を厳格に行い、未参加ユーザーからの直接URLアクセスやAPIリクエストを完全に遮断すること。
- **可用性（耐障害性）**
  - サービス全体の稼働率（SLA）**99.95%以上** を確保し、マルチAZ（アベイラビリティゾーン）構成による冗長化を行うこと。

---

## 3. データモデル設計（ER図）

既存の `users` テーブルを前提とし、コミュニティ本体・メンバー関係・コミュニティ内投稿を管理するテーブルを追加します。

### ER図（Mermaid形式）

```mermaid
erDiagram
    users ||--o{ communities : "creates (owner_id)"
    users ||--o{ community_members : "joins"
    communities ||--o{ community_members : "has"
    communities ||--o{ community_posts : "contains"
    users ||--o{ community_posts : "writes"

    users {
        bigint id PK "ユーザーID"
        string username "ユーザー名"
        string email "メールアドレス"
        datetime created_at "作成日時"
    }

    communities {
        bigint id PK "コミュニティID"
        bigint owner_id FK "作成者ID (users.id)"
        string name "コミュニティ名"
        text description "説明文"
        string icon_url "アイコン画像URL"
        boolean is_private "非公開フラグ (true:承認制, false:公開)"
        datetime created_at "作成日時"
        datetime updated_at "更新日時"
    }

    community_members {
        bigint id PK "レコードID"
        bigint community_id FK "コミュニティID (communities.id)"
        bigint user_id FK "ユーザーID (users.id)"
        string role "権限 (admin / moderator / member)"
        string status "参加状態 (active / pending / banned)"
        datetime joined_at "参加日時"
    }

    community_posts {
        bigint id PK "投稿ID"
        bigint community_id FK "コミュニティID (communities.id)"
        bigint user_id FK "投稿者ID (users.id)"
        text caption "キャプション（本文）"
        string media_url "画像・動画URL"
        datetime created_at "投稿日時"
        datetime updated_at "更新日時"
    }

```

### リレーション解説

- **`users` と `communities`（1対多）**: 1人のユーザーが複数のコミュニティを作成・所有できるため、`communities.owner_id` が `users.id` を外部キー参照します。
- **`users` と `communities`（多対多 → `community_members`）**: 1人のユーザーが複数コミュニティに参加でき、1つのコミュニティに複数ユーザーが参加できるため、中間テーブル `community_members` を配置し、役割（`role`）や承認・BAN状態（`status`）を保持します。
- **`communities` と `community_posts`（1対多）**: 1つのコミュニティに複数のコミュニティ内投稿が紐づくため、`community_posts.community_id` が `communities.id` を参照します。
- **`users` と `community_posts`（1対多）**: 1人のユーザーが複数の投稿を作成できるため、`community_posts.user_id` が `users.id` を参照します。

---

## 4. API設計表

RESTful APIの設計原則に基づき、認証済みユーザー（`Authorization: Bearer <token>`）を前提とした主要エンドポイントを定義します。

| 機能概要                         | メソッド | エンドポイント                                         | リクエストパラメータ / ボディ例                                               | レスポンス概要                                     |
| :------------------------------- | :------- | :----------------------------------------------------- | :---------------------------------------------------------------------------- | :------------------------------------------------- |
| **コミュニティ一覧取得・検索**   | `GET`    | `/api/v1/communities`                                  | Query: `?q=カメラ&limit=20&offset=0`                                          | `200 OK`: コミュニティ配列                         |
| **コミュニティ新規作成**         | `POST`   | `/api/v1/communities`                                  | Body: `{"name": "東京カフェ巡り", "description": "...", "is_private": false}` | `201 Created`: 作成されたコミュニティ情報          |
| **コミュニティ詳細取得**         | `GET`    | `/api/v1/communities/{community_id}`                   | Path: `community_id`                                                          | `200 OK`: 詳細情報・メンバー数                     |
| **コミュニティ情報更新**         | `PATCH`  | `/api/v1/communities/{community_id}`                   | Body: `{"description": "更新後の説明文"}`                                     | `200 OK`: 更新後のコミュニティ情報                 |
| **コミュニティ削除**             | `DELETE` | `/api/v1/communities/{community_id}`                   | Path: `community_id`                                                          | `204 No Content`                                   |
| **コミュニティ参加（申請）**     | `POST`   | `/api/v1/communities/{community_id}/members`           | Path: `community_id`                                                          | `201 Created`（公開） / `202 Accepted`（承認待ち） |
| **参加リクエスト承認・権限変更** | `PATCH`  | `/api/v1/communities/{community_id}/members/{user_id}` | Body: `{"status": "active", "role": "moderator"}`                             | `200 OK`: 更新後のメンバー情報                     |
| **コミュニティ脱退・強制退会**   | `DELETE` | `/api/v1/communities/{community_id}/members/{user_id}` | Path: `community_id`, `user_id`                                               | `204 No Content`                                   |
| **コミュニティ内投稿一覧取得**   | `GET`    | `/api/v1/communities/{community_id}/posts`             | Query: `?cursor=xyz&limit=20`                                                 | `200 OK`: 投稿リスト（ページネーション付）         |
| **コミュニティ内新規投稿**       | `POST`   | `/api/v1/communities/{community_id}/posts`             | Body: `{"caption": "今日の1枚", "media_url": "https://..."}`                  | `201 Created`: 作成された投稿情報                  |
