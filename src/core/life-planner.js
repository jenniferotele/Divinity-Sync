const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const validDate = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};
const cleanText = value => typeof value === 'string' ? value.trim().slice(0, 120) : '';
const daysFromToday = (date, today) =>
  Math.round((Date.parse(`${date}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 86400000);

function list(value, name) {
  if (!Array.isArray(value)) throw new TypeError(`${name} must be a list`);
  return value;
}

export function buildLifePlan({
  today,
  focus = [],
  tasks = [],
  missions = [],
  bills = [],
  groceries = [],
  appointments = [],
  adaptation = null,
  wellness = [],
  study = [],
  career = [],
  relationships = [],
  legacy = [],
  safeToSpend = 0
} = {}) {
  if (!validDate(today)) throw new TypeError('Plan date must use YYYY-MM-DD');
  if (!Number.isFinite(safeToSpend)) throw new TypeError('Safe-to-spend must be a finite number');
  for (const [value, name] of [
    [focus, 'Focus areas'], [tasks, 'Tasks'], [missions, 'Missions'],
    [bills, 'Bills'], [groceries, 'Groceries'], [appointments, 'Appointments']
    ,[wellness, 'Wellness'], [study, 'Study'], [career, 'Career'],
    [relationships, 'Relationships'], [legacy, 'Legacy']
  ]) list(value, name);

  const suggestions = [];
  const add = (id, title, reason, destination, priority) =>
    suggestions.push({ id, title, reason, destination, priority });

  if (safeToSpend < 0) {
    add('protect-budget', 'Give essentials first place',
      'Your saved bill and grocery estimates are higher than the money currently available. Review the numbers before optional spending.',
      'Money', 0);
  }

  const dueBills = bills
    .filter(bill => isRecord(bill) && validDate(bill.due) && daysFromToday(bill.due, today) <= 7
      && typeof bill.amount === 'number' && bill.amount >= 0)
    .sort((a, b) => a.due.localeCompare(b.due));
  if (dueBills.length) {
    add('review-bills', 'Review the next bill',
      `${dueBills.length} saved ${dueBills.length === 1 ? 'bill is' : 'bills are'} due or coming up within a week. Check the due dates and amounts.`,
      'Money', 1);
  }

  const openMissions = missions.filter(mission => isRecord(mission)
    && mission.status === 'open' && typeof mission.title === 'string' && mission.title.trim());
  const missionLimit = isRecord(adaptation) && Number.isSafeInteger(adaptation.missionLimit)
    ? adaptation.missionLimit
    : 2;
  if (openMissions.length > missionLimit) {
    add('mission-pacing', `Choose ${missionLimit} active mission${missionLimit === 1 ? '' : 's'} for now`,
      `Your Psyche Dive prefers ${missionLimit} active mission${missionLimit === 1 ? '' : 's'} at a time. Pausing or rescheduling extra missions is supported.`,
      'Missions', 2);
  }
  const dueMission = openMissions
    .filter(mission => validDate(mission.due) && mission.due <= today)
    .sort((a, b) => a.due.localeCompare(b.due))[0];
  if (dueMission) {
    add(`mission:${dueMission.id}`, `Choose a next step for “${cleanText(dueMission.title)}”`,
      'It is scheduled for today or earlier. You can do one small part, change its date, or leave it for later.',
      'Missions', 2);
  } else if (openMissions.length) {
    add(`mission:${openMissions[0].id}`, `Make a little progress on “${cleanText(openMissions[0].title)}”`,
      openMissions[0].why ? cleanText(openMissions[0].why) : 'A small step counts; you can adjust the mission whenever you need.',
      'Missions', 4);
  }

  const todayAppointments = appointments.filter(item => isRecord(item)
    && item.date === today && !item.done && cleanText(item.title));
  for (const appointment of todayAppointments.slice(0, 2)) {
    add(`appointment:${appointment.id}`, `Make room for “${cleanText(appointment.title)}”`,
      'This is on your calendar today.',
      'Calendar', 3);
  }

  const nextTask = tasks.find(task => isRecord(task) && !task.done && cleanText(task.title));
  if (nextTask) {
    add(`task:${nextTask.id}`, `One manageable step: ${cleanText(nextTask.title)}`,
      focus.length ? `This supports one of the focus areas you chose: ${cleanText(focus[0])}.` : 'Start with one small task, then decide what feels right.',
      'Today', 5);
  }

  const remainingGroceries = groceries.filter(item => isRecord(item) && !item.got && cleanText(item.name));
  if (remainingGroceries.length) {
    add('check-groceries', 'Check your grocery list before shopping',
      `${remainingGroceries.length} ${remainingGroceries.length === 1 ? 'item is' : 'items are'} still on your list; their estimate is already included in safe-to-spend.`,
      'Kitchen', 6);
  }

  const focusNames = focus.filter(name => typeof name === 'string');
  if (focusNames.includes('Career & Finance') && career.length) {
    add('career-checkin', 'Review one career or income next step',
      'Career & Finance is one of your Psyche Dive priorities, and you have saved career entries that can make the next action concrete.',
      'Career', 7);
  }
  if (focusNames.includes('Wellness & Fitness')) {
    add('wellness-checkin', 'Take one body-care check-in',
      wellness.length
        ? 'Wellness is a current focus, and your saved health or wellness entries can guide a gentle next step.'
        : 'Wellness is a current focus. Your plan leaves this as an optional check-in, not a demand.',
      'Wellness', 7);
  }
  if (focusNames.includes('Love & Relationships') && relationships.length) {
    add('relationship-care', 'Choose one caring relationship action',
      'Love & Relationships is a current priority, and you have saved private relationship intentions to review.',
      'Relationships', 7);
  }
  if (focusNames.includes('Creativity & Hobbies') && legacy.length) {
    add('legacy-reflection', 'Return to one meaningful idea',
      'Creativity or legacy work is part of your focus, and a saved legacy entry is ready for a small next step.',
      'Legacy', 8);
  }

  if (!suggestions.length) {
    add('gentle-reset', 'Take a moment to choose what matters today',
      'Your plan is clear of urgent items. You can rest, add a small task, or revisit your focus areas.',
      'Today', 10);
  }

  return suggestions
    .sort((a, b) => a.priority - b.priority || a.id.localeCompare(b.id))
    .slice(0, 5)
    .map(({ priority, ...suggestion }) => suggestion);
}

export function buildLifeStream(state, { limit = 30 } = {}) {
  if (!isRecord(state)) throw new TypeError('LifeStream requires a profile object');
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 200) {
    throw new RangeError('LifeStream limit must be an integer from 1 to 200');
  }

  const events = [];
  const add = (id, date, title, destination) => {
    if (validDate(date) && typeof title === 'string' && title) {
      events.push({ id, date, title, destination });
    }
  };

  for (const [date, completed] of Object.entries(isRecord(state.done) ? state.done : {})) {
    if (!isRecord(completed)) continue;
    for (const [id, label] of Object.entries(completed)) {
      add(`routine:${date}:${id}`, date, `Routine completed: ${cleanText(label) || 'A little step'}`, 'Today');
    }
  }

  for (const [kind, entries] of Object.entries(isRecord(state.logs) ? state.logs : {})) {
    if (!Array.isArray(entries)) continue;
    const label = kind === 'journal' ? 'Journal entry saved'
      : kind === 'mood' ? 'Mood check-in saved'
        : kind === 'sleep' ? 'Sleep logged'
          : `${cleanText(kind.replace(/[-_]/g, ' ')) || 'Personal'} entry saved`;
    for (const entry of entries) {
      if (isRecord(entry)) add(`log:${kind}:${entry.id}`, entry.date, label, kind === 'journal' ? 'Journal' : 'Wellness');
    }
  }

  for (const transaction of Array.isArray(state.tx) ? state.tx : []) {
    if (isRecord(transaction)) {
      const amount = Number.isFinite(transaction.amt) ? ` · $${Math.abs(transaction.amt).toFixed(2)}` : '';
      const kind = transaction.type === 'in' ? 'Money received' : 'Money activity';
      add(`money:${transaction.id}`, transaction.date, `${kind}${amount}`, 'Money');
    }
  }

  for (const mission of Array.isArray(state.missions) ? state.missions : []) {
    if (isRecord(mission) && mission.status === 'done') {
      add(`mission:${mission.id}`, mission.completedAt || mission.due, `Mission completed: ${cleanText(mission.title) || 'Personal mission'}`, 'Missions');
    }
  }

  for (const appointment of Array.isArray(state.calendarEvents) ? state.calendarEvents : []) {
    if (isRecord(appointment)) {
      add(`appointment:${appointment.id}`, appointment.date, `Calendar: ${cleanText(appointment.title) || 'Personal event'}`, 'Calendar');
    }
  }

  const privateDomains = [
    ['career', 'Career'], ['health', 'Health'], ['relationships', 'Relationships'],
    ['legacy', 'Legacy'], ['dreams', 'Dreams'], ['entertainment', 'Entertainment'],
    ['family', 'Family'], ['homemaking', 'Homemaking']
  ];
  for (const [field, label] of privateDomains) {
    for (const entry of Array.isArray(state[field]) ? state[field] : []) {
      if (isRecord(entry)) add(`${field}:${entry.id}`, entry.date || entry.createdAt, `${label} entry saved`, label);
    }
  }

  return events
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
    .slice(0, limit);
}
