export const PSYCHE_QUESTIONNAIRE_VERSION = 2;

const choice = (text, axes = {}, personas = {}, modifiers = {}, extra = {}) => ({
  text,
  axes,
  personas,
  modifiers,
  ...extra
});

const question = (id, section, text, choices, extra = {}) => ({
  id,
  section,
  text,
  choices,
  ...extra
});

export const PSYCHE_QUESTIONS = Object.freeze([
  question('approach-new-situations', 'Identity', 'How do you usually approach new situations?', [
    choice('Jump right in', { Energy: 3 }, { 'Hype Girl': 2, Challenger: 1 }, { Playful: 1 }),
    choice('Observe first', { Energy: 1, Caution: 2 }, { Mentor: 2, Scholar: 1 }, { Serene: 1 }),
    choice('Plan it out', { Logic: 2 }, { Strategist: 2, Scholar: 1 }, { Formal: 1 }),
    choice('Go with gut', { Intuition: 2 }, { Muse: 2, Comforter: 1 }, { Mystic: 1 })
  ]),
  question('social-gathering', 'Identity', 'At a social gathering, you’re most likely to:', [
    choice('Be the center of attention', { Energy: 3, Social: 2 }, { 'Hype Girl': 2, Icon: 1 }, { Playful: 1 }),
    choice('Connect one-on-one', { Depth: 2 }, { Comforter: 2, Mentor: 1 }, { Romantic: 1 }),
    choice('Watch quietly', { Caution: 2, Logic: 2 }, { Scholar: 2, Strategist: 1 }, { Serene: 1 }),
    choice('Leave if it gets boring', { Directness: 3 }, { Challenger: 2, Icon: 1 }, { Edgy: 1 })
  ]),
  question('describing-word', 'Identity', 'Which word describes you best?', [
    choice('Confident', { Energy: 2, Glam: 1 }, { Icon: 2, 'Hype Girl': 1 }, { Edgy: 1 }),
    choice('Grounded', { Calm: 2 }, { Comforter: 2, Mentor: 1 }, { Serene: 1 }),
    choice('Creative', { Inspiration: 2 }, { Muse: 2, 'Hype Girl': 1 }, { Mystic: 1 }),
    choice('Focused', { Logic: 2 }, { Strategist: 2, Scholar: 1 }, { Formal: 1 })
  ]),
  question('decision-driver', 'Identity', 'What drives most of your decisions?', [
    choice('Logic', { Logic: 3 }, { Strategist: 2, Scholar: 1 }, { Formal: 1 }),
    choice('Feelings', { Depth: 3 }, { Comforter: 2, Muse: 1 }, { Romantic: 1 }),
    choice('Gut instinct', { Intuition: 2 }, { Muse: 2, Challenger: 1 }, { Mystic: 1 }),
    choice('Vibe or energy', { Playfulness: 2, Flexibility: 1 }, { 'Hype Girl': 2, Muse: 1 }, { Playful: 1 })
  ]),
  question('recharge-style', 'Identity', 'How do you recharge best?', [
    choice('Alone and silent', { Calm: 2 }, { Mentor: 1, Scholar: 1 }, { Serene: 1 }),
    choice('Talking it out', { Depth: 2 }, { Comforter: 2, Mentor: 1 }, { Romantic: 1 }),
    choice('Doing something fun', { Playfulness: 2 }, { 'Hype Girl': 2, Challenger: 1 }, { Playful: 1 }),
    choice('Deep-dive into planning', { Structure: 2, Logic: 1 }, { Strategist: 2, Scholar: 1 }, { Formal: 1 })
  ]),
  question('overwhelm-support', 'Support', 'When overwhelmed, you want your assistant to:', [
    choice('Hype me up', { Energy: 3 }, { 'Hype Girl': 3 }, { Playful: 1 }),
    choice('Calm me down', { Comfort: 3 }, { Comforter: 3 }, { Serene: 1 }),
    choice('Break it down', { Logic: 3 }, { Strategist: 3 }, { Formal: 1 }),
    choice('Distract me with humor', { Playfulness: 3 }, { Challenger: 3 }, { Playful: 1 })
  ]),
  question('directness-preference', 'Support', 'How do you prefer direct feedback?', [
    choice('Gentle and gradual', { Comfort: 2, Depth: 1 }, { Comforter: 2, Muse: 1 }, { Serene: 1 }),
    choice('Warm with some clarity', { Balance: 1 }, { Mentor: 2, Scholar: 1 }, { Romantic: 1 }),
    choice('Direct and clear', { Directness: 2, Logic: 1 }, { Strategist: 2, Icon: 1 }, { Formal: 1 }),
    choice('Blunt and funny', { Directness: 3 }, { Challenger: 2, Icon: 1 }, { Edgy: 1 })
  ]),
  question('depth-preference', 'Support', 'What level of depth feels right?', [
    choice('Light and fun', { Playfulness: 2 }, { 'Hype Girl': 2, Challenger: 1 }, { Playful: 1 }),
    choice('Balanced', { Logic: 1, Depth: 1 }, { Mentor: 2, Strategist: 1 }, { Serene: 1 }),
    choice('Deep and meaningful', { Depth: 3 }, { Muse: 2, Comforter: 1 }, { Mystic: 1 })
  ]),
  question('tone-sensitivity', 'Support', 'How sensitive are you to tone?', [
    choice('Very — tone matters a lot', { Depth: 2 }, { Comforter: 2, Mentor: 1 }, { Serene: 1 }),
    choice('Depends on the context', { Balance: 1 }, { Mentor: 2, Strategist: 1 }, { Romantic: 1 }),
    choice('I just want clarity', { Logic: 2 }, { Strategist: 2, Scholar: 1 }, { Formal: 1 })
  ]),
  question('ideal-support-style', 'Support', 'Your ideal support style is:', [
    choice('Gentle and loving', { Comfort: 2 }, { Comforter: 2, Mentor: 1 }, { Romantic: 1 }),
    choice('Practical and helpful', { Structure: 2 }, { Strategist: 2, Scholar: 1 }, { Formal: 1 }),
    choice('Confident and affirming', { Glam: 2 }, { Icon: 2, 'Hype Girl': 1 }, { Edgy: 1 }),
    choice('Funny and real', { Directness: 2, Playfulness: 2 }, { Challenger: 2, 'Hype Girl': 1 }, { Playful: 1 })
  ]),
  question('day-structure', 'Lifestyle', 'How structured is your day?', [
    choice('Very structured', { Logic: 3, Structure: 2 }, { Strategist: 3, Scholar: 1 }, { Formal: 1 }),
    choice('Semi-structured', { Flexibility: 1 }, { Mentor: 2, Icon: 1 }, { Serene: 1 }),
    choice('Almost no structure', { Flexibility: 3 }, { Muse: 2, 'Hype Girl': 1 }, { Playful: 1 })
  ]),
  question('alive-time', 'Lifestyle', 'When do you feel most alive?', [
    choice('Morning', { Logic: 1 }, { Strategist: 1, Scholar: 1 }, { Formal: 1 }),
    choice('Afternoon', { Balance: 1 }, { Mentor: 1, Icon: 1 }, { Serene: 1 }),
    choice('Night', { Inspiration: 2 }, { Muse: 2, Challenger: 1 }, { Mystic: 1 }),
    choice('Whenever the moment feels right', { Adaptability: 2 }, { Muse: 1, 'Hype Girl': 1 }, { Playful: 1 })
  ]),
  question('energy-cycle', 'Lifestyle', 'How would you describe your energy cycle?', [
    choice('Up-down and chaotic', { Flexibility: 2 }, { Muse: 1, Challenger: 1 }, { Edgy: 1 }),
    choice('Mostly steady', { Logic: 2 }, { Strategist: 2, Scholar: 1 }, { Formal: 1 }),
    choice('Burnout waves', { Depth: 2 }, { Comforter: 2, Mentor: 1 }, { Serene: 1 }),
    choice('Hyper-focused and impulsive', { Energy: 2, Flexibility: 1 }, { Challenger: 2, 'Hype Girl': 1 }, { Edgy: 1 })
  ]),
  question('habit-relationship', 'Lifestyle', 'What is your current relationship to habits?', [
    choice('I love them', { Structure: 3 }, { Strategist: 2, Scholar: 1 }, { Formal: 1 }),
    choice('I want them but struggle', { Comfort: 1 }, { Comforter: 2, Mentor: 1 }, { Serene: 1 }),
    choice('I hate rigid routines', { Flexibility: 2 }, { Muse: 2, Challenger: 1 }, { Playful: 1 }),
    choice('I want better systems', { Logic: 2, Structure: 1 }, { Strategist: 3, Scholar: 1 }, { Formal: 1 })
  ]),
  question('app-frustration', 'Lifestyle', 'What frustrates you most in apps and tools?', [
    choice('They feel cold and robotic', { Depth: 2 }, { Comforter: 2, Mentor: 1 }, { Romantic: 1 }),
    choice('They are not beautiful enough', { Glam: 2 }, { Icon: 2, 'Hype Girl': 1 }, { Romantic: 1 }),
    choice('They are too complicated', { Clarity: 2 }, { Strategist: 2, Scholar: 1 }, { Formal: 1 }),
    choice('They feel too simple', { Logic: 2 }, { Scholar: 2, Strategist: 1 }, { Formal: 1 })
  ]),
  question('top-focus-areas', 'Goals', 'Choose your top three goals right now.', [
    choice('Fitness and health', {}, {}, {}, { focus: 'Wellness & Fitness' }),
    choice('Career and income', {}, {}, {}, { focus: 'Career & Finance' }),
    choice('Love and relationships', {}, {}, {}, { focus: 'Love & Relationships' }),
    choice('Glow-up and beauty', {}, {}, {}, { focus: 'Glow-Up & Self-Image' }),
    choice('Spiritual growth', {}, {}, {}, { focus: 'Faith & Spirituality' }),
    choice('Hobbies and creativity', {}, {}, {}, { focus: 'Creativity & Hobbies' }),
    choice('Organization and productivity', {}, {}, {}, { focus: 'Organization & Productivity' })
  ], { multiple: true, minSelections: 3, maxSelections: 3 }),
  question('motivation-style', 'Goals', 'What keeps you motivated?', [
    choice('Rewards and gamification', { Playfulness: 3 }, { 'Hype Girl': 2, Challenger: 1 }, { Playful: 1 }),
    choice('Encouragement and praise', { Comfort: 2 }, { Comforter: 2, Mentor: 1 }, { Romantic: 1 }),
    choice('Streaks and consistency', { Structure: 2 }, { Strategist: 2, Scholar: 1 }, { Formal: 1 }),
    choice('Competition and results', { Drive: 3 }, { Challenger: 2, Icon: 1 }, { Edgy: 1 })
  ]),
  question('six-month-feeling', 'Goals', 'In six months, you want to feel:', [
    choice('Accomplished', { Drive: 2, Logic: 1 }, { Strategist: 2, Icon: 1 }, { Formal: 1 }),
    choice('More skilled', { Curiosity: 2 }, { Scholar: 2, Mentor: 1 }, { Serene: 1 }),
    choice('More at peace', { Depth: 2 }, { Comforter: 2, Muse: 1 }, { Serene: 1 }),
    choice('More attractive and aligned', { Glam: 2 }, { Icon: 2, 'Hype Girl': 1 }, { Romantic: 1 })
  ]),
  question('glow-up-phase', 'Goals', 'What glow-up phase are you in?', [
    choice('Starting over', { Comfort: 2 }, { Comforter: 2, Mentor: 1 }, { Serene: 1 }),
    choice('Rebranding', { Glam: 2 }, { Icon: 2, Muse: 1 }, { Romantic: 1 }),
    choice('Gaining momentum', { Drive: 2 }, { Challenger: 2, Strategist: 1 }, { Edgy: 1 }),
    choice('Rebuilding after burnout', { Depth: 2 }, { Comforter: 2, Mentor: 1 }, { Serene: 1 })
  ]),
  question('falling-off-track', 'Goals', 'When you fall off track, you need someone to:', [
    choice('Push me harder', {}, { Challenger: 2, Icon: 1 }, { Edgy: 1 }),
    choice('Break it down for me', {}, { Strategist: 2, Mentor: 1 }, { Formal: 1 }),
    choice('Remind me I’m not a failure', {}, { Comforter: 2, Muse: 1 }, { Serene: 1 }),
    choice('Try a new method', {}, { Scholar: 2, Muse: 1 }, { Mystic: 1 })
  ]),
  question('mission-style', 'Goals', 'Which mission style sounds best?', [
    choice('Fast and fun', {}, { 'Hype Girl': 2, Challenger: 1 }, { Playful: 1 }),
    choice('Gentle and healing', {}, { Comforter: 2, Mentor: 1 }, { Romantic: 1 }),
    choice('Tactical and efficient', {}, { Strategist: 2, Scholar: 1 }, { Formal: 1 }),
    choice('Visual and creative', {}, { Muse: 2, Icon: 1 }, { Mystic: 1 })
  ]),
  question('dream-aesthetic', 'Aesthetic', 'Pick your dream aesthetic:', [
    choice('Coquette', { Glam: 2 }, { 'Hype Girl': 2, Icon: 1 }, { Romantic: 1 }, { aesthetic: 'Coquette' }),
    choice('Dark femme', { Drama: 2 }, { Icon: 2, Challenger: 1 }, { Edgy: 1 }, { aesthetic: 'Dark femme' }),
    choice('Minimal luxe', { Structure: 2 }, { Icon: 2, Strategist: 1 }, { Formal: 1 }, { aesthetic: 'Minimal luxe' }),
    choice('Cottagecore', { Comfort: 2 }, { Muse: 2, Comforter: 1 }, { Serene: 1 }, { aesthetic: 'Cottagecore' }),
    choice('Mystic', { Depth: 2 }, { Muse: 2, Scholar: 1 }, { Mystic: 1 }, { aesthetic: 'Mystic' }),
    choice('Grunge glam', { Edge: 2 }, { Challenger: 2, Icon: 1 }, { Edgy: 1 }, { aesthetic: 'Grunge glam' })
  ]),
  question('color-palette', 'Aesthetic', 'Your color palette preference?', [
    choice('Pastel and soft', { Comfort: 2 }, { Comforter: 2, Muse: 1 }, { Serene: 1 }, { palette: 'Pastel and soft' }),
    choice('Jewel-toned', { Drama: 2 }, { Icon: 2, Muse: 1 }, { Mystic: 1 }, { palette: 'Jewel-toned' }),
    choice('Neutrals', { Structure: 2 }, { Strategist: 2, Scholar: 1 }, { Formal: 1 }, { palette: 'Neutrals' }),
    choice('Black and bold', { Edge: 2 }, { Challenger: 2, Icon: 1 }, { Edgy: 1 }, { palette: 'Black and bold' })
  ]),
  question('visual-clutter', 'Aesthetic', 'How much visual clutter do you enjoy?', [
    choice('Clean and minimal', { Structure: 2 }, { Strategist: 2, Scholar: 1 }, { Formal: 1 }),
    choice('Cozy chaos', { Playfulness: 2 }, { 'Hype Girl': 2, Muse: 1 }, { Playful: 1 }),
    choice('Sparkle or I’ll cry', { Glam: 2 }, { Icon: 2, 'Hype Girl': 1 }, { Romantic: 1 }),
    choice('Just give me organization', { Logic: 2 }, { Strategist: 2, Scholar: 1 }, { Formal: 1 })
  ]),
  question('app-feeling', 'Aesthetic', 'What should this app feel like?', [
    choice('A sanctuary', { Calm: 2 }, { Comforter: 2, Mentor: 1 }, { Serene: 1 }),
    choice('A command center', { Control: 2 }, { Strategist: 2, Icon: 1 }, { Formal: 1 }),
    choice('A virtual bestie', { Social: 2 }, { 'Hype Girl': 2, Comforter: 1 }, { Playful: 1 }),
    choice('A motivational diary', { Depth: 2 }, { Muse: 2, Mentor: 1 }, { Romantic: 1 })
  ]),
  question('learning-style', 'Growth', 'How do you learn best?', [
    choice('Step-by-step', {}, { Strategist: 2, Scholar: 1 }, { Formal: 1 }, { teachingStyle: 'Structured' }),
    choice('Stories and examples', {}, { Comforter: 1, Muse: 2, Mentor: 1 }, { Romantic: 1 }, { teachingStyle: 'Narrative' }),
    choice('Play and explore', {}, { 'Hype Girl': 2, Challenger: 1 }, { Playful: 1 }, { teachingStyle: 'Interactive' }),
    choice('Trials and feedback', {}, { Challenger: 2, Strategist: 1 }, { Edgy: 1 }, { teachingStyle: 'Experimental' })
  ]),
  question('new-activity-approach', 'Growth', 'When trying something new, you prefer:', [
    choice('To watch someone first', { Caution: 2 }, { Scholar: 2, Strategist: 1 }, { Serene: 1 }),
    choice('To dive in and wing it', { Energy: 2 }, { 'Hype Girl': 2, Challenger: 1 }, { Playful: 1 }),
    choice('To read and plan', { Logic: 2 }, { Strategist: 2, Scholar: 1 }, { Formal: 1 }),
    choice('To journal and reflect', { Depth: 2 }, { Muse: 2, Comforter: 1 }, { Mystic: 1 })
  ]),
  question('productivity-relationship', 'Growth', 'Your relationship to productivity is:', [
    choice('I overwork', { Structure: 2, Burnout: 2 }, { Strategist: 2, Scholar: 1 }, { Formal: 1 }),
    choice('I avoid it', { Resistance: 2 }, { Muse: 1, Comforter: 1 }, { Serene: 1 }),
    choice('I crave better balance', { Depth: 1, Logic: 1 }, { Mentor: 2, Strategist: 1 }, { Serene: 1 }),
    choice('I’m a system nerd', { Logic: 3 }, { Strategist: 3, Scholar: 1 }, { Formal: 1 })
  ]),
  question('micro-mission-nudges', 'Growth', 'Do you want hydration, posture, and stretch nudges?', [
    choice('Yes, please help me', {}, { Strategist: 1, Comforter: 1 }, { Serene: 1 }, { nudges: 'enabled' }),
    choice('Only if I ask', {}, { Mentor: 1, Scholar: 1 }, { Formal: 1 }, { nudges: 'prompt_only' }),
    choice('Never, I’m good', {}, { Challenger: 1, Icon: 1 }, { Edgy: 1 }, { nudges: 'disabled' })
  ]),
  question('reflection-frequency', 'Growth', 'How often do you want to reflect or journal?', [
    choice('Daily', {}, { Muse: 2, Comforter: 1 }, { Romantic: 1 }, { reflection: 'daily' }),
    choice('Weekly', {}, { Mentor: 2, Scholar: 1 }, { Serene: 1 }, { reflection: 'weekly' }),
    choice('When needed', {}, { Muse: 1, Comforter: 1 }, { Mystic: 1 }, { reflection: 'as_needed' }),
    choice('Never', {}, { Strategist: 1, Icon: 1 }, { Formal: 1 }, { reflection: 'minimal' })
  ]),
  question('desired-reputation', 'Growth', 'What do you want to be known for?', [
    choice('My style or presence', { Glam: 2 }, { Icon: 2, 'Hype Girl': 1 }, { Edgy: 1 }),
    choice('My discipline and success', { Drive: 2 }, { Strategist: 2, Challenger: 1 }, { Formal: 1 }),
    choice('My kindness and depth', { Comfort: 2 }, { Comforter: 2, Mentor: 1 }, { Romantic: 1 }),
    choice('My creativity and uniqueness', { Inspiration: 2 }, { Muse: 2, Icon: 1 }, { Mystic: 1 })
  ]),
  question('final-vibe-quote', 'Growth', 'Which quote speaks to you?', [
    choice('She remembered who she was and the game changed.', {}, { Icon: 2, Challenger: 1 }, { Edgy: 1 }),
    choice('Softness is not weakness.', {}, { Comforter: 2, Mentor: 1 }, { Serene: 1 }),
    choice('This is my season of becoming.', {}, { Muse: 2, Scholar: 1 }, { Mystic: 1 }),
    choice('Stay ready so you don’t have to get ready.', {}, { Strategist: 1, 'Hype Girl': 1 }, { Formal: 1 })
  ])
]);
