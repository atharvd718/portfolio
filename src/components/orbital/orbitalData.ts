import { projects } from "@/content/projects";
import { skills } from "@/content/skills";
import type { OrbitalNode, OrbitalProjectLink } from "./types";

interface RingSpec {
  id: string;
  label: string;
  ring: 1 | 2 | 3;
  category: "core" | "ui-motion" | "data-ai";
  match: string;
}

const RING_SPECS: RingSpec[] = [
  // Ring 1: Core Engine & Languages
  { id: "typescript", label: "TypeScript", ring: 1, category: "core", match: "typescript" },
  { id: "nextjs", label: "Next.js 16", ring: 1, category: "core", match: "next.js" },
  { id: "react", label: "React 19", ring: 1, category: "core", match: "react" },
  { id: "python", label: "Python", ring: 1, category: "core", match: "python" },
  { id: "java", label: "Java 17", ring: 1, category: "core", match: "java" },
  { id: "fastapi", label: "FastAPI", ring: 1, category: "core", match: "fastapi" },

  // Ring 2: UI, Styling, Motion & Frameworks
  { id: "tailwind", label: "Tailwind 4", ring: 2, category: "ui-motion", match: "tailwind" },
  { id: "motion", label: "Framer Motion", ring: 2, category: "ui-motion", match: "motion" },
  { id: "springboot", label: "Spring Boot", ring: 2, category: "ui-motion", match: "spring boot" },
  { id: "nodejs", label: "Node.js", ring: 2, category: "ui-motion", match: "node.js" },
  { id: "drizzle", label: "Drizzle ORM", ring: 2, category: "ui-motion", match: "drizzle" },
  { id: "clerk", label: "Clerk Auth", ring: 2, category: "ui-motion", match: "clerk" },

  // Ring 3: AI, Data & Edge
  { id: "gemini", label: "Google Gemini", ring: 3, category: "data-ai", match: "gemini" },
  { id: "pytorch", label: "PyTorch", ring: 3, category: "data-ai", match: "pytorch" },
  { id: "groq", label: "Groq Llama 3.3", ring: 3, category: "data-ai", match: "groq" },
  { id: "scikit", label: "scikit-learn", ring: 3, category: "data-ai", match: "scikit-learn" },
  { id: "postgres", label: "PostgreSQL", ring: 3, category: "data-ai", match: "postgresql" },
  { id: "vercel", label: "Vercel", ring: 3, category: "data-ai", match: "vercel" },
];

const allSkillsBlob = skills.flatMap((g) => g.skills).join(" | ").toLowerCase();
const allProjectsBlob = projects.flatMap((p) => p.stack).join(" | ").toLowerCase();

const verifiedSpecs = RING_SPECS.filter(
  (s) => allSkillsBlob.includes(s.match) || allProjectsBlob.includes(s.match)
);

const ringTotals: Record<1 | 2 | 3, number> = { 1: 0, 2: 0, 3: 0 };
for (const s of verifiedSpecs) {
  ringTotals[s.ring] += 1;
}

const ringSeen: Record<1 | 2 | 3, number> = { 1: 0, 2: 0, 3: 0 };
export const ORBITAL_NODES: OrbitalNode[] = verifiedSpecs.map((spec) => {
  const idx = ringSeen[spec.ring];
  ringSeen[spec.ring] += 1;
  const total = Math.max(1, ringTotals[spec.ring]);
  const phase = spec.ring === 2 ? Math.PI / 6 : spec.ring === 3 ? Math.PI / 12 : 0;
  return {
    id: spec.id,
    label: spec.label,
    ring: spec.ring,
    category: spec.category,
    angleOffsetRad: Number(((idx / total) * Math.PI * 2 + phase).toFixed(4)),
  };
});

export const ORBITAL_PROJECT_LINKS: OrbitalProjectLink[] = projects.map((proj) => {
  const joined = proj.stack.join(" | ").toLowerCase();
  const connectedNodeIds = ORBITAL_NODES.filter((node) => {
    const spec = RING_SPECS.find((s) => s.id === node.id);
    return spec ? joined.includes(spec.match) : false;
  }).map((node) => node.id);

  return {
    id: proj.id,
    title: proj.title,
    status: proj.status ?? "built",
    connectedNodeIds,
    repoUrl: proj.links.repo ?? null,
    liveUrl: proj.links.demo ?? null,
  };
});
