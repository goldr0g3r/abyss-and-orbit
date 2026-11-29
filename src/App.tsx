import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Copy,
  Check,
  Sparkles,
  Compass,
  Orbit,
  Cpu,
  Send,
  Heart,
  Loader2,
  AlertCircle,
  Radio,
  Zap,
} from 'lucide-react';
import {
  ENGINEER_PROFILE,
  PROJECTS,
  STACK_LAYERS,
  TRAJECTORY_TIMELINE,
  HERO_TELEMETRY_STRIP,
  DomainCategory,
  ProjectItem,
} from './data/portfolio';
import { AbyssalField } from './components/AbyssalField';
import { ProjectDrawer } from './components/ProjectDrawer';
import { LiveTerminal } from './components/LiveTerminal';
import { PostCard } from './components/PostCard';
import { Reveal, useSpotlight, CountUp, ScrollProgress } from './components/effects';
import { SiteNav, SiteFooter } from './components/SiteNav';
import { BlogIndex } from './pages/BlogIndex';
import { AdminPage } from './pages/Admin';
import { usePostList } from './lib/posts';
import { BlogPost } from './pages/BlogPost';
import { StatsProvider } from './lib/stats';
import { usePath } from './lib/router';
import { api, ApiError } from './lib/api';
import { useStats } from './lib/stats';
import { Link, useInitialHashScroll, useDocumentTitle } from './lib/router';

export const DEFAULT_TITLE = 'Anandhu Prakash · Embedded, Marine & Space Robotics';

const MARQUEE_ITEMS = [
  'STM32H7',
  'FreeRTOS',
  'CAN-FD',
  'KiCad 8',
  'Field-Oriented Control',
  'ROS 2',
  'micro-ROS',
  'Extended Kalman Filter',
  'GaN Inverters',
  'Strain-Wave Gearing',
  'Reaction Wheels',
  'DVL + IMU Fusion',
  'Pressure Housings',
  'C / C++20',
];

function SectionHeading({
  index,
  eyebrow,
  title,
  sub,
  accent = '#2DD4BF',
}: {
  index: string;
  eyebrow: string;
  title: string;
  sub?: string;
  accent?: string;
}) {
  return (
    <Reveal className="relative">
      <div
        aria-hidden="true"
        className="text-outline font-sculptural font-extrabold leading-none select-none absolute -top-10 sm:-top-16 -left-1 text-[6rem] sm:text-[9rem] opacity-60"
      >
        {index}
      </div>
      <div className="relative space-y-2 pt-6">
        <div className="font-whisper text-xs uppercase tracking-[0.3em]" style={{ color: accent }}>
          {eyebrow}
        </div>
        <h2 className="font-sculptural text-3xl sm:text-5xl font-bold tracking-tight text-white">{title}</h2>
        {sub && <p className="text-sm sm:text-base text-[#8492A6] max-w-xl">{sub}</p>}
      </div>
    </Reveal>
  );
}

function ProjectCard({
  project,
  index,
  kudos,
  given,
  onKudos,
  onOpen,
}: {
  project: ProjectItem;
  index: number;
  kudos: number;
  given: boolean;
  onKudos: (id: string) => void;
  onOpen: (p: ProjectItem) => void;
}) {
  const ref = useSpotlight<HTMLElement>();
  const [popping, setPopping] = useState(false);
  const reverse = index % 2 === 1;

  return (
    <Reveal delay={60}>
      <article
        ref={ref}
        onClick={() => onOpen(project)}
        onKeyDown={(e) => e.key === 'Enter' && onOpen(project)}
        tabIndex={0}
        className="spotlight group grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-12 items-center cursor-pointer rounded-[2rem] p-3 sm:p-5 border border-white/[0.06] bg-white/[0.015] hover:bg-white/[0.03] transition-colors focus-visible:outline-2 focus-visible:outline-[#2DD4BF]"
      >
        <div
          className={`relative z-[3] lg:col-span-7 rounded-3xl overflow-hidden border border-white/10 bg-[#05080F] ${
            reverse ? 'lg:order-2' : ''
          }`}
        >
          <img
            src={project.image}
            alt={project.title}
            loading="lazy"
            className="w-full aspect-[16/10] object-cover group-hover:scale-[1.05] transition-transform duration-700 ease-out"
          />
          <div className="absolute inset-0 bg-gradient-to-tr from-[#02040A]/80 via-transparent to-[#38BDF8]/10" />
          <div className="absolute top-4 left-4 flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-[#02040A]/70 backdrop-blur-md border border-[#2DD4BF]/30 font-whisper text-[11px] text-[#2DD4BF]">
              {project.domain}
            </span>
            <span className="px-3 py-1 rounded-full bg-[#02040A]/70 backdrop-blur-md border border-white/12 font-whisper text-[11px] text-[#CBD5E1]">
              {project.year}
            </span>
          </div>
          <div className="absolute bottom-4 right-4 font-sculptural text-5xl font-extrabold text-white/10 group-hover:text-white/25 transition-colors">
            {String(index + 1).padStart(2, '0')}
          </div>
        </div>

        <div className={`relative z-[3] lg:col-span-5 space-y-5 px-2 sm:px-0 pb-3 lg:pb-0 ${reverse ? 'lg:order-1' : ''}`}>
          <div className="flex items-center gap-2 font-whisper text-xs text-[#64748B]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#2DD4BF] shadow-[0_0_8px_#2DD4BF]" />
            {project.code} · {project.status.replace('_', ' ')}
          </div>
          <h3 className="font-sculptural text-2xl sm:text-[2rem] leading-tight font-bold tracking-tight text-white group-hover:text-[#2DD4BF] transition-colors">
            {project.title.split('//')[0].trim()}
          </h3>
          <p className="text-sm sm:text-[15px] leading-relaxed text-[#8492A6]">{project.summary}</p>

          <div className="grid grid-cols-3 gap-2.5 pt-1">
            {project.keyMetrics.slice(0, 3).map((m) => (
              <div key={m.label} className="px-3 py-2.5 rounded-2xl bg-white/[0.035] border border-white/8">
                <div className="font-whisper text-[9px] text-[#64748B] truncate">{m.label}</div>
                <div className="text-xs sm:text-[13px] font-semibold leading-snug text-[#E2E8F0]">{m.value}</div>
              </div>
            ))}
          </div>

          <div className="pt-2 flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#2DD4BF] group-hover:translate-x-1 transition-transform">
              View project details
              <ArrowUpRight className="w-4 h-4" />
            </span>
            <button
              type="button"
              aria-pressed={given}
              aria-label={given ? 'You sent kudos' : 'Send kudos'}
              onClick={(e) => {
                e.stopPropagation();
                if (given) return;
                setPopping(true);
                setTimeout(() => setPopping(false), 450);
                onKudos(project.id);
              }}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 sm:px-3.5 sm:py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer ${
                given
                  ? 'bg-[#FB7185]/15 border-[#FB7185]/40 text-[#FDA4AF]'
                  : 'bg-white/[0.04] border-white/10 text-[#CBD5E1] hover:border-[#FB7185]/50 hover:text-[#FDA4AF]'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${given ? 'fill-current' : ''} ${popping ? 'pop' : ''}`} />
              <span>{kudos}</span>
            </button>
          </div>
        </div>
      </article>
    </Reveal>
  );
}

type FormState = { name: string; email: string; message: string; company: string };
const EMPTY_FORM: FormState = { name: '', email: '', message: '', company: '' };

export function HomePage() {
  const [filter, setFilter] = useState<DomainCategory>('ALL');
  const [craftTab, setCraftTab] = useState(0);
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [scrollDepth, setScrollDepth] = useState(0);
  const [copied, setCopied] = useState(false);

  const { stats, online, sendKudos, bumpMessages } = useStats();
  const posts = usePostList();
  useInitialHashScroll();
  useDocumentTitle(DEFAULT_TITLE);

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [formStatus, setFormStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setScrollDepth(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const submitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormStatus('sending');
    setFormError('');
    setFieldErrors({});
    try {
      await api.contact(form);
      setFormStatus('sent');
      setForm(EMPTY_FORM);
      bumpMessages();
    } catch (err) {
      setFormStatus('error');
      if (err instanceof ApiError) {
        setFormError(err.message === 'Validation failed' ? 'Please fix the highlighted fields.' : err.message);
        setFieldErrors(err.fields ?? {});
      } else {
        setFormError(`Couldn’t reach the server. You can email ${ENGINEER_PROFILE.email} directly.`);
      }
    }
  };

  const filteredProjects = filter === 'ALL' ? PROJECTS : PROJECTS.filter((p) => p.domain === filter);

  const depthLabel =
    scrollDepth < 0.28
      ? 'SEA LEVEL · 0 m'
      : scrollDepth < 0.62
      ? `BATHYPELAGIC · -${Math.round((scrollDepth - 0.28) * 9000)} m`
      : `LOW EARTH ORBIT · +${Math.round((scrollDepth - 0.62) * 1450)} km`;

  const copyEmail = () => {
    navigator.clipboard?.writeText(ENGINEER_PROFILE.email);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const activeLayer = STACK_LAYERS[craftTab];

  return (
    <div className="relative">

      {/* DEPTH / ALTITUDE TELEMETRY PILL */}
      <div className="hidden xl:flex fixed right-6 bottom-6 z-30 glass-pill rounded-full px-4 py-2 items-center gap-2.5 font-whisper text-[11px] text-[#8492A6]">
        <span className="pulse-dot w-2 h-2 rounded-full bg-[#2DD4BF]" />
        <span>{depthLabel}</span>
      </div>

      {/* HERO */}
      <section
        id="hero"
        className="relative min-h-[100svh] flex flex-col justify-center items-center text-center px-5 pt-28 pb-20 overflow-clip"
      >
        <div aria-hidden="true" className="absolute inset-0 overflow-clip">
          <div className="aurora w-[520px] h-[520px] bg-[#0E7490] top-[-10%] left-[-8%]" />
          <div className="aurora w-[460px] h-[460px] bg-[#0F766E] top-[20%] right-[-10%]" style={{ animationDelay: '-6s' }} />
          <div className="aurora w-[380px] h-[380px] bg-[#4C1D95] bottom-[5%] left-[25%] opacity-25" style={{ animationDelay: '-11s' }} />
          <div className="grid-floor" />
          {/* Orbit rings */}
          <svg
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[1100px] max-w-none h-[1100px] opacity-25"
            viewBox="0 0 1100 1100"
            fill="none"
          >
            <g className="spin-slow" style={{ transformOrigin: '550px 550px' }}>
              <circle cx="550" cy="550" r="420" stroke="url(#ring)" strokeWidth="1" strokeDasharray="2 10" />
              <circle cx="970" cy="550" r="5" fill="#2DD4BF" />
            </g>
            <g className="spin-slower" style={{ transformOrigin: '550px 550px' }}>
              <circle cx="550" cy="550" r="320" stroke="rgba(56,189,248,0.35)" strokeWidth="1" />
              <circle cx="550" cy="230" r="3.5" fill="#38BDF8" />
            </g>
            <defs>
              <linearGradient id="ring" x1="0" y1="0" x2="1100" y2="1100">
                <stop stopColor="#2DD4BF" />
                <stop offset="1" stopColor="#A78BFA" stopOpacity="0.2" />
              </linearGradient>
            </defs>
          </svg>
        </div>
        <AbyssalField />
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-[#02040A]" />

        <div className="relative z-10 max-w-5xl mx-auto space-y-8">
          <Reveal>
            <div className="inline-flex items-center gap-3 px-4 py-1.5 rounded-full bg-[#02040A]/60 backdrop-blur-md border border-[#2DD4BF]/25 text-xs text-[#CBD5E1] shadow-[0_0_30px_-8px_rgba(45,212,191,0.5)]">
              <span className="inline-flex items-center gap-1.5 font-whisper text-[11px] text-[#2DD4BF]">
                <span className={`pulse-dot w-1.5 h-1.5 rounded-full ${online === false ? 'bg-[#64748B]' : 'bg-[#2DD4BF]'}`} />
                {online === false ? 'OFFLINE' : 'LIVE'}
              </span>
              <span className="h-3 w-px bg-white/15" />
              <Sparkles className="w-3.5 h-3.5 text-[#2DD4BF]" />
              <span>Open to R&amp;D and robotics engineering roles</span>
            </div>
          </Reveal>

          <Reveal delay={100}>
            <h1 className="font-sculptural text-[2.7rem] sm:text-7xl lg:text-[6.2rem] font-extrabold tracking-[-0.04em] leading-[0.95] text-white">
              From silicon
              <br className="hidden sm:block" /> to <span className="text-shimmer">abyss &amp; orbit.</span>
            </h1>
          </Reveal>

          <Reveal delay={200}>
            <p className="max-w-2xl mx-auto text-base sm:text-lg leading-relaxed text-[#A5B4C8]">
              {ENGINEER_PROFILE.subheadline}
            </p>
          </Reveal>

          <Reveal delay={300}>
            <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
              <a
                href="#projects"
                className="btn-glow inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#2DD4BF] text-[#02040A] text-sm font-bold"
              >
                View Projects
                <ArrowUpRight className="w-4 h-4" />
              </a>
              <a
                href="#terminal"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/15 hover:border-white/30 text-sm font-medium text-white transition-colors backdrop-blur-md"
              >
                <Radio className="w-4 h-4 text-[#38BDF8]" />
                Try the Terminal
              </a>
            </div>
          </Reveal>

          <Reveal delay={400}>
            <div className="pt-8 grid grid-cols-2 lg:grid-cols-4 gap-3 max-w-4xl mx-auto text-left">
              {HERO_TELEMETRY_STRIP.map((t, i) => {
                const Icon = [Zap, Cpu, Compass, Orbit][i] ?? Cpu;
                return (
                <div
                  key={t.label}
                  className="glass-card rounded-2xl px-4 py-3 backdrop-blur-md hover:border-[#2DD4BF]/30 transition-colors"
                >
                  <div className="flex items-center gap-1.5 font-whisper text-[10px] tracking-widest text-[#2DD4BF]">
                    <Icon className="w-3 h-3" />
                    {t.label}
                  </div>
                  <div className="mt-1 text-xs sm:text-[13px] font-medium text-[#E2E8F0]">{t.value}</div>
                </div>
                );
              })}
            </div>
          </Reveal>
        </div>
      </section>

      {/* MARQUEE */}
      <div className="marquee relative border-y border-white/8 bg-white/[0.015] py-5 overflow-clip">
        <div className="marquee-track gap-10 pr-10">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, i) => (
            <span key={i} className="flex items-center gap-10 font-sculptural text-lg sm:text-2xl font-bold text-white/70 whitespace-nowrap">
              {item}
              <span className="text-[#2DD4BF] text-base">✦</span>
            </span>
          ))}
        </div>
      </div>

      {/* LIVE STATS BAND */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-16">
        <Reveal>
          <div className="grid grid-cols-2 md:grid-cols-4 rounded-3xl overflow-hidden border border-white/8 divide-x divide-y md:divide-y-0 divide-white/8 bg-white/[0.02]">
            {[
              ['Visitors', stats?.visits ?? null],
              ['Blog reads', stats?.totalReads ?? null],
              ['Kudos sent', stats?.totalKudos ?? null],
              ['Builds shipped', PROJECTS.length],
            ].map(([label, value]) => (
              <div key={label as string} className="px-6 py-6">
                <CountUp
                  value={value as number | null}
                  className="block font-sculptural text-3xl sm:text-4xl font-extrabold text-white"
                />
                <div className="mt-1 font-whisper text-[11px] uppercase tracking-widest text-[#64748B]">
                  {label as string}
                </div>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {/* 01 — EXPEDITIONS */}
      <section id="projects" className="max-w-6xl mx-auto px-5 sm:px-8 py-24 sm:py-32 space-y-14 scroll-mt-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <SectionHeading
            index="01"
            eyebrow="Projects"
            title="Hardware & Robotics Builds"
            sub="Power electronics, real-time firmware, subsea vehicles and space mechanisms. Open any build for full architecture notes."
          />
          <Reveal delay={150}>
            <div className="inline-flex max-w-full overflow-x-auto gap-1 p-1.5 rounded-full bg-white/[0.03] border border-white/8">
              {(
                [
                  ['ALL', 'All'],
                  ['MARINE', 'Marine'],
                  ['SPACE', 'Space'],
                  ['EMBEDDED', 'Embedded'],
                ] as [DomainCategory, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setFilter(id)}
                  className={`px-3 min-[380px]:px-4 py-2.5 sm:py-2 shrink-0 whitespace-nowrap rounded-full text-xs font-medium transition-all cursor-pointer ${
                    filter === id
                      ? 'bg-[#2DD4BF] text-[#02040A] font-semibold shadow-[0_0_24px_rgba(45,212,191,0.45)]'
                      : 'text-[#8492A6] hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </Reveal>
        </div>

        <div className="space-y-10">
          {filteredProjects.map((project, idx) => (
            <ProjectCard
              key={project.id}
              project={project}
              index={idx}
              kudos={stats?.kudos[project.id] ?? 0}
              given={stats?.myKudos.includes(project.id) ?? false}
              onKudos={sendKudos}
              onOpen={setSelectedProject}
            />
          ))}
        </div>
      </section>

      {/* 02 — FIELD NOTES */}
      <section id="blog" className="max-w-5xl mx-auto px-5 sm:px-8 py-20 sm:py-28 scroll-mt-20">
        <div className="mb-14">
          <SectionHeading
            index="02"
            eyebrow="Blog"
            title="Latest Posts"
            sub="Technical essays on firmware determinism, subsea sealing and attitude control."
            accent="#38BDF8"
          />
        </div>

        <div className="space-y-4">
          {(posts ?? []).slice(0, 3).map((post, i) => (
            <Reveal key={post.id} delay={i * 80}>
              <PostCard post={post} />
            </Reveal>
          ))}
        </div>
        <Reveal className="mt-8 flex justify-center">
          <Link
            to="/blog"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-white/12 bg-white/[0.03] text-sm font-medium text-white hover:border-[#2DD4BF]/60 hover:text-[#2DD4BF] transition-colors"
          >
            {posts ? `View all ${posts.length} posts` : 'View all posts'}
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </Reveal>
      </section>

      {/* 03 — THE CRAFT */}
      <section id="skills" className="max-w-5xl mx-auto px-5 sm:px-8 py-20 sm:py-28 space-y-14 scroll-mt-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <SectionHeading index="03" eyebrow="Skills" title="From EEE to Autonomous Robotics" />
          <Reveal delay={150}>
            <div className="inline-flex max-w-full overflow-x-auto p-1.5 rounded-full bg-white/[0.04] border border-white/10 self-start">
              {['Electrical', 'Embedded', 'Robotics'].map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setCraftTab(idx)}
                  className={`px-3 min-[380px]:px-4 py-2.5 sm:py-2 shrink-0 whitespace-nowrap rounded-full text-xs font-medium transition-all cursor-pointer ${
                    craftTab === idx
                      ? 'bg-white text-[#02040A] font-semibold shadow-[0_0_24px_rgba(255,255,255,0.25)]'
                      : 'text-[#8492A6] hover:text-white'
                  }`}
                >
                  <span className="hidden min-[380px]:inline font-whisper opacity-60 mr-1">0{idx + 1}</span>
                  {label}
                </button>
              ))}
            </div>
          </Reveal>
        </div>

        <Reveal>
          <div
            key={craftTab}
            className="relative p-7 sm:p-10 rounded-[2rem] glass-card space-y-8 overflow-hidden animate-[fadein_0.4s_ease]"
          >
            <div aria-hidden="true" className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#2DD4BF]/10 blur-3xl" />
            <div className="relative max-w-2xl space-y-2">
              <div className="font-whisper text-xs text-[#2DD4BF]">{activeLayer.domainTag}</div>
              <h3 className="font-sculptural text-2xl sm:text-3xl font-bold text-white">{activeLayer.title}</h3>
              <p className="text-sm sm:text-base text-[#8492A6] leading-relaxed">{activeLayer.description}</p>
            </div>
            <div className="relative grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
              {activeLayer.groups.map((grp) => (
                <div key={grp.name} className="p-5 rounded-2xl bg-[#02040A]/50 border border-white/8 space-y-3">
                  <div className="font-whisper text-xs text-[#38BDF8]">{grp.name}</div>
                  <div className="flex flex-wrap gap-2">
                    {grp.items.map((item) => (
                      <span
                        key={item}
                        className="px-3 py-1 rounded-full text-xs bg-white/[0.05] border border-white/6 text-[#E2E8F0] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] transition-colors"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Reveal>

        {/* Trajectory as a connected timeline */}
        <div className="relative grid grid-cols-1 md:grid-cols-3 gap-6">
          <div
            aria-hidden="true"
            className="hidden md:block absolute top-[1.15rem] left-6 right-6 h-px bg-gradient-to-r from-[#2DD4BF] via-[#38BDF8] to-[#A78BFA] opacity-50"
          />
          {TRAJECTORY_TIMELINE.map((step, i) => (
            <Reveal key={step.code} delay={i * 120}>
              <div className="relative space-y-4">
                <div className="relative w-9 h-9 rounded-full grid place-items-center bg-[#02040A] border border-[#2DD4BF]/50 shadow-[0_0_20px_rgba(45,212,191,0.35)] font-whisper text-[10px] text-[#2DD4BF]">
                  0{i + 1}
                </div>
                <div className="p-6 rounded-3xl glass-card space-y-2.5 hover:border-[#2DD4BF]/30 transition-colors">
                  <div className="font-whisper text-xs text-[#2DD4BF]">{step.period}</div>
                  <h4 className="font-sculptural text-lg font-bold text-white">{step.title}</h4>
                  <div className="text-xs text-[#38BDF8]">{step.org}</div>
                  <p className="text-sm text-[#8492A6] leading-relaxed pt-1">{step.detail}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 04 — LIVE CONSOLE */}
      <section id="terminal" className="max-w-5xl mx-auto px-5 sm:px-8 py-20 sm:py-28 scroll-mt-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5">
            <SectionHeading
              index="04"
              eyebrow="Terminal"
              title="Talk to the bench."
              sub="A real shell wired to this site's backend. Try “telemetry” for live counters, or “projects” for the build manifest."
              accent="#A78BFA"
            />
          </div>
          <Reveal delay={150} className="lg:col-span-7">
            <LiveTerminal />
          </Reveal>
        </div>
      </section>

      {/* 05 — CONNECT */}
      <section id="contact" className="max-w-6xl mx-auto px-5 sm:px-8 py-20 sm:py-28 scroll-mt-20">
        <Reveal>
          <div className="relative rounded-[2.5rem] overflow-clip border border-white/[0.07] p-5 sm:p-14 bg-[radial-gradient(ellipse_at_top_left,rgba(45,212,191,0.08),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(91,33,182,0.1),transparent_55%)] bg-[#04070D]">
            <div aria-hidden="true" className="grid-floor opacity-50" />
            <div className="relative grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
              <div className="space-y-7">
                <div className="font-whisper text-xs uppercase tracking-[0.3em] text-[#2DD4BF]">05 · Contact</div>
                <h2 className="font-sculptural text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.02]">
                  Building for <span className="text-shimmer">deep water, orbit</span> or silicon?
                </h2>
                <p className="text-base text-[#A5B4C8] max-w-md">
                  Open to robotics R&amp;D roles, marine autonomy teams and hardware engineering collaborations.
                  Messages land straight in my inbox.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={copyEmail}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white text-[#02040A] text-sm font-semibold hover:bg-[#2DD4BF] transition-colors cursor-pointer"
                  >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {copied ? 'Email copied' : ENGINEER_PROFILE.email}
                  </button>
                  <a
                    href={ENGINEER_PROFILE.github}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-5 py-3 rounded-full border border-white/15 text-sm text-white hover:border-[#2DD4BF]/60 transition-colors"
                  >
                    GitHub <ArrowUpRight className="w-4 h-4" />
                  </a>
                  <a
                    href={ENGINEER_PROFILE.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-5 py-3 rounded-full border border-white/15 text-sm text-white hover:border-[#2DD4BF]/60 transition-colors"
                  >
                    LinkedIn <ArrowUpRight className="w-4 h-4" />
                  </a>
                </div>
              </div>

              <div className="p-5 sm:p-8 rounded-3xl bg-[#02040A]/70 backdrop-blur-xl border border-white/10 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)]">
                {formStatus === 'sent' ? (
                  <div className="text-center space-y-4 py-10" role="status">
                    <div className="mx-auto w-14 h-14 rounded-full grid place-items-center bg-[#2DD4BF]/15 border border-[#2DD4BF]/40 shadow-[0_0_40px_rgba(45,212,191,0.4)]">
                      <Check className="w-6 h-6 text-[#2DD4BF]" />
                    </div>
                    <div className="font-sculptural text-xl font-bold text-white">Signal received.</div>
                    <p className="text-sm text-[#8492A6]">Thanks for reaching out — I’ll reply within a couple of days.</p>
                    <button
                      type="button"
                      onClick={() => setFormStatus('idle')}
                      className="px-4 py-2 rounded-full bg-white/8 hover:bg-white/12 text-xs text-white cursor-pointer"
                    >
                      Send another
                    </button>
                  </div>
                ) : (
                  <form onSubmit={submitForm} className="space-y-4" noValidate>
                    <div className="font-whisper text-[11px] tracking-widest text-[#64748B]">TRANSMIT MESSAGE</div>
                    {(
                      [
                        ['name', 'Your name', 'text', 'name'],
                        ['email', 'you@domain.com', 'email', 'email'],
                      ] as const
                    ).map(([key, ph, type, ac]) => (
                      <div key={key}>
                        <label htmlFor={`f-${key}`} className="sr-only">
                          {key}
                        </label>
                        <input
                          id={`f-${key}`}
                          type={type}
                          autoComplete={ac}
                          placeholder={ph}
                          value={form[key]}
                          onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                          aria-invalid={!!fieldErrors[key]}
                          className="field"
                          required
                        />
                        {fieldErrors[key] && <p className="mt-1.5 text-xs text-[#FB7185]">{fieldErrors[key]}</p>}
                      </div>
                    ))}
                    <div>
                      <label htmlFor="f-message" className="sr-only">
                        Message
                      </label>
                      <textarea
                        id="f-message"
                        rows={4}
                        placeholder="Tell me about the hardware or robotics project…"
                        value={form.message}
                        onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                        aria-invalid={!!fieldErrors.message}
                        maxLength={5000}
                        className="field resize-none"
                        required
                      />
                      {fieldErrors.message && <p className="mt-1.5 text-xs text-[#FB7185]">{fieldErrors.message}</p>}
                    </div>
                    {/* Honeypot — hidden from humans */}
                    <input
                      type="text"
                      name="company"
                      tabIndex={-1}
                      autoComplete="off"
                      value={form.company}
                      onChange={(e) => setForm((f) => ({ ...f, company: e.target.value }))}
                      className="absolute -left-[9999px] w-px h-px opacity-0"
                      aria-hidden="true"
                    />
                    {formStatus === 'error' && formError && (
                      <div role="alert" className="flex items-start gap-2 p-3 rounded-xl bg-[#FB7185]/10 border border-[#FB7185]/30 text-xs text-[#FDA4AF]">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-px" />
                        {formError}
                      </div>
                    )}
                    <button
                      type="submit"
                      disabled={formStatus === 'sending'}
                      className="btn-glow w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-full bg-[#2DD4BF] text-[#02040A] text-sm font-bold disabled:opacity-60 cursor-pointer"
                    >
                      {formStatus === 'sending' ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" /> Transmitting…
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4" /> Send Message
                        </>
                      )}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </Reveal>

      </section>

      <ProjectDrawer project={selectedProject} onClose={() => setSelectedProject(null)} />
    </div>
  );
}

function useScrollProgress() {
  const [p, setP] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setP(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);
  return p;
}

function Routes() {
  const path = usePath().replace(/\/+$/, '') || '/';
  const progress = useScrollProgress();
  const postMatch = path.match(/^\/blog\/([^/]+)$/);

  let page: React.ReactNode;
  if (path === '/') page = <HomePage />;
  else if (path === '/blog') page = <BlogIndex />;
  else if (path === '/admin' || path.startsWith('/admin/')) page = <AdminPage path={path} />;
  else if (postMatch) page = <BlogPost key={postMatch[1]} id={decodeURIComponent(postMatch[1])} />;
  else page = <BlogPost id="" />; // renders the not-found state

  return (
    <div className="grain min-h-screen relative overflow-x-clip">
      <ScrollProgress progress={progress} />
      <SiteNav />
      {page}
      <SiteFooter />
    </div>
  );
}

export default function App() {
  return (
    <StatsProvider>
      <Routes />
    </StatsProvider>
  );
}
