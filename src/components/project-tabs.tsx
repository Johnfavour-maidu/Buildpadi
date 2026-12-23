import Link from "next/link";

const TABS = [
  ["", "Overview"],
  ["/schedule", "Schedule"],
  ["/tasks", "Tasks"],
  ["/materials", "Materials"],
  ["/expenses", "Expenses"],
  ["/handover", "Handover & upkeep"],
] as const;

export function ProjectTabs({ projectId, active }: { projectId: string; active: string }) {
  return (
    <nav className="-mx-4 mt-6 overflow-x-auto border-b border-slate-200 px-4 sm:mx-0 sm:px-0" aria-label="Project sections">
      <ul className="flex gap-1">
        {TABS.map(([path, label]) => (
          <li key={label}>
            <Link
              href={`/projects/${projectId}${path}`}
              aria-current={active === path ? "page" : undefined}
              className={`block border-b-2 px-3 py-2.5 text-sm font-medium whitespace-nowrap ${
                active === path ? "border-leaf-500 text-navy-900" : "border-transparent text-slate-500 hover:text-navy-900"
              }`}
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function ProjectHeader({ project, active }: { project: { id: string; title: string; location: string }; active: string }) {
  return (
    <>
      <Link href="/projects" className="text-sm text-slate-500 hover:text-navy-900">← My projects</Link>
      <h1 className="mt-3 text-2xl font-bold text-navy-900">{project.title}</h1>
      <p className="text-slate-500">{project.location}</p>
      <ProjectTabs projectId={project.id} active={active} />
    </>
  );
}
