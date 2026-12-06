export type RoadmapLevel = "beginner" | "intermediate" | "advanced";
export type StudentRoadmapStatus = "active" | "completed" | "paused";
export type StepStatus = "todo" | "in_progress" | "completed" | "blocked";

export interface PortalRoadmap {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  level: RoadmapLevel;
  is_active: boolean;
  created_by?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface PortalRoadmapStep {
  id: string;
  roadmap_id: string;
  step_order: number;
  title: string;
  description: string | null;
  site_id: string | null;
  site_slug?: string | null;
  site_title?: string | null;
  external_url: string | null;
  linked_lesson_id: string | null;
  estimated_hours: number | null;
}

export interface PortalStudentRoadmap {
  id: string;
  user_id: string;
  roadmap_id: string;
  class_id: string | null;
  assigned_by?: string | null;
  status: StudentRoadmapStatus;
  target_date: string | null;
  mentor_summary: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface PortalStudentStepProgress {
  id: string;
  student_roadmap_id: string;
  user_id: string;
  step_id: string | null;
  custom_title: string | null;
  custom_description: string | null;
  custom_url: string | null;
  custom_order: number | null;
  status: StepStatus;
  due_date: string | null;
  student_note: string | null;
  mentor_feedback: string | null;
  completed_at: string | null;
  updated_at?: string;
}

export interface MergedRoadmapStep {
  key: string;
  isCustom: boolean;
  stepId: string | null;
  progressId: string | null;
  order: number;
  title: string;
  description: string | null;
  href: string | null;
  hrefLabel: string | null;
  isInternalGo: boolean;
  linkedLessonId: string | null;
  ping9Passed: boolean;
  estimatedHours: number | null;
  status: StepStatus;
  effectiveStatus: StepStatus;
  dueDate: string | null;
  isOverdue: boolean;
  studentNote: string | null;
  mentorFeedback: string | null;
  completedAt: string | null;
}

export interface RoadmapStats {
  total: number;
  completed: number;
  inProgress: number;
  blocked: number;
  overdue: number;
  percent: number;
  nextStep: MergedRoadmapStep | null;
}

export interface StudentRoadmapBundle {
  assignment: PortalStudentRoadmap;
  roadmap: PortalRoadmap;
  steps: MergedRoadmapStep[];
  stats: RoadmapStats;
}

export interface AdminUserOption {
  user_id: string;
  display_name: string;
  email: string;
  role: string;
}

export interface AdminClassOption {
  id: string;
  name: string;
  join_code: string;
}

export interface AdminStudentRoadmapRow {
  assignment: PortalStudentRoadmap;
  roadmap: PortalRoadmap;
  studentName: string;
  studentEmail: string;
  className: string | null;
  steps: MergedRoadmapStep[];
  stats: RoadmapStats;
}

export const LEVEL_LABELS: Record<RoadmapLevel, string> = {
  beginner: "기초",
  intermediate: "중급",
  advanced: "심화",
};

export const ROADMAP_STATUS_LABELS: Record<StudentRoadmapStatus, string> = {
  active: "진행 중",
  completed: "수료 완료",
  paused: "일시 중지",
};

export const STEP_STATUS_LABELS: Record<StepStatus, string> = {
  todo: "대기",
  in_progress: "학습 중",
  completed: "완료",
  blocked: "질문·막힘",
};

export const DRAFT_ROADMAP: PortalRoadmap = {
  id: "draft-roadmap-ping9",
  slug: "ping9-network-basics",
  title: "Ping9 네트워크 기초 항로",
  description:
    "Ping9 Edu의 핵심 네트워크 실습(IP, 서브넷 마스크, ARP, VLAN)을 단계별로 완주하는 기초 학습 로드맵입니다.",
  level: "beginner",
  is_active: true,
};

export const DRAFT_ROADMAP_STEPS: PortalRoadmapStep[] = [
  {
    id: "draft-step-1",
    roadmap_id: "draft-roadmap-ping9",
    step_order: 10,
    title: "1단계: 첫 번째 Ping 통신 이해",
    description: "네트워크 기본 연결 점검과 ICMP Echo 요청/응답 흐름을 실습합니다.",
    site_id: "draft-ping9-edu",
    site_slug: "ping9-edu",
    site_title: "Ping9 Edu",
    external_url: null,
    linked_lesson_id: "n1-first-ping",
    estimated_hours: 1.5,
  },
  {
    id: "draft-step-2",
    roadmap_id: "draft-roadmap-ping9",
    step_order: 20,
    title: "2단계: IP 클래스와 서브넷 마스크",
    description: "IPv4 주소 체계와 서브넷 마스크 계산 및 잘못된 IP 디버깅을 학습합니다.",
    site_id: "draft-ping9-edu",
    site_slug: "ping9-edu",
    site_title: "Ping9 Edu",
    external_url: null,
    linked_lesson_id: "n1-classful-masks",
    estimated_hours: 2.0,
  },
  {
    id: "draft-step-3",
    roadmap_id: "draft-roadmap-ping9",
    step_order: 30,
    title: "3단계: ARP 프로토콜과 이웃 탐색",
    description: "MAC 주소 해석 과정과 ARP 테이블 동작 원리를 실습으로 확인합니다.",
    site_id: "draft-ping9-edu",
    site_slug: "ping9-edu",
    site_title: "Ping9 Edu",
    external_url: null,
    linked_lesson_id: "n2-arp-neighbor",
    estimated_hours: 2.0,
  },
  {
    id: "draft-step-4",
    roadmap_id: "draft-roadmap-ping9",
    step_order: 40,
    title: "4단계: VLAN 네트워크 분리 설계",
    description: "브로드캐스트 도메인 분리와 팀별 VLAN 구성 실습을 완료합니다.",
    site_id: "draft-ping9-edu",
    site_slug: "ping9-edu",
    site_title: "Ping9 Edu",
    external_url: null,
    linked_lesson_id: "n3-vlan-split",
    estimated_hours: 2.5,
  },
];
