"use client";
import React, { useMemo, useState } from 'react';
import { ChevronRight, Clock, Users, ArrowRight } from 'lucide-react';
import { AdmissionButton } from './SiteMotion';

function TrackCard({ track }) {
    const [active, setActive] = useState(0);
    const level = track.levels[Math.min(active, track.levels.length - 1)];
    const image = level.customImage || track.imageUrl;
    const panelId = `track-panel-${track.id.replace(/[^a-z0-9]+/gi, '-')}`;

    return (
        <article className="site-card flex flex-col overflow-hidden rounded-3xl">
            <div className="relative h-40 w-full overflow-hidden bg-[#FAF8F5] sm:h-44">
                <img src={image} alt="" className="h-full w-full object-cover" loading="lazy" />
                <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white/90 to-transparent" aria-hidden="true" />
                <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-800 shadow-sm">
                    {track.stream}
                </span>
                <span className="site-primary-bg absolute right-4 top-4 rounded-full px-3 py-1 text-[11px] font-bold shadow-sm">
                    {track.levels.length} {track.levels.length === 1 ? 'Level' : 'Levels'}
                </span>
            </div>

            <div className="flex flex-1 flex-col p-5 sm:p-6">
                <h3 className="font-site-display text-xl font-bold leading-snug text-slate-900 sm:text-[1.4rem]">{track.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{track.blurb}</p>

                <div className="mt-5" role="tablist" aria-label={`${track.title} levels`}>
                    <ol className="flex flex-wrap items-center gap-y-2">
                        {track.levels.map((lv, i) => {
                            const isActive = i === active;
                            return (
                                <li key={lv.raw} className="flex items-center">
                                    <button
                                        type="button"
                                        role="tab"
                                        aria-selected={isActive}
                                        aria-controls={panelId}
                                        onClick={() => setActive(i)}
                                        className={`min-h-[44px] rounded-full border px-3.5 text-xs font-bold transition-colors sm:min-h-[36px] sm:text-[13px] ${
                                            isActive
                                                ? 'site-primary-bg border-transparent shadow-sm'
                                                : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'
                                        }`}
                                    >
                                        {lv.level}
                                    </button>
                                    {i < track.levels.length - 1 && (
                                        <ChevronRight className="mx-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                                    )}
                                </li>
                            );
                        })}
                    </ol>
                </div>

                <div id={panelId} role="tabpanel" className="mt-5 flex flex-1 flex-col rounded-2xl border border-slate-200 bg-[#FAF8F5] p-4 sm:p-5">
                    <p className="text-[11px] font-bold uppercase tracking-widest text-slate-500">Level Syllabus Preview</p>
                    <h4 className="mt-1 font-site-display text-lg font-bold text-slate-900">{level.level}</h4>

                    <div className="mt-2 flex flex-wrap gap-2">
                        {level.targetAge && (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700">
                                <Users className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" /> {level.targetAge}
                            </span>
                        )}
                        {level.duration && (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700">
                                <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" /> {level.duration}
                            </span>
                        )}
                    </div>

                    <p className="mt-3 line-clamp-4 text-sm leading-relaxed text-slate-700">{level.description}</p>

                    {level.topics.length > 0 && (
                        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Syllabus topics">
                            {level.topics.map((topic) => (
                                <li key={topic} className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                                    {topic}
                                </li>
                            ))}
                        </ul>
                    )}

                    <div className="mt-auto pt-4">
                        <AdmissionButton
                            course={level.raw}
                            className="site-primary-bg inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 text-sm font-bold shadow-sm"
                        >
                            Apply for {level.level} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </AdmissionButton>
                    </div>
                </div>
            </div>
        </article>
    );
}

export default function CourseTracksShowcase({ tracks }) {
    const streams = useMemo(() => [...new Set(tracks.map((t) => t.stream))], [tracks]);
    const [activeStream, setActiveStream] = useState('ALL');
    const visible = activeStream === 'ALL' ? tracks : tracks.filter((t) => t.stream === activeStream);

    return (
        <div>
            {streams.length >= 2 && (
                <div className="mb-8 flex flex-wrap gap-2" role="group" aria-label="Filter by stream">
                    {['ALL', ...streams].map((st) => (
                        <button
                            key={st}
                            type="button"
                            aria-pressed={activeStream === st}
                            onClick={() => setActiveStream(st)}
                            className={`min-h-[44px] rounded-full border px-5 text-sm font-semibold transition-colors ${
                                activeStream === st
                                    ? 'site-primary-bg border-transparent shadow-sm'
                                    : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'
                            }`}
                        >
                            {st === 'ALL' ? 'All Streams' : st}
                        </button>
                    ))}
                </div>
            )}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {visible.map((track) => (
                    <TrackCard key={track.id} track={track} />
                ))}
            </div>
        </div>
    );
}
