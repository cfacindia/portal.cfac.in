"use client";
import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Clock, GraduationCap, Users } from 'lucide-react';
import { AdmissionButton } from './SiteMotion';
import beginnerImage from './course-art/beginner.webp';
import primaryImage from './course-art/primary.webp';
import juniorImage from './course-art/junior.webp';
import visharadImage from './course-art/visharad.webp';
import aptitudeImage from './course-art/fad.webp';
import paintingImage from './course-art/ddp.webp';
import designImage from './course-art/dadp.webp';

const TRACK_IMAGES = {
    'early-foundation': '/course-images/art-foundation.jpg',
    beginner: beginnerImage.src,
    primary: primaryImage.src,
    junior: juniorImage.src,
    visharad: visharadImage.src,
    praveen: '/course-images/art-fine-painting.jpg',
    fad: aptitudeImage.src,
    accdc: '/course-images/art-design-craft.jpg',
    ddp: paintingImage.src,
    dadp: designImage.src
};

function TrackCard({ track }) {
    const [active, setActive] = useState(0);
    const level = track.levels[Math.min(active, track.levels.length - 1)];
    const image = level.customImage || TRACK_IMAGES[track.trackType] || track.imageUrl;
    const details = [
        { icon: Clock, label: 'Duration', value: level.programmeDuration || level.brochureDuration || level.duration },
        { icon: Users, label: 'Age', value: level.age || level.targetAge },
        { icon: GraduationCap, label: level.qualification ? 'Qualification' : 'Standard', value: level.qualification || level.standard }
    ].filter((item) => item.value);

    return (
        <article className="site-card flex min-w-0 flex-col overflow-hidden rounded-2xl sm:rounded-3xl">
            <div className="relative h-40 overflow-hidden bg-[#FAF8F5] sm:h-48">
                <img src={image} alt="" className="h-full w-full object-cover" loading="lazy" />
                <span className="absolute left-3 top-3 max-w-[65%] rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold leading-tight text-slate-800 shadow-sm sm:left-4 sm:top-4">
                    {track.stream}
                </span>
                <span className="absolute right-3 top-3 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-slate-800 shadow-sm sm:right-4 sm:top-4">
                    {track.levels.length} {track.levels.length === 1 ? 'level' : 'levels'}
                </span>
            </div>

            <div className="flex flex-1 flex-col p-4 sm:p-6">
                {track.stage && <p className="site-primary-text text-xs font-bold uppercase tracking-wider">{track.stage}</p>}
                <h3 className="mt-2 text-balance font-site-display text-xl font-bold leading-tight text-slate-900 sm:text-2xl">{track.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{track.blurb}</p>

                <div className="mt-5">
                    <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Select a level</p>
                    <div className="flex flex-wrap gap-2" role="group" aria-label={`${track.title} levels`}>
                        {track.levels.map((item, index) => (
                            <button
                                key={item.raw}
                                type="button"
                                aria-pressed={index === active}
                                onClick={() => setActive(index)}
                                className={`min-h-[44px] rounded-full border px-4 text-sm font-bold transition-colors ${
                                    index === active ? 'site-primary-bg border-transparent' : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'
                                }`}
                            >
                                {item.level}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="mt-4 flex flex-1 flex-col rounded-2xl border border-slate-200 bg-[#FAF8F5] p-4 sm:p-5" aria-live="polite">
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Selected level</p>
                            <h4 className="mt-1 font-site-display text-lg font-bold text-slate-900">{level.level}</h4>
                        </div>
                        <BookOpen className="site-primary-text h-5 w-5 shrink-0" aria-hidden="true" />
                    </div>
                    {details.length > 0 && (
                        <dl className="mt-4 grid grid-cols-2 gap-3 border-y border-slate-200 py-3 sm:grid-cols-3">
                            {details.map(({ icon: Icon, label, value }) => (
                                <div key={label} className="min-w-0">
                                    <dt className="flex items-center gap-1 text-xs font-semibold text-slate-500"><Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />{label}</dt>
                                    <dd className="mt-1 break-words text-sm font-bold leading-snug text-slate-800">{value}</dd>
                                </div>
                            ))}
                        </dl>
                    )}
                    <p className="mt-3 text-sm leading-relaxed text-slate-700">{level.description}</p>
                    {level.topics.length > 0 && (
                        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Syllabus topics">
                            {level.topics.map((topic) => <li key={topic} className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700">{topic}</li>)}
                        </ul>
                    )}
                    <div className="mt-auto pt-5">
                        <AdmissionButton course={level.raw} className="site-primary-bg inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold sm:w-auto sm:rounded-full sm:px-5">
                            Apply for {level.level} <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                        </AdmissionButton>
                    </div>
                </div>
            </div>
        </article>
    );
}

export default function CourseTracksShowcase({ tracks }) {
    const streams = useMemo(() => [...new Set(tracks.map((track) => track.stream))], [tracks]);
    const [activeStream, setActiveStream] = useState('ALL');
    const visible = activeStream === 'ALL' ? tracks : tracks.filter((track) => track.stream === activeStream);
    const showArtGuidance = visible.some((track) => ['beginner', 'primary', 'junior', 'visharad', 'praveen', 'fad', 'accdc', 'ddp'].includes(track.trackType));

    return (
        <div>
            {streams.length >= 2 && (
                <div className="mb-8 flex flex-wrap gap-2" role="group" aria-label="Filter by stream">
                    {['ALL', ...streams].map((stream) => (
                        <button key={stream} type="button" aria-pressed={activeStream === stream} onClick={() => setActiveStream(stream)} className={`min-h-[44px] rounded-full border px-5 text-sm font-semibold transition-colors ${activeStream === stream ? 'site-primary-bg border-transparent' : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'}`}>
                            {stream === 'ALL' ? 'All Streams' : stream}
                        </button>
                    ))}
                </div>
            )}
            <div className="grid grid-cols-1 items-stretch gap-4 sm:gap-6 lg:grid-cols-2">
                {visible.map((track) => <TrackCard key={track.id} track={track} />)}
            </div>
            {showArtGuidance && (
                <details className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                    <summary className="cursor-pointer text-sm font-bold text-slate-900">Art course admission guidance</summary>
                    <ul className="mt-4 list-disc pl-5 text-sm leading-relaxed text-slate-700">
                        <li>Direct admission is available up to 1st Year with age proof. From 2nd to 7th Year, previous art qualification proof is required.</li>
                        <li>Direct entry to FAD is available only at FAD I, subject to the age criteria and basic art knowledge. FAD II onwards requires previous art qualification proof.</li>
                        <li>The design and craft certificate and drawing and painting diploma are two-year programmes for learners aged 16 or above with Class 10 or equivalent qualification.</li>
                        <li>Teachers assess artistic skills and suitability before enrolment. Please contact the school about qualification documents.</li>
                    </ul>
                </details>
            )}
        </div>
    );
}
