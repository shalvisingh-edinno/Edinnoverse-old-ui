'use client';

// TODO: Project Workspace — 5-tab layout
// Tabs: Simulate | Blocks | Circuit | Code | ML
// Each tab is a separate component (lazy-loaded — Three.js and Blockly are CSR only)
// See: specs/uiux.md §4 Student Screens — Project Workspace
// See: docs/REPO-STRUCTURE.md — apps/web/components/simulation/, blockly/, ml/
export default function ProjectWorkspacePage({ params }: { params: { projectId: string } }) {
  return <div>Project Workspace ({params.projectId}) — TODO</div>;
}
