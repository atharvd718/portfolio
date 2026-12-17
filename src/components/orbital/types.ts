export type OrbitalTheme =
  | "editorial"
  | "frost"
  | "ember"
  | "storm"
  | "sae"
  | "sae-metavision";

export interface OrbitalNode {
  id: string;
  label: string;
  ring: 1 | 2 | 3;
  category: "core" | "ui-motion" | "data-ai";
  angleOffsetRad: number;
}

export interface OrbitalProjectLink {
  id: string;
  title: string;
  status: string;
  connectedNodeIds: string[];
  repoUrl?: string | null;
  liveUrl?: string | null;
}

export interface OrbitalNetworkProps {
  nodes: OrbitalNode[];
  projects?: OrbitalProjectLink[];
  theme?: OrbitalTheme;
  coreTitle?: string;
  coreSubtitle?: string;
  className?: string;
  ariaLabel?: string;
  onSelectNode?: (node: OrbitalNode | null) => void;
}
