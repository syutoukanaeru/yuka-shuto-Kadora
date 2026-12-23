import { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const encoder = new TextEncoder();
  let price = 9_000_000;
  let closed = false;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let intervalId: ReturnType<typeof setInterval> | null = null;

      const cleanup = () => {
        if (closed) return;
        closed = true;
        if (intervalId !== null) clearInterval(intervalId);
        try {
          controller.close();
        } catch {}
      };

      const sendTick = () => {
        if (closed) return;
        price = Math.max(100_000, price + (Math.floor(Math.random() * 20_001) - 10_000));
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ symbol: "BTC", price })}\n\n`)
        );
      };

      sendTick();
      intervalId = setInterval(sendTick, 1000);
      request.signal.addEventListener("abort", cleanup, { once: true });
    },
    cancel() {
      closed = true;
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
