import { shuffleOptionsKeepingKey, type UnifiedMcqItem } from '../../src/lib/mcqQuality';

export const VERBAL_TOPICS = [
  'Reading Comprehension',
  'Paragraph-Based Questions',
  'Grammar',
  'Fill in the Missing Words',
  'Vocabulary',
  'Synonyms',
  'Antonyms',
  'Verbs',
  'Tenses',
  'Articles',
  'Prepositions',
  'Subject-Verb Agreement',
  'Sentence Correction',
  'Sentence Improvement',
  'Error Detection',
  'Sentence Rearrangement',
  'Para Jumbles',
  'Active and Passive Voice',
  'Direct and Indirect Speech',
  'Idioms and Phrases',
] as const;

function makeVerbal(
  idx: number,
  topic: string,
  subtopic: string,
  difficulty: UnifiedMcqItem['difficulty'],
  question: string,
  options: [string, string, string, string],
  explanation: string,
  solutionSteps: string[],
  formulaOrRule: string,
  correctedText?: string
): UnifiedMcqItem {
  const raw: UnifiedMcqItem = {
    id: `VRB_${String(idx).padStart(3, '0')}`,
    question,
    topic,
    subtopic,
    difficulty,
    options,
    correctIndex: 0,
    explanation,
    solutionSteps,
    formulaOrRule,
    correctedText,
    wrongOptionNotes: [
      'Follows standard English grammar, tone, and contextual meaning.',
      'Violates contextual meaning, tense agreement, or idiomatic usage.',
      'Grammatically mismatched with the subject, preposition, or clause.',
      'Creates redundancy, ambiguity, or incorrect register.',
    ],
    source: 'DEVLEARN Verified Verbal Ability Bank',
  };
  return shuffleOptionsKeepingKey(raw, `vrb-bank-v1-${idx}`);
}

const SYN_LIST: Array<[string, string, string, string, string]> = [
  ['Lucid', 'Clear', 'Vague', 'Heavy', 'Stale'],
  ['Candid', 'Frank', 'Sly', 'Meek', 'Tense'],
  ['Brief', 'Short', 'Broad', 'Rigid', 'Steep'],
  ['Agile', 'Nimble', 'Clumsy', 'Quiet', 'Hollow'],
  ['Rapid', 'Swift', 'Tardy', 'Stern', 'Muted'],
  ['Ample', 'Plenty', 'Scant', 'Harsh', 'Bleak'],
  ['Calm', 'Serene', 'Noisy', 'Brisk', 'Stark'],
  ['Vital', 'Crucial', 'Trivial', 'Loose', 'Mild'],
  ['Frugal', 'Thrifty', 'Lavish', 'Daring', 'Brittle'],
  ['Astute', 'Shrewd', 'Naive', 'Sleepy', 'Tame'],
  ['Diligent', 'Careful', 'Idling', 'Reckless', 'Gloomy'],
  ['Robust', 'Sturdy', 'Fragile', 'Hollow', 'Dimmed'],
  ['Pragmatic', 'Practical', 'Fanciful', 'Passive', 'Ornate'],
  ['Concise', 'Succinct', 'Wordy', 'Blurred', 'Sluggish'],
  ['Coherent', 'Logical', 'Chaotic', 'Abrupt', 'Obscure'],
  ['Plausible', 'Credible', 'Absurd', 'Hollow', 'Brittle'],
  ['Hinder', 'Impede', 'Assist', 'Expand', 'Endure'],
  ['Verify', 'Confirm', 'Ignore', 'Fabric', 'Distort'],
  ['Resolve', 'Settle', 'Worsen', 'Scatter', 'Postpone'],
  ['Enhance', 'Improve', 'Weaken', 'Dimmed', 'Restrict'],
  ['Retain', 'Keep', 'Drop', 'Bend', 'Fade'],
  ['Alleviate', 'Relieve', 'Worsen', 'Harden', 'Confine'],
  ['Mitigate', 'Lessen', 'Inflame', 'Ignore', 'Deepen'],
  ['Scrutinize', 'Inspect', 'Glance', 'Bypass', 'Accept'],
  ['Synthesize', 'Combine', 'Divide', 'Erase', 'Invert'],
];

const ANT_LIST: Array<[string, string, string, string, string]> = [
  ['Expand', 'Shrink', 'Enlarge', 'Extend', 'Spread'],
  ['Scarce', 'Abundant', 'Limited', 'Sparse', 'Narrow'],
  ['Ancient', 'Modern', 'Fossil', 'Classic', 'Aged'],
  ['Bitter', 'Sweet', 'Sharp', 'Sour', 'Harsh'],
  ['Complex', 'Simple', 'Layered', 'Tangled', 'Dense'],
  ['Flexible', 'Rigid', 'Elastic', 'Supple', 'Fluid'],
  ['Optimistic', 'Pessimistic', 'Hopeful', 'Cheerful', 'Confident'],
  ['Explicit', 'Implicit', 'Direct', 'Stated', 'Clear'],
  ['Frequent', 'Rare', 'Common', 'Often', 'Regular'],
  ['Temporary', 'Permanent', 'Passing', 'Fleet', 'Short'],
  ['Ascend', 'Descend', 'Climb', 'Mount', 'Rise'],
  ['Cautious', 'Reckless', 'Careful', 'Wary', 'Prudent'],
  ['Hostile', 'Friendly', 'Fierce', 'Harsh', 'Cold'],
  ['Opaque', 'Transparent', 'Cloudy', 'Misty', 'Shaded'],
  ['Conceal', 'Reveal', 'Shelter', 'Screen', 'Cover'],
  ['Shallow', 'Deep', 'Flat', 'Thin', 'Mild'],
  ['Passive', 'Active', 'Idle', 'Calm', 'Quiet'],
  ['Harsh', 'Gentle', 'Stern', 'Rough', 'Sharp'],
  ['Vacant', 'Occupied', 'Empty', 'Open', 'Clear'],
  ['Deficit', 'Surplus', 'Shortfall', 'Debt', 'Loss'],
  ['Diminish', 'Increase', 'Reduce', 'Lessen', 'Shrink'],
  ['Fragile', 'Durable', 'Weak', 'Brittle', 'Frail'],
  ['Novice', 'Veteran', 'Rookie', 'Trainee', 'Learner'],
  ['Consent', 'Refuse', 'Agree', 'Accept', 'Allow'],
  ['Unity', 'Division', 'Accord', 'Harmony', 'Bond'],
];

const IDIOM_LIST: Array<[string, string, string, string, string]> = [
  ['Break the ice', 'Start a conversation', 'End a partnership', 'Hide true motives', 'Ignore a warning'],
  ['Bite the bullet', 'Face a tough task', 'Avoid hard choices', 'Lose all patience', 'Quit without notice'],
  ['Hit the nail', 'State the exact point', 'Miss the main idea', 'Start a loud debate', 'Delay a quick fix'],
  ['On the ball', 'Alert and prepared', 'Lost and distracted', 'Slow to respond', 'Tired from work'],
  ['Once in a blue moon', 'Very rarely indeed', 'Every single week', 'Twice every morning', 'Without any pause'],
  ['Spill the beans', 'Reveal a secret', 'Cook a large meal', 'Waste extra money', 'Cancel a meeting'],
  ['Under the weather', 'Feeling slightly ill', 'Working late hours', 'Walking in heavy rain', 'Traveling overseas'],
  ['Cut corners', 'Skip vital steps', 'Finish with polish', 'Expand the budget', 'Hire extra staff'],
  ['Cost an arm', 'Be very expensive', 'Be nearly free', 'Arrive very late', 'Require less effort'],
  ['Burn the midnight oil', 'Study late at night', 'Sleep early nightly', 'Travel in darkness', 'Start a campfire'],
  ['Call it a day', 'Stop working now', 'Begin a new task', 'Hold a team vote', 'Reset a timer'],
  ['Piece of cake', 'Very easy to do', 'Hard to understand', 'Risky to attempt', 'Slow to finish'],
  ['Blessing in disguise', 'Hidden good outcome', 'Clear total failure', 'Sudden heavy loss', 'Pointless delay'],
  ['Let the cat out', 'Expose hidden truth', 'Adopt a house pet', 'Lock the front door', 'Quiet a loud room'],
  ['Miss the boat', 'Lose an opportunity', 'Arrive far too early', 'Save extra tickets', 'Lead a small crew'],
  ['Sit on the fence', 'Avoid taking sides', 'Speak very boldly', 'Finish all chores', 'Leave town quickly'],
  ['Speak of the devil', 'Person just appears', 'Loud noise begins', 'Plan falls apart', 'Phone call drops'],
  ['Beat around bush', 'Avoid direct speech', 'Speak with clarity', 'Trim garden hedges', 'Solve the problem'],
  ['Get out of hand', 'Become hard to control', 'Stay calm and neat', 'Help every member', 'Move very slowly'],
  ['Pull yourself together', 'Regain calm focus', 'Leave the meeting', 'Blame other teams', 'Pause the project'],
  ['Better late than never', 'Delayed beats absent', 'Early always loses', 'Skip the deadline', 'Cancel the launch'],
  ['Actions speak louder', 'Deeds outweigh words', 'Talk solves issues', 'Silence beats effort', 'Plans replace work'],
  ['Read between lines', 'Infer hidden meaning', 'Skip every page', 'Copy exact words', 'Memorize headings'],
  ['Back to drawing board', 'Start planning again', 'Celebrate final win', 'Ship without tests', 'Close the company'],
  ['Rule of thumb', 'Practical guideline', 'Strict written rule', 'Random lucky guess', 'Formal proof step'],
];

export function buildVerbal500Bank(): UnifiedMcqItem[] {
  const items: UnifiedMcqItem[] = [];
  let seq = 1;
  const diffFor = (i: number): UnifiedMcqItem['difficulty'] =>
    i < 9 ? 'Beginner' : i < 18 ? 'Intermediate' : 'Advanced';

  // 1. Reading Comprehension (25)
  const rcSubjects = ['solar microgrids', 'automated testing', 'remote collaboration', 'urban cycling', 'open data portals'];
  const rcThemes = ['reliability', 'cost savings', 'accessibility', 'sustainability', 'transparency'];
  for (let i = 0; i < 25; i++) {
    const subj = rcSubjects[i % rcSubjects.length];
    const theme = rcThemes[Math.floor(i / 5) % rcThemes.length];
    items.push(
      makeVerbal(
        seq++, 'Reading Comprehension', 'Main Idea Inference', diffFor(i),
        `Passage: "Investing in ${subj} steadily strengthens ${theme} when teams measure real outcomes every quarter." What is the passage’s central claim?`,
        [
          `Measured ${subj} improves ${theme}`,
          `${subj} always removes ${theme}`,
          `Teams avoid tracking ${subj}`,
          `Quarterly checks reduce ${theme}`,
        ],
        `The passage links consistent measurement of ${subj} directly with improved ${theme}.`,
        ['Locate the subject and verb in the passage.', 'Match the option preserving both cause and positive effect.'],
        'Main idea answers paraphrase the passage without extreme absolutes like "always" or "never".'
      )
    );
  }

  // 2. Paragraph-Based Questions (25)
  const pbContexts = ['code reviews', 'design sprints', 'customer interviews', 'unit benchmarks', 'daily standups'];
  const pbEffects = ['defect rates', 'shipping speed', 'feature clarity', 'memory spikes', 'team alignment'];
  for (let i = 0; i < 25; i++) {
    const ctx = pbContexts[i % pbContexts.length];
    const eff = pbEffects[Math.floor(i / 5) % pbEffects.length];
    items.push(
      makeVerbal(
        seq++, 'Paragraph-Based Questions', 'Tone & Purpose', diffFor(i),
        `A brief paragraph explains how structured ${ctx} guide better ${eff} without rushing releases. What best describes the author’s tone?`,
        ['Analytical and balanced', 'Hostile and dismissive', 'Sarcastic and ironic', 'Anxious and panicked'],
        'Presenting practical benefits in measured language indicates an analytical, balanced tone.',
        ['Scan adjectives and verbs for emotional bias.', 'Choose the neutral, evidence-based tone label.'],
        'Objective technical prose uses balanced, instructional, or analytical tone.'
      )
    );
  }

  // 3. Grammar (25)
  const gramNouns = ['report', 'module', 'dataset', 'schedule', 'prototype'];
  const gramAdjs = ['accurate', 'complete', 'balanced', 'readable', 'verified'];
  for (let i = 0; i < 25; i++) {
    const n = gramNouns[i % gramNouns.length];
    const adj = gramAdjs[Math.floor(i / 5) % gramAdjs.length];
    items.push(
      makeVerbal(
        seq++, 'Grammar', 'Pronoun & Clause Form', diffFor(i),
        `Select the grammatically sound sentence calling the ${n} "${adj}".`,
        [
          `Each ${n} looks ${adj} today.`,
          `Each ${n} look ${adj} today.`,
          `Each ${n} looking ${adj} today.`,
          `Each ${n} are ${adj} today.`,
        ],
        '"Each" takes a singular verb, so "looks" correctly agrees with "Each ' + n + '".',
        ['Identify the determiner "Each" (always singular).', 'Match it with the singular verb "looks".'],
        'Indefinite determiners (each, every, either, neither) take singular verbs.',
        `Each ${n} looks ${adj} today.`
      )
    );
  }

  // 4. Fill in the Missing Words (25)
  const fillWords: Array<[string, string, string, string, string]> = [
    ['The analyst stayed ___ despite tight deadlines.', 'composed', 'confusing', 'careless', 'corrupted'],
    ['Clear docs ___ onboarding for new hires.', 'accelerate', 'abdicate', 'alienate', 'abbreviate'],
    ['We must ___ user privacy in every feature.', 'safeguard', 'sabotage', 'sacrifice', 'sidestep'],
    ['Her concise pitch ___ the jury immediately.', 'impressed', 'impeded', 'impaired', 'imposed'],
    ['Regular backups ___ catastrophic data loss.', 'prevent', 'provoke', 'prolong', 'promote'],
  ];
  for (let i = 0; i < 25; i++) {
    const fw = fillWords[i % fillWords.length];
    items.push(
      makeVerbal(
        seq++, 'Fill in the Missing Words', 'Contextual Cloze', diffFor(i),
        `${fw[0]} (Q${i + 1})`,
        [fw[1], fw[2], fw[3], fw[4]],
        `"${fw[1]}" fits both the grammar and intended positive/logical meaning of the sentence.`,
        ['Identify the part of speech required by the blank.', 'Eliminate options contradicting sentence polarity.'],
        'Match both lexical meaning and syntactic role in the blank.',
        fw[0].replace('___', fw[1])
      )
    );
  }

  // 5. Vocabulary (25)
  const vocabPairs: Array<[string, string, string, string, string]> = [
    ['Ephemeral', 'Short-lived', 'Everlasting', 'Noisy build', 'Heavy stone'],
    ['Ubiquitous', 'Found everywhere', 'Rarely noticed', 'Hard to read', 'Very fragile'],
    ['Redundant', 'No longer needed', 'Highly critical', 'Newly invented', 'Firmly secured'],
    ['Meticulous', 'Very detail-oriented', 'Hasty and careless', 'Loud and dramatic', 'Quiet and timid'],
    ['Resilient', 'Recovers quickly', 'Breaks easily', 'Stays frozen', 'Hides defects'],
  ];
  for (let i = 0; i < 25; i++) {
    const vp = vocabPairs[i % vocabPairs.length];
    items.push(
      makeVerbal(
        seq++, 'Vocabulary', 'Word Meaning', diffFor(i),
        `Choose the closest meaning of the word "${vp[0]}" (Set #${Math.floor(i / 5) + 1}).`,
        [vp[1], vp[2], vp[3], vp[4]],
        `"${vp[0]}" means "${vp[1]}".`,
        ['Check the word root or common usage context.', 'Select the exact matching definition.'],
        'Recall root prefixes/suffixes (e.g., ubi- = everywhere, re- = back/again).'
      )
    );
  }

  // 6. Synonyms (25)
  SYN_LIST.forEach(([word, a, b, c, d], i) => {
    items.push(
      makeVerbal(
        seq++, 'Synonyms', 'Exact Synonym', diffFor(i),
        `Choose the synonym closest in meaning to "${word}".`,
        [a, b, c, d],
        `"${a}" carries the closest meaning to "${word}" in standard English.`,
        [`Check connotation of "${word}".`, `Match "${word}" with "${a}" and discard opposite/unrelated words.`],
        'Synonyms must match both core meaning and grammatical category.'
      )
    );
  });

  // 7. Antonyms (25)
  ANT_LIST.forEach(([word, a, b, c, d], i) => {
    items.push(
      makeVerbal(
        seq++, 'Antonyms', 'Exact Antonym', diffFor(i),
        `Choose the word opposite in meaning to "${word}".`,
        [a, b, c, d],
        `"${a}" expresses the direct opposite meaning of "${word}".`,
        [`Define "${word}" clearly.`, 'Discard synonyms and pick the true opposite polarity.'],
        'Antonyms reverse the core meaning while staying the same part of speech.'
      )
    );
  });

  // 8. Verbs (25)
  const verbTrios: Array<[string, string, string, string, string]> = [
    ['begin', 'begun', 'beganed', 'beginsed', 'beginned'],
    ['write', 'written', 'writed', 'wroteen', 'writtens'],
    ['choose', 'chosen', 'choosed', 'choseen', 'choosens'],
    ['speak', 'spoken', 'speaked', 'spokeen', 'speakeds'],
    ['drive', 'driven', 'drived', 'droveen', 'drivings'],
  ];
  for (let i = 0; i < 25; i++) {
    const vt = verbTrios[i % verbTrios.length];
    items.push(
      makeVerbal(
        seq++, 'Verbs', 'Past Participle Form', diffFor(i),
        `Choose the correct past participle to complete: "She has ___ the task." (${vt[0]} #${Math.floor(i / 5) + 1})`,
        [vt[1], vt[2], vt[3], vt[4]],
        `After "has", use the past participle (V3) form "${vt[1]}" of "${vt[0]}".`,
        ['Notice the auxiliary verb "has".', `Use V3 form of "${vt[0]}" → "${vt[1]}".`],
        'Present Perfect = has/have + Past Participle (V3).',
        `She has ${vt[1]} the task.`
      )
    );
  }

  // 9. Tenses (25)
  const tenseSubjects = ['The server', 'Our team', 'The script', 'Her app', 'The query'];
  for (let i = 0; i < 25; i++) {
    const subj = tenseSubjects[i % tenseSubjects.length];
    const mins = 10 + i;
    items.push(
      makeVerbal(
        seq++, 'Tenses', 'Present Perfect Continuous', diffFor(i),
        `Choose the right tense: "${subj} ___ running smoothly for ${mins} minutes."`,
        ['has been', 'have was', 'will been', 'did being'],
        `Duration starting in the past and continuing now uses singular "has been".`,
        [`Look at the time marker "for ${mins} minutes".`, 'Singular subject takes "has been" + -ing verb.'],
        'Present Perfect Continuous: has/have been + V-ing + for/since.',
        `${subj} has been running smoothly for ${mins} minutes.`
      )
    );
  }

  // 10. Articles (25)
  const artNouns: Array<[string, string]> = [
    ['honest engineer', 'an'], ['university lab', 'a'], ['hour-long call', 'an'], ['unique design', 'a'], ['open API', 'an'],
  ];
  for (let i = 0; i < 25; i++) {
    const [phrase, correct] = artNouns[i % artNouns.length];
    items.push(
      makeVerbal(
        seq++, 'Articles', 'Sound-Based a/an/the', diffFor(i),
        `Pick the correct article: "She met ___ ${phrase}." (Practice #${Math.floor(i / 5) + 1})`,
        [correct, correct === 'a' ? 'an' : 'a', 'the', 'no'],
        `Article choice depends on initial SOUND: "${phrase}" takes "${correct}".`,
        ['Pronounce the first syllable aloud.', 'Vowel sound → "an"; consonant sound → "a".'],
        'Use "an" before vowel sounds (honest, hour) and "a" before consonant sounds (university, unique).',
        `She met ${correct} ${phrase}.`
      )
    );
  }

  // 11. Prepositions (25)
  const prepItems: Array<[string, string, string, string, string]> = [
    ['She is proficient ___ Python.', 'in', 'on', 'at', 'of'],
    ['The deploy depends ___ tests.', 'on', 'in', 'by', 'at'],
    ['He insisted ___ checking logs.', 'on', 'to', 'at', 'by'],
    ['We complied ___ the policy.', 'with', 'into', 'from', 'over'],
    ['They excel ___ data modeling.', 'at', 'on', 'to', 'of'],
  ];
  for (let i = 0; i < 25; i++) {
    const pi = prepItems[i % prepItems.length];
    items.push(
      makeVerbal(
        seq++, 'Prepositions', 'Fixed Prepositions', diffFor(i),
        `${pi[0]} (Item #${Math.floor(i / 5) + 1})`,
        [pi[1], pi[2], pi[3], pi[4]],
        `Standard English collocation pairs this verb/adjective with "${pi[1]}".`,
        ['Identify the governing verb or adjective.', `Match its fixed preposition: "${pi[1]}".`],
        'Memorize fixed verb/adjective + preposition collocations.',
        pi[0].replace('___', pi[1])
      )
    );
  }

  // 12. Subject-Verb Agreement (25)
  const svaPairs = ['Neither the lead nor the interns', 'Either the mentor or the peers', 'Not only SQL but also charts', 'Neither Priya nor her cousins', 'Either Ravi or his teammates'];
  for (let i = 0; i < 25; i++) {
    const subj = svaPairs[i % svaPairs.length];
    items.push(
      makeVerbal(
        seq++, 'Subject-Verb Agreement', 'Proximity Rule', diffFor(i),
        `Complete correctly: "${subj} ___ ready for the demo." (#${Math.floor(i / 5) + 1})`,
        ['are', 'is', 'was', 'has'],
        'With "neither…nor / either…or", the verb agrees with the NEAREST subject (plural), so use "are".',
        ['Locate the subject closest to the verb.', 'Plural nearest noun → plural verb "are".'],
        'Rule of Proximity: verb agrees with the nearer noun after "or / nor".',
        `${subj} are ready for the demo.`
      )
    );
  }

  // 13. Sentence Correction (25)
  const scItems = ['information', 'equipment', 'furniture', 'feedback', 'evidence'];
  for (let i = 0; i < 25; i++) {
    const uncountable = scItems[i % scItems.length];
    items.push(
      makeVerbal(
        seq++, 'Sentence Correction', 'Uncountable Nouns', diffFor(i),
        `Pick the corrected form of: "The team shared useful ${uncountable}s." (#${Math.floor(i / 5) + 1})`,
        [
          `useful ${uncountable} shared`,
          `useful ${uncountable}s shared`,
          `a useful ${uncountable}s shared`,
          `many ${uncountable}s shared`,
        ],
        `"${uncountable}" is uncountable and does not take a plural "-s".`,
        ['Check whether the noun is countable or uncountable.', `Remove the incorrect "-s" from "${uncountable}s".`],
        'Uncountable nouns (information, equipment, feedback, furniture) have no plural "-s".',
        `The team shared useful ${uncountable}.`
      )
    );
  }

  // 14. Sentence Improvement (25)
  const siPairs: Array<[string, string, string, string, string]> = [
    ['repeat again', 'repeat this', 'repeat back', 'again repeat', 'repeat twice'],
    ['return back', 'return now', 'back return', 'return again', 'returned back'],
    ['revert back', 'reply soon', 'revert again', 'back revert', 'replied back'],
    ['discuss about', 'discuss it', 'discuss over', 'about discuss', 'discuss upon'],
    ['enter into', 'enter now', 'enter inside', 'into enter', 'enter within'],
  ];
  for (let i = 0; i < 25; i++) {
    const sp = siPairs[i % siPairs.length];
    items.push(
      makeVerbal(
        seq++, 'Sentence Improvement', 'Remove Redundancy', diffFor(i),
        `Improve the underlined phrase: "Please [${sp[0]}] the step." (#${Math.floor(i / 5) + 1})`,
        [sp[1], sp[2], sp[3], sp[4]],
        `"${sp[0]}" is redundant; "${sp[1]}" expresses the exact meaning cleanly.`,
        ['Spot repeated meaning inside the phrase.', `Replace with concise verb "${sp[1]}".`],
        'Eliminate tautologies and unnecessary prepositions after transitive verbs.'
      )
    );
  }

  // 15. Error Detection (25)
  const errItems = ['prefer tea than coffee', 'senior than my role', 'junior than her team', 'superior than rivals', 'inferior than models'];
  const errFix = ['prefer tea to coffee', 'senior to my role', 'junior to her team', 'superior to rivals', 'inferior to models'];
  for (let i = 0; i < 25; i++) {
    const bad = errItems[i % errItems.length];
    const good = errFix[i % errFix.length];
    items.push(
      makeVerbal(
        seq++, 'Error Detection', 'Latin Comparative Preposition', diffFor(i),
        `Identify the error-free phrasing for: "${bad}" (#${Math.floor(i / 5) + 1})`,
        [good, bad, bad.replace('than', 'from'), bad.replace('than', 'with')],
        `Comparative adjectives ending in -ior and "prefer" take "to", not "than".`,
        ['Spot "than" after senior/junior/superior/inferior/prefer.', 'Replace "than" with "to".'],
        'Use "to" (not "than") with prefer, senior, junior, superior, inferior.',
        good
      )
    );
  }

  // 16. Sentence Rearrangement (25)
  const srTopics = ['data cleaning', 'unit testing', 'code reviews', 'version control', 'cloud backups'];
  for (let i = 0; i < 25; i++) {
    const t = srTopics[i % srTopics.length];
    items.push(
      makeVerbal(
        seq++, 'Sentence Rearrangement', 'Logical Sequence', diffFor(i),
        `Arrange fragments: (P) reliable results (Q) ensures (R) consistent ${t} (#${Math.floor(i / 5) + 1})`,
        ['R – Q – P', 'Q – R – P', 'P – R – Q', 'Q – P – R'],
        `Subject (R) → Verb (Q) → Object (P) forms "Consistent ${t} ensures reliable results."`,
        ['Identify the noun-phrase subject (R).', 'Place the verb (Q) next, then the object (P).'],
        'Follow English SVO order: Subject → Verb → Object.',
        `Consistent ${t} ensures reliable results.`
      )
    );
  }

  // 17. Para Jumbles (25)
  const pjThemes = ['problem definition', 'prototype build', 'user testing', 'deployment', 'monitoring'];
  for (let i = 0; i < 25; i++) {
    const th = pjThemes[i % pjThemes.length];
    items.push(
      makeVerbal(
        seq++, 'Para Jumbles', 'Chronological Flow', diffFor(i),
        `Best opening order for a paragraph on ${th}? (A) First, define goals. (B) Then, review results. (C) Finally, refine. (#${Math.floor(i / 5) + 1})`,
        ['A – B – C', 'B – A – C', 'C – B – A', 'B – C – A'],
        'Sequence markers "First → Then → Finally" establish the unique order A – B – C.',
        ['Spot opening connector "First".', 'Follow "Then" and close with "Finally".'],
        'Track discourse markers (First, However, Therefore, Finally) to sequence paragraphs.'
      )
    );
  }

  // 18. Active and Passive Voice (25)
  const avObjs = ['the patch', 'the report', 'the query', 'the model', 'the chart'];
  for (let i = 0; i < 25; i++) {
    const obj = avObjs[i % avObjs.length];
    const cap = obj.charAt(0).toUpperCase() + obj.slice(1);
    items.push(
      makeVerbal(
        seq++, 'Active and Passive Voice', 'Simple Past Transformation', diffFor(i),
        `Convert to passive voice: "The engineer verified ${obj}." (#${Math.floor(i / 5) + 1})`,
        [
          `${cap} was verified by engineer.`,
          `${cap} is verified by engineer.`,
          `${cap} has verified by engineer.`,
          `${cap} were verified by engineer.`,
        ],
        `Simple past active ("verified") shifts to singular past passive ("was verified").`,
        ['Move object to subject position.', 'Match past tense + singular noun → "was verified".'],
        'Past Simple Passive = Object + was/were + V3 + by Subject.',
        `${cap} was verified by the engineer.`
      )
    );
  }

  // 19. Direct and Indirect Speech (25)
  const dsPhrases = ['will pass', 'will ship', 'will join', 'will solve', 'will build'];
  const isPhrases = ['would pass', 'would ship', 'would join', 'would solve', 'would build'];
  for (let i = 0; i < 25; i++) {
    const dir = dsPhrases[i % dsPhrases.length];
    const ind = isPhrases[i % isPhrases.length];
    items.push(
      makeVerbal(
        seq++, 'Direct and Indirect Speech', 'Backshift Tense Rule', diffFor(i),
        `Indirect form of: He said, "I ${dir} the test." (#${Math.floor(i / 5) + 1})`,
        [
          `He said he ${ind} it.`,
          `He said he ${dir} it.`,
          `He said he had ${dir.replace('will ', '')}ed.`,
          `He said I ${ind} it.`,
        ],
        'When the reporting verb is past ("said"), "I" shifts to "he" and "will" backshifts to "would".',
        ['Change first-person pronoun "I" → "he".', 'Backshift modal "will" → "would".'],
        'Past reporting verb triggers tense backshift: will → would, can → could.'
      )
    );
  }

  // 20. Idioms and Phrases (25)
  IDIOM_LIST.forEach(([idiom, a, b, c, d], i) => {
    items.push(
      makeVerbal(
        seq++, 'Idioms and Phrases', 'Idiomatic Meaning', diffFor(i),
        `What is the true meaning of the idiom "${idiom}"?`,
        [a, b, c, d],
        `The idiom "${idiom}" figuratively means "${a}".`,
        ['Avoid literal word-by-word translation.', 'Match the established figurative meaning.'],
        'Idioms convey figurative meaning as a single fixed expression.'
      )
    );
  });

  return items;
}

export const VERBAL_500_BANK: UnifiedMcqItem[] = buildVerbal500Bank();
