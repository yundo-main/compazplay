"use server";

import { revalidatePath } from "next/cache";
import type { PortalSite } from "@/lib/portal-types";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { siteInputSchema } from "@/lib/validators";

export interface ActionResult {
  ok: boolean;
  message: string;
  site?: PortalSite;
}

async function requireAdmin() {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase 연결(.env.local) 후 실제 DB에 저장할 수 있습니다." };
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "로그인이 필요합니다." };
  }

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) {
    return { error: "관리자 권한이 없습니다." };
  }

  return { supabase };
}

export async function createPortalSite(formData: FormData): Promise<ActionResult> {
  const auth = await requireAdmin();
  if ("error" in auth) {
    return { ok: false, message: auth.error ?? "권한 오류가 발생했습니다." };
  }

  const parsed = siteInputSchema.safeParse({
    slug: formData.get("slug"),
    title: formData.get("title"),
    description: formData.get("description") ?? "",
    url: formData.get("url"),
    category: formData.get("category") ?? "course",
    badge: formData.get("badge") ?? "",
    visibility: formData.get("visibility") ?? "authenticated",
    auth_mode: formData.get("auth_mode") ?? "supabase_sso",
    sort_order: formData.get("sort_order") ?? 100,
    is_active: formData.get("is_active") !== "false",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "입력값을 확인해 주세요.",
    };
  }

  const { data: createdSite, error } = await auth.supabase
    .from("portal_sites")
    .insert({
      ...parsed.data,
      description: parsed.data.description || null,
      badge: parsed.data.badge || null,
    })
    .select(
      "id, slug, title, description, url, category, badge, visibility, auth_mode, sort_order, is_active, created_at, updated_at"
    )
    .single();

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/");
  revalidatePath("/admin");
  return {
    ok: true,
    message: "새 교육 사이트를 등록했습니다.",
    site: createdSite as PortalSite,
  };
}

export async function togglePortalSiteActive(
  siteId: string,
  nextActive: boolean
): Promise<ActionResult> {
  const auth = await requireAdmin();
  if ("error" in auth) {
    return { ok: false, message: auth.error ?? "권한 오류가 발생했습니다." };
  }

  const { error } = await auth.supabase
    .from("portal_sites")
    .update({ is_active: nextActive })
    .eq("id", siteId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/");
  revalidatePath("/admin");
  return {
    ok: true,
    message: nextActive ? "사이트를 활성화했습니다." : "사이트를 숨김 처리했습니다.",
  };
}

export async function deletePortalSite(siteId: string): Promise<ActionResult> {
  const auth = await requireAdmin();
  if ("error" in auth) {
    return { ok: false, message: auth.error ?? "권한 오류가 발생했습니다." };
  }

  const { error } = await auth.supabase.from("portal_sites").delete().eq("id", siteId);
  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/");
  revalidatePath("/admin");
  return { ok: true, message: "사이트를 삭제했습니다." };
}
