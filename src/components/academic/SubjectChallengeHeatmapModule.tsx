import React, { useState, useEffect, useMemo } from 'react';
import { useSchool } from '../../context/SchoolContext';
import {
  SubjectChallengeHeatmap,
  SubjectTierStudent,
} from '../../types';
import {
  Flame,
  AlertTriangle,
  Award,
  Users,
  Search,
  Filter,
  CheckCircle2,
  Lock,
  ChevronRight,
  TrendingDown,
  TrendingUp,
  X,
  Printer,
  Sparkles,
  BookOpen,
  ArrowUpDown,
  RefreshCw,
  Layers,
  GraduationCap,
} from 'lucide-react';
import { appFetch } from '../../utils/apiResolution';

interface SubjectChallengeHeatmapModuleProps {
  initialDepartment?: string;
  classNameFilter?: string;
}

export const SubjectChallengeHeatmapModule: React.FC<SubjectChallengeHeatmapModuleProps> = ({
  initialDepartment = 'All',
  classNameFilter = 'All',
}) => {
  const { currentUser } = useSchool();

  // Role detection
  const isExecutive = [
    'Admin',
    'Administrator',
    'Admin Officer',
    'Executive Director',
    'Director',
    'Chairman',
    'Proprietress',
    'Head of School',
  ].some((r) => currentUser.role.includes(r));

  const isHOD =
    currentUser.role.startsWith('HOD') ||
    currentUser.role === 'Head of Primary' ||
    currentUser.id.startsWith('usr-hod-') ||
    isExecutive;

  const hodDept = currentUser.department || 'Science Department';

  // Filters
  const [selectedDept, setSelectedDept] = useState<string>(
    !isExecutive && isHOD ? hodDept : initialDepartment
  );
  const [selectedClass, setSelectedClass] = useState<string>(classNameFilter);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterChallengeOnly, setFilterChallengeOnly] = useState(false);

  // Data states
  const [heatmapData, setHeatmapData] = useState<SubjectChallengeHeatmap[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modal State
  const [modalSubject, setModalSubject] = useState<SubjectChallengeHeatmap | null>(null);
  const [modalSelectedTier, setModalSelectedTier] = useState<
    'All' | 'HIGH_FLYERS' | 'AVERAGE_LEARNERS' | 'LOW_FLYERS'
  >('All');
  const [modalStudents, setModalStudents] = useState<SubjectTierStudent[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);

  // Fetch heatmap from server
  const fetchHeatmap = async () => {
    setIsLoading(true);
    try {
      const deptParam = !isExecutive ? hodDept : selectedDept;
      const res = await appFetch(
        `/api/academic/subject-challenge-heatmap?department=${encodeURIComponent(
          deptParam
        )}&className=${encodeURIComponent(selectedClass)}`,
        {
          headers: {
            'x-user-role': currentUser.role,
            'x-user-department': currentUser.department || hodDept,
          },
        }
      );

      const data = await res.json();
      if (data.success && Array.isArray(data.heatmap)) {
        setHeatmapData(data.heatmap);
      }
    } catch (err) {
      console.warn('Error fetching subject challenge heatmap:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchHeatmap();
  }, [selectedDept, selectedClass, currentUser]);

  // Open Student Manifest Modal for specific tier
  const handleOpenStudentTierModal = async (
    subject: SubjectChallengeHeatmap,
    tier: 'All' | 'HIGH_FLYERS' | 'AVERAGE_LEARNERS' | 'LOW_FLYERS'
  ) => {
    setModalSubject(subject);
    setModalSelectedTier(tier);
    setIsModalOpen(true);
    setModalLoading(true);

    try {
      const res = await appFetch(
        `/api/academic/subject-students?subjectName=${encodeURIComponent(
          subject.subjectName
        )}&tier=${encodeURIComponent(tier)}&className=${encodeURIComponent(selectedClass)}`,
        {
          headers: {
            'x-user-role': currentUser.role,
            'x-user-department': currentUser.department || hodDept,
          },
        }
      );

      const data = await res.json();
      if (data.success && Array.isArray(data.students)) {
        setModalStudents(data.students);
      } else {
        // Fallback to client-side filtered students in heatmap item
        let list = subject.students;
        if (tier !== 'All') {
          list = list.filter((s: SubjectTierStudent) => s.tier === tier);
        }
        setModalStudents(list);
      }
    } catch (err) {
      console.warn('Error fetching subject student manifest:', err);
      let list = subject.students;
      if (tier !== 'All') {
        list = list.filter((s: SubjectTierStudent) => s.tier === tier);
      }
      setModalStudents(list);
    } finally {
      setModalLoading(false);
    }
  };

  // Filtered heatmap subjects
  const filteredSubjects = useMemo(() => {
    return heatmapData.filter((item) => {
      const q = (searchQuery || '').toLowerCase();
      const matchSearch =
        q === '' ||
        (item.subjectName || '').toLowerCase().includes(q) ||
        (item.department || '').toLowerCase().includes(q);

      const matchChallenge = !filterChallengeOnly || item.isHighChallenge;

      return matchSearch && matchChallenge;
    });
  }, [heatmapData, searchQuery, filterChallengeOnly]);

  const highChallengeSubjects = useMemo(() => {
    return heatmapData.filter((h) => h.isHighChallenge);
  }, [heatmapData]);

  return (
    <div className="space-y-6 text-left">
      {/* 1. Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-rose-100 text-rose-800 border border-rose-200">
              Diagnostic Heatmap
            </span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs font-semibold text-slate-500">
              3-Tier Subject Cohort Segmentation
            </span>
            {!isExecutive && (
              <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 flex items-center gap-1">
                <Lock className="w-3 h-3 text-purple-600" />
                <span>HOD Domain Lock: {hodDept}</span>
              </span>
            )}
          </div>

          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <Flame className="w-6 h-6 text-rose-600 fill-rose-500" />
            <span>Subject Challenge Heatmaps & Cohort Segmentation</span>
          </h2>

          <p className="text-xs text-slate-500 mt-1 max-w-3xl leading-relaxed">
            Categorizes subject scores into strict performance tiers: <strong>High Flyers (≥80%)</strong>, <strong>Average Learners (50–79%)</strong>, and <strong>Low Flyers (&lt;50%)</strong>. Highlights critical academic bottlenecks with direct access to student manifests.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => setFilterChallengeOnly(!filterChallengeOnly)}
            className={`px-3 py-2 text-xs font-bold rounded-xl transition-colors cursor-pointer border flex items-center gap-1.5 ${
              filterChallengeOnly
                ? 'bg-rose-600 text-white border-rose-700 shadow-xs'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Challenge Bottlenecks ({highChallengeSubjects.length})</span>
          </button>

          <button
            type="button"
            onClick={fetchHeatmap}
            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl border border-slate-200 transition-colors cursor-pointer"
            title="Refresh Subject Heatmap"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* 2. Challenge Overview Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Card 1: High Flyers */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-emerald-700">
            <span>High Flyers (≥80%)</span>
            <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700">
              <Award className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-900 tabular-nums">
            {heatmapData.reduce((acc, h) => acc + h.highFlyersCount, 0)} <span className="text-xs font-normal text-slate-500 font-sans">Learner Entries</span>
          </div>
          <p className="text-xs text-slate-500">
            Mastery level distinction track across evaluated subjects.
          </p>
        </div>

        {/* Card 2: Average Learners */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-sky-700">
            <span>Average Learners (50–79%)</span>
            <span className="p-1.5 rounded-lg bg-sky-50 text-sky-700">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold font-mono text-sky-900 tabular-nums">
            {heatmapData.reduce((acc, h) => acc + h.averageLearnersCount, 0)} <span className="text-xs font-normal text-slate-500 font-sans">Learner Entries</span>
          </div>
          <p className="text-xs text-slate-500">
            Satisfactory progress with potential for distinction acceleration.
          </p>
        </div>

        {/* Card 3: Low Flyers / Challenge Bottlenecks */}
        <div className="bg-rose-50/70 rounded-2xl border border-rose-300 p-5 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-rose-800">
            <span>Low Flyers (&lt;50% Remedial)</span>
            <span className="p-1.5 rounded-lg bg-rose-100 text-rose-700">
              <Flame className="w-4 h-4 fill-rose-600" />
            </span>
          </div>
          <div className="text-2xl font-bold font-mono text-rose-900 tabular-nums">
            {heatmapData.reduce((acc, h) => acc + h.lowFlyersCount, 0)} <span className="text-xs font-normal text-rose-700 font-sans">Learners Flagged</span>
          </div>
          <p className="text-xs text-rose-800 font-medium">
            {highChallengeSubjects.length} subjects flagged with severe remedial concentrations (≥20%).
          </p>
        </div>
      </div>

      {/* 3. Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search subject or faculty domain..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs pl-9 pr-3 py-2 bg-slate-50 rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-purple-700 focus:bg-white text-slate-900"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap text-xs">
          {/* Department selector (Disabled for HODs due to Contextual Hard Lock) */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-medium">Faculty Scope:</span>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              disabled={!isExecutive}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-bold focus:ring-1 focus:ring-purple-700 cursor-pointer disabled:opacity-80 disabled:cursor-not-allowed"
            >
              <option value="All">All Faculties (Whole School)</option>
              <option value="Science Department">Science Department</option>
              <option value="Business Studies">Business Studies</option>
              <option value="Humanities Department">Humanities Department</option>
              <option value="Primary School">Primary School</option>
              <option value="Entrepreneurship & Tech">Entrepreneurship & Tech</option>
            </select>
          </div>

          {/* Class Selector */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-medium">Cohort:</span>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-medium focus:ring-1 focus:ring-purple-700 cursor-pointer"
            >
              <option value="All">All Cohorts (Year 1 - Year 12)</option>
              <option value="YEAR 7">YEAR 7</option>
              <option value="YEAR 8">YEAR 8</option>
              <option value="YEAR 9">YEAR 9</option>
              <option value="YEAR 10">YEAR 10</option>
              <option value="YEAR 11">YEAR 11</option>
              <option value="YEAR 12">YEAR 12</option>
              <option value="YEAR 4">YEAR 4</option>
              <option value="YEAR 5">YEAR 5</option>
              <option value="YEAR 6">YEAR 6</option>
            </select>
          </div>
        </div>
      </div>

      {/* 4. Subject Heatmap Cards Grid */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 space-y-2">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto text-purple-600" />
            <div className="text-xs">Resolving subject challenge heatmaps and tier segmentations...</div>
          </div>
        ) : filteredSubjects.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 space-y-2">
            <BookOpen className="w-8 h-8 mx-auto text-slate-400" />
            <div className="text-sm font-bold text-slate-800">No subjects matching current filters</div>
            <div className="text-xs text-slate-400">
              Try adjusting your search criteria or faculty selection.
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredSubjects.map((item) => (
              <div
                key={item.subjectName}
                className={`bg-white rounded-2xl border transition-all p-5 shadow-2xs space-y-4 hover:shadow-xs ${
                  item.isHighChallenge
                    ? 'border-rose-300 ring-2 ring-rose-400/20 bg-linear-to-b from-rose-50/20 to-white'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                {/* Header of subject card */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {item.department}
                      </span>
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-50 text-slate-500">
                        {item.section}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 mt-1 leading-snug">
                      {item.subjectName}
                    </h3>
                  </div>

                  {/* Challenge Indicator */}
                  {item.isHighChallenge ? (
                    <span className="px-2 py-1 rounded-lg text-[10px] font-extrabold bg-rose-100 text-rose-800 border border-rose-300 flex items-center gap-1 shrink-0 animate-pulse">
                      <Flame className="w-3.5 h-3.5 fill-rose-600 text-rose-700" />
                      <span>HIGH CHALLENGE</span>
                    </span>
                  ) : (
                    <span className="px-2 py-1 rounded-lg text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                      ON TRACK
                    </span>
                  )}
                </div>

                {/* Score & Learner Count Strip */}
                <div className="flex items-baseline justify-between pt-1 text-xs">
                  <div className="text-slate-500">
                    Average Score:{' '}
                    <strong
                      className={`font-mono text-sm tabular-nums ${
                        item.averageScore >= 75
                          ? 'text-emerald-700'
                          : item.averageScore < 55
                          ? 'text-rose-700'
                          : 'text-slate-900'
                      }`}
                    >
                      {item.averageScore}%
                    </strong>
                  </div>
                  <div className="text-slate-400 font-mono text-[11px]">
                    {item.totalLearners} Total Enrolled
                  </div>
                </div>

                {/* Performance Distribution Bar */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] font-semibold">
                    <span className="text-slate-600">Cohort Distribution</span>
                    <span className="font-mono text-slate-400">100%</span>
                  </div>

                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden flex">
                    <div
                      style={{ width: `${item.highFlyersPercentage}%` }}
                      className="bg-emerald-500 h-full transition-all"
                      title={`High Flyers: ${item.highFlyersCount} (${item.highFlyersPercentage}%)`}
                    />
                    <div
                      style={{ width: `${item.averageLearnersPercentage}%` }}
                      className="bg-sky-400 h-full transition-all"
                      title={`Average: ${item.averageLearnersCount} (${item.averageLearnersPercentage}%)`}
                    />
                    <div
                      style={{ width: `${item.lowFlyersPercentage}%` }}
                      className="bg-rose-500 h-full transition-all"
                      title={`Low Flyers: ${item.lowFlyersCount} (${item.lowFlyersPercentage}%)`}
                    />
                  </div>
                </div>

                {/* 3 Clickable Performance Tier Buttons (Expand Modal) */}
                <div className="grid grid-cols-3 gap-2 pt-1">
                  {/* Tier 1: High Flyers */}
                  <button
                    type="button"
                    onClick={() => handleOpenStudentTierModal(item, 'HIGH_FLYERS')}
                    className="p-2.5 rounded-xl border border-emerald-200 bg-emerald-50/50 hover:bg-emerald-100/70 transition-all text-center cursor-pointer group"
                    title="Click to view students in High Flyers Tier"
                  >
                    <div className="text-[10px] font-bold text-emerald-800 group-hover:underline">
                      High Flyers
                    </div>
                    <div className="text-sm font-bold font-mono text-emerald-900 mt-0.5 tabular-nums">
                      {item.highFlyersCount}
                    </div>
                    <div className="text-[10px] text-emerald-700 font-medium">
                      {item.highFlyersPercentage}%
                    </div>
                  </button>

                  {/* Tier 2: Average Learners */}
                  <button
                    type="button"
                    onClick={() => handleOpenStudentTierModal(item, 'AVERAGE_LEARNERS')}
                    className="p-2.5 rounded-xl border border-sky-200 bg-sky-50/50 hover:bg-sky-100/70 transition-all text-center cursor-pointer group"
                    title="Click to view students in Average Tier"
                  >
                    <div className="text-[10px] font-bold text-sky-800 group-hover:underline">
                      Average
                    </div>
                    <div className="text-sm font-bold font-mono text-sky-900 mt-0.5 tabular-nums">
                      {item.averageLearnersCount}
                    </div>
                    <div className="text-[10px] text-sky-700 font-medium">
                      {item.averageLearnersPercentage}%
                    </div>
                  </button>

                  {/* Tier 3: Low Flyers */}
                  <button
                    type="button"
                    onClick={() => handleOpenStudentTierModal(item, 'LOW_FLYERS')}
                    className={`p-2.5 rounded-xl border transition-all text-center cursor-pointer group ${
                      item.lowFlyersCount > 0
                        ? 'border-rose-300 bg-rose-50 hover:bg-rose-100/80 text-rose-900 ring-1 ring-rose-200'
                        : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
                    }`}
                    title="Click to view students in Low Flyers Tier"
                  >
                    <div className="text-[10px] font-bold text-rose-800 group-hover:underline flex items-center justify-center gap-0.5">
                      {item.lowFlyersCount > 0 && <Flame className="w-2.5 h-2.5 fill-rose-600" />}
                      <span>Low Flyers</span>
                    </div>
                    <div className="text-sm font-bold font-mono text-rose-900 mt-0.5 tabular-nums">
                      {item.lowFlyersCount}
                    </div>
                    <div className="text-[10px] text-rose-700 font-medium">
                      {item.lowFlyersPercentage}%
                    </div>
                  </button>
                </div>

                {/* View Full Subject Manifest Footer Link */}
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-[11px] text-slate-500">
                    {item.isHighChallenge
                      ? 'Action Required: Remedial Clinic'
                      : 'Standard Progress Pace'}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleOpenStudentTierModal(item, 'All')}
                    className="text-purple-700 hover:text-purple-900 font-bold flex items-center gap-1 cursor-pointer text-[11px]"
                  >
                    <span>All Learners</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 5. Exact Student Manifest Modal */}
      {isModalOpen && modalSubject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden text-left">
            {/* Modal Header */}
            <div className="p-6 bg-slate-50 border-b border-slate-200 flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                    {modalSubject.department} · {modalSubject.section}
                  </span>
                  {modalSubject.isHighChallenge && (
                    <span className="text-xs font-bold px-2 py-0.5 rounded bg-rose-100 text-rose-800 border border-rose-300 flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5 fill-rose-600 text-rose-700" />
                      <span>Challenge Bottleneck</span>
                    </span>
                  )}
                </div>

                <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-purple-700" />
                  <span>{modalSubject.subjectName} · Student Tier Manifest</span>
                </h3>

                <p className="text-xs text-slate-500 mt-1">
                  Showing exact names of registered students offering this subject, their continuous assessments (CA1, CA2), terminal exam, and final scores.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-200/60 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Tier Filters Strip */}
            <div className="px-6 py-3 bg-white border-b border-slate-100 flex items-center justify-between gap-3 text-xs flex-wrap">
              <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => handleOpenStudentTierModal(modalSubject, 'All')}
                  className={`px-3 py-1 font-semibold rounded-lg transition-colors cursor-pointer ${
                    modalSelectedTier === 'All'
                      ? 'bg-slate-900 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All ({modalSubject.totalLearners})
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenStudentTierModal(modalSubject, 'HIGH_FLYERS')}
                  className={`px-3 py-1 font-semibold rounded-lg transition-colors cursor-pointer ${
                    modalSelectedTier === 'HIGH_FLYERS'
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'text-emerald-700 hover:bg-emerald-50'
                  }`}
                >
                  High Flyers (≥80% · {modalSubject.highFlyersCount})
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenStudentTierModal(modalSubject, 'AVERAGE_LEARNERS')}
                  className={`px-3 py-1 font-semibold rounded-lg transition-colors cursor-pointer ${
                    modalSelectedTier === 'AVERAGE_LEARNERS'
                      ? 'bg-sky-600 text-white shadow-2xs'
                      : 'text-sky-700 hover:bg-sky-50'
                  }`}
                >
                  Average (50–79% · {modalSubject.averageLearnersCount})
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenStudentTierModal(modalSubject, 'LOW_FLYERS')}
                  className={`px-3 py-1 font-semibold rounded-lg transition-colors cursor-pointer ${
                    modalSelectedTier === 'LOW_FLYERS'
                      ? 'bg-rose-600 text-white shadow-2xs'
                      : 'text-rose-700 hover:bg-rose-50'
                  }`}
                >
                  Low Flyers (&lt;50% · {modalSubject.lowFlyersCount})
                </button>
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-slate-600" />
                <span>Print Manifest</span>
              </button>
            </div>

            {/* Modal Student Table */}
            <div className="p-6 overflow-y-auto flex-1">
              {modalLoading ? (
                <div className="p-12 text-center text-slate-500 space-y-2">
                  <RefreshCw className="w-6 h-6 animate-spin mx-auto text-purple-600" />
                  <div className="text-xs">Loading learner scores and continuous assessment sheets...</div>
                </div>
              ) : modalStudents.length === 0 ? (
                <div className="p-12 text-center text-slate-500 space-y-2">
                  <Users className="w-8 h-8 mx-auto text-slate-400" />
                  <div className="text-sm font-bold text-slate-800">
                    No learners found in the {modalSelectedTier.replace(/_/g, ' ')} tier
                  </div>
                  <div className="text-xs text-slate-400">
                    Select a different performance tier tab above to view other enrolled students.
                  </div>
                </div>
              ) : (
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px]">
                      <th className="py-2.5 px-3">Student Name</th>
                      <th className="py-2.5 px-2">Admission No</th>
                      <th className="py-2.5 px-2">Class</th>
                      <th className="py-2.5 px-2 text-right">CA 1 (20)</th>
                      <th className="py-2.5 px-2 text-right">CA 2 (20)</th>
                      <th className="py-2.5 px-2 text-right">Exam (60)</th>
                      <th className="py-2.5 px-2 text-right">Final Score</th>
                      <th className="py-2.5 px-3 text-right">Tier Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {modalStudents.map((s, idx) => (
                      <tr
                        key={idx}
                        className={`hover:bg-slate-50/70 ${
                          s.tier === 'LOW_FLYERS'
                            ? 'bg-rose-50/20'
                            : s.tier === 'HIGH_FLYERS'
                            ? 'bg-emerald-50/10'
                            : ''
                        }`}
                      >
                        <td className="py-2.5 px-3 font-bold text-slate-900">
                          {s.studentName}
                        </td>
                        <td className="py-2.5 px-2 font-mono text-slate-500 text-[11px]">
                          {s.admissionNo}
                        </td>
                        <td className="py-2.5 px-2 font-semibold text-slate-700">
                          {s.className}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-600">
                          {s.ca1}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-600">
                          {s.ca2}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-600">
                          {s.currentExam}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                          <span
                            className={`font-bold text-xs ${
                              s.finalScore >= 80
                                ? 'text-emerald-700'
                                : s.finalScore < 50
                                ? 'text-rose-700 font-extrabold'
                                : 'text-slate-800'
                            }`}
                          >
                            {s.finalScore}%
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              s.tier === 'HIGH_FLYERS'
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : s.tier === 'LOW_FLYERS'
                                ? 'bg-rose-100 text-rose-800 border border-rose-300'
                                : 'bg-sky-100 text-sky-800 border border-sky-300'
                            }`}
                          >
                            {s.tier === 'HIGH_FLYERS'
                              ? 'High Flyer'
                              : s.tier === 'LOW_FLYERS'
                              ? 'Low Flyer'
                              : 'Average'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
              <div>
                Showing <strong>{modalStudents.length}</strong> enrolled learners for {modalSubject.subjectName}.
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
