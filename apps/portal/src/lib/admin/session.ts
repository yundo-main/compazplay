import { cache } from "react";
import type { User } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export interface AdminSessionContext {
  readonly user: User | null;
  readonly isAdmin: boolean;
  readonly isTeacher: boolean;
  readonly supabaseConfigured: boolean;
}

/**
 * Request-scoped deduplicated auth & admin/teacher role loader for `/admin/*`.
 */
export const getAdminSessionContext = cache(async (): Promise<AdminSessionContext> => {
  const supabaseConfigured = isSupabaseConfigured();
  if (!supabaseConfigured) {
    return {
      user: null,
      isAdmin: true,
      isTeacher: true,
      supabaseConfigured: false,
    };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return {
        user: null,
        isAdmin: false,
        isTeacher: false,
        supabaseConfigured: true,
      };
    }

    const [{ data: isAdminData }, { data: isTeacherData }] = await Promise.all([
      supabase.rpc("is_admin"),
      supabase.rpc("is_teacher"),
    ]);

    return {
      user,
      isAdmin: Boolean(isAdminData),
      isTeacher: Boolean(isTeacherData),
      supabaseConfigured: true,
    };
  } catch {
    return {
      user: null,
      isAdmin: false,
      isTeacher: false,
      supabaseConfigured: true,
    };
  }
});
