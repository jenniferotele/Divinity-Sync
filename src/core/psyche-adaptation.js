const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);

const FOCUS_DEFAULT_PAGES = Object.freeze({
  'Glow-Up & Self-Image': ['Beauty', 'Wellness'],
  'Career & Finance': ['Money', 'Career', 'Missions'],
  'Love & Relationships': ['Relationships', 'Journal'],
  'Wellness & Fitness': ['Body', 'Wellness', 'Health'],
  'Faith & Spirituality': ['Spirit', 'Journal'],
  'Creativity & Hobbies': ['Growth', 'Scrapbook', 'Dreams'],
  'Organization & Productivity': ['Today', 'Calendar', 'Missions']
});

export function createPsycheAdaptation(result) {
  if (!isRecord(result) || result.completed !== true) {
    throw new TypeError('A completed Psyche Dive result is required');
  }
  if (!Array.isArray(result.focus) || result.focus.length > 3) {
    throw new TypeError('Psyche Dive focus areas are invalid');
  }

  const axes = isRecord(result.axes) ? result.axes : {};
  const persona = result.activePersona || result.persona || 'Mentor';
  const style = {
    playful: (axes.Playfulness || 0) + (axes.Glam || 0) >= 6,
    gentle: (axes.Comfort || 0) + (axes.Depth || 0) >= 6,
    structured: (axes.Structure || 0) + (axes.Logic || 0) >= 6,
    direct: (axes.Directness || 0) + (axes.Drive || 0) >= 5,
    flexible: (axes.Flexibility || 0) >= 3,
    visual: (axes.Glam || 0) + (axes.Drama || 0) >= 5
  };

  const encouragement = style.gentle
    ? 'gentle'
    : style.direct
      ? 'direct'
      : style.playful
        ? 'playful'
        : 'balanced';
  const planningStyle = style.structured
    ? 'structured'
    : style.flexible
      ? 'flexible'
      : 'balanced';
  const defaultPageOrder = [];
  for (const focus of result.focus) {
    for (const page of FOCUS_DEFAULT_PAGES[focus] || []) {
      if (!defaultPageOrder.includes(page)) defaultPageOrder.push(page);
    }
  }
  for (const page of ['Today', 'Psyche Dive', 'Missions', 'Calendar', 'Journal', 'Money', 'Kitchen', 'Settings']) {
    if (!defaultPageOrder.includes(page)) defaultPageOrder.push(page);
  }

  const missionLimit = planningStyle === 'structured' ? 3 : planningStyle === 'flexible' ? 1 : 2;
  const missionStyle = result.modifiers?.includes('Playful')
    ? 'fast-and-fun'
    : result.modifiers?.includes('Serene')
      ? 'gentle-and-healing'
      : style.structured
        ? 'tactical-and-efficient'
        : style.visual
          ? 'visual-and-creative'
          : 'balanced';

  return {
    persona,
    encouragement,
    planningStyle,
    missionStyle,
    missionLimit,
    defaultPageOrder,
    visualDensity: style.visual ? 'expressive' : style.structured ? 'calm' : 'balanced',
    journalPrompt: style.gentle
      ? 'What can I meet with kindness today?'
      : style.direct
        ? 'What needs a decision, and what is the next action?'
        : style.playful
          ? 'What would make today feel a little more sparkling?'
          : 'What feels most true about today?',
    reminderStyle: style.gentle
      ? 'soft'
      : style.direct
        ? 'direct'
        : 'balanced',
    financeGuardrail: style.structured ? 'review-first' : style.gentle ? 'pause-and-care' : 'balanced',
    groceryStyle: style.structured ? 'planned-list' : style.flexible ? 'light-and-flexible' : 'balanced',
    reflectionFrequency: result.reflection || 'weekly',
    teachingStyle: result.teachingStyle || 'balanced',
    nudges: result.nudges || 'gentle',
    focus: [...result.focus]
  };
}
