import { NextResponse } from "next/server";

import { exportAccount, getProfile, savedUsernames } from "@/lib/auth/profiles";
import { getSession } from "@/lib/auth/session";
import { ordersFor, toPublicOrder } from "@/lib/orders";

/**
 * GET /account/data: the signed-in customer's data as a JSON file (NDPA
 * access request). The backend's export, plus the orders and saved usernames
 * this app still keeps itself until the backend has them.
 */
export async function GET() {
  const session = await getSession().catch(() => null);
  const profile = session ? await getProfile(session).catch(() => null) : null;
  if (!session || !profile)
    return NextResponse.json({ error: "not_signed_in" }, { status: 401 });

  const account = await exportAccount(session);
  const data = {
    ...account,
    savedUsernames: savedUsernames(profile).map(({ id, username, label }) => ({
      username,
      label,
      isDefault: id === profile.defaultUsernameId,
    })),
    orders: ordersFor(session.email).map((o) => ({
      ...toPublicOrder(o),
      phone: o.phone,
    })),
  };

  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": 'attachment; filename="my-data.json"',
      "cache-control": "no-store",
    },
  });
}
