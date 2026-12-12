import type { ReactNode } from "react";

export type SlgThemePreset =
  | "arctic-slate"
  | "hexaris-navy"
  | "metrika-ochre"
  | "verdigris-isle";

export interface SlgMetricItem {
  key: string;
  label: string;
  value: number; // 0..100
  delta?: number;
  tone?: "brass" | "patina";
}

export interface SlgProgressiveHint {
  level: 1 | 2 | 3;
  label: string;
  content: string;
}

export interface SlgFeedbackState {
  tone: "idle" | "success" | "warning" | "danger";
  title: string;
  message: string;
  terminalOutput?: string[];
  canUndo?: boolean;
}

export interface SlgBlockBuilderConfig {
  /** Candidate command tokens users can tap to build a command */
  availableBlocks: string[];
  /** Current assembled token sequence */
  selectedBlocks: string[];
  onAddBlock: (token: string) => void;
  onRemoveBlockAt: (index: number) => void;
  onClearBlocks: () => void;
  /** Direct terminal input value */
  terminalValue: string;
  onTerminalChange: (value: string) => void;
  placeholder?: string;
}

export interface SlgQuizWorkbenchProps {
  theme?: SlgThemePreset;
  brandSubtitle: string;
  rankLabel: string;
  mapBgSrc: string;
  backHref: string;
  backLabel?: string;
  missionLabel: string;
  missionSteps?: Array<{ id: string; label: string; completed: boolean }>;
  activeMissionId?: string;
  onSelectMission?: (id: string) => void;
  metrics: SlgMetricItem[];

  /** Left column (Live Domain Visualizer slot — Git, Docker, SQL, Linux...) */
  leftTitle: string;
  leftVisualizer: ReactNode;
  mobileStatusSummary: string;

  /** Right column (Reactive Quiz & Command Panel) */
  rightTitle: string;
  mentorName: string;
  mentorRole: string;
  mentorPortraitSrc: string;
  missionPrompt: string;
  blockBuilder: SlgBlockBuilderConfig;
  onRunCommand: (rawCommand: string) => void;
  onUndo: () => void;
  canUndo: boolean;
  onResetMission?: () => void;
  feedback?: SlgFeedbackState;
  hints: SlgProgressiveHint[];
  isMissionCleared?: boolean;
  onNextMission?: () => void;
  hasNextMission?: boolean;
}
