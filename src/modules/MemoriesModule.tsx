import React, { useEffect, useMemo, useState } from 'react';
import { BookHeart, Plus, Trash2, Users, Sparkles, MapPin, Calendar } from 'lucide-react';
import { useLifeOS } from '../context/LifeOSContext';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  SegmentedTabs,
  TextArea,
} from '../components/ui/DesignSystem';
import { loadFileBlobOfflineFirst, uploadFileOfflineFirst } from '../lib/syncEngine';
import type { MemoryEvent, PersonRecord } from '../shared/types';

const MemoryPhoto: React.FC<{ fileId?: string; alt: string }> = ({ fileId, alt }) => {
  const { user } = useLifeOS();
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    if (!fileId || !user) {
      setSrc(null);
      return;
    }
    let url: string | null = null;
    void (async () => {
      const res = await loadFileBlobOfflineFirst(user.uid, fileId, true, false);
      if (res && res.mimeType.startsWith('image/')) {
        url = URL.createObjectURL(res.blob);
        setSrc(url);
      }
    })();
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [fileId, user]);

  if (!src) return null;
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      className="w-full max-h-60 object-cover rounded-xl border border-slate-200 dark:border-slate-800"
    />
  );
};

export const MemoriesModule: React.FC = () => {
  const { user, data, dict, isOnline, saveRecord, removeRecord, notify, setActiveModule } = useLifeOS();

  const [tab, setTab] = useState<'timeline' | 'family' | 'biography'>('timeline');
  const [memModalOpen, setMemModalOpen] = useState(false);
  const [perModalOpen, setPerModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ col: 'memories' | 'people'; id: string } | null>(null);
  const [filterCat, setFilterCat] = useState('all');

  // Memory form
  const [mTitle, setMTitle] = useState('');
  const [mDate, setMDate] = useState('');
  const [mApprox, setMApprox] = useState(false);
  const [mCat, setMCat] = useState('Milestone');
  const [mLoc, setMLoc] = useState('');
  const [mDesc, setMDesc] = useState('');
  const [mPhoto, setMPhoto] = useState<File | null>(null);

  // Person form
  const [pName, setPName] = useState('');
  const [pRel, setPRel] = useState('Mother');
  const [pBirth, setPBirth] = useState('');
  const [pApproxBirth, setPApproxBirth] = useState(false);
  const [pDeceased, setPDeceased] = useState(false);
  const [pDeath, setPDeath] = useState('');
  const [pApproxDeath, setPApproxDeath] = useState(false);
  const [pBio, setPBio] = useState('');

  const chronologicalMemories = useMemo(
    () =>
      data.memories
        .filter((m) => filterCat === 'all' || m.category === filterCat)
        .slice()
        .sort((a, b) => a.eventDate.localeCompare(b.eventDate)),
    [data.memories, filterCat]
  );

  const categories = useMemo(
    () => Array.from(new Set(data.memories.map((m) => m.category))),
    [data.memories]
  );

  const handleSaveMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !mTitle.trim() || !mDate.trim()) return;
    let photoFileId: string | undefined;
    if (mPhoto) {
      const up = await uploadFileOfflineFirst({
        ownerId: user.uid,
        file: mPhoto,
        category: 'memories',
        allowOfflineCache: true,
        isSensitive: false,
        isOnline,
      });
      photoFileId = up.fileId;
    }

    await saveRecord<Omit<MemoryEvent, 'id' | 'ownerId' | 'clientUpdatedAtMs'>>('memories', {
      title: mTitle.trim(),
      eventDate: mDate.trim(),
      isApproximateDate: mApprox,
      category: mCat.trim() || 'Milestone',
      location: mLoc.trim() || undefined,
      description: mDesc.trim() || undefined,
      photoFileId,
    });
    setMTitle('');
    setMDate('');
    setMLoc('');
    setMDesc('');
    setMPhoto(null);
    setMemModalOpen(false);
    notify(dict.common.savedSuccess, 'success');
  };

  const handleSavePerson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim()) return;
    await saveRecord<Omit<PersonRecord, 'id' | 'ownerId' | 'clientUpdatedAtMs'>>('people', {
      fullName: pName.trim(),
      relationship: pRel.trim() || 'Relative',
      birthDate: pBirth.trim() || undefined,
      isApproximateBirth: pApproxBirth,
      isDeceased: pDeceased,
      deathDate: pDeceased && pDeath.trim() ? pDeath.trim() : undefined,
      isApproximateDeath: pApproxDeath,
      biography: pBio.trim() || undefined,
    });
    setPName('');
    setPBirth('');
    setPDeath('');
    setPBio('');
    setPDeceased(false);
    setPerModalOpen(false);
    notify(dict.common.savedSuccess, 'success');
  };

  const askMemoriesAI = () => {
    sessionStorage.setItem(
      'lifeos_ai_prefill',
      JSON.stringify({
        mode: 'memories',
        prompt:
          'Organize my recorded life memories chronologically and draft a respectful personal biography using only facts I have recorded. Highlight any approximate dates or missing details for my confirmation.',
      })
    );
    setActiveModule('ai');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">{dict.memories.title}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">{dict.memories.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="ai" onClick={askMemoriesAI}>
            <Sparkles className="w-3.5 h-3.5" />
            {dict.memories.askMemoriesAI}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setPerModalOpen(true)}>
            <Plus className="w-3.5 h-3.5" />
            {dict.memories.addPerson}
          </Button>
          <Button size="sm" onClick={() => setMemModalOpen(true)}>
            <Plus className="w-3.5 h-3.5" />
            {dict.memories.addMemory}
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs
          active={tab}
          onChange={(id) => setTab(id as typeof tab)}
          tabs={[
            { id: 'timeline', label: dict.memories.timeline, count: data.memories.length },
            { id: 'family', label: dict.memories.family, count: data.people.length },
            { id: 'biography', label: dict.memories.biography },
          ]}
        />
        {tab === 'timeline' && categories.length > 0 && (
          <select
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value)}
            className="min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs"
          >
            <option value="all">{dict.common.all}</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        )}
      </div>

      {tab === 'timeline' && (
        <>
          {chronologicalMemories.length === 0 ? (
            <EmptyState
              icon={<BookHeart className="w-6 h-6" />}
              title={dict.common.noData}
              description="Preserve childhood milestones, education, travels, family events, and photos."
              actionLabel={dict.memories.addMemory}
              onAction={() => setMemModalOpen(true)}
            />
          ) : (
            <div className="relative pl-6 border-l border-slate-200 dark:border-slate-800 space-y-6">
              {chronologicalMemories.map((m) => (
                <div key={m.id} className="relative">
                  <span className="absolute -left-[29px] top-2 h-2.5 w-2.5 rounded-full bg-blue-600 dark:bg-blue-400 ring-4 ring-slate-50 dark:ring-[#070B16]" />
                  <Card className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-slate-500 font-mono flex flex-wrap items-center gap-2">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>
                            {m.isApproximateDate ? `~${m.eventDate}` : m.eventDate} · {m.category}
                          </span>
                          {m.location && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              {m.location}
                            </span>
                          )}
                        </p>
                        <h3 className="mt-1 font-display text-lg font-semibold">{m.title}</h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ col: 'memories', id: m.id })}
                        className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <MemoryPhoto fileId={m.photoFileId} alt={m.title} />
                    {m.description && (
                      <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                        {m.description}
                      </p>
                    )}
                  </Card>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'family' && (
        <>
          {data.people.length === 0 ? (
            <EmptyState
              icon={<Users className="w-6 h-6" />}
              title={dict.common.noData}
              description="Record parents, siblings, children, mentors, and respectful memorials for deceased loved ones."
              actionLabel={dict.memories.addPerson}
              onAction={() => setPerModalOpen(true)}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {data.people.map((person) => (
                <Card key={person.id} className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-slate-500">
                        {person.relationship}
                        {person.isDeceased ? ` · ${dict.memories.deceased}` : ''}
                      </p>
                      <h3 className="font-display text-base font-semibold">{person.fullName}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ col: 'people', id: person.id })}
                      className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  {(person.birthDate || person.deathDate) && (
                    <p className="font-mono text-xs text-slate-500">
                      {person.birthDate ? `${person.isApproximateBirth ? '~' : ''}${person.birthDate}` : 'Unknown'}
                      {person.isDeceased
                        ? ` — ${person.deathDate ? `${person.isApproximateDeath ? '~' : ''}${person.deathDate}` : 'Date unknown'}`
                        : ''}
                    </p>
                  )}
                  {person.biography && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{person.biography}</p>
                  )}
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'biography' && (
        <Card className="space-y-5" padding="lg">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
            <h3 className="font-display text-xl font-bold">{data.profile?.displayName || 'Personal Biography'}</h3>
            {data.profile?.birthDate && (
              <p className="font-mono text-xs text-slate-500 mt-1">Born: {data.profile.birthDate}</p>
            )}
            {data.profile?.bio && (
              <p className="mt-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                {data.profile.bio}
              </p>
            )}
          </div>
          <div className="space-y-4">
            {chronologicalMemories.map((m) => (
              <div key={m.id} className="space-y-1">
                <p className="font-mono text-xs text-blue-600 dark:text-blue-400">
                  {m.isApproximateDate ? `~${m.eventDate}` : m.eventDate} · {m.category}
                </p>
                <h4 className="font-display text-base font-semibold">{m.title}</h4>
                {m.description && (
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{m.description}</p>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Memory Modal */}
      <Modal open={memModalOpen} onClose={() => setMemModalOpen(false)} title={dict.memories.addMemory}>
        <form onSubmit={handleSaveMemory} className="space-y-4">
          <Input label={dict.common.title} value={mTitle} onChange={(e) => setMTitle(e.target.value)} required />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label={`${dict.common.date} (YYYY or YYYY-MM-DD)`}
              placeholder="e.g. 2018-06-15 or 2012"
              value={mDate}
              onChange={(e) => setMDate(e.target.value)}
              required
            />
            <Input label={dict.common.category} value={mCat} onChange={(e) => setMCat(e.target.value)} />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
            <input type="checkbox" checked={mApprox} onChange={(e) => setMApprox(e.target.checked)} />
            <span>{dict.memories.approximateDate}</span>
          </label>
          <Input label={dict.memories.location} value={mLoc} onChange={(e) => setMLoc(e.target.value)} />
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">Photo (optional)</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setMPhoto(e.target.files?.[0] || null)}
              className="block w-full text-xs text-slate-600 dark:text-slate-300"
            />
          </div>
          <TextArea label={dict.common.description} value={mDesc} onChange={(e) => setMDesc(e.target.value)} rows={4} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setMemModalOpen(false)}>{dict.common.cancel}</Button>
            <Button type="submit">{dict.common.save}</Button>
          </div>
        </form>
      </Modal>

      {/* Person Modal */}
      <Modal open={perModalOpen} onClose={() => setPerModalOpen(false)} title={dict.memories.addPerson}>
        <form onSubmit={handleSavePerson} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input label={dict.settings.displayName} value={pName} onChange={(e) => setPName(e.target.value)} required />
            <Input label={dict.memories.relationship} value={pRel} onChange={(e) => setPRel(e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-3 items-end">
            <Input label={dict.memories.birthDate} placeholder="Optional" value={pBirth} onChange={(e) => setPBirth(e.target.value)} />
            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 pb-2.5 cursor-pointer">
              <input type="checkbox" checked={pApproxBirth} onChange={(e) => setPApproxBirth(e.target.checked)} />
              <span>{dict.memories.approximateDate}</span>
            </label>
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
            <input type="checkbox" checked={pDeceased} onChange={(e) => setPDeceased(e.target.checked)} />
            <span>{dict.memories.deceased}</span>
          </label>
          {pDeceased && (
            <div className="grid grid-cols-2 gap-3 items-end">
              <Input label={dict.memories.deathDate} placeholder="Optional" value={pDeath} onChange={(e) => setPDeath(e.target.value)} />
              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 pb-2.5 cursor-pointer">
                <input type="checkbox" checked={pApproxDeath} onChange={(e) => setPApproxDeath(e.target.checked)} />
                <span>{dict.memories.approximateDate}</span>
              </label>
            </div>
          )}
          <TextArea label={dict.memories.biography} value={pBio} onChange={(e) => setPBio(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setPerModalOpen(false)}>{dict.common.cancel}</Button>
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
