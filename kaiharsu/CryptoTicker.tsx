"use client";

import { useEffect, useRef, useState } from "react";

export default function Page() {
  const [price, setPrice] = useState<number | null>(null);
  const [dir, setDir] = useState<"up" | "down" | "flat">("flat");
  const prevPriceRef = useRef<number | null>(null);

  useEffect(() => {
    const es = new EventSource("/api/crypto-price");
    es.onmessage = (e) => {
      const next = (JSON.parse(e.data) as { price: number }).price;
      if (prevPriceRef.current !== null) {
        setDir(
          next > prevPriceRef.current
            ? "up"
            : next < prevPriceRef.current
              ? "down"
              : "flat",
        );
      }
      prevPriceRef.current = next;
      setPrice(next);
    };
    return () => es.close();
  }, []);

  const color =
    dir === "up"
      ? "text-green-600"
      : dir === "down"
        ? "text-red-600"
        : "text-neutral-900";

  return (
    <main className="p-6">
      <p className={`text-3xl font-bold ${color}`}>
        {price !== null
          ? `${price.toLocaleString("ja-JP")}円`
          : "読み込み中..."}
      </p>
    </main>
  );
}
