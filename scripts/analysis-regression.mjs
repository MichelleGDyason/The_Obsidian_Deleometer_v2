import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import Module from 'node:module';

class ObsidianStubClass {}

const aceStepRequests = [];
const originalLoad = Module._load;
Module._load = function loadWithObsidianStub(request, parent, isMain) {
  if (request === 'obsidian') {
    return {
      App: ObsidianStubClass,
      Editor: ObsidianStubClass,
      MarkdownView: ObsidianStubClass,
      Modal: ObsidianStubClass,
      Notice: ObsidianStubClass,
      Plugin: ObsidianStubClass,
      PluginSettingTab: ObsidianStubClass,
      Setting: ObsidianStubClass,
      WorkspaceLeaf: ObsidianStubClass,
      ItemView: ObsidianStubClass,
      TFile: ObsidianStubClass,
      TFolder: ObsidianStubClass,
      Platform: { isMobileApp: false },
      parseYaml: () => ({}),
      requestUrl: async (options) => {
        aceStepRequests.push(options);
        if (options.url.endsWith('/release_task')) {
          return { status: 200, headers: {}, json: { data: { task_id: 'test-vocal-task' } }, text: '', arrayBuffer: new ArrayBuffer(0) };
        }
        if (options.url.endsWith('/query_result')) {
          return {
            status: 200,
            headers: {},
            json: {
              data: [{
                task_id: 'test-vocal-task',
                status: 1,
                result: JSON.stringify([{ file: '/v1/audio?path=%2Ftmp%2Ftest-vocal.wav' }])
              }]
            },
            text: '',
            arrayBuffer: new ArrayBuffer(0)
          };
        }
        if (options.url.includes('/v1/audio?')) {
          return { status: 200, headers: {}, json: null, text: '', arrayBuffer: new Uint8Array([82, 73, 70, 70]).buffer };
        }
        if (options.url.endsWith('/health')) {
          return { status: 200, headers: {}, json: { data: { status: 'ok', service: 'ACE-Step API', version: '1.0' } }, text: '', arrayBuffer: new ArrayBuffer(0) };
        }
        return { status: 200, headers: {}, json: {}, text: '', arrayBuffer: new ArrayBuffer(0) };
      }
    };
  }
  return originalLoad.call(this, request, parent, isMain);
};

const require = createRequire(import.meta.url);
const pluginModule = require('../main.js');
const DeleometerPlugin = pluginModule.default || pluginModule;
const plugin = Object.create(DeleometerPlugin.prototype);

const modelMigration = Object.create(DeleometerPlugin.prototype);
for (const savedModel of [undefined, 'gpt-4o', 'gpt-4o-mini', 'gpt-4o-mini-2024-07-18', 'gpt-4.1', 'gpt-4.1-mini', 'gpt-4.1-mini-2025-04-14', 'gpt-6.1-terra']) {
  modelMigration.loadData = async () => ({ openaiModel: savedModel, aiProvider: 'ollama', localModel: 'custom-local' });
  await modelMigration.loadSettings();
  assert.equal(modelMigration.settings.openaiModel, savedModel === 'gpt-6.1-terra' ? savedModel : 'gpt-6-luna');
  assert.equal(modelMigration.settings.aiProvider, 'ollama');
  assert.equal(modelMigration.settings.localModel, 'custom-local');
}
modelMigration.settings.openaiApiKey = 'test-key';
modelMigration.settings.openaiModel = 'gpt-4o-mini';
let cloudRequest;
modelMigration.fetchJson = async (_url, _provider, _fallback, init) => {
  cloudRequest = JSON.parse(init.body);
  return { data: { choices: [{ message: { content: '{"analysis":"Test"}' } }] } };
};
assert.equal(await modelMigration.callOpenAIChatCompletion({
  messages: [{ role: 'user', content: 'Return JSON.' }],
  max_tokens: 2500,
  response_format: { type: 'json_object' },
  temperature: 1
}), '{"analysis":"Test"}');
assert.deepEqual(cloudRequest, {
  model: 'gpt-6-luna',
  response_format: { type: 'json_object' },
  max_completion_tokens: 2500,
  reasoning_effort: 'none',
  messages: [{ role: 'user', content: 'Return JSON.' }]
});

plugin.settings = {
  selectedPerspectives: [
    'lacanian_perspective',
    'jungian_perspective',
    'phenomenology_perspective'
  ],
  outputLanguage: 'english'
};

plugin.settings.aceStepVocalStyle = 'Expressive alto lead, art-pop rhythm section, piano, strings, and a decisive chorus.';
plugin.settings.aceStepVocalType = 'female';
plugin.settings.aceStepDurationSeconds = 185;
plugin.settings.aceStepEndpoint = 'http://127.0.0.1:8001';
const aceStepSongRequest = plugin.buildAceStepSongRequest({
  title: 'Open the Eastern Window',
  rationale: 'Turns the journal entry into a movement from hesitation toward chosen action.',
  mood: 'determined, luminous, and tender',
  tempoBpm: 106,
  keyCenter: 'D',
  scaleMode: 'major',
  chordProgression: ['D', 'A', 'Bm', 'G'],
  motifDegrees: [1, 3, 5, 6],
  hookLine: 'Open the eastern window',
  lyrics: '[Verse 1]\nThe room is learning morning\n\n[Chorus]\nOpen the eastern window'
});
assert.equal(aceStepSongRequest.lyrics.includes('[Chorus]'), true, 'ACE-Step should receive the complete sectioned lyrics');
assert.equal(aceStepSongRequest.bpm, 106, 'ACE-Step should receive the song tempo');
assert.equal(aceStepSongRequest.key_scale, 'D Major', 'ACE-Step should receive the intended key and mode');
assert.equal(aceStepSongRequest.audio_duration, 185, 'ACE-Step should receive the configured full-song duration');
assert.match(aceStepSongRequest.prompt, /not an instrumental/i, 'ACE-Step should be explicitly asked for vocals');
assert.match(aceStepSongRequest.prompt, /clearly feminine adult lead singing voice/i, 'ACE-Step should receive the selected female vocal direction');
assert.match(aceStepSongRequest.prompt, /do not imitate any named artist/i, 'ACE-Step should receive an originality safeguard');
assert.equal(aceStepSongRequest.use_format, false, 'ACE-Step should preserve the Deleometer lyrics rather than rewrite them');
const renderedVocalTrack = await plugin.renderAceStepSong({
  title: 'Open the Eastern Window',
  rationale: 'Turns the journal entry into a movement from hesitation toward chosen action.',
  mood: 'determined, luminous, and tender',
  tempoBpm: 106,
  keyCenter: 'D',
  scaleMode: 'major',
  chordProgression: ['D', 'A', 'Bm', 'G'],
  motifDegrees: [1, 3, 5, 6],
  hookLine: 'Open the eastern window',
  lyrics: '[Verse 1]\nThe room is learning morning\n\n[Chorus]\nOpen the eastern window'
});
assert.equal(renderedVocalTrack.byteLength, 4, 'ACE-Step should download the completed vocal WAV');
assert.ok(aceStepRequests.some((request) => request.url.endsWith('/release_task')), 'ACE-Step should submit a generation task');
assert.ok(aceStepRequests.some((request) => request.url.endsWith('/query_result')), 'ACE-Step should poll the generation task');
assert.ok(aceStepRequests.some((request) => request.url.includes('/v1/audio?')), 'ACE-Step should fetch the generated WAV');

let capturedProtocolRequest = null;
plugin.hasAIProviderConfigured = () => true;
plugin.getAIProviderSetupNotice = () => '';
plugin.getDictionaryModePrompt = () => '';
plugin.getOutputLanguagePrompt = () => '';
plugin.createAIChatCompletion = async (request) => {
  capturedProtocolRequest = request;
  return JSON.stringify({
    perspectives: {
      tessa_laird_cinemal: 'A Cinemal interpretation grounded in the entry.',
      hermeneutics_perspective: 'A hermeneutic interpretation grounded in the entry.'
    },
    further_readings: {}
  });
};

await plugin.getChronologicalPerspectiveAnalysis(
  'Green and violet reflections moved across a scratched tram window.',
  [
    {
      key: 'tessa_laird_cinemal',
      perspective: {
        title: "Tessa Laird's Cinemal",
        description: 'Colour-as-animal, repetition, tactility, cries, camera perception, animacy, shimmering, and more-than-human co-authorship',
        group: 'narrative_media_frame'
      }
    },
    {
      key: 'hermeneutics_perspective',
      perspective: {
        title: 'Hermeneutics',
        description: 'Interpretation, pre-understanding, tradition, dialogue, horizons, and the movement between part and whole',
        group: 'philosophy_first_discipline'
      }
    }
  ],
  '',
  '',
  ''
);

const protocolPrompt = capturedProtocolRequest?.messages
  ?.find((message) => message.role === 'user')
  ?.content || '';
assert.match(
  protocolPrompt,
  /tessa_laird_cinemal:[\s\S]*Analysis protocol \(source_backed_protocol\):[\s\S]*experimental film becoming-animal/i,
  'the Obsidian AI request should embed the source-backed Cinemal protocol'
);
assert.match(
  protocolPrompt,
  /hermeneutics_perspective:[\s\S]*Analysis protocol \(catalogue_protocol\):[\s\S]*evidence to notice/i,
  'the Obsidian AI request should embed the catalogue protocol for ordinary lenses'
);

function countHorizontalRules(content) {
  return content
    .split(/\r?\n/)
    .filter((line) => /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line))
    .length;
}

function writeStatus(content, status) {
  const statusMarkdown = plugin.buildAnalysisStatusMarkdown(status);
  const analysisStart = plugin.findAnalysisSectionStart(content);
  return analysisStart !== -1
    ? `${content.slice(0, analysisStart).trimEnd()}${statusMarkdown}`
    : `${content.trimEnd()}${statusMarkdown}`;
}

let statusDocument = [
  '# Regression journal',
  '',
  'A short entry about postponing a difficult message.'
].join('\n');

for (const status of [
  'Analysis started.',
  'Analyzing chronological sequence, batch 1/1...',
  'Recovering omitted perspective: Lacanian Psychoanalysis...',
  'Analysis could not be completed: sample failure'
]) {
  statusDocument = writeStatus(statusDocument, status);
}

assert.equal(
  statusDocument.match(/^##\s+.*AI Analysis.*$/gm)?.length || 0,
  1,
  'status updates should leave one AI Analysis heading'
);
assert.ok(
  countHorizontalRules(statusDocument) <= 1,
  'status updates should not accumulate horizontal rules'
);
assert.match(statusDocument, /sample failure/, 'failure status should remain visible');

const separatorHeavyDocument = [
  '# Regression journal',
  '',
  'A short entry.',
  '',
  ...Array.from({ length: 713 }, () => '---\n'),
  '## 🔍 AI Analysis',
  '',
  '*Status: stale failure*'
].join('\n');
const cleanedSeparatorDocument = writeStatus(separatorHeavyDocument, 'Retrying once.');
assert.equal(
  countHorizontalRules(cleanedSeparatorDocument),
  1,
  'a status update should collapse a pre-existing separator explosion'
);
assert.equal(
  cleanedSeparatorDocument.match(/^##\s+.*AI Analysis.*$/gm)?.length || 0,
  1,
  'a status update should leave one heading after cleaning a separator explosion'
);

const rawSections = plugin.extractRawPerspectiveAnalyses(
  [
    '### Lacanian Psychoanalysis',
    'The delayed message is read through desire, address, and the Other.',
    '',
    '### Jungian Analysis',
    'The hesitation marks a threshold where shadow material can be approached.'
  ].join('\n'),
  [
    { key: 'lacanian_perspective', perspective: { title: 'Lacanian Psychoanalysis' } },
    { key: 'jungian_perspective', perspective: { title: 'Jungian Analysis' } }
  ]
);

assert.ok(rawSections.lacanian_perspective?.trim(), 'raw headed prose should recover Lacanian text');
assert.ok(rawSections.jungian_perspective?.trim(), 'raw headed prose should recover Jungian text');

const rawFallback = plugin.extractRawPerspectiveAnalyses(
  'The model returned plain prose rather than JSON, but it is still useful analysis.',
  [
    { key: 'phenomenology_perspective', perspective: { title: 'Phenomenology' } },
    { key: 'jungian_perspective', perspective: { title: 'Jungian Analysis' } }
  ]
);

assert.ok(
  rawFallback.phenomenology_perspective?.trim(),
  'plain raw prose should be retained under the first intended perspective'
);

const providerFailure = Object.assign(new Error('quota exceeded'), {
  provider: 'openai',
  status: 429
});
let fallbackRequestCount = 0;
plugin.hasAIProviderConfigured = () => true;
plugin.prepareJournalContentForAnalysis = async (content) => content;
plugin.getPersonalityContextForAI = () => '';
plugin.getAuthorMemoryContextForAI = () => '';
plugin.getReaderContextPrompt = () => '';
plugin.getLocalDateContext = () => '';
plugin.getChronologicalPerspectiveAnalysis = async () => {
  throw providerFailure;
};
plugin.getSingleGeneratedPerspectiveAnalysis = async () => {
  fallbackRequestCount += 1;
  return { analysis: '', furtherReadings: [] };
};

await assert.rejects(
  plugin.getMultiPerspectiveAnalysis('A short entry.'),
  (error) => error === providerFailure,
  'systemic provider failures should be surfaced directly'
);
assert.equal(
  fallbackRequestCount,
  0,
  'systemic provider failures should not trigger one retry per perspective'
);

const markdown = plugin.buildAnalysisMarkdown({
  perspectives: {
    lacanian_perspective: 'The message becomes a scene of address, desire, and risk.',
    freudian_psychoanalysis: 'The delay can be read through conflict, repression, and compromise formation.',
    nietzschean_perspective: 'The entry tests inherited values against an emerging way of living.',
    second_testament_christian_interpretation: 'The entry can be read through grace, relation, and transformation.',
    platonic_perspective: 'The entry moves dialectically between appearance, desire, and a possible good.',
    pagan_interpretation: 'Seasonal and land-based relations place the decision within cycles and reciprocity.',
    irigarayian_perspective: 'Sexuate difference asks how relation can preserve difference without hierarchy.',
    jungian_perspective: '',
    phenomenology_perspective: '   '
  },
  furtherReadings: {
    lacanian_perspective: ['Jacques Lacan, Ecrits - for desire and speech.'],
    jungian_perspective: ['This should not render because the analysis is blank.']
  },
  groupSyntheses: {
    psychoanalytic_clinical: ''
  },
  philosophicalReaccumulation: '',
  inspirationalSong: null,
  authorMemorySummary: '',
  goalSuggestions: [],
  analysisWarnings: ['  Parser fallback used sample raw text.  ', '']
}, 'Regression journal.md');

assert.match(markdown, /### Lacanian Psychoanalysis/, 'non-empty perspective should render');
assert.match(markdown, /### Luce Irigaray's Sexuate Difference/, 'Irigaray should render with the Sexuate Difference title');
assert.doesNotMatch(markdown, /### Jungian Analysis/, 'blank perspective should not render');
assert.doesNotMatch(markdown, /### Phenomenology/, 'whitespace-only perspective should not render');
assert.ok(countHorizontalRules(markdown) <= 1, 'analysis markdown should not contain repeated rules');
assert.match(markdown, /Parser fallback used sample raw text/, 'non-empty warning should render once');
assert.match(markdown, /Period: .*Family:/, 'perspectives should display temporal and family context');
assert.ok(
  markdown.indexOf('### Pagan Interpretation') < markdown.indexOf('### Second Testament / Christian Interpretation'),
  'pagan interpretation should precede the Second Testament in chronology'
);
assert.ok(
  markdown.indexOf('### Platonic Philosophy') < markdown.indexOf('### Second Testament / Christian Interpretation'),
  'Plato should precede the Second Testament in chronology'
);
assert.ok(
  markdown.indexOf('### Nietzschean Philosophy') < markdown.indexOf('### Freudian Psychoanalysis')
    && markdown.indexOf('### Freudian Psychoanalysis') < markdown.indexOf('### Lacanian Psychoanalysis'),
  'Nietzsche, Freud, and Lacan should retain chronological order'
);

const temporalMarkdown = plugin.buildAnalysisMarkdown({
  perspectives: {
    kierkegaard_existential_faith: 'Kierkegaard reads inwardness, anxiety, and choice through the task of becoming a self.',
    nietzschean_perspective: 'Nietzsche asks how inherited values were made and whether they can be overcome.'
  },
  furtherReadings: {},
  perspectiveSongs: {},
  groupSyntheses: {},
  philosophicalReaccumulation: '',
  inspirationalSong: null,
  authorMemorySummary: '',
  goalSuggestions: [],
  analysisWarnings: []
}, 'Temporal regression.md');
assert.match(temporalMarkdown, /1843 CE \(Either\/Or and Fear and Trembling\)/, 'Kierkegaard should display an exact chronology anchor');
assert.match(temporalMarkdown, /1872 CE \(The Birth of Tragedy/, 'Nietzsche should display an exact chronology anchor');
assert.ok(
  temporalMarkdown.indexOf('### Søren Kierkegaard') < temporalMarkdown.indexOf('### Nietzschean Philosophy'),
  'Kierkegaard should appear before Nietzsche in the historical sequence'
);

const druidicAnalysis = plugin.ensureDruidicBardicCoda(
  'The Druidic frame notices the entry\'s relation to land and memory.',
  'I keep returning to the river and the old oak.'
);
assert.match(druidicAnalysis, /Bardic Coda/, 'Druidic analysis should always end with a bardic coda');
assert.match(druidicAnalysis, /river|oak/i, 'the bardic coda should borrow images from the journal entry');

const readingPerspectives = [
  { key: 'hermeneutics_perspective', perspective: { title: 'Hermeneutics' } },
  { key: 'ralph_waldo_emerson_environmental_thought', perspective: { title: "Ralph Waldo Emerson's Environmental Thought" } }
];
const hermeneuticsReadings = plugin.completePerspectiveFurtherReadings(
  'hermeneutics_perspective',
  ['Ralph Waldo Emerson, Nature — a nearby environmental reading.', 'Hans-Georg Gadamer, Truth and Method — interpretation as dialogue.'],
  readingPerspectives
);
assert.ok(hermeneuticsReadings.length >= 3, 'Hermeneutics should receive a complete reading set');
assert.ok(!hermeneuticsReadings.some((reading) => /Emerson/i.test(reading)), 'Hermeneutics readings should reject Emerson contamination');
assert.ok(hermeneuticsReadings.some((reading) => /Gadamer/i.test(reading)), 'Hermeneutics readings should retain relevant suggestions');

assert.deepEqual(
  plugin.getFurtherReadingStrings([
    { author: 'Tessa Laird', title: 'Cinemal', why: 'Develops colour, tactility, animal sound, and experimental film.' },
    { author: 'Gilles Deleuze', work: 'Cinema 1', relevance: 'Provides a contrasting account of movement and the cinematic image.' }
  ]),
  [
    'Tessa Laird, Cinemal — Develops colour, tactility, animal sound, and experimental film.',
    'Gilles Deleuze, Cinema 1 — Provides a contrasting account of movement and the cinematic image.'
  ],
  'further-reading parsing should recover structured author/work objects rather than silently dropping them'
);
assert.deepEqual(
  plugin.getFurtherReadingStrings('- First Author, First Work — useful context\n- Second Author, Second Work — another context'),
  ['First Author, First Work — useful context', 'Second Author, Second Work — another context'],
  'further-reading parsing should recover newline-delimited reading lists'
);
assert.deepEqual(
  plugin.getFurtherReadingRecord({
    furtherReadings: { tessa_laird_cinemal: ['Tessa Laird, Cinemal'] }
  }),
  { tessa_laird_cinemal: ['Tessa Laird, Cinemal'] },
  'further-reading parsing should accept the common camelCase response shape'
);

const fallbackSong = plugin.buildFallbackInspirationalSong(
  'I felt fear, grief, doubt, loss, and darkness, but I want to begin again.',
  'The entry finds a practical opening toward a different future.'
);
assert.equal(fallbackSong.scaleMode, 'major', 'inspirational fallback audio should resolve in a major key');
assert.equal(fallbackSong.chordProgression.length, 4, 'inspirational fallback should provide a complete progression');
assert.doesNotMatch(
  fallbackSong.lyrics,
  /I carried the weight|I carried the weather|keep moving/i,
  'fallback lyrics should not reuse the old stock opening or encouragement filler'
);
assert.deepEqual(
  plugin.getSongLyricQualityIssues(
    fallbackSong,
    'I felt fear, grief, doubt, loss, and darkness, but I want to begin again.'
  ),
  [],
  'the entry-specific fallback should pass the same quality gate as an AI lyric'
);

const variedFallbackOpenings = [
  'At dusk the tram window flashed green and violet while the wipers scratched the glass.',
  'The empty kitchen table held an unopened letter and a cold blue cup.',
  'I laughed during the difficult meeting when the projector suddenly went dark.',
  'The garden gate would not close, but new leaves had appeared along the fence.',
  'A red scarf moved in the station crowd while the departure board kept changing.'
].map((entry) => plugin.buildFallbackInspirationalSong(entry, '').lyrics.split('\n').slice(0, 5).join('\n'));
assert.ok(
  new Set(variedFallbackOpenings).size >= 3,
  'different journal entries should produce materially varied fallback openings'
);

const genericSongIssues = plugin.getSongLyricQualityIssues({
  ...fallbackSong,
  lyrics: [
    'Verse 1',
    'I carried the weight and I carried the weather',
    'I will rise from the ashes and find my way',
    'I know the storm will pass into a brighter day',
    'I take it one step at a time',
    '',
    'Chorus',
    'Keep moving, I will not break',
    'Keep moving, I will not break'
  ].join('\n')
}, 'The wet tram window flashed green and violet.');
assert.ok(
  genericSongIssues.some((issue) => /stock AI-song phrase/i.test(issue)),
  'the lyric quality gate should reject familiar AI-song clichés'
);
assert.match(
  plugin.getSongwritingCraftRequirements(),
  /song rather than a prose summary|specific sensory|stock AI-song phrases/i,
  'song prompts should explicitly require song craft, entry specificity, and cliché removal'
);

const accidentalSong = plugin.parseInspirationalSong({
  title: 'Windows Open',
  rationale: 'A bright song that gathers momentum through a rising refrain.',
  mood: 'warm and expansive',
  tempo_bpm: 108,
  key_center: 'E♭',
  scale_mode: 'major',
  chord_progression: ['E♭', 'B♭', 'Cm', 'A♭'],
  motif_degrees: [1, 2, 3, 5, 6, 5, 3, 1],
  hook_line: 'Open the windows to the morning',
  lyrics: 'Verse\nA different line of light arrives\n\nChorus\nOpen the windows to the morning'
});
assert.equal(accidentalSong?.keyCenter, 'Eb', 'flat key centres should be normalized and preserved');
assert.deepEqual(
  accidentalSong?.chordProgression,
  ['Eb', 'Bb', 'Cm', 'Ab'],
  'flat-root chords should be normalized and preserved'
);
assert.equal(plugin.parseSimpleChord('F#m').root, 'F#', 'sharp-root minor chords should parse');
assert.equal(plugin.parseSimpleChord('Bbsus4').quality, 'sus4', 'suspended flat-root chords should parse');

const correctedInspirationalHarmony = plugin.resolveInspirationalSongHarmony({
  ...fallbackSong,
  keyCenter: 'D',
  scaleMode: 'minor',
  chordProgression: ['Dm', 'Bb', 'F', 'C']
});
assert.equal(correctedInspirationalHarmony.scaleMode, 'major', 'inspirational songs should not retain a minor tonal centre');
assert.deepEqual(
  correctedInspirationalHarmony.chordProgression,
  ['D', 'A', 'Bm', 'G'],
  'minor inspirational harmony should be replaced with a coherent major-key progression'
);

plugin.createAIChatCompletion = async () => JSON.stringify({ title: 'Partial response' });
const recoveredDruidicSong = await plugin.getPerspectiveSong(
  'The river, oak, and returning path stayed with me.',
  'druidic_interpretation',
  'The entry asks how land, memory, and oral relation can support a renewed step.'
);
assert.ok(recoveredDruidicSong.lyrics.trim(), 'an incomplete AI song response should still produce lyrics');
assert.match(recoveredDruidicSong.lyrics, /Bardic Refrain|Bardic Coda/, 'a recovered Druidic song should contain a bardic section');

const previewSongA = {
  ...fallbackSong,
  title: 'First New Morning',
  lyrics: 'Verse\nThe first path opens.\n\nChorus\nCarry the morning forward.'
};
const previewSongB = {
  ...previewSongA,
  lyrics: 'Verse\nA second path bends toward the sea.\n\nChorus\nLet a different rhythm carry me.'
};
const previewA = Buffer.from(plugin.renderInspirationalSongWav(previewSongA));
const repeatedPreviewA = Buffer.from(plugin.renderInspirationalSongWav(previewSongA));
const previewB = Buffer.from(plugin.renderInspirationalSongWav(previewSongB));
assert.equal(Buffer.compare(previewA, repeatedPreviewA), 0, 'the same saved song should reproduce the same synthesized preview');
assert.notEqual(Buffer.compare(previewA, previewB), 0, 'new song material should synthesize a newly arranged musical preview');
let accumulatedSampleDifference = 0;
let comparedSampleCount = 0;
for (let offset = 44; offset + 1 < Math.min(previewA.length, previewB.length); offset += 2) {
  accumulatedSampleDifference += Math.abs(previewA.readInt16LE(offset) - previewB.readInt16LE(offset));
  comparedSampleCount += 1;
}
assert.ok(
  accumulatedSampleDifference / comparedSampleCount > 500,
  'new song previews should be materially different, not merely byte-distinct'
);
assert.equal(previewA.toString('ascii', 0, 4), 'RIFF', 'song previews should remain valid WAV files');
assert.equal(previewA.readUInt32LE(24), 22050, 'song previews should retain the expected sample rate');

console.log('analysis regression checks passed');
