import React, { useEffect } from 'react';
import { X, ArrowRight } from 'lucide-react';
import { ProjectItem } from '../data/portfolio';

interface ProjectDrawerProps {
  project: ProjectItem | null;
  onClose: () => void;
}

export const ProjectDrawer: React.FC<ProjectDrawerProps> = ({ project, onClose }) => {
  useEffect(() => {
    if (!project) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [project, onClose]);

  if (!project) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-8 bg-[#02050D]/85 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={project.title}
    >
      <div
        className="w-full max-w-4xl max-h-[92dvh] sm:max-h-[90vh] overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-3xl bg-[#060A12]/95 border border-white/12 shadow-[0_32px_90px_rgba(0,0,0,0.7)] text-[#F1F5F9]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Floating Close Pill */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 sm:px-8 py-3 sm:py-4 bg-[#060A12]/90 backdrop-blur-md border-b border-white/8">
          <div className="flex items-center gap-3 font-whisper text-xs">
            <span className="px-3 py-1 rounded-full bg-[#2DD4BF]/12 text-[#2DD4BF] border border-[#2DD4BF]/25">
              {project.domain}
            </span>
            <span className="text-[#8492A6]">{project.year}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 sm:py-1.5 rounded-full bg-white/6 hover:bg-white/12 border border-white/10 text-xs text-[#E2E8F0] transition-colors cursor-pointer"
          >
            <span>Close</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="p-4 sm:p-10 space-y-7 sm:space-y-8 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          {/* Atmospheric Banner */}
          <div className="relative rounded-2xl overflow-hidden border border-white/10">
            <img
              src={project.image}
              alt={project.title}
              className="w-full aspect-[16/9] object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#060A12] via-transparent to-transparent" />
            <div className="absolute bottom-5 left-6 right-6">
              <h2 className="font-sculptural text-2xl sm:text-4xl font-bold tracking-tight text-white">
                {project.title.split('//')[0].trim()}
              </h2>
              <p className="text-sm sm:text-base text-[#CBD5E1] mt-1">{project.subtitle}</p>
            </div>
          </div>

          {/* Metric Pills */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {project.keyMetrics.map((m) => (
              <div
                key={m.label}
                className="p-4 rounded-2xl bg-white/[0.03] border border-white/8"
              >
                <div className="font-whisper text-[10px] tracking-wider text-[#64748B]">
                  {m.label}
                </div>
                <div className="mt-1 text-sm font-semibold text-[#F1F5F9]">
                  {m.value}
                </div>
              </div>
            ))}
          </div>

          {/* Narrative & Key Tradeoff */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-7 space-y-4">
              <h3 className="font-whisper text-xs uppercase tracking-widest text-[#2DD4BF]">
                Architecture &amp; Engineering Notes
              </h3>
              <p className="text-[15px] leading-relaxed text-[#CBD5E1]">{project.summary}</p>
              <ul className="space-y-2.5">
                {project.architectureNotes.map((note, idx) => (
                  <li key={idx} className="flex gap-3 text-sm leading-relaxed text-[#8492A6]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8] mt-2 shrink-0" />
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-5 space-y-5">
              <div className="p-5 rounded-2xl bg-[#38BDF8]/[0.06] border border-[#38BDF8]/20">
                <div className="font-whisper text-[10px] uppercase tracking-widest text-[#38BDF8] mb-2">
                  Design Trade-off
                </div>
                <p className="text-sm leading-relaxed text-[#E2E8F0]">{project.tradeoffs}</p>
              </div>

              <div className="flex flex-wrap gap-2">
                {project.stack.map((tech) => (
                  <span
                    key={tech}
                    className="px-3 py-1 rounded-full text-xs bg-white/[0.04] border border-white/8 text-[#CBD5E1]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Signal Flow Pills */}
          <div className="space-y-3">
            <div className="font-whisper text-xs uppercase tracking-widest text-[#2DD4BF]">
              Signal Flow Topology
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-center">
              {project.blockNodes.map((node, i) => (
                <div key={node.id} className="flex items-center gap-2">
                  <div className="w-full p-3.5 rounded-2xl bg-white/[0.03] border border-white/8">
                    <div className="font-whisper text-[10px] text-[#2DD4BF]">{node.layer}</div>
                    <div className="font-semibold text-sm text-white mt-0.5">{node.label}</div>
                    <div className="font-whisper text-[11px] text-[#64748B] mt-0.5">{node.sub}</div>
                  </div>
                  {i < project.blockNodes.length - 1 && (
                    <ArrowRight className="hidden sm:block w-4 h-4 text-[#64748B] shrink-0" />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Subsystem BOM */}
          {/* Phones: stacked spec cards */}
          <div className="sm:hidden space-y-2.5">
            {project.bomSpecs.map((row) => (
              <div key={row.subsystem} className="p-4 rounded-2xl border border-white/8 bg-white/[0.02] space-y-1.5">
                <div className="text-sm font-semibold text-[#F1F5F9]">{row.subsystem}</div>
                <div className="text-xs text-[#8492A6]">{row.component}</div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 font-whisper text-[11px]">
                  <span className="text-[#2DD4BF]">{row.interface}</span>
                  <span className="text-[#CBD5E1]">{row.rating}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden sm:block rounded-2xl overflow-hidden border border-white/8 bg-white/[0.02]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/8 font-whisper text-[10px] text-[#64748B]">
                  <th className="py-3 px-4">SUBSYSTEM</th>
                  <th className="py-3 px-4">COMPONENT</th>
                  <th className="py-3 px-4">INTERFACE</th>
                  <th className="py-3 px-4">SPEC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6 text-xs">
                {project.bomSpecs.map((row) => (
                  <tr key={row.subsystem}>
                    <td className="py-3 px-4 font-medium text-[#F1F5F9]">{row.subsystem}</td>
                    <td className="py-3 px-4 text-[#8492A6]">{row.component}</td>
                    <td className="py-3 px-4 font-whisper text-[#2DD4BF]">{row.interface}</td>
                    <td className="py-3 px-4 font-whisper text-[#CBD5E1]">{row.rating}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
