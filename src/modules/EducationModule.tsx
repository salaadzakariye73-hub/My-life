import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Plus,
  Trash2,
  CheckCircle2,
  Circle,
  FileText,
  Calendar,
  Sparkles,
  Edit3,
} from 'lucide-react';
import { useLifeOS } from '../context/LifeOSContext';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  ProgressBar,
  SegmentedTabs,
  Select,
  TextArea,
} from '../components/ui/DesignSystem';
import { DocumentReaderModal } from '../components/DocumentReaderModal';
import { uploadFileOfflineFirst } from '../lib/syncEngine';
import type { LearningMaterial, Lesson, Priority, StudySession, Subject } from '../shared/types';

export const EducationModule: React.FC = () => {
  const { user, data, dict, isOnline, saveRecord, removeRecord, notify, setActiveModule } = useLifeOS();

  const [tab, setTab] = useState<'subjects' | 'lessons' | 'materials' | 'schedule'>('subjects');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('all');
  const [readerMaterial, setReaderMaterial] = useState<LearningMaterial | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ col: 'subjects' | 'lessons' | 'materials' | 'studySessions'; id: string } | null>(null);

  // Subject modal state
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [subTitle, setSubTitle] = useState('');
  const [subCategory, setSubCategory] = useState('Academic');
  const [subPriority, setSubPriority] = useState<Priority>('medium');
  const [subDesc, setSubDesc] = useState('');
  const [subTargetHours, setSubTargetHours] = useState('20');

  // Lesson modal
  const [lessonModalOpen, setLessonModalOpen] = useState(false);
  const [lesSubjectId, setLesSubjectId] = useState('');
  const [lesChapter, setLesChapter] = useState('');
  const [lesTitle, setLesTitle] = useState('');
  const [lesDuration, setLesDuration] = useState('45');
  const [lesNotes, setLesNotes] = useState('');

  // Material modal
  const [matModalOpen, setMatModalOpen] = useState(false);
  const [matSubjectId, setMatSubjectId] = useState('');
  const [matTitle, setMatTitle] = useState('');
  const [matDesc, setMatDesc] = useState('');
  const [matTags, setMatTags] = useState('');
  const [matInlineText, setMatInlineText] = useState('');
  const [matFile, setMatFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  // Study session modal
  const [sesModalOpen, setSesModalOpen] = useState(false);
  const [sesSubjectId, setSesSubjectId] = useState('');
  const [sesTitle, setSesTitle] = useState('');
  const [sesDate, setSesDate] = useState(new Date().toISOString().slice(0, 10));
  const [sesStartTime, setSesStartTime] = useState('16:00');
  const [sesDuration, setSesDuration] = useState('60');
  const [sesPriority, setSesPriority] = useState<Priority>('medium');

  const filteredLessons = useMemo(
    () =>
      data.lessons.filter((l) => selectedSubjectId === 'all' || l.subjectId === selectedSubjectId),
    [data.lessons, selectedSubjectId]
  );

  const filteredMaterials = useMemo(
    () =>
      data.materials.filter((m) => selectedSubjectId === 'all' || m.subjectId === selectedSubjectId),
    [data.materials, selectedSubjectId]
  );

  const subjectMap = useMemo(() => {
    const map = new Map<string, Subject>();
    data.subjects.forEach((s) => map.set(s.id, s));
    return map;
  }, [data.subjects]);

  const openSubjectModal = (sub?: Subject) => {
    if (sub) {
      setEditingSubject(sub);
      setSubTitle(sub.title);
      setSubCategory(sub.category);
      setSubPriority(sub.priority);
      setSubDesc(sub.description || '');
      setSubTargetHours(String(sub.targetHours || 20));
    } else {
      setEditingSubject(null);
      setSubTitle('');
      setSubCategory('Academic');
      setSubPriority('medium');
      setSubDesc('');
      setSubTargetHours('20');
    }
    setSubjectModalOpen(true);
  };

  const saveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subTitle.trim()) return;
    await saveRecord('subjects', {
      ...(editingSubject || {}),
      title: subTitle.trim(),
      category: subCategory.trim() || 'Academic',
      priority: subPriority,
      description: subDesc.trim() || undefined,
      targetHours: Number(subTargetHours) || 20,
      progress: editingSubject?.progress ?? 0,
      loggedMinutes: editingSubject?.loggedMinutes ?? 0,
    });
    setSubjectModalOpen(false);
    notify(dict.common.savedSuccess, 'success');
  };

  const recomputeSubjectProgress = async (subjectId: string, updatedLessons: Lesson[]) => {
    const sub = subjectMap.get(subjectId);
    if (!sub) return;
    const subLessons = updatedLessons.filter((l) => l.subjectId === subjectId);
    if (subLessons.length === 0) return;
    const doneCount = subLessons.filter((l) => l.completed).length;
    const loggedMinutes = subLessons.reduce((sum, l) => sum + (l.completed ? l.durationMinutes || 0 : 0), 0);
    const progress = Math.round((doneCount / subLessons.length) * 100);
    await saveRecord('subjects', { ...sub, progress, loggedMinutes });
  };

  const saveLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    const sid = lesSubjectId || data.subjects[0]?.id;
    if (!sid || !lesTitle.trim()) return;
    const created = await saveRecord<Omit<Lesson, 'id' | 'ownerId' | 'clientUpdatedAtMs'>>('lessons', {
      subjectId: sid,
      chapter: lesChapter.trim() || 'General',
      title: lesTitle.trim(),
      notes: lesNotes.trim() || undefined,
      durationMinutes: Number(lesDuration) || 45,
      completed: false,
      orderIndex: data.lessons.length + 1,
    });
    await recomputeSubjectProgress(sid, [created as Lesson, ...data.lessons]);
    setLesTitle('');
    setLesNotes('');
    setLessonModalOpen(false);
    notify(dict.common.savedSuccess, 'success');
  };

  const toggleLesson = async (lesson: Lesson) => {
    const updated = { ...lesson, completed: !lesson.completed };
    await saveRecord('lessons', updated);
    const nextList = data.lessons.map((l) => (l.id === lesson.id ? updated : l));
    await recomputeSubjectProgress(lesson.subjectId, nextList);
  };

  const saveMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const sid = matSubjectId || data.subjects[0]?.id;
    if (!sid || !matTitle.trim()) return;

    setUploading(true);
    try {
      let fileId: string | undefined;
      let fileName: string | undefined;
      let fileSize: number | undefined;
      let fileType = 'note';

      if (matFile) {
        const up = await uploadFileOfflineFirst({
          ownerId: user.uid,
          file: matFile,
          category: 'education',
          allowOfflineCache: true,
          isSensitive: false,
          isOnline,
        });
        fileId = up.fileId;
        fileName = up.fileName;
        fileSize = up.fileSize;
        fileType = up.mimeType.includes('pdf')
          ? 'PDF'
          : up.mimeType.startsWith('image/')
          ? 'Image'
          : 'Document';
      }

      await saveRecord<Omit<LearningMaterial, 'id' | 'ownerId' | 'clientUpdatedAtMs'>>('materials', {
        subjectId: sid,
        title: matTitle.trim(),
        description: matDesc.trim() || undefined,
        fileType,
        fileId,
        fileName,
        fileSize,
        inlineText: matInlineText.trim() || undefined,
        tags: matTags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
          .slice(0, 20),
        completed: false,
        lastPage: 1,
        bookmarks: [],
        highlights: [],
      });

      setMatTitle('');
      setMatDesc('');
      setMatTags('');
      setMatInlineText('');
      setMatFile(null);
      setMatModalOpen(false);
      notify(dict.common.savedSuccess, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : dict.common.errorOccurred, 'error');
    } finally {
      setUploading(false);
    }
  };

  const saveStudySession = async (e: React.FormEvent) => {
    e.preventDefault();
    const sid = sesSubjectId || data.subjects[0]?.id;
    if (!sid || !sesTitle.trim()) return;
    await saveRecord<Omit<StudySession, 'id' | 'ownerId' | 'clientUpdatedAtMs'>>('studySessions', {
      subjectId: sid,
      title: sesTitle.trim(),
      date: sesDate,
      startTime: sesStartTime,
      durationMinutes: Number(sesDuration) || 45,
      priority: sesPriority,
      completed: false,
    });
    setSesTitle('');
    setSesModalOpen(false);
    notify(dict.common.savedSuccess, 'success');
  };

  const askEducationAI = (promptHint?: string, material?: LearningMaterial) => {
    sessionStorage.setItem(
      'lifeos_ai_prefill',
      JSON.stringify({
        mode: 'education',
        prompt:
          promptHint ||
          (material
            ? `Analyze and summarize my learning material "${material.title}" and generate 5 practice questions based strictly on its content.`
            : 'Analyze my education subjects, identify subjects receiving less attention, and suggest my next best study lesson.'),
        attachedFileId: material?.fileId,
      })
    );
    setActiveModule('ai');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">{dict.education.title}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">{dict.education.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="ai" onClick={() => askEducationAI()}>
            <Sparkles className="w-3.5 h-3.5" />
            {dict.education.askEducationAI}
          </Button>
          <Button size="sm" onClick={() => openSubjectModal()}>
            <Plus className="w-3.5 h-3.5" />
            {dict.education.addSubject}
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs
          active={tab}
          onChange={(id) => setTab(id as typeof tab)}
          tabs={[
            { id: 'subjects', label: dict.education.subjects, count: data.subjects.length },
            { id: 'lessons', label: dict.education.lessons, count: data.lessons.length },
            { id: 'materials', label: dict.education.materials, count: data.materials.length },
            { id: 'schedule', label: dict.education.schedule, count: data.studySessions.length },
          ]}
        />

        {data.subjects.length > 0 && (tab === 'lessons' || tab === 'materials') && (
          <Select
            value={selectedSubjectId}
            onChange={(e) => setSelectedSubjectId(e.target.value)}
            className="!w-auto min-w-[180px]"
          >
            <option value="all">{dict.common.all} {dict.education.subjects}</option>
            {data.subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.title}</option>
            ))}
          </Select>
        )}
      </div>

      {tab === 'subjects' && (
        <>
          {data.subjects.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="w-6 h-6" />}
              title={dict.common.noData}
              description={dict.education.subtitle}
              actionLabel={dict.education.addSubject}
              onAction={() => openSubjectModal()}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {data.subjects.map((sub) => {
                const subLessons = data.lessons.filter((l) => l.subjectId === sub.id);
                const subMats = data.materials.filter((m) => m.subjectId === sub.id);
                return (
                  <Card key={sub.id} className="space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {sub.category} · {sub.priority}
                        </p>
                        <h3 className="mt-1 font-display text-base font-semibold text-slate-900 dark:text-white truncate">
                          {sub.title}
                        </h3>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openSubjectModal(sub)}
                          className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ col: 'subjects', id: sub.id })}
                          className="p-2 rounded-lg text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {sub.description && (
                      <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">{sub.description}</p>
                    )}

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400">Progress</span>
                        <span className="font-mono font-semibold">{sub.progress}%</span>
                      </div>
                      <ProgressBar value={sub.progress} tone="blue" />
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        {subLessons.filter((l) => l.completed).length}/{subLessons.length} {dict.education.lessons} · {subMats.length} files
                      </span>
                      <span className="font-mono">{Math.round((sub.loggedMinutes || 0) / 60)}h / {sub.targetHours || 20}h</span>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}

      {tab === 'lessons' && (
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold">{dict.education.lessons}</h3>
            <Button
              size="sm"
              disabled={data.subjects.length === 0}
              onClick={() => {
                setLesSubjectId(data.subjects[0]?.id || '');
                setLessonModalOpen(true);
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              {dict.education.addLesson}
            </Button>
          </div>
          {filteredLessons.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="w-6 h-6" />}
              title={dict.common.noData}
              description={
                data.subjects.length === 0
                  ? 'Create a subject first before adding lessons.'
                  : 'Add chapters and lessons to track your learning progress.'
              }
            />
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredLessons.map((lesson) => {
                const sub = subjectMap.get(lesson.subjectId);
                return (
                  <div key={lesson.id} className="py-3.5 flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => void toggleLesson(lesson)}
                      className="flex items-start gap-3 text-left min-w-0 flex-1 cursor-pointer"
                    >
                      {lesson.completed ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <p className={`text-sm font-medium ${lesson.completed ? 'line-through text-slate-400' : ''}`}>
                          {lesson.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {sub?.title || 'Subject'} · {lesson.chapter || 'General'} · {lesson.durationMinutes || 45}m
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ col: 'lessons', id: lesson.id })}
                      className="p-2 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {tab === 'materials' && (
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold">{dict.education.materials}</h3>
            <Button
              size="sm"
              disabled={data.subjects.length === 0}
              onClick={() => {
                setMatSubjectId(data.subjects[0]?.id || '');
                setMatModalOpen(true);
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              {dict.education.addMaterial}
            </Button>
          </div>
          {filteredMaterials.length === 0 ? (
            <EmptyState
              icon={<FileText className="w-6 h-6" />}
              title={dict.common.noData}
              description="Upload PDFs, images, or study notes and read them directly inside MY LIFE OS."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredMaterials.map((mat) => {
                const sub = subjectMap.get(mat.subjectId);
                return (
                  <div
                    key={mat.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {sub?.title || 'Subject'} · {mat.fileType} · {mat.completed ? dict.common.completed : `p.${mat.lastPage || 1}`}
                          </p>
                          <h4 className="mt-1 text-sm font-semibold truncate">{mat.title}</h4>
                        </div>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ col: 'materials', id: mat.id })}
                          className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      {mat.description && (
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">{mat.description}</p>
                      )}
                      {mat.tags && mat.tags.length > 0 && (
                        <p className="mt-2 text-xs text-slate-500">{mat.tags.join(' · ')}</p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <Button size="sm" variant="secondary" onClick={() => setReaderMaterial(mat)}>
                        {dict.common.openReader}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          askEducationAI(`Summarize "${mat.title}" and create 5 quiz questions.`, mat)
                        }
                      >
                        <Sparkles className="w-3.5 h-3.5 text-violet-600" />
                        {dict.education.summarizeDoc}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {tab === 'schedule' && (
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold">{dict.education.schedule}</h3>
            <Button
              size="sm"
              disabled={data.subjects.length === 0}
              onClick={() => {
                setSesSubjectId(data.subjects[0]?.id || '');
                setSesModalOpen(true);
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              {dict.education.addStudySession}
            </Button>
          </div>
          {data.studySessions.length === 0 ? (
            <EmptyState
              icon={<Calendar className="w-6 h-6" />}
              title={dict.common.noData}
              description="Schedule daily or weekly study blocks with priority levels."
            />
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.studySessions.map((ses) => {
                const sub = subjectMap.get(ses.subjectId);
                return (
                  <div key={ses.id} className="py-3 flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => void saveRecord('studySessions', { ...ses, completed: !ses.completed })}
                      className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                    >
                      {ses.completed ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      ) : (
                        <Circle className="w-5 h-5 text-slate-400 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className={`text-sm font-medium ${ses.completed ? 'line-through text-slate-400' : ''}`}>
                          {ses.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                          {ses.date} {ses.startTime} · {ses.durationMinutes}m · {sub?.title || 'Subject'} · {ses.priority}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ col: 'studySessions', id: ses.id })}
                      className="p-2 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {/* Modals */}
      <Modal
        open={subjectModalOpen}
        onClose={() => setSubjectModalOpen(false)}
        title={editingSubject ? dict.common.edit : dict.education.addSubject}
      >
        <form onSubmit={saveSubject} className="space-y-4">
          <Input label={dict.common.title} value={subTitle} onChange={(e) => setSubTitle(e.target.value)} required />
          <div className="grid grid-cols-2 gap-3">
            <Input label={dict.common.category} value={subCategory} onChange={(e) => setSubCategory(e.target.value)} />
            <Select label={dict.common.priority} value={subPriority} onChange={(e) => setSubPriority(e.target.value as Priority)}>
              <option value="low">{dict.common.low}</option>
              <option value="medium">{dict.common.medium}</option>
              <option value="high">{dict.common.high}</option>
            </Select>
          </div>
          <Input
            label={dict.education.targetHours}
            type="number"
            min="1"
            value={subTargetHours}
            onChange={(e) => setSubTargetHours(e.target.value)}
          />
          <TextArea label={dict.common.description} value={subDesc} onChange={(e) => setSubDesc(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setSubjectModalOpen(false)}>
              {dict.common.cancel}
            </Button>
            <Button type="submit">{dict.common.save}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={lessonModalOpen} onClose={() => setLessonModalOpen(false)} title={dict.education.addLesson}>
        <form onSubmit={saveLesson} className="space-y-4">
          <Select label={dict.education.subjects} value={lesSubjectId} onChange={(e) => setLesSubjectId(e.target.value)}>
            {data.subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.title}</option>
            ))}
          </Select>
          <div className="grid grid-cols-2 gap-3">
            <Input label={dict.education.chapter} value={lesChapter} onChange={(e) => setLesChapter(e.target.value)} />
            <Input label={dict.education.durationMin} type="number" min="5" value={lesDuration} onChange={(e) => setLesDuration(e.target.value)} />
          </div>
          <Input label={dict.common.title} value={lesTitle} onChange={(e) => setLesTitle(e.target.value)} required />
          <TextArea label={dict.common.notes} value={lesNotes} onChange={(e) => setLesNotes(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setLessonModalOpen(false)}>
              {dict.common.cancel}
            </Button>
            <Button type="submit">{dict.common.save}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={matModalOpen} onClose={() => setMatModalOpen(false)} title={dict.education.addMaterial}>
        <form onSubmit={saveMaterial} className="space-y-4">
          <Select label={dict.education.subjects} value={matSubjectId} onChange={(e) => setMatSubjectId(e.target.value)}>
            {data.subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.title}</option>
            ))}
          </Select>
          <Input label={dict.common.title} value={matTitle} onChange={(e) => setMatTitle(e.target.value)} required />
          <Input label={dict.education.tags} value={matTags} onChange={(e) => setMatTags(e.target.value)} />
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              {dict.common.uploadFile} (PDF, Image, TXT, MD)
            </label>
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.md,.csv"
              onChange={(e) => setMatFile(e.target.files?.[0] || null)}
              className="block w-full text-xs text-slate-600 dark:text-slate-300 file:mr-3 file:rounded-xl file:border-0 file:bg-slate-100 dark:file:bg-slate-800 file:px-3 file:py-2 file:text-xs file:font-medium"
            />
          </div>
          <TextArea label="Or paste study note text" value={matInlineText} onChange={(e) => setMatInlineText(e.target.value)} />
          <Input label={dict.common.description} value={matDesc} onChange={(e) => setMatDesc(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setMatModalOpen(false)}>
              {dict.common.cancel}
            </Button>
            <Button type="submit" disabled={uploading}>
              {uploading ? dict.common.loading : dict.common.save}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={sesModalOpen} onClose={() => setSesModalOpen(false)} title={dict.education.addStudySession}>
        <form onSubmit={saveStudySession} className="space-y-4">
          <Select label={dict.education.subjects} value={sesSubjectId} onChange={(e) => setSesSubjectId(e.target.value)}>
            {data.subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.title}</option>
            ))}
          </Select>
          <Input label={dict.common.title} value={sesTitle} onChange={(e) => setSesTitle(e.target.value)} required />
          <div className="grid grid-cols-2 gap-3">
            <Input label={dict.common.date} type="date" value={sesDate} onChange={(e) => setSesDate(e.target.value)} required />
            <Input label={dict.routine.startTime} type="time" value={sesStartTime} onChange={(e) => setSesStartTime(e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label={dict.education.durationMin} type="number" min="10" value={sesDuration} onChange={(e) => setSesDuration(e.target.value)} />
            <Select label={dict.common.priority} value={sesPriority} onChange={(e) => setSesPriority(e.target.value as Priority)}>
              <option value="low">{dict.common.low}</option>
              <option value="medium">{dict.common.medium}</option>
              <option value="high">{dict.common.high}</option>
            </Select>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setSesModalOpen(false)}>
              {dict.common.cancel}
            </Button>
            <Button type="submit">{dict.common.save}</Button>
          </div>
        </form>
      </Modal>

      <DocumentReaderModal
        material={readerMaterial}
        onClose={() => setReaderMaterial(null)}
        onAskAI={(m) => askEducationAI(`Explain and summarize "${m.title}".`, m)}
      />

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
