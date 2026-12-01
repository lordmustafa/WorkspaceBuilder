import React, { useEffect, useMemo, useState } from 'react';
import JSZip from 'jszip';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Download,
  FolderTree,
  Globe,
  Layers,
  Plus,
  Rocket,
  Search,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import {
  ARCHITECTURES,
  AUTH_OPTIONS,
  CICD_OPTIONS,
  CONTAINERS,
  DATABASES,
  DESIGN_PATTERNS,
  generateWorkspace,
  getFrameworksForLanguages,
  LANGUAGES,
  MESSAGING,
  normalizeBlueprint,
  OBSERVABILITY_OPTIONS,
  PRESETS,
  recommendStack,
  TESTING_OPTIONS,
  type ArchitectureId,
  type DatabaseId,
  type DesignPatternId,
  type FrameworkId,
  type GeneratedWorkspace,
  type LanguageId,
  type MessagingId,
  type PatternCategory,
  type ProjectScale,
  type ProjectType,
  type WorkspaceBlueprint,
} from '@workspace-builder/core';
import { CodeExplorer } from './components/CodeExplorer';
import { ExportHub } from './components/ExportHub';
import { PresetsModal } from './components/PresetsModal';
import { UI_TEXT, type Locale } from './i18n';

type ActiveTab = 'builder' | 'explorer' | 'export';

export function App() {
  const [locale, setLocale] = useState<Locale>('ar');
  const [activeTab, setActiveTab] = useState<ActiveTab>('builder');
  const [step, setStep] = useState<number>(0);
  const [presetsOpen, setPresetsOpen] = useState<boolean>(false);

  const [blueprint, setBlueprint] = useState<WorkspaceBlueprint>(() =>
    normalizeBlueprint({ ...PRESETS[0].blueprint, projectName: 'acme-platform' })
  );
  const [workspace, setWorkspace] = useState<GeneratedWorkspace | null>(null);
  const [selectedFilePath, setSelectedFilePath] = useState<string>('ARCHITECTURE.md');
  const [domainDraft, setDomainDraft] = useState<string>('');
  const [expandedArch, setExpandedArch] = useState<string | null>(null);
  const [patternFilter, setPatternFilter] = useState<PatternCategory | 'all'>('all');
  const [patternQuery, setPatternQuery] = useState<string>('');
  const [recommendToast, setRecommendToast] = useState<boolean>(false);
  const [downloading, setDownloading] = useState<boolean>(false);

  const t = UI_TEXT[locale];
  const isAr = locale === 'ar';

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = isAr ? 'rtl' : 'ltr';
    document.title = isAr
      ? 'WorkspaceBuilder — منشئ مساحات العمل والمعماريات البرمجية'
      : 'WorkspaceBuilder — Modern Architecture & Workspace Scaffolding Studio';
  }, [locale, isAr]);

  useEffect(() => {
    let mounted = true;
    generateWorkspace(blueprint, { offline: true }).then((ws) => {
      if (!mounted) return;
      setWorkspace(ws);
      if (!ws.files.some((f) => f.path === selectedFilePath)) {
        setSelectedFilePath(ws.files[0]?.path ?? '');
      }
    });
    return () => {
      mounted = false;
    };
  }, [blueprint]);

  const availableFrameworks = useMemo(
    () => getFrameworksForLanguages(blueprint.languages),
    [blueprint.languages]
  );

  const visiblePatterns = useMemo(() => {
    return DESIGN_PATTERNS.filter((dp) => {
      if (patternFilter !== 'all' && dp.category !== patternFilter) return false;
      if (patternQuery.trim()) {
        const q = patternQuery.toLowerCase();
        return (
          dp.name.toLowerCase().includes(q) ||
          dp.nameAr.includes(q) ||
          dp.summary.toLowerCase().includes(q) ||
          dp.summaryAr.includes(q)
        );
      }
      return true;
    });
  }, [patternFilter, patternQuery]);

  function toggleItem<T extends string>(list: T[], item: T, allowEmpty = true): T[] {
    if (list.includes(item)) {
      if (!allowEmpty && list.length <= 1) return list;
      return list.filter((x) => x !== item);
    }
    return [...list, item];
  }

  function applyPreset(presetId: string) {
    const preset = PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setBlueprint(
      normalizeBlueprint({
        ...preset.blueprint,
        projectName: blueprint.projectName,
        description: blueprint.description,
      })
    );
  }

  function triggerSmartRecommend() {
    const rec = recommendStack({ projectType: blueprint.projectType, scale: blueprint.scale });
    setBlueprint((prev) => ({
      ...prev,
      architecture: rec.architecture,
      designPatterns: rec.designPatterns,
    }));
    setRecommendToast(true);
    setTimeout(() => setRecommendToast(false), 2000);
  }

  function addDomainChip() {
    const clean = domainDraft
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '');
    if (!clean) return;
    if (!blueprint.extras.sampleDomains.includes(clean)) {
      setBlueprint({
        ...blueprint,
        extras: {
          ...blueprint.extras,
          sampleDomains: [...blueprint.extras.sampleDomains, clean],
        },
      });
    }
    setDomainDraft('');
  }

  function removeDomainChip(target: string) {
    if (blueprint.extras.sampleDomains.length <= 1) return;
    setBlueprint({
      ...blueprint,
      extras: {
        ...blueprint.extras,
        sampleDomains: blueprint.extras.sampleDomains.filter((d) => d !== target),
      },
    });
  }

  async function downloadZip() {
    if (!workspace) return;
    setDownloading(true);
    try {
      const zip = new JSZip();
      const folder = zip.folder(workspace.blueprint.projectName)!;
      for (const file of workspace.files) {
        folder.file(file.path, file.content);
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${workspace.blueprint.projectName}.zip`;
      link.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  }

  function exportBlueprintJson() {
    const blob = new Blob([JSON.stringify(blueprint, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${blueprint.projectName}.blueprint.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function importBlueprintJson(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    file.text().then((raw) => {
      try {
        const parsed = JSON.parse(raw) as Partial<WorkspaceBlueprint>;
        setBlueprint(normalizeBlueprint(parsed));
      } catch {
        alert('Invalid blueprint JSON');
      }
    });
  }

  const stepsMeta = [
    { title: t.step1, sub: `${blueprint.projectName} • ${blueprint.scale}` },
    { title: t.step2, sub: `${blueprint.languages.join(', ')} • ${blueprint.frameworks.join(', ')}` },
    { title: t.step3, sub: blueprint.architecture },
    { title: t.step4, sub: `${blueprint.designPatterns.length} ${t.selectedCount}` },
    {
      title: t.step5,
      sub: `${blueprint.infrastructure.databases.join(', ') || 'no-db'} • ${blueprint.infrastructure.auth}`,
    },
  ];

  const warningCount = workspace?.advice.filter((a) => a.severity !== 'tip').length ?? 0;

  return (
    <div className="app-shell">
      {/* Clean Sticky Top Navigation */}
      <header className="topbar">
        <div className="brand-group">
          <div className="brand-icon">
            <Layers size={20} />
          </div>
          <div>
            <div className="brand-title">
              <span>WorkspaceBuilder</span>
              <span className="badge badge-brand">v1.0</span>
            </div>
            <div className="brand-sub">{t.subtitle}</div>
          </div>
        </div>

        <nav className="nav-tabs" aria-label="Main views">
          <button
            className={`nav-tab ${activeTab === 'builder' ? 'active' : ''}`}
            onClick={() => setActiveTab('builder')}
          >
            <Wand2 size={15} /> {t.tabBuilder}
          </button>
          <button
            className={`nav-tab ${activeTab === 'explorer' ? 'active' : ''}`}
            onClick={() => setActiveTab('explorer')}
          >
            <Code2 size={15} /> {t.tabExplorer}
            {workspace && <span className="badge badge-emerald">{workspace.stats.totalFiles}</span>}
          </button>
          <button
            className={`nav-tab ${activeTab === 'export' ? 'active' : ''}`}
            onClick={() => setActiveTab('export')}
          >
            <Rocket size={15} /> {t.tabExport}
            {warningCount > 0 && <span className="badge badge-amber">{warningCount}</span>}
          </button>
        </nav>

        <div className="topbar-actions">
          <button className="btn btn-soft" onClick={() => setPresetsOpen(true)}>
            <Sparkles size={14} /> {t.presetsBtn} (8)
          </button>
          <button className="btn" onClick={() => setLocale(isAr ? 'en' : 'ar')}>
            <Globe size={14} /> {isAr ? 'English' : 'العربية'}
          </button>
          <button className="btn btn-primary" onClick={downloadZip} disabled={downloading}>
            <Download size={15} /> {downloading ? t.downloading : t.downloadZip}
          </button>
        </div>
      </header>

      {/* VIEW 1: Guided Builder Wizard */}
      {activeTab === 'builder' && (
        <div className="wizard-layout">
          {/* Left Stepper Rail */}
          <aside className="stepper-rail">
            <div className="stepper-list">
              {stepsMeta.map((s, idx) => {
                const isDone = idx < step;
                const isCurrent = idx === step;
                return (
                  <button
                    key={idx}
                    className={`step-btn ${isCurrent ? 'active' : ''} ${isDone ? 'done' : ''}`}
                    onClick={() => setStep(idx)}
                  >
                    <span className="step-num">{isDone ? <Check size={13} /> : idx + 1}</span>
                    <span className="step-meta">
                      <div className="step-title">{s.title}</div>
                      <div className="step-sub" dir="ltr">
                        {s.sub}
                      </div>
                    </span>
                  </button>
                );
              })}
            </div>

            {workspace && (
              <div className="rail-summary">
                <div className="stat-row">
                  <span>{isAr ? 'إجمالي الملفات المولّدة' : 'Generated Files'}</span>
                  <strong style={{ color: '#fff' }}>{workspace.stats.totalFiles}</strong>
                </div>
                <div className="stat-row">
                  <span>{isAr ? 'إجمالي المجلدات' : 'Directories'}</span>
                  <strong style={{ color: '#fff' }}>{workspace.stats.totalDirectories}</strong>
                </div>
                <div className="stat-row">
                  <span>{isAr ? 'التوافق المعماري' : 'Compatibility'}</span>
                  {warningCount === 0 ? (
                    <span className="badge badge-emerald">{isAr ? 'متوازن ✔' : 'Balanced ✔'}</span>
                  ) : (
                    <span className="badge badge-amber">
                      {warningCount} {isAr ? 'تنبيه' : 'Warning'}
                    </span>
                  )}
                </div>

                <button
                  className="btn btn-soft"
                  style={{ width: '100%', marginTop: 4 }}
                  onClick={() => setActiveTab('explorer')}
                >
                  <FolderTree size={15} /> {t.previewCodeBtn}
                </button>
              </div>
            )}
          </aside>

          {/* Main Step Canvas */}
          <section className="canvas-card">
            {/* STEP 1: Project Identity */}
            {step === 0 && (
              <div>
                <div className="preset-banner">
                  <div style={{ maxWidth: 620 }}>
                    <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 3 }}>{t.presetBannerTitle}</div>
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{t.presetBannerDesc}</div>
                  </div>
                  <button className="btn btn-primary" onClick={() => setPresetsOpen(true)}>
                    <Sparkles size={15} /> {t.browsePresets}
                  </button>
                </div>

                <div className="section-header">
                  <div>
                    <h2 className="section-title">{t.step1}</h2>
                    <p className="section-desc">
                      {isAr
                        ? 'حدّد اسم المشروع ونوعه وحجمه والوحدات الأساسية التي تريد توليد مجلداتها وكودها الابتدائي.'
                        : 'Define your project name, type, scale, and core business modules to scaffold.'}
                    </p>
                  </div>
                </div>

                <div style={{ display: 'grid', gap: 18 }}>
                  <div className="field-grid-2">
                    <div>
                      <label className="field-label">{t.projectName}</label>
                      <input
                        dir="ltr"
                        className="text-input"
                        value={blueprint.projectName}
                        onChange={(e) => setBlueprint({ ...blueprint, projectName: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="field-label">{t.projectDesc}</label>
                      <input
                        className="text-input"
                        value={blueprint.description}
                        onChange={(e) => setBlueprint({ ...blueprint, description: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="field-grid-2">
                    <div>
                      <label className="field-label">{t.projectType}</label>
                      <select
                        className="select-input"
                        value={blueprint.projectType}
                        onChange={(e) =>
                          setBlueprint({ ...blueprint, projectType: e.target.value as ProjectType })
                        }
                      >
                        <option value="backend">Backend API / Service</option>
                        <option value="frontend">Frontend Web Application</option>
                        <option value="fullstack">Full-Stack Web Application</option>
                        <option value="mobile">Cross-Platform Mobile (Flutter)</option>
                        <option value="polyglot-monorepo">Polyglot Monorepo (Multi-Language)</option>
                        <option value="cli">CLI Tool</option>
                        <option value="library">Reusable SDK / Library</option>
                      </select>
                    </div>

                    <div>
                      <label className="field-label">{t.projectScale}</label>
                      <select
                        className="select-input"
                        value={blueprint.scale}
                        onChange={(e) =>
                          setBlueprint({ ...blueprint, scale: e.target.value as ProjectScale })
                        }
                      >
                        <option value="mvp">MVP / Rapid Prototype</option>
                        <option value="startup">Startup / Production Growth ★</option>
                        <option value="enterprise">Enterprise / High-Scale</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="field-label">{t.domainsLabel}</label>
                    <div className="chips-box" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                        {blueprint.extras.sampleDomains.map((dom) => (
                          <span key={dom} className="domain-chip" dir="ltr">
                            {dom}
                            <button
                              type="button"
                              className="chip-remove"
                              onClick={() => removeDomainChip(dom)}
                              aria-label={`Remove ${dom}`}
                            >
                              <X size={13} />
                            </button>
                          </span>
                        ))}
                      </div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <input
                          dir="ltr"
                          className="text-input"
                          style={{ flex: 1, paddingBlock: 8 }}
                          placeholder={t.domainsHint}
                          value={domainDraft}
                          onChange={(e) => setDomainDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              addDomainChip();
                            }
                          }}
                        />
                        <button type="button" className="btn" onClick={addDomainChip}>
                          <Plus size={14} /> {t.addDomain}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: Languages & Frameworks */}
            {step === 1 && (
              <div style={{ display: 'grid', gap: 24 }}>
                <div>
                  <div className="section-header" style={{ marginBlockEnd: 12 }}>
                    <div>
                      <h2 className="section-title">{t.step2}</h2>
                      <p className="section-desc">{t.selectLanguages}</p>
                    </div>
                  </div>

                  <div className="cards-grid-3">
                    {LANGUAGES.map((l) => {
                      const selected = blueprint.languages.includes(l.id);
                      return (
                        <button
                          key={l.id}
                          className={`choice-card ${selected ? 'selected' : ''}`}
                          onClick={() => {
                            const nextLangs = toggleItem<LanguageId>(blueprint.languages, l.id, false);
                            const validFws = getFrameworksForLanguages(nextLangs).map((f) => f.id);
                            const keptFws = blueprint.frameworks.filter((f) => validFws.includes(f));
                            setBlueprint({
                              ...blueprint,
                              languages: nextLangs,
                              frameworks: keptFws.length > 0 ? keptFws : validFws.slice(0, 1),
                            });
                          }}
                        >
                          <div className="choice-top">
                            <span className="choice-name">{isAr ? l.nameAr : l.name}</span>
                            <span className="check-dot">
                              <Check size={13} />
                            </span>
                          </div>
                          <span className="badge" dir="ltr" style={{ alignSelf: 'flex-start' }}>
                            {l.ecosystem}
                          </span>
                          <div className="choice-desc">{isAr ? l.descriptionAr : l.description}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="field-label" style={{ fontSize: 14, marginBlockEnd: 10 }}>
                    {t.selectFrameworks}
                  </label>
                  <div className="cards-grid-2">
                    {availableFrameworks.map((fw) => {
                      const selected = blueprint.frameworks.includes(fw.id);
                      return (
                        <button
                          key={fw.id}
                          className={`choice-card ${selected ? 'selected' : ''}`}
                          onClick={() =>
                            setBlueprint({
                              ...blueprint,
                              frameworks: toggleItem<FrameworkId>(blueprint.frameworks, fw.id, false),
                            })
                          }
                        >
                          <div className="choice-top">
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <span className="choice-name" dir="ltr">
                                {fw.name}
                              </span>
                              <span className="badge badge-brand">{fw.language}</span>
                            </div>
                            <span className="check-dot">
                              <Check size={13} />
                            </span>
                          </div>
                          <div className="choice-desc">{isAr ? fw.descriptionAr : fw.description}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: Architecture */}
            {step === 2 && (
              <div>
                <div className="section-header">
                  <div>
                    <h2 className="section-title">{t.step3}</h2>
                    <p className="section-desc">{t.archHeading}</p>
                  </div>
                  <button className="btn btn-soft" onClick={triggerSmartRecommend}>
                    <Sparkles size={15} />
                    {recommendToast ? t.smartRecommendApplied : t.smartRecommend}
                  </button>
                </div>

                <div style={{ display: 'grid', gap: 10 }}>
                  {ARCHITECTURES.map((arch) => {
                    const selected = blueprint.architecture === arch.id;
                    const expanded = expandedArch === arch.id;
                    return (
                      <div
                        key={arch.id}
                        className={`choice-card ${selected ? 'selected' : ''}`}
                        onClick={() => setBlueprint({ ...blueprint, architecture: arch.id as ArchitectureId })}
                      >
                        <div className="choice-top">
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <span className="badge badge-brand">#{arch.popularityRank}</span>
                            <span className="choice-name">{isAr ? arch.nameAr : arch.name}</span>
                            <span className="badge" dir="ltr">
                              {arch.scope}
                            </span>
                          </div>
                          <span className="check-dot">
                            <Check size={13} />
                          </span>
                        </div>

                        <div className="choice-desc">{isAr ? arch.summaryAr : arch.summary}</div>

                        <div>
                          <button
                            type="button"
                            className="btn"
                            style={{ padding: '4px 10px', fontSize: 11.5, marginTop: 4 }}
                            onClick={(e) => {
                              e.stopPropagation();
                              setExpandedArch(expanded ? null : arch.id);
                            }}
                          >
                            {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                            {expanded ? t.hideDetails : t.showDetails}
                          </button>
                        </div>

                        {expanded && (
                          <div
                            dir="ltr"
                            style={{
                              marginTop: 8,
                              paddingTop: 10,
                              borderTop: '1px solid var(--border-subtle)',
                              display: 'grid',
                              gap: 8,
                              fontSize: 12.5,
                              textAlign: 'left',
                            }}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div>
                              <strong style={{ color: '#6ee7b7' }}>+ {t.pros}:</strong>
                              <ul style={{ margin: '4px 0 0', paddingLeft: 18, color: 'var(--text-secondary)' }}>
                                {arch.pros.map((p, i) => (
                                  <li key={i}>{p}</li>
                                ))}
                              </ul>
                            </div>
                            <div>
                              <strong style={{ color: '#fcd34d' }}>Δ {t.tradeoffs}:</strong>
                              <ul style={{ margin: '4px 0 0', paddingLeft: 18, color: 'var(--text-secondary)' }}>
                                {arch.tradeoffs.map((tr, i) => (
                                  <li key={i}>{tr}</li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 4: Design Patterns */}
            {step === 3 && (
              <div>
                <div className="section-header">
                  <div>
                    <h2 className="section-title">
                      {t.step4}{' '}
                      <span className="badge badge-emerald" style={{ fontSize: 12 }}>
                        {blueprint.designPatterns.length} {t.selectedCount}
                      </span>
                    </h2>
                    <p className="section-desc">
                      {isAr
                        ? 'كل نمط تختاره يولّد كوداً حقيقياً جاهزاً للاستخدام داخل مشروعك بدلاً من مجلدات فارغة.'
                        : 'Every selected pattern scaffolds clean, idiomatic starter code inside your workspace.'}
                    </p>
                  </div>
                  <button className="btn btn-soft" onClick={triggerSmartRecommend}>
                    <Sparkles size={15} /> {t.smartRecommend}
                  </button>
                </div>

                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBlockEnd: 16, alignItems: 'center' }}>
                  <div style={{ position: 'relative', flex: '1 1 240px' }}>
                    <Search
                      size={15}
                      style={{
                        position: 'absolute',
                        insetInlineStart: 12,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: 'var(--text-muted)',
                      }}
                    />
                    <input
                      className="text-input"
                      style={{ paddingInlineStart: 36 }}
                      placeholder={t.searchPatterns}
                      value={patternQuery}
                      onChange={(e) => setPatternQuery(e.target.value)}
                    />
                  </div>

                  <div className="pill-bar">
                    {(
                      [
                        ['all', t.catAll],
                        ['backend-domain', t.catBackend],
                        ['distributed-resilience', t.catDistributed],
                        ['frontend-mobile', t.catFrontend],
                        ['ai-tooling', t.catAi],
                      ] as const
                    ).map(([cat, label]) => (
                      <button
                        key={cat}
                        className={`filter-pill ${patternFilter === cat ? 'active' : ''}`}
                        onClick={() => setPatternFilter(cat)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="cards-grid-2">
                  {visiblePatterns.map((dp) => {
                    const selected = blueprint.designPatterns.includes(dp.id);
                    return (
                      <button
                        key={dp.id}
                        className={`choice-card ${selected ? 'selected' : ''}`}
                        onClick={() =>
                          setBlueprint({
                            ...blueprint,
                            designPatterns: toggleItem<DesignPatternId>(blueprint.designPatterns, dp.id),
                          })
                        }
                      >
                        <div className="choice-top">
                          <span className="choice-name">{isAr ? dp.nameAr : dp.name}</span>
                          <span className="check-dot">
                            <Check size={13} />
                          </span>
                        </div>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <span className={`badge ${dp.popularity === 'essential' ? 'badge-emerald' : 'badge-brand'}`}>
                            {dp.popularity}
                          </span>
                          <span className="badge">{dp.complexity} complexity</span>
                        </div>
                        <div className="choice-desc">{isAr ? dp.summaryAr : dp.summary}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 5: Infrastructure & Extras */}
            {step === 4 && (
              <div style={{ display: 'grid', gap: 22 }}>
                <div className="section-header" style={{ marginBlockEnd: 0 }}>
                  <div>
                    <h2 className="section-title">{t.step5}</h2>
                    <p className="section-desc">
                      {isAr
                        ? 'اضبط قواعد البيانات، الطوابير، Docker/K8s، خطوط CI/CD، وملفات التوثيق وقواعد الذكاء الاصطناعي.'
                        : 'Configure databases, brokers, containers, CI/CD, observability, and AI coding guardrails.'}
                    </p>
                  </div>
                </div>

                <div>
                  <label className="field-label">{t.infraDb}</label>
                  <div className="cards-grid-3">
                    {DATABASES.map((d) => {
                      const selected = blueprint.infrastructure.databases.includes(d.id);
                      return (
                        <button
                          key={d.id}
                          className={`choice-card ${selected ? 'selected' : ''}`}
                          onClick={() =>
                            setBlueprint({
                              ...blueprint,
                              infrastructure: {
                                ...blueprint.infrastructure,
                                databases: toggleItem<DatabaseId>(blueprint.infrastructure.databases, d.id),
                              },
                            })
                          }
                        >
                          <div className="choice-top">
                            <span className="choice-name">{d.name}</span>
                            <span className="check-dot">
                              <Check size={13} />
                            </span>
                          </div>
                          <div className="choice-desc">{d.description}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="field-label">{t.infraMsg}</label>
                  <div className="cards-grid-2">
                    {MESSAGING.map((m) => {
                      const selected = blueprint.infrastructure.messaging.includes(m.id);
                      return (
                        <button
                          key={m.id}
                          className={`choice-card ${selected ? 'selected' : ''}`}
                          onClick={() =>
                            setBlueprint({
                              ...blueprint,
                              infrastructure: {
                                ...blueprint.infrastructure,
                                messaging: toggleItem<MessagingId>(blueprint.infrastructure.messaging, m.id),
                              },
                            })
                          }
                        >
                          <div className="choice-top">
                            <span className="choice-name">{m.name}</span>
                            <span className="check-dot">
                              <Check size={13} />
                            </span>
                          </div>
                          <div className="choice-desc">{m.description}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="field-grid-2">
                  <div>
                    <label className="field-label">{t.infraContainers}</label>
                    <div className="pill-bar">
                      {CONTAINERS.map((c) => (
                        <button
                          key={c.id}
                          className={`filter-pill ${blueprint.infrastructure.containers.includes(c.id) ? 'active' : ''}`}
                          onClick={() =>
                            setBlueprint({
                              ...blueprint,
                              infrastructure: {
                                ...blueprint.infrastructure,
                                containers: toggleItem(blueprint.infrastructure.containers, c.id),
                              },
                            })
                          }
                        >
                          {c.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="field-label">{t.infraCicd}</label>
                    <div className="pill-bar">
                      {CICD_OPTIONS.map((c) => (
                        <button
                          key={c.id}
                          className={`filter-pill ${blueprint.infrastructure.cicd.includes(c.id) ? 'active' : ''}`}
                          onClick={() =>
                            setBlueprint({
                              ...blueprint,
                              infrastructure: {
                                ...blueprint.infrastructure,
                                cicd: toggleItem(blueprint.infrastructure.cicd, c.id),
                              },
                            })
                          }
                        >
                          {c.name}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="field-grid-2">
                  <div>
                    <label className="field-label">{t.infraObs}</label>
                    <div className="pill-bar">
                      {OBSERVABILITY_OPTIONS.map((o) => (
                        <button
                          key={o.id}
                          className={`filter-pill ${blueprint.infrastructure.observability.includes(o.id) ? 'active' : ''}`}
                          onClick={() =>
                            setBlueprint({
                              ...blueprint,
                              infrastructure: {
                                ...blueprint.infrastructure,
                                observability: toggleItem(blueprint.infrastructure.observability, o.id),
                              },
                            })
                          }
                        >
                          {o.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="field-label">{t.infraAuth}</label>
                    <select
                      className="select-input"
                      value={blueprint.infrastructure.auth}
                      onChange={(e) =>
                        setBlueprint({
                          ...blueprint,
                          infrastructure: {
                            ...blueprint.infrastructure,
                            auth: e.target.value as WorkspaceBlueprint['infrastructure']['auth'],
                          },
                        })
                      }
                    >
                      {AUTH_OPTIONS.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name} — {a.description}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="field-label">{t.infraTesting}</label>
                  <div className="pill-bar">
                    {TESTING_OPTIONS.map((ts) => (
                      <button
                        key={ts.id}
                        className={`filter-pill ${blueprint.infrastructure.testing.includes(ts.id) ? 'active' : ''}`}
                        onClick={() =>
                          setBlueprint({
                            ...blueprint,
                            infrastructure: {
                              ...blueprint.infrastructure,
                              testing: toggleItem(blueprint.infrastructure.testing, ts.id),
                            },
                          })
                        }
                      >
                        {ts.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="field-label">{t.extrasHeading}</label>
                  <div className="cards-grid-2">
                    {(
                      [
                        ['generateArchitectureDocs', t.extraArchDoc],
                        ['generateAdrs', t.extraAdr],
                        ['generateAiContext', t.extraAiRules],
                        ['includeSampleTests', t.extraTests],
                        ['resolveLatestVersions', t.extraLiveVersions],
                      ] as const
                    ).map(([key, label]) => {
                      const active = blueprint.extras[key];
                      return (
                        <button
                          key={key}
                          className={`choice-card ${active ? 'selected' : ''}`}
                          onClick={() =>
                            setBlueprint({
                              ...blueprint,
                              extras: { ...blueprint.extras, [key]: !blueprint.extras[key] },
                            })
                          }
                        >
                          <div className="choice-top">
                            <span className="choice-name" style={{ fontSize: 13 }}>
                              {label}
                            </span>
                            <span className="check-dot">
                              <Check size={13} />
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Footer Step Navigation */}
            <div className="canvas-footer">
              <button
                className="btn"
                disabled={step === 0}
                onClick={() => setStep((s) => Math.max(0, s - 1))}
              >
                {isAr ? <ArrowRight size={15} /> : <ArrowLeft size={15} />}
                {t.prev}
              </button>

              {step < 4 ? (
                <button
                  className="btn btn-primary"
                  onClick={() => setStep((s) => Math.min(4, s + 1))}
                >
                  {t.next}
                  {isAr ? <ArrowLeft size={15} /> : <ArrowRight size={15} />}
                </button>
              ) : (
                <div style={{ display: 'flex', gap: 10 }}>
                  <button className="btn btn-soft" onClick={() => setActiveTab('explorer')}>
                    <Code2 size={15} /> {t.tabExplorer}
                  </button>
                  <button className="btn btn-primary" onClick={() => setActiveTab('export')}>
                    <Rocket size={15} /> {t.tabExport}
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* VIEW 2: Full IDE Code & Folder Tree Explorer */}
      {activeTab === 'explorer' && (
        <CodeExplorer
          workspace={workspace}
          locale={locale}
          selectedPath={selectedFilePath}
          onSelectPath={setSelectedFilePath}
        />
      )}

      {/* VIEW 3: Export, CLI & AI Plugin Hub */}
      {activeTab === 'export' && (
        <ExportHub
          blueprint={blueprint}
          workspace={workspace}
          locale={locale}
          onDownloadZip={downloadZip}
          onExportJson={exportBlueprintJson}
          onImportJson={importBlueprintJson}
        />
      )}

      {/* Presets Gallery Modal */}
      <PresetsModal
        open={presetsOpen}
        locale={locale}
        onClose={() => setPresetsOpen(false)}
        onSelect={applyPreset}
      />
    </div>
  );
}
