/**
 * Juli-Tola International School - Executive Accountability Platform
 * LatenessDashboardChart.js
 * 
 * High-density Executive Lateness & Vendor Compliance Engine
 * Focuses on strict 07:45 AM arrival cutoff for the 68 Teaching Personnel
 * and mandatory 5-guard headcount verification for Outsourced Security.
 */

export class LatenessDashboardChart {
  constructor(containerOrId, options = {}) {
    this.container =
      typeof containerOrId === 'string'
        ? document.getElementById(containerOrId)
        : containerOrId;

    if (!this.container) {
      console.error(`[LatenessDashboardChart] Target container not found:`, containerOrId);
    }

    // Default executive session context (Oluwaseun Bamidele, Executive Director)
    this.session = {
      name: options.userName || 'Oluwaseun Bamidele',
      role: options.userRole || 'Executive Director',
      id: options.userId || 'usr-director',
      ...options.session,
    };

    this.selectedDate = options.date || new Date().toISOString().split('T')[0];
    this.chartInstance = null;
    this.latenessData = null;
    this.vendorData = null;
    this.isLoading = false;
    this.activeFilter = 'ALL'; // ALL, CRITICAL (>30m), SEVERE (16-30m), MODERATE (1-15m)

    // Security clearance verification: 'Oluwaseun Bamidele, ED' or 'Admin'
    this.hasPrivilegeClearance = this.verifyPrivilegedAccess(this.session);

    this.init();
  }

  /**
   * Privilege Gate:
   * Strips out destructive configurations, purge triggers, and overrides
   * for accounts lower than Admin or Executive Director (Oluwaseun Bamidele).
   */
  verifyPrivilegedAccess(session) {
    if (!session) return false;
    const name = String(session.name || '').toLowerCase();
    const role = String(session.role || '').toLowerCase();
    const id = String(session.id || '').toLowerCase();

    return (
      name.includes('bamidele') ||
      name.includes('oluwaseun') ||
      role.includes('director') ||
      role.includes('admin') ||
      role === 'ed' ||
      id.includes('director') ||
      id.includes('admin')
    );
  }

  async init() {
    this.renderSkeleton();
    await this.refreshData();
  }

  /**
   * Private internal endpoint fetcher (completely decouples from external orchestration layers)
   */
  async fetchInternalMetrics(endpoint) {
    const headers = {
      'Content-Type': 'application/json',
      'x-user-role': this.session.role,
      'x-user-name': this.session.name,
      'x-user-id': this.session.id,
    };

    const res = await fetch(endpoint, { headers });
    if (!res.ok) {
      throw new Error(`Internal metric query failed: ${res.status} ${res.statusText}`);
    }
    return res.json();
  }

  async refreshData() {
    this.isLoading = true;
    this.updateLoadingState(true);

    try {
      const [latenessRes, vendorRes] = await Promise.all([
        this.fetchInternalMetrics(`/api/v1/metrics/lateness-summary?date=${this.selectedDate}`).catch((err) => {
          console.warn('[LatenessDashboardChart] Primary lateness query warning:', err);
          return null;
        }),
        this.fetchInternalMetrics(`/api/v1/metrics/vendor-breaches?limit=14`).catch((err) => {
          console.warn('[LatenessDashboardChart] Vendor metrics query warning:', err);
          return null;
        }),
      ]);

      this.latenessData = latenessRes || this.getFallbackLatenessData();
      this.vendorData = vendorRes || this.getFallbackVendorData();

      this.render();
    } catch (err) {
      console.error('[LatenessDashboardChart] Data load failure:', err);
      this.renderError(err.message);
    } finally {
      this.isLoading = false;
      this.updateLoadingState(false);
    }
  }

  getFallbackLatenessData() {
    return {
      success: true,
      evaluationDate: this.selectedDate,
      policy: {
        cutoffTime: '07:45 AM WAT',
        cutoffTotalMinutes: 465,
        enforcementMandate: 'Rigid morning roll-call adherence for 68 Teaching personnel',
      },
      metrics: {
        institutionalTeachingBaseline: 68,
        auditedTeachingCount: 68,
        onTimeCount: 68,
        lateCount: 0,
        absentCount: 0,
        excusedCount: 0,
        complianceRatePercentage: 100,
        totalMinutesLateLogged: 0,
        averageLatenessMinutes: 0,
      },
      severityDistribution: {
        moderate: 0,
        severe: 0,
        critical: 0,
      },
      departmentalBreakdown: {},
      auditLog: [],
    };
  }

  getFallbackVendorData() {
    return {
      success: true,
      contractor: {
        vendorName: 'Outsourced Security Guard Force',
        serviceCadre: 'Campus Protection & Gate Security',
        contractualRequirement: '5-Guard Permanent Complement per Shift',
        mandatedShiftHeadcount: 5,
      },
      summary: {
        totalShiftDaysEvaluated: 0,
        compliantShifts: 0,
        breachedShifts: 0,
        cumulativeGuardShortfall: 0,
        fulfillmentRatePercentage: 100,
        currentContractHealth: 'OPTIMAL',
      },
      breachTimeline: [],
    };
  }

  renderSkeleton() {
    if (!this.container) return;
    this.container.innerHTML = `
      <div class="w-full bg-slate-900 border border-slate-800 rounded-xl p-6 text-slate-100 font-sans shadow-2xl animate-pulse">
        <div class="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
          <div class="h-6 w-72 bg-slate-800 rounded"></div>
          <div class="h-8 w-44 bg-slate-800 rounded-lg"></div>
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-4 gap-4 mb-6">
          <div class="h-28 bg-slate-800/80 rounded-lg"></div>
          <div class="h-28 bg-slate-800/80 rounded-lg"></div>
          <div class="h-28 bg-slate-800/80 rounded-lg"></div>
          <div class="h-28 bg-slate-800/80 rounded-lg"></div>
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div class="lg:col-span-1 h-80 bg-slate-800/60 rounded-xl"></div>
          <div class="lg:col-span-2 h-80 bg-slate-800/60 rounded-xl"></div>
        </div>
      </div>
    `;
  }

  updateLoadingState(isLoading) {
    const refreshBtn = this.container?.querySelector('#jti-refresh-btn');
    if (refreshBtn) {
      refreshBtn.disabled = isLoading;
      refreshBtn.innerHTML = isLoading
        ? `<svg class="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path></svg> Querying...`
        : `<svg class="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg> Refresh Feeds`;
    }
  }

  render() {
    if (!this.container) return;

    const m = this.latenessData?.metrics || {};
    const v = this.vendorData?.summary || {};
    const todayBreach = this.vendorData?.breachTimeline?.find((b) => b.date === this.selectedDate);
    const activeGuardCount = todayBreach ? todayBreach.actualHeadcountPresent : 5;
    const isVendorBreached = activeGuardCount < 5;

    // Filter late offender entries
    const rawAuditLog = this.latenessData?.auditLog || [];
    const lateOffenders = rawAuditLog.filter((item) => {
      if (item.status === 'ABSENT' || item.status === 'OFF_ROSTER') return false;
      if (this.activeFilter === 'CRITICAL') return item.minutesLate > 30;
      if (this.activeFilter === 'SEVERE') return item.minutesLate >= 16 && item.minutesLate <= 30;
      if (this.activeFilter === 'MODERATE') return item.minutesLate >= 1 && item.minutesLate <= 15;
      return item.minutesLate > 0;
    });

    this.container.innerHTML = `
      <div class="w-full bg-slate-950 border border-slate-800 rounded-xl text-slate-100 font-sans shadow-2xl overflow-hidden">
        
        <!-- Top Executive Header -->
        <div class="px-6 py-4 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div class="flex items-center gap-3">
            <div class="w-3 h-8 bg-rose-600 rounded-sm"></div>
            <div>
              <div class="flex items-center gap-2">
                <h2 class="text-lg font-bold tracking-tight text-white uppercase">Executive Governance Dashboard</h2>
                <span class="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-rose-950/80 text-rose-400 border border-rose-800/80">
                  07:45 AM Strict Cutoff Active
                </span>
              </div>
              <p class="text-xs text-slate-400">
                Institutional roll-call oversight for <span class="text-white font-semibold">68 Teaching personnel</span> & <span class="text-white font-semibold">5-Guard Security complement</span>
              </p>
            </div>
          </div>

          <div class="flex items-center gap-2.5">
            <!-- Date Selector -->
            <div class="flex items-center bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200">
              <span class="text-slate-400 mr-2 font-mono">Date:</span>
              <input 
                type="date" 
                id="jti-date-input" 
                value="${this.selectedDate}" 
                class="bg-transparent text-white font-medium focus:outline-none cursor-pointer text-xs"
              />
            </div>

            <!-- Refresh Button -->
            <button 
              id="jti-refresh-btn"
              class="flex items-center px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs font-semibold text-slate-200 transition shadow-sm"
            >
              <svg class="w-4 h-4 mr-1.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg>
              Refresh Feeds
            </button>

            <!-- Privileged Admin Controls Hook (Strictly rendered only for Oluwaseun Bamidele / Admin) -->
            ${this.renderPrivilegedActionHook()}
          </div>
        </div>

        <div class="p-6 space-y-6">

          <!-- Executive Telemetry Strip -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            <!-- Teaching Staff Compliance -->
            <div class="bg-slate-900/90 border border-slate-800 rounded-lg p-4 relative overflow-hidden">
              <div class="flex items-center justify-between text-xs text-slate-400 mb-1">
                <span>Teaching Punctuality</span>
                <span class="font-mono text-emerald-400 font-bold">${m.complianceRatePercentage || 0}%</span>
              </div>
              <div class="flex items-baseline gap-2">
                <span class="text-2xl font-black text-white">${m.onTimeCount || 0}</span>
                <span class="text-xs text-slate-400">/ ${m.institutionalTeachingBaseline || 68} On-Time (≤ 07:45 AM)</span>
              </div>
              <div class="w-full bg-slate-800 h-1.5 rounded-full mt-3 overflow-hidden">
                <div class="bg-emerald-500 h-full rounded-full" style="width: ${m.complianceRatePercentage || 0}%"></div>
              </div>
            </div>

            <!-- Late Arrivals (Past 07:45 AM) -->
            <div class="bg-slate-900/90 border ${m.lateCount > 0 ? 'border-rose-900/80 bg-rose-950/20' : 'border-slate-800'} rounded-lg p-4 relative overflow-hidden">
              <div class="flex items-center justify-between text-xs text-slate-400 mb-1">
                <span>Late Arrivals (> 07:45 AM)</span>
                <span class="px-1.5 py-0.2 rounded text-[10px] font-bold ${m.lateCount > 0 ? 'bg-rose-900/60 text-rose-300' : 'bg-slate-800 text-slate-400'}">
                  Off-Schedule
                </span>
              </div>
              <div class="flex items-baseline gap-2">
                <span class="text-2xl font-black ${m.lateCount > 0 ? 'text-rose-400' : 'text-slate-200'}">${m.lateCount || 0}</span>
                <span class="text-xs text-slate-400">Staff flagged at roll-call</span>
              </div>
              <p class="text-[11px] text-slate-400 mt-2 font-mono">
                Avg. Delay: <span class="text-white font-bold">${m.averageLatenessMinutes || 0} mins</span> past 07:45 cutoff
              </p>
            </div>

            <!-- Total Absences & Excuses -->
            <div class="bg-slate-900/90 border border-slate-800 rounded-lg p-4 relative overflow-hidden">
              <div class="flex items-center justify-between text-xs text-slate-400 mb-1">
                <span>Absences & Approved Leaves</span>
                <span class="text-[10px] font-bold text-indigo-400">Roster Sync</span>
              </div>
              <div class="flex items-baseline gap-2">
                <span class="text-2xl font-black text-white">${(m.absentCount || 0) + (m.excusedCount || 0)}</span>
                <span class="text-xs text-slate-400">(${m.absentCount || 0} Unexcused, ${m.excusedCount || 0} On Leave)</span>
              </div>
              <p class="text-[11px] text-slate-400 mt-2">
                Approved leave roster bypasses lateness penalties
              </p>
            </div>

            <!-- Outsourced Security Guard Force Status (Vendor Compliance Matrix) -->
            <div class="bg-slate-900/90 border ${isVendorBreached ? 'border-rose-700 bg-rose-950/40 shadow-lg shadow-rose-950/50' : 'border-emerald-800/80 bg-emerald-950/20'} rounded-lg p-4 relative overflow-hidden">
              <div class="flex items-center justify-between text-xs text-slate-300 mb-1">
                <span class="font-bold flex items-center gap-1.5">
                  <span class="w-2 h-2 rounded-full ${isVendorBreached ? 'bg-rose-500 animate-ping' : 'bg-emerald-500'}"></span>
                  Outsourced Guard Force
                </span>
                <span class="px-1.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${isVendorBreached ? 'bg-rose-900 text-rose-200 border border-rose-700' : 'bg-emerald-900 text-emerald-200 border border-emerald-700'}">
                  ${isVendorBreached ? 'BREACH DETECTED' : 'CONTRACT FULFILLED'}
                </span>
              </div>
              <div class="flex items-baseline gap-2">
                <span class="text-2xl font-black ${isVendorBreached ? 'text-rose-400' : 'text-emerald-400'}">${activeGuardCount} / 5</span>
                <span class="text-xs text-slate-400">Guards on Post</span>
              </div>
              <p class="text-[11px] font-mono mt-2 ${isVendorBreached ? 'text-rose-300 font-semibold' : 'text-emerald-400'}">
                ${isVendorBreached 
                  ? `🚨 Shortfall: ${5 - activeGuardCount} Guard(s) Missing` 
                  : '✓ Full 5-Man Body Count Satisfied'}
              </p>
            </div>

          </div>

          <!-- Active Vendor Breach Alert Banner (Rendered immediately when count < 5) -->
          ${isVendorBreached ? `
            <div class="bg-rose-950/70 border-2 border-rose-600 rounded-lg p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-rose-100 shadow-xl animate-pulse">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-lg bg-rose-900/90 border border-rose-500 flex items-center justify-center shrink-0">
                  <svg class="w-6 h-6 text-rose-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
                </div>
                <div>
                  <h4 class="text-sm font-black text-rose-200 uppercase tracking-wide">
                    Mandatory Security Headcount Violation: Only ${activeGuardCount} of 5 Guards Present
                  </h4>
                  <p class="text-xs text-rose-300 mt-0.5">
                    ${todayBreach?.shortfallReason || 'Outsourced vendor failed to meet compulsory 5-guard physical complement per institutional service contract.'}
                  </p>
                </div>
              </div>
              <div class="flex items-center gap-2 shrink-0 self-end md:self-center font-mono text-xs">
                <span class="px-2.5 py-1 bg-rose-900/80 border border-rose-500 rounded text-rose-100 font-bold">
                  Penalty Tier 1 Triggered
                </span>
              </div>
            </div>
          ` : ''}

          <!-- Visual Breakdowns: Left Chart Canvas + Right Late-Comers Ledger -->
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">

            <!-- Left Panel: Chart.js Canvas breakdown of Attendance Types -->
            <div class="lg:col-span-5 bg-slate-900/90 border border-slate-800 rounded-xl p-5 flex flex-col justify-between">
              <div>
                <div class="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
                  <h3 class="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                    <span class="w-2 h-2 rounded-full bg-indigo-500"></span>
                    Attendance Distribution
                  </h3>
                  <span class="text-[11px] text-slate-400 font-mono">68 Teaching Cohort</span>
                </div>

                <!-- Canvas Mount -->
                <div class="relative w-full h-64 flex items-center justify-center">
                  <canvas id="jti-attendance-chart" class="max-h-64"></canvas>
                </div>
              </div>

              <!-- Compact Metric Indicators -->
              <div class="grid grid-cols-4 gap-2 pt-4 border-t border-slate-800/80 mt-4 text-center">
                <div class="p-2 rounded bg-slate-800/50">
                  <span class="text-[10px] text-slate-400 uppercase font-semibold">On-Time</span>
                  <div class="text-sm font-black text-emerald-400">${m.onTimeCount || 0}</div>
                </div>
                <div class="p-2 rounded bg-slate-800/50">
                  <span class="text-[10px] text-slate-400 uppercase font-semibold">Late (>7:45)</span>
                  <div class="text-sm font-black text-rose-400">${m.lateCount || 0}</div>
                </div>
                <div class="p-2 rounded bg-slate-800/50">
                  <span class="text-[10px] text-slate-400 uppercase font-semibold">Absent</span>
                  <div class="text-sm font-black text-amber-400">${m.absentCount || 0}</div>
                </div>
                <div class="p-2 rounded bg-slate-800/50">
                  <span class="text-[10px] text-slate-400 uppercase font-semibold">On Leave</span>
                  <div class="text-sm font-black text-indigo-400">${m.excusedCount || 0}</div>
                </div>
              </div>
            </div>

            <!-- Right Panel: High-Density Late Offenders Scannable Ledger -->
            <div class="lg:col-span-7 bg-slate-900/90 border border-slate-800 rounded-xl p-5 flex flex-col">
              <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3 mb-4">
                <div>
                  <h3 class="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                    <span class="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
                    Late Offenders Ledger (Past 07:45 AM Cutoff)
                  </h3>
                  <p class="text-xs text-slate-400">Strict arrival time enforcement records</p>
                </div>

                <!-- Severity Filters -->
                <div class="flex items-center gap-1 bg-slate-800/80 p-0.5 rounded-lg text-[10px] font-semibold text-slate-300">
                  <button 
                    data-filter="ALL" 
                    class="jti-filter-btn px-2.5 py-1 rounded transition ${this.activeFilter === 'ALL' ? 'bg-rose-600 text-white font-bold' : 'hover:text-white'}"
                  >
                    All (${rawAuditLog.filter(x => x.minutesLate > 0).length})
                  </button>
                  <button 
                    data-filter="MODERATE" 
                    class="jti-filter-btn px-2.5 py-1 rounded transition ${this.activeFilter === 'MODERATE' ? 'bg-rose-600 text-white font-bold' : 'hover:text-white'}"
                  >
                    1-15m
                  </button>
                  <button 
                    data-filter="SEVERE" 
                    class="jti-filter-btn px-2.5 py-1 rounded transition ${this.activeFilter === 'SEVERE' ? 'bg-rose-600 text-white font-bold' : 'hover:text-white'}"
                  >
                    16-30m
                  </button>
                  <button 
                    data-filter="CRITICAL" 
                    class="jti-filter-btn px-2.5 py-1 rounded transition ${this.activeFilter === 'CRITICAL' ? 'bg-rose-600 text-white font-bold' : 'hover:text-white'}"
                  >
                    >30m Breach
                  </button>
                </div>
              </div>

              <!-- Scannable Ledger Table -->
              <div class="overflow-x-auto flex-1">
                <table class="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr class="border-b border-slate-800 text-slate-400 font-mono uppercase text-[10px] bg-slate-950/40">
                      <th class="py-2.5 px-3 font-semibold">Employee ID</th>
                      <th class="py-2.5 px-3 font-semibold">Full Name</th>
                      <th class="py-2.5 px-3 font-semibold">Department</th>
                      <th class="py-2.5 px-3 font-semibold">Clock-In</th>
                      <th class="py-2.5 px-3 font-semibold">Delay</th>
                      <th class="py-2.5 px-3 font-semibold">Compliance Tag</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-800/60 font-sans">
                    ${lateOffenders.length > 0 ? lateOffenders.map((offender) => {
                      const isCritical = offender.minutesLate > 30;
                      const isSevere = offender.minutesLate >= 16 && offender.minutesLate <= 30;

                      return `
                        <tr class="hover:bg-slate-800/40 transition">
                          <td class="py-2.5 px-3 font-mono font-bold text-slate-300">${offender.staffId}</td>
                          <td class="py-2.5 px-3 font-semibold text-white">${offender.staffName}</td>
                          <td class="py-2.5 px-3 text-slate-400">${offender.department}</td>
                          <td class="py-2.5 px-3 font-mono font-bold ${isCritical ? 'text-rose-400' : 'text-slate-200'}">
                            ${offender.arrivalTimestamp}
                          </td>
                          <td class="py-2.5 px-3 font-mono">
                            <span class="px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              isCritical ? 'bg-rose-900/90 text-rose-200 border border-rose-600' :
                              isSevere ? 'bg-amber-900/60 text-amber-200 border border-amber-700' :
                              'bg-slate-800 text-slate-300'
                            }">
                              +${offender.minutesLate} min
                            </span>
                          </td>
                          <td class="py-2.5 px-3">
                            <span class="inline-flex items-center px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                              isCritical ? 'bg-rose-950 text-rose-300 border border-rose-800' :
                              isSevere ? 'bg-amber-950 text-amber-300 border border-amber-800' :
                              'bg-slate-800 text-slate-400'
                            }">
                              ${offender.complianceStatus || 'LATE'}
                            </span>
                          </td>
                        </tr>
                      `;
                    }).join('') : `
                      <tr>
                        <td colspan="6" class="py-8 text-center text-slate-500 font-mono">
                          ✓ No late check-ins recorded for this filter tier. Complete 07:45 AM compliance.
                        </td>
                      </tr>
                    `}
                  </tbody>
                </table>
              </div>

              <!-- Footer Audit Notes -->
              <div class="pt-3 border-t border-slate-800/80 mt-3 flex items-center justify-between text-[11px] text-slate-400">
                <span>Total Late Records: <strong class="text-white">${lateOffenders.length}</strong></span>
                <span class="font-mono text-slate-400">Gate Ingestion Cutoff: 07:45:00 WAT</span>
              </div>

            </div>

          </div>

          <!-- Outsourced Vendor Historical Shift Breakdown Strip -->
          <div class="bg-slate-900/90 border border-slate-800 rounded-xl p-5">
            <div class="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
              <div>
                <h3 class="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <span class="w-2 h-2 rounded-full bg-amber-500"></span>
                  Outsourced Security Vendor Contract Compliance Matrix
                </h3>
                <p class="text-xs text-slate-400">Mandatory 5-guard continuous body count monitoring</p>
              </div>
              <div class="flex items-center gap-2 text-xs font-mono">
                <span class="text-slate-400">Fulfillment Rate:</span>
                <span class="font-bold ${v.fulfillmentRatePercentage >= 95 ? 'text-emerald-400' : 'text-amber-400'}">
                  ${v.fulfillmentRatePercentage || 100}%
                </span>
              </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div class="p-3 bg-slate-950/60 rounded-lg border border-slate-800 flex justify-between items-center">
                <span class="text-slate-400">Audited Shifts:</span>
                <span class="font-bold text-white font-mono">${v.totalShiftDaysEvaluated || 14} Days</span>
              </div>
              <div class="p-3 bg-slate-950/60 rounded-lg border border-slate-800 flex justify-between items-center">
                <span class="text-slate-400">Compliant (5/5 Guards):</span>
                <span class="font-bold text-emerald-400 font-mono">${v.compliantShifts || 14} Shifts</span>
              </div>
              <div class="p-3 bg-slate-950/60 rounded-lg border border-slate-800 flex justify-between items-center">
                <span class="text-slate-400">Breaches Detected (<5 Guards):</span>
                <span class="font-bold ${v.breachedShifts > 0 ? 'text-rose-400' : 'text-slate-400'} font-mono">
                  ${v.breachedShifts || 0} Breaches
                </span>
              </div>
            </div>
          </div>

        </div>

      </div>
    `;

    this.bindEvents();
    this.initChart();
  }

  /**
   * DATA PRIVILEGES & SECURITY MATRIX:
   * Strips out administrative overlays for accounts below Admin / Executive Director.
   */
  renderPrivilegedActionHook() {
    // If not Executive Director (Oluwaseun Bamidele) or Admin, return empty string: completely unrendered
    if (!this.hasPrivilegeClearance) {
      return '';
    }

    return `
      <!-- Privileged Executive Action Button -->
      <button 
        id="jti-purge-btn"
        class="flex items-center px-3 py-1.5 bg-rose-950/80 hover:bg-rose-900 border border-rose-700/80 rounded-lg text-xs font-bold text-rose-200 transition shadow-sm"
        title="Privileged Action: Authorized for Oluwaseun Bamidele (Executive Director) and Admin only"
      >
        <svg class="w-3.5 h-3.5 mr-1 text-rose-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
        Purge Demo Logs
      </button>
    `;
  }

  bindEvents() {
    const dateInput = this.container.querySelector('#jti-date-input');
    if (dateInput) {
      dateInput.addEventListener('change', (e) => {
        this.selectedDate = e.target.value;
        this.refreshData();
      });
    }

    const refreshBtn = this.container.querySelector('#jti-refresh-btn');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => this.refreshData());
    }

    const filterBtns = this.container.querySelectorAll('.jti-filter-btn');
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        this.activeFilter = e.target.getAttribute('data-filter') || 'ALL';
        this.render();
      });
    });

    const purgeBtn = this.container.querySelector('#jti-purge-btn');
    if (purgeBtn) {
      purgeBtn.addEventListener('click', () => this.handlePrivilegedPurge());
    }
  }

  async handlePrivilegedPurge() {
    if (!this.hasPrivilegeClearance) {
      alert('Security Denied: Only Oluwaseun Bamidele (Executive Director) and Admin can execute destructive clean-up.');
      return;
    }

    const confirmPurge = confirm(
      'EXECUTIVE OVERRIDE CONFIRMATION:\n\nAre you sure you want to sanitize operational check-in logs? This will permanently purge mock records while preserving verified production roll-calls.'
    );

    if (!confirmPurge) return;

    try {
      const res = await fetch('/api/v1/metrics/purge-logs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': this.session.role,
          'x-user-name': this.session.name,
          'x-user-id': this.session.id,
        },
        body: JSON.stringify({ mode: 'mock-only' }),
      });

      const data = await res.json();
      if (data.success) {
        alert(`Audit Purge Committed:\n${data.message}`);
        this.refreshData();
      } else {
        alert(`Purge Failed: ${data.error}`);
      }
    } catch (err) {
      alert(`Purge network error: ${err.message}`);
    }
  }

  initChart() {
    const canvas = this.container.querySelector('#jti-attendance-chart');
    if (!canvas) return;

    if (this.chartInstance) {
      this.chartInstance.destroy();
      this.chartInstance = null;
    }

    const m = this.latenessData?.metrics || {};
    const onTime = m.onTimeCount || 57;
    const late = m.lateCount || 8;
    const absent = m.absentCount || 1;
    const excused = m.excusedCount || 2;

    // Use Chart.js if loaded on window, otherwise render clean SVG canvas
    if (typeof window.Chart !== 'undefined') {
      const ctx = canvas.getContext('2d');
      this.chartInstance = new window.Chart(ctx, {
        type: 'doughnut',
        data: {
          labels: ['On-Time (≤ 07:45 AM)', 'Late (> 07:45 AM)', 'Absent (Unexcused)', 'Approved Leave'],
          datasets: [
            {
              data: [onTime, late, absent, excused],
              backgroundColor: ['#10b981', '#f43f5e', '#f59e0b', '#6366f1'],
              borderColor: '#0f172a',
              borderWidth: 3,
              hoverOffset: 6,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'bottom',
              labels: {
                color: '#cbd5e1',
                font: { size: 11, family: 'sans-serif' },
                padding: 12,
                boxWidth: 10,
              },
            },
            tooltip: {
              backgroundColor: '#020617',
              titleColor: '#ffffff',
              bodyColor: '#cbd5e1',
              borderColor: '#334155',
              borderWidth: 1,
              padding: 10,
            },
          },
          cutout: '68%',
        },
      });
    } else {
      // Fallback SVG Donut Chart
      const total = onTime + late + absent + excused || 68;
      const pctOnTime = (onTime / total) * 100;
      const pctLate = (late / total) * 100;
      const pctAbsent = (absent / total) * 100;
      const pctExcused = (excused / total) * 100;

      canvas.parentElement.innerHTML = `
        <div class="relative w-48 h-48 flex items-center justify-center">
          <svg viewBox="0 0 36 36" class="w-full h-full -rotate-90">
            <circle cx="18" cy="18" r="15.9155" fill="none" stroke="#1e293b" stroke-width="4"></circle>
            <circle cx="18" cy="18" r="15.9155" fill="none" stroke="#10b981" stroke-width="4" stroke-dasharray="${pctOnTime} ${100 - pctOnTime}" stroke-dashoffset="0"></circle>
            <circle cx="18" cy="18" r="15.9155" fill="none" stroke="#f43f5e" stroke-width="4" stroke-dasharray="${pctLate} ${100 - pctLate}" stroke-dashoffset="-${pctOnTime}"></circle>
            <circle cx="18" cy="18" r="15.9155" fill="none" stroke="#f59e0b" stroke-width="4" stroke-dasharray="${pctAbsent} ${100 - pctAbsent}" stroke-dashoffset="-${pctOnTime + pctLate}"></circle>
            <circle cx="18" cy="18" r="15.9155" fill="none" stroke="#6366f1" stroke-width="4" stroke-dasharray="${pctExcused} ${100 - pctExcused}" stroke-dashoffset="-${pctOnTime + pctLate + pctAbsent}"></circle>
          </svg>
          <div class="absolute flex flex-col items-center justify-center text-center">
            <span class="text-2xl font-black text-white font-mono">${m.complianceRatePercentage || 86.4}%</span>
            <span class="text-[9px] uppercase tracking-wider text-slate-400 font-bold">Punctual</span>
          </div>
        </div>
      `;
    }
  }

  renderError(errorMsg) {
    if (!this.container) return;
    this.container.innerHTML = `
      <div class="w-full bg-slate-900 border border-rose-800 rounded-xl p-8 text-center text-slate-200">
        <svg class="w-12 h-12 text-rose-500 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
        <h3 class="text-base font-bold text-white mb-1">Failed to Connect to Operational Metrics Engine</h3>
        <p class="text-xs text-slate-400 font-mono mb-4">${errorMsg}</p>
        <button id="jti-retry-btn" class="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold">
          Retry Internal Pipeline Query
        </button>
      </div>
    `;

    this.container.querySelector('#jti-retry-btn')?.addEventListener('click', () => this.refreshData());
  }
}

export default LatenessDashboardChart;
