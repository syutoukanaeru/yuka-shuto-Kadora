# 役割

あなたはUI/UXデザインとモダンなフロントエンド開発に精通したシニアフロントエンドエンジニアです。

# 依頼内容

以下の要件を満たす `UserProfileCard` コンポーネントを作成してください。

- 技術スタック: React（関数コンポーネント）、TypeScript、Tailwind CSS
- Props: `name` (string / 必須), `role` (string / 必須), `imageUrl` (string / オプショナル)
- スタイル: 名刺のようなカード型のモダンなデザイン（角丸、影、適切な余白、タイポグラフィ）
- フォールバック処理: `imageUrl` がない場合は `<img>` を表示せず、名前の頭文字（イニシャル）を表示するアバターに切り替えること
- 省略せず完全なコードを出力すること

# 実装コード例（UserProfileCard.tsx）

```tsx
import React, { useState } from "react";

export interface UserProfileCardProps {
  name: string;
  role: string;
  imageUrl?: string;
}

export const UserProfileCard: React.FC<UserProfileCardProps> = ({
  name,
  role,
  imageUrl,
}) => {
  const [imgError, setImgError] = useState(false);

  const initial = name.trim().charAt(0).toUpperCase() || "?";
  const showImage = Boolean(imageUrl && imageUrl.trim() !== "" && !imgError);

  return (
    <div className="max-w-sm w-full bg-white border border-slate-200 rounded-2xl shadow-md p-6 flex items-center gap-4 transition hover:shadow-lg">
      {showImage ? (
        <img
          src={imageUrl}
          alt={`${name}のプロフィール画像`}
          onError={() => setImgError(true)}
          className="w-16 h-16 rounded-full object-cover shrink-0 border border-slate-200"
        />
      ) : (
        <div
          aria-label={`${name}のアバター`}
          className="w-16 h-16 rounded-full bg-indigo-600 text-white font-semibold text-xl flex items-center justify-center shrink-0 select-none"
        >
          {initial}
        </div>
      )}

      <div className="min-w-0 flex-1">
        <h2 className="text-lg font-bold text-slate-900 truncate">{name}</h2>
        <p className="text-sm text-slate-500 truncate mt-0.5">{role}</p>
      </div>
    </div>
  );
};

export default UserProfileCard;
```
