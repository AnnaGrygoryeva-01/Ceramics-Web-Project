"use server";

import { refresh } from "next/cache";
import { getShopRecords } from "@/server/composition";
import { requireAdmin } from "../session";

// "Mark as shipped" on an order's page. Only a paid order can be.
export async function markShippedAction(formData: FormData) {
  await requireAdmin();
  await getShopRecords().markShipped(String(formData.get("id") ?? ""));
  refresh();
}
