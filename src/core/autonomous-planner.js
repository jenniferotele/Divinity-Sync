const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);

const toDate = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T12:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return null;
  return date;
};

const iso = date => date.toISOString().slice(0, 10);
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const unique = value => [...new Set(value)];

function recentDates(today, days) {
  const end = toDate(today);
  if (!end) throw new TypeError('Planning today must use YYYY-MM-DD');
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(end);
    date.setUTCDate(date.getUTCDate() - (days - index - 1));
    return iso(date);
  });
}

function weekdayLabel(date) {
  return new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' }).format(toDate(date));
}

export function analyzeCompletionPatterns(state, { today = iso(new Date()), windowDays = 28 } = {}) {
  if (!isRecord(state)) throw new TypeError('Pattern analysis requires a profile state');
  if (!Number.isSafeInteger(windowDays) || windowDays < 7 || windowDays > 365) {
    throw new RangeError('Pattern window must be an integer from 7 to 365');
  }
  const dates = recentDates(today, windowDays);
  const done = isRecord(state.done) ? state.done : {};
  const tasks = isRecord(state.lists) ? Object.values(state.lists).flat().filter(item => isRecord(item)) : [];
  const taskIds = new Map(tasks.map(task => [task.id, task]));

  const routineStats = new Map();
  for (const date of dates) {
    const entries = isRecord(done[date]) ? done[date] : {};
    for (const [taskId, label] of Object.entries(entries)) {
      const key = taskId;
      if (!routineStats.has(key)) routineStats.set(key, {
        id: taskId,
        label: typeof label === 'string' ? label : taskIds.get(taskId)?.text || 'Saved habit',
        completed: 0,
        weekdays: {}
      });
      const stat = routineStats.get(key);
      stat.completed++;
      const weekday = weekdayLabel(date);
      stat.weekdays[weekday] = (stat.weekdays[weekday] || 0) + 1;
    }
  }

  const completionRate = [];
  for (const date of dates) {
    const entries = isRecord(done[date]) ? done[date] : {};
    completionRate.push({ date, completed: Object.keys(entries).length });
  }
  const weekAverages = [];
  for (let start = 0; start < completionRate.length; start += 7) {
    const week = completionRate.slice(start, start + 7);
    weekAverages.push(week.reduce((sum, day) => sum + day.completed, 0) / week.length);
  }

  const bestWindows = [...routineStats.values()].map(stat => {
    const ranked = Object.entries(stat.weekdays).sort((a, b) =>
      b[1] - a[1] || a[0].localeCompare(b[0]));
    return {
      id: stat.id,
      label: stat.label,
      completed: stat.completed,
      rate: clamp(stat.completed / windowDays, 0, 1),
      bestDay: ranked[0]?.[0] || null
    };
  }).sort((a, b) => b.rate - a.rate || b.completed - a.completed);

  const currentWeek = completionRate.slice(-7);
  const previousWeek = completionRate.slice(-14, -7);
  const currentAverage = currentWeek.reduce((sum, day) => sum + day.completed, 0) / 7;
  const previousAverage = previousWeek.length
    ? previousWeek.reduce((sum, day) => sum + day.completed, 0) / previousWeek.length
    : currentAverage;
  const sevenDayDrop = previousAverage > 0
    ? clamp((previousAverage - currentAverage) / previousAverage, 0, 1)
    : 0;

  const missedDays = dates.filter(date => Object.keys(isRecord(done[date]) ? done[date] : {}).length === 0).length;
  return {
    windowDays,
    today,
    completionRate,
    weekAverages,
    currentWeekAverage: currentAverage,
    previousWeekAverage: previousAverage,
    sevenDayDrop,
    missedDays,
    consistency: clamp(1 - missedDays / windowDays, 0, 1),
    bestWindows
  };
}

export function calculateEfficiencyScore(state, patterns) {
  if (!isRecord(state) || !isRecord(patterns)) throw new TypeError('Efficiency requires state and patterns');

  const missions = Array.isArray(state.missions) ? state.missions : [];
  const openMissions = missions.filter(mission => mission?.status === 'open');
  const doneMissions = missions.filter(mission => mission?.status === 'done');
  const missionRate = missions.length
    ? doneMissions.length / missions.length
    : 1;

  const scheduledEntries = [...Object.values(isRecord(state.done) ? state.done : {})]
    .reduce((sum, entries) => sum + Object.keys(isRecord(entries) ? entries : {}).length, 0);
  const capacity = openMissions.length + scheduledEntries;
  const overloadRatio = openMissions.length > 3
    ? clamp(openMissions.length / 3, 1, 2)
    : 1;

  const tasks = isRecord(state.lists) ? Object.values(state.lists).flat() : [];
  const completedToday = Object.keys(isRecord(state.done?.[patterns.today]) ? state.done[patterns.today] : {}).length;
  const routineScore = clamp(patterns.consistency * 45, 0, 45);
  const missionScore = clamp(missionRate * 25, 0, 25);
  const todayScore = tasks.length
    ? clamp(completedToday / Math.max(1, tasks.length) * 20, 0, 20)
    : 12;
  const balanceScore = clamp(10 / overloadRatio, 0, 10);
  const score = Math.round(clamp(routineScore + missionScore + todayScore + balanceScore, 0, 100));

  const missingWindow = patterns.bestWindows.slice(0, 3).filter(window => window.rate > 0);
  const top = clamp(score, 0, 100);
  const stateName = top >= 85 ? 'thriving'
    : top >= 65 ? 'steady'
      : top >= 40 ? 'rebuilding'
        : 'reset';

  return {
    score,
    stateName,
    components: {
      consistency: Math.round(routineScore),
      missions: Math.round(missionScore),
      today: Math.round(todayScore),
      balance: Math.round(balanceScore)
    },
    openMissionCount: openMissions.length,
    completedToday,
    scheduledTasks: tasks.length,
    overloadRatio,
    capacity,
    bestWindows: missingWindow
  };
}

export function createAutonomousPlan(state, options = {}) {
  if (!isRecord(state)) throw new TypeError('Autonomous planning requires a profile state');
  const today = typeof options.today === 'string' ? options.today : iso(new Date());
  const patterns = analyzeCompletionPatterns(state, { today, windowDays: options.windowDays || 28 });
  const efficiency = calculateEfficiencyScore(state, patterns);

  const tasks = isRecord(state.lists) ? Object.values(state.lists).flat() : [];
  const doneToday = isRecord(state.done?.[today]) ? state.done[today] : {};
  const openTasks = tasks.filter(task => isRecord(task) && !doneToday[task.id]);
  const missions = Array.isArray(state.missions) ? state.missions : [];
  const openMissions = missions.filter(mission => mission?.status === 'open');
  const adaptation = isRecord(options.adaptation) ? options.adaptation : {};
  const missionLimit = Number.isSafeInteger(adaptation.missionLimit)
    ? adaptation.missionLimit
    : 2;

  const actions = [];
  const add = (id, title, reason, destination, priority) =>
    actions.push({ id, title, reason, destination, priority });

  if (efficiency.score < 40) {
    add('reset-one-step', 'Reset with one doable action',
      `Your efficiency score is ${efficiency.score}/100. Choose one small action instead of restarting everything.`,
      'Today', 0);
  }
  if (patterns.sevenDayDrop >= 0.35 || patterns.missedDays >= patterns.windowDays * 0.65) {
    add('protect-recovery', 'Protect recovery before expansion',
      `The last week is ${Math.round(patterns.sevenDayDrop * 100)}% lower than the previous week, or several recent days were missed. A smaller plan is the efficient plan.`,
      'Today', 1);
  }
  if (openMissions.length > missionLimit) {
    add('limit-missions', `Keep ${missionLimit} mission${missionLimit === 1 ? '' : 's'} active`,
      `${openMissions.length} missions are open. Your saved Psyche pacing recommends ${missionLimit}; leave the rest visible, but pause or reschedule the extra work.`,
      'Missions', 2);
  }
  if (openTasks.length) {
    const nextTask = openTasks[0];
    const title = typeof nextTask.text === 'string' && nextTask.text.trim()
      ? nextTask.text.trim()
      : 'One small next task';
    add(`next-task:${nextTask.id || title}`, `Start: ${title}`,
      efficiency.stateName === 'reset'
        ? 'This is the smallest saved next task; stopping after it is a valid success.'
        : 'This is the first open task on your Today checklist.',
      'Today', 3);
  }
  if (efficiency.bestWindows.length) {
    const best = efficiency.bestWindows[0];
    add(`best-day:${best.id}`, `Match “${best.label}” to ${best.bestDay || 'your strongest day'}`,
      `It has been completed ${best.completed} times in this ${patterns.windowDays}-day window. Use the strongest weekday as a planning anchor.`,
      'Today', 4);
  }

  if (!actions.length) {
    add('steady-path', 'Keep the day light and consistent',
      `Your score is ${efficiency.score}/100 and no urgent overload or drop-off is detected.`,
      'Today', 10);
  }

  const sorted = actions.sort((a, b) => a.priority - b.priority || a.id.localeCompare(b.id)).slice(0, 5);
  return {
    efficiency,
    patterns: {
      today,
      windowDays: patterns.windowDays,
      sevenDayDrop: patterns.sevenDayDrop,
      missedDays: patterns.missedDays,
      consistency: patterns.consistency,
      bestWindows: efficiency.bestWindows
    },
    actions: sorted.map(({ priority, ...action }) => action),
    recoveryMode: efficiency.score < 40 || patterns.sevenDayDrop >= 0.35 || patterns.missedDays >= patterns.windowDays * 0.65
  };
}
