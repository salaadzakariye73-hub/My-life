import React, { useMemo, useState } from 'react';
import { Code2, Plus, Trash2, CheckCircle2, Circle, ExternalLink, Sparkles, Edit3 } from 'lucide-react';
import { useLifeOS } from '../context/LifeOSContext';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  ProgressBar,
  Select,
  TextArea,
} from '../components/ui/DesignSystem';
import type { Priority, Skill, SkillLevel, SkillResource, SkillResourceType } from '../shared/types';

export const SkillsModule: React.FC = () => {
  const { data, dict, saveRecord, removeRecord, notify, setActiveModule } = useLifeOS();

  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);
  const [skillModalOpen, setSkillModalOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState<Skill | null>(null);
  const [resModalOpen, setResModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ col: 'skills' | 'skillResources'; id: string } | null>(null);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Technology');
  const [currentLevel, setCurrentLevel] = useState<SkillLevel>('beginner');
  const [targetLevel, setTargetLevel] = useState<SkillLevel>('advanced');
  const [priority, setPriority] = useState<Priority>('medium');
  const [targetDate, setTargetDate] = useState('');

  const [resType, setResType] = useState<SkillResourceType>('course');
  const [resTitle, setResTitle] = useState('');
  const [resModule, setResModule] = useState('');
  const [resUrl, setResUrl] = useState('');
  const [resDuration, setResDuration] = useState('30');
  const [resNotes, setResNotes] = useState('');

  const activeSkill = useMemo(
    () => data.skills.find((s) => s.id === selectedSkillId) || data.skills[0] || null,
    [data.skills, selectedSkillId]
  );

  const activeResources = useMemo(
    () => (activeSkill ? data.skillResources.filter((r) => r.skillId === activeSkill.id) : []),
    [data.skillResources, activeSkill]
  );

  const openSkillModal = (skill?: Skill) => {
    if (skill) {
      setEditingSkill(skill);
      setName(skill.name);
      setCategory(skill.category);
      setCurrentLevel(skill.currentLevel);
      setTargetLevel(skill.targetLevel);
      setPriority(skill.priority);
      setTargetDate(skill.targetDate || '');
    } else {
      setEditingSkill(null);
      setName('');
      setCategory('Technology');
      setCurrentLevel('beginner');
      setTargetLevel('advanced');
      setPriority('medium');
      setTargetDate('');
    }
    setSkillModalOpen(true);
  };

  const handleSaveSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const saved = await saveRecord('skills', {
      ...(editingSkill || {}),
      name: name.trim(),
      category: category.trim() || 'General',
      currentLevel,
      targetLevel,
      priority,
      targetDate: targetDate || undefined,
      progress: editingSkill?.progress ?? 0,
      hoursLogged: editingSkill?.hoursLogged ?? 0,
      projectsCompleted: editingSkill?.projectsCompleted ?? 0,
    });
    setSelectedSkillId(saved.id);
    setSkillModalOpen(false);
    notify(dict.common.savedSuccess, 'success');
  };

  const recomputeSkillStats = async (skill: Skill, list: SkillResource[]) => {
    const owned = list.filter((r) => r.skillId === skill.id);
    const done = owned.filter((r) => r.completed);
    const progress = owned.length > 0 ? Math.round((done.length / owned.length) * 100) : skill.progress;
    const hoursLogged = +(done.reduce((s, r) => s + (r.durationMinutes || 0), 0) / 60).toFixed(1);
    const projectsCompleted = done.filter((r) => r.type === 'project').length;
    await saveRecord('skills', { ...skill, progress, hoursLogged, projectsCompleted });
  };

  const handleSaveResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSkill || !resTitle.trim()) return;
    const created = await saveRecord<Omit<SkillResource, 'id' | 'ownerId' | 'clientUpdatedAtMs'>>('skillResources', {
      skillId: activeSkill.id,
      type: resType,
      title: resTitle.trim(),
      moduleName: resModule.trim() || undefined,
      url: resUrl.trim() || undefined,
      notes: resNotes.trim() || undefined,
      durationMinutes: Number(resDuration) || 30,
      completed: false,
    });
    await recomputeSkillStats(activeSkill, [created as SkillResource, ...data.skillResources]);
    setResTitle('');
    setResUrl('');
    setResNotes('');
    setResModalOpen(false);
    notify(dict.common.savedSuccess, 'success');
  };

  const toggleResource = async (res: SkillResource) => {
    if (!activeSkill) return;
    const updated = { ...res, completed: !res.completed };
    await saveRecord('skillResources', updated);
    const nextList = data.skillResources.map((r) => (r.id === res.id ? updated : r));
    await recomputeSkillStats(activeSkill, nextList);
  };

  const askSkillsAI = () => {
    sessionStorage.setItem(
      'lifeos_ai_prefill',
      JSON.stringify({
        mode: 'skills',
        prompt: activeSkill
          ? `Analyze my progress in "${activeSkill.name}" (${activeSkill.currentLevel} -> ${activeSkill.targetLevel}), recommend my next practical exercise or project, and identify any missing foundational gaps based on my logged resources.`
          : 'Analyze all my tracked skills and propose a balanced weekly learning plan.',
      })
    );
    setActiveModule('ai');
  };

  const isSafeHttpUrl = (url?: string) => Boolean(url && /^https?:\/\//i.test(url));

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">{dict.skills.title}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">{dict.skills.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="ai" onClick={askSkillsAI}>
            <Sparkles className="w-3.5 h-3.5" />
            {dict.skills.askSkillsAI}
          </Button>
          <Button size="sm" onClick={() => openSkillModal()}>
            <Plus className="w-3.5 h-3.5" />
            {dict.skills.addSkill}
          </Button>
        </div>
      </div>

      {data.skills.length === 0 ? (
        <EmptyState
          icon={<Code2 className="w-6 h-6" />}
          title={dict.common.noData}
          description="Add any technical, creative, language, or professional skill you want to master."
          actionLabel={dict.skills.addSkill}
          onAction={() => openSkillModal()}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Skills List */}
          <div className="lg:col-span-5 space-y-3">
            {data.skills.map((skill) => {
              const selected = activeSkill?.id === skill.id;
              return (
                <Card
                  key={skill.id}
                  padding="sm"
                  className={`transition-colors cursor-pointer ${
                    selected ? 'ring-2 ring-blue-600/50 dark:ring-blue-500/50' : ''
                  }`}
                >
                  <div onClick={() => setSelectedSkillId(skill.id)} className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {skill.category} · {skill.currentLevel} → {skill.targetLevel}
                        </p>
                        <h3 className="font-display text-base font-semibold truncate">{skill.name}</h3>
                      </div>
                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => openSkillModal(skill)}
                          className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ col: 'skills', id: skill.id })}
                          className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <ProgressBar value={skill.progress} tone="emerald" />
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono">
                      <span>{skill.progress}%</span>
                      <span>
                        {skill.hoursLogged || 0}h · {skill.projectsCompleted || 0} projects
                      </span>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Active Skill Resources & Practice Workspace */}
          {activeSkill && (
            <Card className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h3 className="font-display text-lg font-semibold">{activeSkill.name}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {activeResources.filter((r) => r.completed).length}/{activeResources.length} completed
                    {activeSkill.targetDate ? ` · Target ${activeSkill.targetDate}` : ''}
                  </p>
                </div>
                <Button size="sm" onClick={() => setResModalOpen(true)}>
                  <Plus className="w-3.5 h-3.5" />
                  {dict.skills.addResource}
                </Button>
              </div>

              {activeResources.length === 0 ? (
                <EmptyState
                  icon={<Code2 className="w-6 h-6" />}
                  title={dict.common.noData}
                  description="Add YouTube links, courses, modules, exercises, or hands-on projects."
                  actionLabel={dict.skills.addResource}
                  onAction={() => setResModalOpen(true)}
                />
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {activeResources.map((res) => (
                    <div key={res.id} className="py-3 flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => void toggleResource(res)}
                        className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer"
                      >
                        {res.completed ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <p className={`text-sm font-medium ${res.completed ? 'line-through text-slate-400' : ''}`}>
                            {res.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {res.type}
                            {res.moduleName ? ` · ${res.moduleName}` : ''} · {res.durationMinutes || 30}m
                          </p>
                          {res.notes && (
                            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 whitespace-pre-wrap">
                              {res.notes}
                            </p>
                          )}
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        {isSafeHttpUrl(res.url) && (
                          <a
                            href={res.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 text-blue-600 dark:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ col: 'skillResources', id: res.id })}
                          className="p-2 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}
        </div>
      )}

      {/* Skill Modal */}
      <Modal
        open={skillModalOpen}
        onClose={() => setSkillModalOpen(false)}
        title={editingSkill ? dict.common.edit : dict.skills.addSkill}
      >
        <form onSubmit={handleSaveSkill} className="space-y-4">
          <Input label={dict.common.title} value={name} onChange={(e) => setName(e.target.value)} required />
          <div className="grid grid-cols-2 gap-3">
            <Input label={dict.common.category} value={category} onChange={(e) => setCategory(e.target.value)} />
            <Select label={dict.common.priority} value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
              <option value="low">{dict.common.low}</option>
              <option value="medium">{dict.common.medium}</option>
              <option value="high">{dict.common.high}</option>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Select label={dict.skills.currentLevel} value={currentLevel} onChange={(e) => setCurrentLevel(e.target.value as SkillLevel)}>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
              <option value="expert">Expert</option>
            </Select>
            <Select label={dict.skills.targetLevel} value={targetLevel} onChange={(e) => setTargetLevel(e.target.value as SkillLevel)}>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
              <option value="expert">Expert</option>
            </Select>
          </div>
          <Input label={dict.skills.targetDate} type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setSkillModalOpen(false)}>
              {dict.common.cancel}
            </Button>
            <Button type="submit">{dict.common.save}</Button>
          </div>
        </form>
      </Modal>

      {/* Resource Modal */}
      <Modal open={resModalOpen} onClose={() => setResModalOpen(false)} title={dict.skills.addResource}>
        <form onSubmit={handleSaveResource} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Select label={dict.skills.resourceType} value={resType} onChange={(e) => setResType(e.target.value as SkillResourceType)}>
              <option value="course">Course</option>
              <option value="youtube">YouTube</option>
              <option value="website">Website</option>
              <option value="pdf">PDF</option>
              <option value="exercise">Practical Exercise</option>
              <option value="project">Project</option>
              <option value="note">Learning Note</option>
            </Select>
            <Input label={dict.education.durationMin} type="number" min="5" value={resDuration} onChange={(e) => setResDuration(e.target.value)} />
          </div>
          <Input label={dict.common.title} value={resTitle} onChange={(e) => setResTitle(e.target.value)} required />
          <Input label={dict.skills.moduleName} value={resModule} onChange={(e) => setResModule(e.target.value)} />
          <Input label={dict.skills.url} type="url" placeholder="https://..." value={resUrl} onChange={(e) => setResUrl(e.target.value)} />
          <TextArea label={dict.common.notes} value={resNotes} onChange={(e) => setResNotes(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setResModalOpen(false)}>
              {dict.common.cancel}
            </Button>
            <Button type="submit">{dict.common.save}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={dict.common.confirmDeleteTitle}
        description={dict.common.confirmDeleteDesc}
        confirmLabel={dict.common.delete}
        cancelLabel={dict.common.cancel}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            void removeRecord(deleteTarget.col, deleteTarget.id);
            setDeleteTarget(null);
            notify(dict.common.deletedSuccess, 'info');
          }
        }}
      />
    </div>
  );
};
