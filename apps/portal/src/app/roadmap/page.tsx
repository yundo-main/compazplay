import { StudentRoadmapView } from "@/components/student-roadmap-view";
import { buildExplorerPreviewData } from "@/lib/explorer-world";
import { loadStudentExplorerData } from "@/lib/roadmap-server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function RoadmapPage() {
  const configured = isSupabaseConfigured();

  if (!configured) {
    const preview = buildExplorerPreviewData();
    return (
      <StudentRoadmapView
        initialBundles={preview.bundles}
        initialCertifications={preview.certifications}
        userEmail="preview@compazplay.com"
        canManage={true}
        supabaseConfigured={false}
      />
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <StudentRoadmapView
        initialBundles={[]}
        initialCertifications={[]}
        userEmail="guest"
        canManage={false}
        supabaseConfigured={true}
      />
    );
  }

  const [{ data: teacherFlag }, explorerData] = await Promise.all([
    supabase.rpc("is_teacher"),
    loadStudentExplorerData(supabase, user.id),
  ]);

  return (
    <StudentRoadmapView
      initialBundles={explorerData.bundles}
      initialCertifications={explorerData.certifications}
      userEmail={user.email ?? "student"}
      canManage={Boolean(teacherFlag)}
      supabaseConfigured={true}
    />
  );
}
