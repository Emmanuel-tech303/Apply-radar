import * as webpush from "web-push";
import { supabaseAdmin, supabaseAdminReady } from "@/lib/supabase-admin";

type StoredSubscription = {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
};

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}

let vapidInitialized = false;

export function pushConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() &&
      process.env.VAPID_PRIVATE_KEY?.trim(),
  );
}

function ensureVapid() {
  if (vapidInitialized || !pushConfigured()) return;
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT?.trim() || "mailto:alerts@applyradar.app",
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!.trim(),
    process.env.VAPID_PRIVATE_KEY!.trim(),
  );
  vapidInitialized = true;
}

export async function sendPushToUser(
  userId: string,
  payload: PushPayload,
): Promise<{ sent: number; total: number }> {
  if (!pushConfigured() || !supabaseAdminReady()) {
    return { sent: 0, total: 0 };
  }
  ensureVapid();

  let subscriptions: StoredSubscription[] = [];
  try {
    subscriptions = await supabaseAdmin<StoredSubscription[]>(
      `push_subscriptions?user_id=eq.${encodeURIComponent(userId)}&select=id,endpoint,p256dh,auth&limit=10`,
    );
  } catch {
    return { sent: 0, total: 0 };
  }

  if (!subscriptions.length) return { sent: 0, total: 0 };

  const serialized = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: payload.url ?? "/dashboard",
    tag: payload.tag ?? "apply-radar",
  });

  let sent = 0;
  await Promise.all(
    subscriptions.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          serialized,
        );
        sent += 1;
      } catch (err: unknown) {
        const statusCode =
          typeof err === "object" && err !== null && "statusCode" in err
            ? Number((err as { statusCode?: number }).statusCode)
            : 0;
        if (statusCode === 404 || statusCode === 410) {
          await supabaseAdmin(`push_subscriptions?id=eq.${sub.id}`, {
            method: "DELETE",
            headers: { Prefer: "return=minimal" },
          }).catch(() => {});
        }
      }
    }),
  );

  return { sent, total: subscriptions.length };
}
