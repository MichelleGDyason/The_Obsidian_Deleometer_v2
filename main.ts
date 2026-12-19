import { App, Editor, MarkdownView, Modal, Notice, Plugin, PluginSettingTab, Setting, WorkspaceLeaf, ItemView, Platform, TFile, TFolder, parseYaml, requestUrl } from 'obsidian';
import { buildLensAnalysisGuidance } from './chatgpt-app/src/lens-guidance';

const VIEW_TYPE_DASHBOARD = 'deleometer-dashboard';
const VIEW_TYPE_AI_CHAT = 'deleometer-ai-chat';
const MYERS_BRIGGS_PERSPECTIVE_KEY = 'myers_briggs_perspective';

interface PerspectiveGroup {
  title: string;
  description: string;
}

interface PerspectiveDefinition {
  title: string;
  description: string;
  group: string;
}

interface PerspectiveMetadata {
  tradition?: string;
  orientation?: string;
  lineage?: string;
  chronology?: string;
}

interface OutputLanguageOption {
  label: string;
  prompt: string;
}

const PHILOSOPHY_GROUP_KEY = 'philosophy_first_discipline';

const PERSPECTIVE_GROUPS: Record<string, PerspectiveGroup> = {
  [PHILOSOPHY_GROUP_KEY]: {
    title: 'Philosophy as First Discipline',
    description: 'First principles, being, ethics, mind, theology, and metaphysical orientation'
  },
  religious_mythic_interpretation: {
    title: 'Religious, Mythic, and Pagan Interpretations',
    description: 'Ancient religions, mythic patterns, sacred texts, ritual worlds, divinities, covenant, revelation, and comparative spiritual meaning'
  },
  social_spatial_research: {
    title: 'Social, Spatial, and Research Methods',
    description: 'Maps, places, social structures, institutions, fieldwork, evidence, positionality, and methods for studying lived worlds'
  },
  narrative_media_frame: {
    title: 'Narrative, Media, and Frame Studies',
    description: 'Language, signs, story, mediation, public presentation, framing, nonfiction practice, and interaction order'
  },
  psychoanalytic_clinical: {
    title: 'Psychology, Psychiatry, Psychoanalysis, and Clinical Approaches',
    description: 'Psychological processes, psychiatric diagnosis, psychoanalytic conflict, attachment, personality, cognition, embodiment, and therapeutic interpretation'
  },
  family_care_guidance: {
    title: 'Family, Care, and Guidance Theories',
    description: 'Parenting, intergenerational care, kinship practice, family pedagogy, social expectation, guidance, and cultural formation'
  },
  archeo_genealogical_deconstruction: {
    title: 'Archeo-Genealogical and Deconstructive Thought',
    description: 'Power, discourse, difference, ideology, critique, and the recombination of inherited forms'
  },
  gender_sexuality_queer: {
    title: 'Gender, Sexuality, and Queer Studies',
    description: 'Gendered life, sexualities, lesbian and gay studies, trans studies, and queer norm critique'
  },
  race_coloniality_embodiment: {
    title: 'Race, Coloniality, and Embodiment Studies',
    description: 'Race, decoloniality, disability, madness, fatness, embodiment, and situated power'
  },
  systems_ecology_food: {
    title: 'Systems, Ecology, and Food Futures',
    description: 'Actor-networks, food systems, biomimicry, ecopoiesis, resilience, and ecological transition'
  },
  strategy_method_organisation: {
    title: 'Strategy, Method, and Organisation',
    description: 'Tactical method, risk, feasibility, SWOT, organisations, movements, and transformative futures'
  }
};

const PERSPECTIVES: Record<string, PerspectiveDefinition> = {
  indigenous_australian_philosophy_accumulated: { title: 'Australian Indigenous Philosophy Accumulated', description: 'Country, kinship, custodianship, relational law, story, ceremony, ecological obligation, sovereignty, survival, and living First Nations knowledge', group: PHILOSOPHY_GROUP_KEY },
  buddhist_psychology_perspective: { title: 'Buddhist Psychology', description: 'Dukkha or unsatisfactoriness, craving, impermanence, non-self, dependent arising, mindfulness, ethical cultivation, compassion, and liberation through changing one’s relation to experience', group: PHILOSOPHY_GROUP_KEY },
  confucianism_analysis: { title: 'Confucianism', description: 'Ritual, relation, cultivation, family obligation, humane conduct, study, governance, virtue, and ethical self-formation through patterned life', group: PHILOSOPHY_GROUP_KEY },
  platonic_perspective: { title: 'Platonic Philosophy', description: 'Forms, dialectic, eros, education, justice, and ascent toward truth', group: PHILOSOPHY_GROUP_KEY },
  aristotle_argonic_teachings: { title: "Aristotle's Argonic Teachings", description: 'Rhetoric, demonstration, causes, material conditions, practical judgment, virtue, persuasion, and action', group: PHILOSOPHY_GROUP_KEY },
  cynics_perspective: { title: "Cynics' Philosophy", description: 'Plain living, shameless truth-telling, social convention, need, freedom, and embodied critique', group: PHILOSOPHY_GROUP_KEY },
  stoicism_perspective: { title: 'Stoic Philosophy', description: 'Impressions and assent, what is and is not up to us, virtue, judgment, passions, practical exercise, cosmopolitan obligation, acceptance, and acting well under conditions one cannot control', group: PHILOSOPHY_GROUP_KEY },
  bible_teachings_perspective: { title: 'Bible Teachings', description: 'Wisdom, covenant, prophecy, parable, care, justice, and spiritual discernment', group: PHILOSOPHY_GROUP_KEY },
  metaphysical_analysis: { title: 'Metaphysical Analysis', description: 'Reality, causality, substance, possibility, identity, and ultimate commitments', group: PHILOSOPHY_GROUP_KEY },
  ontological_analysis: { title: 'Ontological Analysis', description: 'Modes of being, entities, relations, becoming, and existential structure', group: PHILOSOPHY_GROUP_KEY },
  ethical_analysis: { title: 'Ethical Analysis', description: 'Obligation, virtue, care, harm, responsibility, and practical judgment', group: PHILOSOPHY_GROUP_KEY },
  moral_philosophy_analysis: { title: 'Moral Philosophy', description: 'Right action, the good life, virtue, duty, consequence, character, judgment, value conflict, and how one ought to live with others', group: PHILOSOPHY_GROUP_KEY },
  value_theory_analysis: { title: 'Value Theory', description: 'Value, worth, goodness, preference, valuation, intrinsic and instrumental value, plural and incommensurable goods, and how people judge what matters', group: PHILOSOPHY_GROUP_KEY },
  philosophy_of_mind_perspective: { title: 'Philosophy of Mind', description: 'Consciousness, intention, emotion, agency, selfhood, and mental causation', group: PHILOSOPHY_GROUP_KEY },
  francis_bacon_empiricism: { title: "Francis Bacon's Experimental Method", description: 'Induction, observation, experiment, idols of the mind, practical inquiry, disciplined method, and knowledge built through organized investigation', group: PHILOSOPHY_GROUP_KEY },
  descartes_cogito_subject: { title: "René Descartes' Cogito and Subject", description: 'Doubt, certainty, mind-body distinction, thinking substance, inwardness, rational selfhood, and the cogito as a ground of knowledge', group: PHILOSOPHY_GROUP_KEY },
  spinoza_theologic_ethico_perspective: { title: "Spinoza's Theologic-Ethico Philosophy", description: 'Immanence, affect, necessity, freedom, substance, and ethical life', group: PHILOSOPHY_GROUP_KEY },
  leibniz_monadology_perspective: { title: "Gottfried Wilhelm Leibniz's Monadology", description: 'Monads, pre-established harmony, sufficient reason, possible worlds, perception, appetite, relation, and rational order', group: PHILOSOPHY_GROUP_KEY },
  lockean_personal_identity: { title: "John Locke's Personal Identity", description: 'Consciousness, memory, personhood, accountability, continuity, moral responsibility, and the self over time', group: PHILOSOPHY_GROUP_KEY },
  humean_bundle_self: { title: "David Hume's Bundle Theory of Self", description: 'Impressions, perceptions, habit, continuity, skepticism, identity as fiction, and the self as a bundle of experiences', group: PHILOSOPHY_GROUP_KEY },
  rousseau_political_thought: { title: "Jean-Jacques Rousseau's Political Thought", description: 'General will, inequality, freedom, education, civic life, corruption, dependence, moral sentiment, and the making of political community', group: PHILOSOPHY_GROUP_KEY },
  aesthetics_untranslatables: { title: 'Aesthetics', description: 'Aisthesis, sensation, taste, beauty, art, the sensible, judgment, translation, and the contested history of what aesthetics is taken to mean', group: PHILOSOPHY_GROUP_KEY },
  moral_naturalism_perspective: { title: 'Moral Naturalism', description: 'Moral facts, natural properties, human flourishing, reasons, science, normativity, value, and ethical life without supernatural grounding', group: PHILOSOPHY_GROUP_KEY },
  metaethics_analysis: { title: 'Metaethics', description: 'Moral truth, realism, anti-realism, reasons, value language, objectivity, motivation, and what it means for an ethical claim to count as true or justified', group: PHILOSOPHY_GROUP_KEY },
  kantian_transcendental_subject: { title: "Immanuel Kant's Transcendental Subject", description: 'Apperception, categories, autonomy, moral law, conditions of experience, and the self that organizes knowledge', group: PHILOSOPHY_GROUP_KEY },
  hegelian_recognition_subject: { title: "G.W.F. Hegel's Recognition and Subjectivity", description: 'Recognition, self-consciousness, lordship and bondage, dialectic, social freedom, history, and becoming a subject through others', group: PHILOSOPHY_GROUP_KEY },
  schelling_nature_philosophy: { title: "F. W. J. Schelling's Nature Philosophy", description: 'Nature as living productivity, freedom, development, polarity, organism, spirit in nature, and the restless dynamism of becoming', group: PHILOSOPHY_GROUP_KEY },
  kierkegaard_existential_faith: { title: "Søren Kierkegaard's Existential Faith", description: 'Anxiety, despair, subjectivity, inwardness, choice, faith, repetition, the leap, and becoming a self before God and others', group: PHILOSOPHY_GROUP_KEY },
  schopenhauer_will_representation: { title: "Arthur Schopenhauer's Will and Representation", description: 'Will, suffering, desire, representation, compassion, pessimism, ascetic interruption, and the restless structure of experience', group: PHILOSOPHY_GROUP_KEY },
  ralph_waldo_emerson_environmental_thought: { title: "Ralph Waldo Emerson's Environmental Thought", description: 'Nature, self-reliance, perception, moral imagination, correspondence, wildness, spiritual ecology, and learning from the more-than-human world', group: PHILOSOPHY_GROUP_KEY },
  nietzschean_perspective: { title: 'Nietzschean Philosophy', description: 'Genealogy of values, will to power, perspectivism, ressentiment, master and slave moralities, bad conscience, affirmation, eternal recurrence as a test, and self-overcoming', group: PHILOSOPHY_GROUP_KEY },
  bergson_duration_creativity: { title: "Henri Bergson's Duration and Creativity", description: 'Duration, intuition, elan vital, memory, novelty, movement, living time, and thought that follows process rather than static abstraction', group: PHILOSOPHY_GROUP_KEY },
  william_james_pragmatism: { title: "William James' Pragmatism", description: 'Practical consequences, experience, pluralism, stream of consciousness, habit, truth as what works in life, and ideas tested in lived practice', group: PHILOSOPHY_GROUP_KEY },
  collingwood_historical_imagination: { title: "R. G. Collingwood's Historical Imagination", description: 'Re-enactment of thought, historical consciousness, question-and-answer logic, evidence, context, and understanding action from within its problem-space', group: PHILOSOPHY_GROUP_KEY },
  logics_analysis: { title: 'Logics Analysis', description: 'Inference, validity, contradiction, entailment, formal structure, argument patterns, and what follows from what', group: PHILOSOPHY_GROUP_KEY },
  set_theory_analysis: { title: 'Set Theory', description: 'Sets, membership, subset, union, infinity, cardinality, formal relation, abstraction, structure, and how multiplicities can be rigorously organized', group: PHILOSOPHY_GROUP_KEY },
  epistemology_analysis: { title: 'Epistemology', description: 'Knowledge, belief, evidence, justification, error, testimony, certainty, ignorance, and the conditions under which a claim counts as known', group: PHILOSOPHY_GROUP_KEY },
  husserlian_phenomenology: { title: "Edmund Husserl's Phenomenology", description: 'Intentionality, epoché, reduction, evidence, lived experience, constitution, time-consciousness, and the structures of appearing', group: PHILOSOPHY_GROUP_KEY },
  phenomenology_perspective: { title: 'Phenomenology', description: 'Lived experience, intentionality, embodiment, lifeworld, first-person description, temporality, horizon, appearance, and bracketing assumptions to examine how something is given in experience', group: PHILOSOPHY_GROUP_KEY },
  heideggerian_dasein_analysis: { title: "Martin Heidegger's Dasein Analysis", description: 'Being-in-the-world, thrownness, care, everydayness, authenticity, temporality, and the self as situated existence', group: PHILOSOPHY_GROUP_KEY },
  levinasian_ethics: { title: "Emmanuel Levinas' Ethics of the Other", description: 'Face-to-face encounter, infinite responsibility, alterity, vulnerability, ethics before ontology, and the demand of the Other', group: PHILOSOPHY_GROUP_KEY },
  hermeneutics_perspective: { title: 'Hermeneutics', description: 'Interpretation, pre-understanding, tradition, dialogue, horizons, the movement between part and whole, historical situation, application, and how understanding changes both text and interpreter', group: PHILOSOPHY_GROUP_KEY },
  existential_perspective: { title: 'Existential Analysis', description: 'Freedom, facticity, responsibility, anxiety, mortality, absurdity, authenticity, choice, meaning, and becoming answerable for a life within conditions one did not choose', group: PHILOSOPHY_GROUP_KEY },
  sartrean_subjectivity: { title: "Jean-Paul Sartre's Subjectivity", description: 'Freedom, bad faith, nothingness, the look, responsibility, choice, and the self as project rather than essence', group: PHILOSOPHY_GROUP_KEY },
  de_beauvoir_situated_subject: { title: "Simone de Beauvoir's Situated Subject", description: 'Ambiguity, freedom, oppression, gendered becoming, immanence, transcendence, and the ethical demand to become with others', group: PHILOSOPHY_GROUP_KEY },
  merleau_ponty_embodied_subject: { title: "Maurice Merleau-Ponty's Embodied Subject", description: 'Embodiment, perception, habit, flesh, motor intentionality, intersubjectivity, and the lived body as subject', group: PHILOSOPHY_GROUP_KEY },
  enactivism_analysis: { title: 'Enactivism', description: 'Sense-making, embodied cognition, organism-environment coupling, action, autonomy, perception, participation, and knowing as something done in relation', group: PHILOSOPHY_GROUP_KEY },
  continental_moral_philosophy: { title: 'Continental Moral Philosophy', description: 'Alterity, responsibility, ambiguity, recognition, embodiment, critique, historical life, and ethical thought shaped through lived relations rather than abstract rule alone', group: PHILOSOPHY_GROUP_KEY },
  feminist_philosophy: { title: 'Feminist Philosophy', description: 'Power, embodiment, knowledge, sex and gender, autonomy, care, justice, difference, critique, and the transformation of inherited philosophical problems', group: PHILOSOPHY_GROUP_KEY },
  continental_feminist_philosophy: { title: 'Continental Feminist Philosophy', description: 'Sexual difference, embodiment, becoming, critique of phallocentrism, relation, materiality, desire, and feminist thought shaped through continental lineages', group: PHILOSOPHY_GROUP_KEY },
  feminist_ethics: { title: 'Feminist Ethics', description: 'Care, power, dependency, vulnerability, justice, embodiment, relation, lived inequality, and ethical judgment shaped by concrete social life', group: PHILOSOPHY_GROUP_KEY },
  whitehead_process_philosophy: { title: "Alfred North Whitehead's Process Philosophy", description: 'Actual occasions, process, relation, creativity, prehension, concrescence, novelty, and reality as event rather than static substance', group: PHILOSOPHY_GROUP_KEY },
  process_philosophical_analysis: { title: 'Process Philosophical Analysis', description: 'Becoming, relation, event, creativity, temporality, and emergent order', group: PHILOSOPHY_GROUP_KEY },
  vitalism_analysis: { title: 'Vitalism', description: 'Life force, organismic animation, irreducibility of living processes, growth, self-organization, formative powers, and the question of whether life exceeds mechanism', group: PHILOSOPHY_GROUP_KEY },
  organicism_analysis: { title: 'Organicism', description: 'Wholes, parts, development, interdependence, living systems, pattern, organization, and understanding entities through their relations within an organismic whole', group: PHILOSOPHY_GROUP_KEY },
  philosophy_of_language_analysis: { title: 'Philosophy of Language', description: 'Meaning, reference, naming, use, speech acts, interpretation, translation, rule-following, and how language shapes thought and worldhood', group: PHILOSOPHY_GROUP_KEY },
  wittgenstein_language_games: { title: "Ludwig Wittgenstein's Language Games", description: 'Use, rule-following, forms of life, language games, family resemblance, ordinary language, and the limits of what can be said clearly', group: PHILOSOPHY_GROUP_KEY },
  jl_austin_speech_acts: { title: "J. L. Austin's Speech Act Philosophy", description: 'Speech acts, performatives, ordinary language, felicity conditions, doing things with words, uptake, force, and how utterances act within shared situations', group: PHILOSOPHY_GROUP_KEY },
  analytic_moral_philosophy: { title: 'Analytic Moral Philosophy', description: 'Reasons, obligation, normativity, action-guidance, moral language, thought experiments, clarity, and the analysis of what makes a judgment morally defensible', group: PHILOSOPHY_GROUP_KEY },
  pf_strawson_personhood: { title: "P. F. Strawson's Personhood", description: 'Persons, reactive attitudes, responsibility, ordinary language, embodiment, mutual recognition, and the social grammar of accountability', group: PHILOSOPHY_GROUP_KEY },
  harry_frankfurt_volitional_self: { title: "Harry Frankfurt's Volitional Self", description: 'Second-order desires, wholeheartedness, identification, free will, care, ambivalence, and what a person wants to want', group: PHILOSOPHY_GROUP_KEY },
  sydney_shoemaker_self_knowledge: { title: "Sydney Shoemaker's Self-Knowledge", description: 'Self-reference, immunity to error, first-person authority, embodiment, memory, and how one knows oneself as oneself', group: PHILOSOPHY_GROUP_KEY },
  bernard_williams_personal_identity: { title: "Bernard Williams' Personal Identity", description: 'Bodily continuity, character, practical concern, thought experiments, fear, survival, and identity as lived from the first person', group: PHILOSOPHY_GROUP_KEY },
  paul_ricoeur_narrative_identity: { title: "Paul Ricoeur's Narrative Identity", description: 'Selfhood, sameness, narrative time, promise, memory, interpretation, and identity as the story one can answer for', group: PHILOSOPHY_GROUP_KEY },
  derek_parfit_reductionist_identity: { title: "Derek Parfit's Reductionist Identity", description: 'Psychological continuity, connectedness, survival, reductionism, relation R, and why identity may matter less than we think', group: PHILOSOPHY_GROUP_KEY },
  habermasian_communicative_subject: { title: "Jürgen Habermas' Communicative Subject", description: 'Communicative action, discourse ethics, public reason, validity claims, lifeworld, recognition, and subjectivity formed through dialogue', group: PHILOSOPHY_GROUP_KEY },
  discourse_ethics_analysis: { title: 'Discourse Ethics', description: 'Reason-giving, reciprocity, validity claims, fair dialogue, mutual justification, accountability, and testing norms through inclusive communication', group: PHILOSOPHY_GROUP_KEY },
  hannah_arendt_action_plurality: { title: "Hannah Arendt's Action and Plurality", description: 'Action, natality, public space, appearance, plurality, judgment, worldliness, responsibility, and how political life begins when people speak and act together', group: PHILOSOPHY_GROUP_KEY },
  amartya_sen_capability_approach: { title: "Amartya Sen's Capability Approach", description: 'Capabilities, freedom, justice, public reasoning, wellbeing, development, deprivation, agency, and what people are substantively able to do and be', group: PHILOSOPHY_GROUP_KEY },
  charles_taylor_sources_self: { title: "Charles Taylor's Sources of the Self", description: 'Moral horizons, strong evaluation, authenticity, recognition, modern identity, and the goods that orient selfhood', group: PHILOSOPHY_GROUP_KEY },
  macintyre_narrative_self: { title: "Alasdair MacIntyre's Narrative Self", description: 'Virtue, tradition, practices, narrative unity, intelligibility, moral agency, and a life understood as an unfolding story', group: PHILOSOPHY_GROUP_KEY },
  edith_cowan_civic_reform: { title: "Edith Cowan's Civic Reform", description: 'Education, welfare reform, parliamentary action, women’s civic leadership, social justice, practical institution-building, and public responsibility anchored in lived community needs', group: PHILOSOPHY_GROUP_KEY },
  diane_ding_dyason_practical_ethics: { title: `Diana "Ding" Dyason's History and Philosophy of Science`, description: 'History and philosophy of science and medicine, public health, original-source inquiry, interdisciplinary teaching, evidence in historical context, institutional formation, and questioning how scientific knowledge is made', group: PHILOSOPHY_GROUP_KEY },
  jean_luc_nancy_being_with: { title: "Jean-Luc Nancy's Being-With", description: 'Being singular plural, exposure, community, finitude, co-existence, touch, spacing, and the self as always with others', group: PHILOSOPHY_GROUP_KEY },
  judith_butler_performativity: { title: "Judith Butler's Performativity and Subjectivation", description: 'Performativity, norms, recognizability, gendered subject formation, repetition, vulnerability, and livable life', group: PHILOSOPHY_GROUP_KEY },
  catriona_mackenzie_relational_autonomy: { title: "Catriona Mackenzie's Relational Autonomy", description: 'Autonomy, vulnerability, self-trust, social recognition, agency, relational support, and how conditions enable or block self-direction', group: PHILOSOPHY_GROUP_KEY },
  christine_korsgaard_self_constitution: { title: "Christine Korsgaard's Self-Constitution", description: 'Practical identity, agency, normativity, action, self-legislation, integrity, and making oneself through commitments', group: PHILOSOPHY_GROUP_KEY },
  marya_schechtman_narrative_self: { title: "Marya Schechtman's Narrative Self", description: 'Person-life view, narrative identity, characterization, memory, social uptake, and what makes a life intelligibly one life', group: PHILOSOPHY_GROUP_KEY },
  linda_alcoff_visible_identities: { title: "Linda Martín Alcoff's Visible Identities", description: 'Embodied identity, race, gender, social location, visibility, experience, and how selves are politically interpreted', group: PHILOSOPHY_GROUP_KEY },
  anthony_appiah_identity_ethics: { title: "Kwame Anthony Appiah's Identity Ethics", description: 'Social scripts, individuality, honor, recognition, cosmopolitanism, collective identity, and ethical self-fashioning', group: PHILOSOPHY_GROUP_KEY },
  adriana_cavarero_relational_uniqueness: { title: "Adriana Cavarero's Relational Uniqueness", description: 'Narratable self, uniqueness, voice, exposure, relationality, birth, and the who that appears through others', group: PHILOSOPHY_GROUP_KEY },
  dan_zahavi_minimal_self: { title: "Dan Zahavi's Minimal Self", description: 'First-person givenness, pre-reflective self-awareness, phenomenology, embodiment, selfhood, and the minimal structure of experience', group: PHILOSOPHY_GROUP_KEY },
  shaun_gallagher_embodied_self: { title: "Shaun Gallagher's Embodied Self", description: 'Body schema, agency, ownership, intersubjectivity, cognition, enactivism, and the self as embodied action', group: PHILOSOPHY_GROUP_KEY },
  gallagher_pattern_theory_self: { title: "Shaun Gallagher's Pattern Theory of Self", description: 'Self-pattern, embodied, experiential, affective, intersubjective, narrative, extended, ecological, and normative dimensions of selfhood as a dynamic configuration', group: PHILOSOPHY_GROUP_KEY },
  rosi_braidotti_nomadic_subjectivity: { title: "Rosi Braidotti's Nomadic Subjectivity", description: 'Nomadic subject, posthuman feminism, becoming, embodiment, difference, affirmative ethics, and non-unitary selfhood', group: PHILOSOPHY_GROUP_KEY },
  naturalism_analysis: { title: 'Naturalism', description: 'Nature, lawfulness, continuity, explanation, anti-supernaturalism, human embeddedness, and what it means to explain life and mind without transcendence', group: PHILOSOPHY_GROUP_KEY },
  philosophy_of_science_analysis: { title: 'Philosophy of Science', description: 'Explanation, theory choice, evidence, experiment, models, realism, falsifiability, underdetermination, and the making of scientific knowledge', group: PHILOSOPHY_GROUP_KEY },
  philosophy_of_physics_analysis: { title: 'Philosophy of Physics', description: 'Space, time, matter, causation, laws, fields, measurement, scale, and how physical theory frames reality', group: PHILOSOPHY_GROUP_KEY },
  feyerabend_epistemological_anarchism: { title: "Paul Feyerabend's Epistemological Anarchism", description: 'Methodological pluralism, epistemic dissent, against rigid method, scientific change, heterodoxy, and the politics of knowledge-making', group: PHILOSOPHY_GROUP_KEY },
  french_philosophy_of_science_relation: { title: 'French Philosophy of Science and Relation', description: 'Historical epistemology, milieu, normativity, relation, concept-formation, science as practice, and French thought linking knowledge, life, and mediation', group: PHILOSOPHY_GROUP_KEY },
  michel_serres_relations: { title: "Michel Serres' Relations and Parasites", description: 'Noise, parasitism, relation, passage, communication, mediation, contamination, and how systems are transformed by interference', group: PHILOSOPHY_GROUP_KEY },
  continental_political_aesthetics: { title: 'Continental Political Aesthetics', description: 'Appearance, sensibility, dissensus, spectacle, form, collective feeling, public worlds, and how politics is shaped through what can be seen, felt, and said', group: PHILOSOPHY_GROUP_KEY },
  jacques_ranciere_politics_aesthetics: { title: "Jacques Rancière's Politics and Aesthetics", description: 'The distribution of the sensible, dissensus, equality, politics, aesthetics, voice, partition, and who gets to appear and be heard', group: PHILOSOPHY_GROUP_KEY },
  topological_analysis: { title: 'Topological Analysis', description: 'Relations, surfaces, thresholds, folds, nearness, boundaries, and spatial transformations of meaning', group: PHILOSOPHY_GROUP_KEY },

  ancient_religious_interpretation: { title: 'Ancient Religious Interpretation', description: 'Ritual, sacrifice, omen, sacred order, taboo, ancestor, cosmology, and ancient religious imagination', group: 'religious_mythic_interpretation' },
  ancient_egyptian_interpretation: { title: 'Ancient Egyptian Interpretation', description: "Ma'at, ka, ba, divine kingship, the afterlife, ritual order, cosmic balance, sacred writing, temple worlds, and the moral-spiritual weight of action", group: 'religious_mythic_interpretation' },
  first_testament_hebrew_interpretation: { title: 'First Testament / Hebrew Interpretation', description: 'Covenant, law, prophecy, lament, wisdom, exile, justice, creation, and faithful argument with God', group: 'religious_mythic_interpretation' },
  greek_gods_interpretation: { title: 'Greek Gods Interpretation', description: 'Olympian powers, mythic archetypes, fate, hubris, patronage, conflict, desire, and heroic consequence', group: 'religious_mythic_interpretation' },
  roman_gods_interpretation: { title: 'Roman Gods Interpretation', description: 'Civic religion, household gods, pietas, omen, duty, empire, ritual order, and public virtue', group: 'religious_mythic_interpretation' },
  druidic_interpretation: { title: 'Druidic Interpretation', description: 'Oral wisdom, trees, land memory, bardic speech, seasonal rites, kinship, sovereignty, and ecological divination', group: 'religious_mythic_interpretation' },
  celtic_religion_interpretation: { title: 'Celtic Religion Interpretation', description: 'Sacred groves, seasonal rites, sovereignty, kinship, land spirits, oral myth, threshold worlds, and ritual relation to place and ancestry', group: 'religious_mythic_interpretation' },
  second_testament_christian_interpretation: { title: 'Second Testament / Christian Interpretation', description: 'Gospel, parable, grace, discipleship, incarnation, forgiveness, community, resurrection, and ethical transformation', group: 'religious_mythic_interpretation' },
  muslim_interpretation: { title: 'Muslim Interpretation', description: 'Tawhid, submission, mercy, intention, justice, prayer, ummah, prophetic example, and disciplined remembrance', group: 'religious_mythic_interpretation' },
  pagan_interpretation: { title: 'Pagan Interpretation', description: 'Seasonal cycles, polytheism, land, animacy, ritual practice, reciprocity, craft, and embodied sacred life', group: 'religious_mythic_interpretation' },
  herbalism_analysis: { title: 'Herbalism', description: 'Plant knowledge, remedy, seasonal relation, bodily care, material healing practice, traditional preparation, ecological attention, and medicinal learning from the living world', group: 'religious_mythic_interpretation' },
  witchcraft_analysis: { title: 'Witchcraft', description: 'Spell, intention, threshold, craft, power, ritual practice, protection, taboo, domestic magic, and contested knowledge outside official authority', group: 'religious_mythic_interpretation' },

  cartographic_analysis: { title: 'Cartographic Analysis', description: 'Maps, scale, projection, legend, boundary-making, orientation, territory, omission, routes, and how mapping turns experience into spatial knowledge', group: 'social_spatial_research' },
  geography_analysis: { title: 'Geography', description: 'Place, space, landscape, region, mobility, environment, human geography, physical geography, uneven development, and relations between people and land', group: 'social_spatial_research' },
  anthropology_analysis: { title: 'Anthropology', description: 'Culture, kinship, ritual, exchange, symbolism, fieldwork, everyday practice, comparison, social meaning, and how worlds are made through lived relation', group: 'social_spatial_research' },
  archaeology_analysis: { title: 'Archaeology', description: 'Material remains, stratigraphy, sites, artefacts, ruins, temporal layers, historical reconstruction, and how the past is read through objects and traces', group: 'social_spatial_research' },
  sociology_analysis: { title: 'Sociology', description: 'Social structure, institutions, norms, class, status, roles, groups, interaction, social change, power, and the patterning of everyday life', group: 'social_spatial_research' },
  social_theories_of_deviance: { title: 'Social Theories of Deviance', description: 'Norm violation, labeling, stigma, moral panic, social control, subculture, anomie, criminalization, and how societies define and manage deviance', group: 'social_spatial_research' },
  discourse_analysis: { title: 'Discourse Analysis', description: 'Speech, text, framing, repetition, genre, institutional language, positioning, rhetoric, and how discourse shapes what can be thought and said', group: 'social_spatial_research' },
  political_thought: { title: 'Political Thought', description: 'Authority, legitimacy, liberty, power, conflict, order, justice, obligation, and the ideas that shape collective life', group: 'social_spatial_research' },
  democracy_analysis: { title: 'Democracy', description: 'Representation, participation, equality, deliberation, institutions, dissent, citizenship, accountability, and collective decision-making', group: 'social_spatial_research' },
  theories_of_world_politics: { title: 'Theories of World Politics', description: 'International order, sovereignty, realism, liberalism, imperialism, interdependence, geopolitics, security, and global power relations', group: 'social_spatial_research' },
  critique_of_human_rights: { title: 'Critique of Human Rights', description: 'Rights discourse, universality, exclusion, state power, humanitarianism, enforcement gaps, abstraction, and the politics of legal moral claims', group: 'social_spatial_research' },
  social_policy_analysis: { title: 'Social Policy', description: 'Welfare, care, public provision, inequality, redistribution, institutions, safety nets, governance, and policy impacts on everyday life', group: 'social_spatial_research' },
  healthy_in_all_policies: { title: 'Health in All Policies for Healthy Communities', description: 'Public health across sectors, prevention, equity, housing, transport, food, community wellbeing, interdepartmental policy, and healthy environments', group: 'social_spatial_research' },
  public_policy_analytics: { title: 'Public Policy Analytics', description: 'Policy design, implementation, evaluation, metrics, trade-offs, institutional effect, equity, governance, and how public decisions can be assessed in practice', group: 'social_spatial_research' },
  social_research_methods: { title: 'Social Research Methods', description: 'Research questions, interviews, observation, surveys, sampling, ethics, coding, reflexivity, validity, positionality, and evidence-building in social inquiry', group: 'social_spatial_research' },
  bourdieu_analysis: { title: "Pierre Bourdieu's Field, Habitus, and Capital", description: 'Habitus, field, capital, distinction, practice, social reproduction, symbolic violence, taste, classed dispositions, and the struggle over legitimacy in social space', group: 'social_spatial_research' },

  linguistic_analysis: { title: 'Linguistic Analysis', description: 'Words, grammar, naming, register, metaphor, speech acts, code-switching, silence, and how language organizes experience', group: 'narrative_media_frame' },
  semiotic_analysis: { title: 'Semiotic Analysis', description: 'Signs, symbols, signifier and signified, codes, icons, indexes, myths, and how meaning is made and circulated', group: 'narrative_media_frame' },
  structuralism_analysis: { title: 'Structuralism', description: 'Underlying systems, rules, binaries, code, structure, relation, difference, and how meaning emerges from patterned positions rather than isolated elements', group: 'narrative_media_frame' },
  argumentation_construction_analysis: { title: 'Argumentation Construction and Analysis', description: 'Claims, warrants, evidence, assumptions, validity, rhetoric, counterargument, inference, and how arguments are built and tested', group: 'narrative_media_frame' },
  textual_analysis: { title: 'Textual Analysis', description: 'Close reading, diction, syntax, tone, repetition, structure, omission, emphasis, and how a text’s meaning is made through its verbal details', group: 'narrative_media_frame' },
  narrative_psychology_perspective: { title: 'Narrative Psychology', description: 'Life stories, plots, remembered scenes, identity claims, cultural story forms, turning points, positioning, audience, continuity, agency, and how people make experience intelligible through narrative', group: 'narrative_media_frame' },
  creative_nonfiction_perspective: { title: 'Creative Non-Fiction', description: 'Scene, voice, witness, memory, essaying, and truthful narrative craft', group: 'narrative_media_frame' },
  music_songwriting_analysis: { title: 'Music Songwriting Analysis', description: 'Melody, lyric, rhythm, refrain, hook, voice, affect, arrangement, genre, performance, and how songs turn feeling into form', group: 'narrative_media_frame' },
  idiotextual_analysis: { title: 'Idiotextual Analysis', description: 'The singular texture of a text: idiosyncratic voice, private idiom, recurring phrases, and self-made meanings', group: 'narrative_media_frame' },
  intertextuality_analysis: { title: 'Intertextuality', description: 'Echo, citation, allusion, rewriting, memory of prior texts, genre inheritance, cultural reference, and how a text speaks through other texts', group: 'narrative_media_frame' },
  frame_analysis: { title: 'Frame Analysis', description: 'Interpretive frames, salience, boundaries, alignment, and meaning organization', group: 'narrative_media_frame' },
  goffman_frame_analysis: { title: "Erving Goffman's Frame Analysis", description: 'Interaction order, presentation of self, keyed events, footing, and everyday frames', group: 'narrative_media_frame' },
  media_studies: { title: 'Media Studies', description: 'Platforms, mediation, publics, representation, attention, circulation, and media power', group: 'narrative_media_frame' },
  baudrillard_analysis: { title: "Jean Baudrillard's Simulacra and Hyperreality", description: 'Simulacra, hyperreality, sign value, simulation, codes, spectacle, consumption, implosion of the social, mediation, and the replacement of lived referents by circulating images', group: 'narrative_media_frame' },
  poetics_analysis: { title: 'Poetics', description: 'Image, rhythm, metaphor, sound, line, voice, form, compression, resonance, and how language becomes patterned intensity', group: 'narrative_media_frame' },
  art_theory_analysis: { title: 'Art Theory', description: 'Medium, form, spectatorship, representation, aesthetic judgment, interpretation, image politics, craft, and the work of art in culture', group: 'narrative_media_frame' },
  susan_sontag_interpretation: { title: "Susan Sontag on Interpretation", description: 'Against over-interpretation, style, sensuous surface, camp, image culture, illness metaphors, and the ethics of looking and reading', group: 'narrative_media_frame' },
  tessa_laird_cinemal: { title: "Tessa Laird's Cinemal", description: 'The becoming-animal of experimental film through colour-as-animal, speed and repetition, scratch-and-sniff tactility, cries and more-than-human voices, camera perception, animacy, shimmering, ecological unease, and film as an animal-like material event rather than animals as mere metaphor', group: 'narrative_media_frame' },

  freudian_psychoanalysis: { title: 'Freudian Psychoanalysis', description: 'Unconscious conflict, repression, dream-work, sexuality, and symptom formation', group: 'psychoanalytic_clinical' },
  jungian_perspective: { title: 'Jungian Analysis', description: 'Complexes, dreams, symbols, archetypal patterns, persona, shadow, collective unconscious, compensation, projection, active imagination, and individuation through relation to disowned or undeveloped aspects of psychic life', group: 'psychoanalytic_clinical' },
  lacanian_perspective: { title: 'Lacanian Psychoanalysis', description: 'The Imaginary, Symbolic, and Real; signifiers; mirror-stage identification; lack; desire; demand; the Other; fantasy; jouissance; and how speech reveals a divided subject rather than a transparent self', group: 'psychoanalytic_clinical' },
  kristevan_abjection_semiotic: { title: "Julia Kristeva's Abjection and Semiotic", description: 'Psychoanalysis and philosophy through abjection, the semiotic and symbolic, maternal body, borders of self, revolt, intertextuality, foreignness, and subject formation through language and affect', group: 'psychoanalytic_clinical' },
  psychiatry_perspective: { title: 'Psychiatric Assessment', description: 'Reported symptoms, duration, severity, functioning, risk, medical and substance factors, social context, differential diagnosis, longitudinal course, uncertainty, and the institutional consequences of clinical classification', group: 'psychoanalytic_clinical' },
  psychology_analysis: { title: 'Psychology', description: 'Cognition, affect, behaviour, development, motivation, memory, relation, experiment, and how minds and actions are studied across contexts', group: 'psychoanalytic_clinical' },
  anti_psychiatry_analysis: { title: 'Anti-Psychiatry', description: 'Institutional power, diagnosis critique, coercion, survival, social context, madness, resistance, deinstitutionalization, and questioning psychiatric authority', group: 'psychoanalytic_clinical' },
  general_practice_diagnosis: { title: 'General Practice Medical Diagnosis', description: 'Primary care, symptoms, differential diagnosis, triage, prevention, continuity of care, practical uncertainty, and health judgment in everyday medicine', group: 'psychoanalytic_clinical' },
  attachment_theory_perspective: { title: 'Attachment Theory', description: 'Proximity seeking, secure base, separation and reunion, caregiver responsiveness, internal working models, secure and insecure strategies, emotion regulation, rupture, repair, and relational patterns across development', group: 'psychoanalytic_clinical' },
  gestalt_perspective: { title: 'Gestalt Therapy', description: 'Present-centred awareness, figure and ground, contact boundaries, embodiment, unfinished situations, polarities, responsibility, experiment, environmental field, and integrating disowned experience', group: 'psychoanalytic_clinical' },
  transpersonal_perspective: { title: 'Transpersonal Psychology', description: 'Peak, altered, contemplative, and spiritual experiences; self-transcendence; meaning; integration; developmental context; culture; discernment; and the possibilities and risks of experiences that exceed ordinary ego identity', group: 'psychoanalytic_clinical' },
  maslow_hierarchy_needs: { title: "Maslow's Hierarchy of Needs", description: 'Physiological needs, safety, belonging, esteem, self-actualization, motivation, deprivation, growth, and the conditions that support human flourishing', group: 'psychoanalytic_clinical' },
  [MYERS_BRIGGS_PERSPECTIVE_KEY]: {
    title: 'Myers-Briggs analysis',
    description: 'Personality preferences across introversion/extraversion, sensing/intuition, thinking/feeling, and judging/perceiving',
    group: 'psychoanalytic_clinical'
  },
  cbt_perspective: { title: 'Cognitive Behavioral', description: 'Situations, automatic thoughts, emotions, bodily responses, behaviours, reinforcing cycles, cognitive biases, avoidance, coping skills, behavioural experiments, and testing whether alternative interpretations change action', group: 'psychoanalytic_clinical' },
  positive_psychology_perspective: { title: 'Positive Psychology', description: 'Character strengths, positive emotion, engagement, relationships, meaning, accomplishment, hope, resilience, gratitude, wellbeing measurement, and the limits of individual flourishing when material conditions are ignored', group: 'psychoanalytic_clinical' },
  emotional_intelligence_analysis: { title: 'Emotional Intelligence', description: 'Emotion perception, regulation, communication, empathy, reflective skill, conflict navigation, and how feeling can become a practical social intelligence', group: 'psychoanalytic_clinical' },

  montessori_method: { title: 'Montessori Method', description: 'Prepared environment, self-directed activity, sensitive periods, observation, independence, practical life, embodied learning, and respect for the child', group: 'family_care_guidance' },
  steiner_education: { title: 'Steiner Education', description: 'Waldorf pedagogy, imagination, rhythm, developmental stages, artistic learning, practical activity, holistic education, and teaching the child as body, soul, and spirit', group: 'family_care_guidance' },
  piaget_developmental_theory: { title: "Jean Piaget's Developmental Theory", description: 'Schemas, assimilation, accommodation, stages of cognitive development, constructivism, play, reasoning, and how children build knowledge', group: 'family_care_guidance' },
  vygotsky_sociocultural_theory: { title: "Lev Vygotsky's Sociocultural Theory", description: 'Zone of proximal development, scaffolding, language, social learning, cultural tools, mediation, collaboration, and guided development', group: 'family_care_guidance' },
  freirean_pedagogy: { title: 'Freirean Pedagogy', description: 'Dialogue, conscientization, oppression, praxis, problem-posing education, liberation, critical literacy, and learning that turns reflection into action', group: 'family_care_guidance' },
  primary_pedagogy: { title: 'Teaching in Primary School', description: 'Foundational learning, play, scaffolding, safety, routine, literacy, numeracy, care, explanation, and teaching for early developmental stages', group: 'family_care_guidance' },
  secondary_pedagogy: { title: 'Teaching in Secondary School', description: 'Adolescence, identity formation, discipline, motivation, curriculum, peer culture, assessment, transition, and guided independence', group: 'family_care_guidance' },
  tertiary_pedagogy: { title: 'Teaching in Tertiary Education', description: 'Advanced study, disciplinary method, critical thinking, self-direction, research literacy, academic formation, transition, and adult learning', group: 'family_care_guidance' },
  trades_pedagogy: { title: 'Trades Pedagogy', description: 'Apprenticeship, practical competence, tacit knowledge, repetition, safety, embodied skill, tools, mentoring, and learning through doing', group: 'family_care_guidance' },
  asian_japanese_parental_guidance: { title: 'Asian / Japanese Parental Guidance Practices', description: 'Interdependence, family obligation, amae, discipline, social harmony, education, respect, and relational guidance in Japanese and wider Asian contexts', group: 'family_care_guidance' },
  african_zimbabwean_parental_guidance: { title: 'African / Zimbabwean Parental Guidance Practices', description: 'Ubuntu, extended kinship, respect, communal responsibility, oral teaching, discipline, survival, and intergenerational guidance in Zimbabwean and wider African contexts', group: 'family_care_guidance' },
  western_parental_guidance: { title: 'Western Parental Guidance Theories', description: 'Attachment, autonomy, authoritative guidance, boundaries, praise, discipline, rights, developmental milestones, and individual self-formation', group: 'family_care_guidance' },
  advice_from_grandma: { title: 'Advice from Grandma', description: 'Intergenerational wisdom, practical care, household knowledge, caution, humour, memory, everyday ethics, relational guidance, and lived common sense', group: 'family_care_guidance' },

  marxian_analysis: { title: 'Marx and Engels Historical Materialism', description: 'Class, labor, alienation, material conditions, ideology, commodity form, exploitation, social reproduction, historical materialism, and revolutionary change', group: 'archeo_genealogical_deconstruction' },
  post_structuralism_analysis: { title: 'Post-Structuralism', description: 'Difference, discourse, instability, subject formation, signifying chains, power, critique of fixed meaning, and the undoing of essential categories', group: 'archeo_genealogical_deconstruction' },
  bataillean_analysis: { title: 'Georges Bataillean Analysis', description: 'Excess, expenditure, transgression, sovereignty, taboo, sacrifice, eroticism, base materialism, and the limits of utility', group: 'archeo_genealogical_deconstruction' },
  critical_theory_perspective: { title: 'Critical Theory', description: 'Ideology, domination, reification, instrumental reason, culture industry, capitalism, social contradiction, immanent critique, distorted needs, historical possibility, and emancipation through transforming the conditions that reproduce unfreedom', group: 'archeo_genealogical_deconstruction' },
  frankfurt_school_analysis: { title: 'Frankfurt School Critical Theory', description: 'Culture industry, domination, ideology, authoritarianism, instrumental reason, negative critique, emancipation, and diagnosing modern social pathologies', group: 'archeo_genealogical_deconstruction' },
  horkheimer_critical_theory: { title: "Max Horkheimer's Critical Theory", description: 'Instrumental reason, domination, emancipation, ideology, capitalism, culture, authoritarian tendencies, and critique aimed at social transformation', group: 'archeo_genealogical_deconstruction' },
  adorno_negative_dialectics: { title: "Theodor W. Adorno's Negative Dialectics", description: 'Nonidentity, contradiction, damaged life, culture industry, immanent critique, suffering, and thought that resists premature reconciliation', group: 'archeo_genealogical_deconstruction' },
  althusser_ideology_analysis: { title: "Louis Althusser's Ideology and Apparatuses", description: 'Ideology, interpellation, apparatuses, reproduction, structure, overdetermination, social formation, and how subjects are produced by institutions', group: 'archeo_genealogical_deconstruction' },
  simondonian_analysis: { title: 'Simondonian Analysis', description: 'Individuation, preindividual fields, technics, relation, and collective becoming', group: 'archeo_genealogical_deconstruction' },
  foucaultian_analysis: { title: 'Foucaultian Analysis', description: 'Power, discourse, discipline, subject formation, and historical conditions of truth', group: 'archeo_genealogical_deconstruction' },
  foucauldian_discourse_analysis: { title: 'Foucauldian Discourse Analysis', description: 'Statement, archive, discourse formation, power-knowledge, normalization, subject position, exclusion, and tracing how language organizes what can be said and lived', group: 'archeo_genealogical_deconstruction' },
  derridian_analysis: { title: 'Derridian Analysis', description: 'Deconstruction, differance, trace, supplement, undecidability, and textual instability', group: 'archeo_genealogical_deconstruction' },
  schizoanalytic_insights: { title: 'Deleuzian Schizoanalysis', description: 'Desire as production, assemblages, desiring-machines, flows, coding, molar and molecular organisation, territorialisation and deterritorialisation, lines of flight, becoming, and critique of familial or Oedipal reduction', group: 'archeo_genealogical_deconstruction' },
  zizekian_analysis: { title: 'Žižekian Analysis', description: 'Ideology, fantasy, contradiction, enjoyment, subjectivity, and the Real', group: 'archeo_genealogical_deconstruction' },
  spivak_subaltern_analysis: { title: "Gayatri Chakravorty Spivak's Subaltern Analysis", description: 'Subalternity, representation, epistemic violence, strategic essentialism, imperialism, translation, voice, mediation, and who can speak within dominant discourse', group: 'archeo_genealogical_deconstruction' },
  posthumanism_perspective: { title: 'Posthumanism', description: 'Critique of human exceptionalism, distributed agency, embodiment, technics, animals, ecology, networks, material interdependence, more-than-human ethics, and subjects constituted through relations rather than autonomous mastery', group: 'archeo_genealogical_deconstruction' },

  feminist_perspective: { title: 'Feminist Psychology', description: 'Gendered power, standpoint, embodiment, care, socialisation, labour, violence, voice, intersectionality, institutional context, lived experience, and critique of psychological norms built from male or universalised subjects', group: 'gender_sexuality_queer' },
  irigarayian_perspective: { title: "Luce Irigaray's Sexuate Difference", description: 'Sexuate difference, sexed subjectivity, language, embodiment, desire, mimicry, maternal relation, and the critique of phallocentric order', group: 'gender_sexuality_queer' },
  womens_studies: { title: "Women's Studies", description: 'Women’s lives, institutions, labour, history, representation, oppression, resistance, and interdisciplinary study grounded in gendered experience', group: 'gender_sexuality_queer' },
  feminist_epistemology: { title: 'Feminist Epistemology', description: 'Situated knowledge, standpoint, bias critique, epistemic authority, social location, objectivity, and how power shapes what counts as knowledge', group: 'gender_sexuality_queer' },
  feminist_methodologies: { title: 'Feminist Methodologies', description: 'Reflexivity, situated method, ethics of relation, participatory inquiry, embodiment, accountability, and research practice shaped by feminist critique', group: 'gender_sexuality_queer' },
  standpoint_theory: { title: 'Standpoint Theory', description: 'Situated social location, epistemic privilege from the margins, structural position, reflexivity, power, experience, and standpoint as a method of knowledge', group: 'gender_sexuality_queer' },
  radical_feminism: { title: 'Radical Feminism', description: 'Patriarchy, sex-class, violence, reproductive politics, structural domination, consciousness-raising, and transformative critique of male power', group: 'gender_sexuality_queer' },
  ecofeminism: { title: 'Ecofeminism', description: 'Gendered domination, ecology, care, extraction, embodiment, environmental justice, relational ethics, and the linked critique of patriarchy and ecological destruction', group: 'gender_sexuality_queer' },
  lgbtq_studies_perspective: { title: 'Lesbian & Gay Studies', description: 'Lesbian and gay histories, cultures, communities, marginalization, resilience, and affirmation', group: 'gender_sexuality_queer' },
  sexualities_studies: { title: 'Sexualities Studies', description: 'Sexual cultures, practices, identities, norms, pleasure, stigma, and social regulation', group: 'gender_sexuality_queer' },
  gender_studies: { title: 'Gender Studies', description: 'Gender systems, identities, embodiment, institutions, power, and everyday life', group: 'gender_sexuality_queer' },
  queer_theory_perspective: { title: 'Queer Theory', description: 'Heteronormativity, performativity, desire, identity categories, fluidity, anti-normalisation, temporal and spatial difference, recognition, opacity, and how supposedly natural sexual or gender orders are produced and contested', group: 'gender_sexuality_queer' },
  bell_hooks_love_pedagogy: { title: "bell hooks' Love and Pedagogy", description: 'Love as ethic, engaged pedagogy, domination, liberation, community, care, voice, feminist teaching, and transforming everyday life through critical relation', group: 'gender_sexuality_queer' },
  trans_studies: { title: 'Trans Studies', description: 'Trans life, embodiment, transition, self-determination, institutions, and gender variance', group: 'gender_sexuality_queer' },
  identity_politics_analysis: { title: 'Identity Politics', description: 'Collective identification, recognition, coalition, difference, strategic naming, inclusion, exclusion, representation, and the politics of belonging', group: 'gender_sexuality_queer' },
  elizabeth_grosz_corporeal_feminism: { title: "Elizabeth Grosz's Corporeal Feminism", description: 'Embodiment, sexual difference, becoming, materiality, time, space, animality, and feminist philosophy beyond static identity', group: 'gender_sexuality_queer' },
  donna_haraway_situated_knowledges: { title: "Donna Haraway's Situated Knowledges", description: 'Situated knowledge, partial perspective, cyborgs, technoscience, kin-making, response-ability, species entanglement, and accountable positioning', group: 'gender_sexuality_queer' },

  critical_race_studies: { title: 'Critical Race Studies', description: 'Racial formation, structural racism, intersectionality, law, culture, and lived experience', group: 'race_coloniality_embodiment' },
  fanonian_analysis: { title: 'Frantz Fanonian Analysis', description: 'Colonial violence, racialization, alienation, recognition, embodiment, national consciousness, liberation, and the psychic life of colonial power', group: 'race_coloniality_embodiment' },
  anti_colonial_studies: { title: 'Anti-Colonial Studies', description: 'Empire, resistance, liberation struggle, political education, national self-determination, solidarity, and strategies for refusing colonial domination', group: 'race_coloniality_embodiment' },
  postcolonial_studies: { title: 'Postcolonial Studies', description: 'Empire afterlives, representation, hybridity, colonial discourse, subjection, worlding, translation, and the uneven cultural effects of colonial history', group: 'race_coloniality_embodiment' },
  decolonial_studies: { title: 'Decolonial Studies', description: 'Coloniality, land, knowledge, sovereignty, extraction, repair, and pluriversal futures', group: 'race_coloniality_embodiment' },
  pluriversal_politics: { title: 'Pluriversal Politics', description: 'Many worlds, epistemic plurality, coexistence without reduction to one universal model, autonomy, relation, and political forms adequate to heterogenous ways of life', group: 'race_coloniality_embodiment' },
  edouard_glissant_relation_poetics: { title: "Edouard Glissant's Poetics of Relation", description: 'Relation, opacity, creolization, archipelagic thought, worlding, memory, colonial fracture, and forms of being that resist transparent capture', group: 'race_coloniality_embodiment' },
  moten_harney_undercommons: { title: 'Moten and Harney Undercommons', description: 'Fugitive planning, study, black social life, institution refusal, debt, logistics, collectivity, and survival through insurgent relation', group: 'race_coloniality_embodiment' },
  crip_studies: { title: 'Crip Studies', description: 'Crip politics, disability culture, anti-ableism, interdependence, access, embodiment, norm critique, refusal of compulsory capacity, and reimagining flourishing beyond able-bodied standards', group: 'race_coloniality_embodiment' },
  fat_studies: { title: 'Fat Studies', description: 'Anti-fat bias, embodiment, health norms, stigma, access, and fat liberation', group: 'race_coloniality_embodiment' },
  mad_studies: { title: 'Mad Studies', description: 'Psychiatric power, mad knowledge, distress, survival, and alternatives to pathologization', group: 'race_coloniality_embodiment' },

  ecology_perspective: { title: 'Ecology', description: 'Organisms, habitats, interdependence, niches, energy flows, disturbance, adaptation, and relations between living systems and environments', group: 'systems_ecology_food' },
  traditional_ecological_knowledges: { title: 'Traditional Ecological Knowledges', description: 'Long-term ecological observation, seasonal knowledge, custodianship, species relation, practice-based environmental learning, place memory, reciprocity, and intergenerational survival knowledge', group: 'systems_ecology_food' },
  james_lovelock_gaia: { title: "James Lovelock's Gaia Theory", description: 'Earth systems, planetary feedback, atmosphere, regulation, biosphere, living planet metaphors, instability, and thinking life and environment as mutually shaping', group: 'systems_ecology_food' },
  quantum_theory_analysis: { title: 'Quantum Theory Analysis', description: 'Observation, indeterminacy, probability, entanglement, measurement, fields, scale, uncertainty, and the limits of classical causality', group: 'systems_ecology_food' },
  chaos_theory_analysis: { title: 'Chaos Theory', description: 'Nonlinearity, sensitivity to initial conditions, strange attractors, turbulence, emergence, unpredictability, pattern, and dynamic systems near instability', group: 'systems_ecology_food' },
  gregory_bateson_ecology_mind: { title: "Gregory Bateson's Ecology of Mind", description: 'Cybernetics, feedback, pattern, communication, double bind, learning levels, mind-in-system, relational ecology, and the pattern that connects', group: 'systems_ecology_food' },
  science_technology_studies: { title: 'Science and Technology Studies', description: 'Technoscience, laboratories, infrastructures, social construction, expertise, controversy, publics, material practice, and how science and technology are made in society', group: 'systems_ecology_food' },
  latourian_analysis: { title: 'Latourian Analysis', description: 'Actor-networks, mediation, translation, nonhuman agency, and assembled realities', group: 'systems_ecology_food' },
  karen_barad_agential_realism: { title: "Karen Barad's Agential Realism", description: 'Intra-action, apparatus, diffraction, mattering, entanglement, ethics, material-discursive practice, and quantum feminist theory', group: 'systems_ecology_food' },
  isabelle_stengers_cosmopolitics: { title: "Isabelle Stengers' Cosmopolitics", description: 'Cosmopolitics, ecology of practices, slowing down reasoning, speculative pragmatics, obligation, situated knowledge, and composing with heterogeneous worlds', group: 'systems_ecology_food' },
  new_materialisms: { title: 'New Materialisms', description: 'Matter, agency, relation, vitality, embodiment, assemblage, nonhuman force, material-discursive practice, and the liveliness of the world', group: 'systems_ecology_food' },
  resilience_analysis: { title: 'Resilience', description: 'Adaptive capacity, recovery, redundancy, stress response, and durable support systems', group: 'systems_ecology_food' },
  social_ecological_systems_theory: { title: 'Social-Ecological Systems Theory', description: 'Linked human and ecological systems, feedback loops, thresholds, adaptive governance, resilience, institutions, and environmental change', group: 'systems_ecology_food' },
  critical_food_systems_analysis: { title: 'Critical Food Systems Analysis', description: 'Food justice, supply chains, agriculture, labor, ecology, access, and power', group: 'systems_ecology_food' },
  food_sovereignty_analysis: { title: 'Food Sovereignty', description: 'Land, seed, peasant knowledge, local control, agroecology, self-determination, food justice, and the politics of who governs nourishment', group: 'systems_ecology_food' },
  feminist_food_studies: { title: 'Feminist Food Studies', description: 'Care, labor, eating, embodiment, domesticity, agriculture, consumption, food justice, gendered power, and the politics of nourishment', group: 'systems_ecology_food' },
  biomimicry_perspective: { title: 'Biomimicry', description: 'Learning from living systems, adaptation, form, function, and regenerative design', group: 'systems_ecology_food' },
  environmental_humanities: { title: 'Environmental Humanities', description: 'Culture, ecology, ethics, story, extinction, more-than-human worlds, environmental justice, and how human meaning is entangled with damaged environments', group: 'systems_ecology_food' },
  ecopoiesis_perspective: { title: 'Ecopoiesis', description: 'World-making ecologies, habitat creation, planetary repair, and life-supporting systems', group: 'systems_ecology_food' },
  rewilding_analysis: { title: 'Rewilding', description: 'Ecological restoration, trophic complexity, habitat recovery, nonhuman autonomy, corridor thinking, repair, and allowing damaged systems to regenerate beyond control', group: 'systems_ecology_food' },
  regenerative_design: { title: 'Regenerative Design', description: 'Whole-systems design, reciprocity, circularity, repair, living systems, long-term flourishing, ecological health, and design that restores rather than merely sustains', group: 'systems_ecology_food' },
  permaculture: { title: 'Permaculture', description: 'Earth care, people care, fair share, zones, stacking functions, regenerative practice, ecological design, and practical systems for resilient living', group: 'systems_ecology_food' },
  landscape_design_theory: { title: 'Theory of Landscape Design', description: 'Site, contour, planting, circulation, ecology, aesthetics, maintenance, public use, atmosphere, and designing relations between bodies and land', group: 'systems_ecology_food' },
  reciprocity_mutual_aid: { title: 'Reciprocity, Mutual Aid, and Sharing Economies', description: 'Reciprocity, commons, mutual aid, solidarity, gifting, sharing economies, survival networks, redistribution, and practical forms of collective support', group: 'systems_ecology_food' },
  jasper_hoffmeyer_biosemiotics: { title: "Jesper Hoffmeyer's Biosemiotics", description: 'Sign processes in living systems, code duality, semiosis, communication, organism-environment relation, meaning in life processes, and ecological signification', group: 'systems_ecology_food' },

  mechanical_engineering_analysis: { title: 'Mechanical Engineering Analysis', description: 'Forces, loads, constraints, materials, mechanisms, tolerances, failure modes, energy transfer, friction, maintenance, and practical design', group: 'strategy_method_organisation' },
  electronics_analysis: { title: 'Electronics', description: 'Circuits, signals, components, feedback, power, noise, failure points, sensing, control, and how systems behave through electrical relation', group: 'strategy_method_organisation' },
  computer_science_analysis: { title: 'Computer Science', description: 'Algorithms, abstraction, data structures, computation, complexity, logic, interfaces, systems, debugging, and how procedures shape outcomes', group: 'strategy_method_organisation' },
  data_science_analysis: { title: 'Data Science', description: 'Data collection, cleaning, patterning, modeling, prediction, bias, metrics, visualization, uncertainty, and what gets counted as signal', group: 'strategy_method_organisation' },
  metascience_analysis: { title: 'Metascience', description: 'Research quality, reproducibility, incentives, publication bias, methods review, evidence standards, scientific institutions, and the study of how science works', group: 'strategy_method_organisation' },
  interdisciplinary_studies: { title: 'Interdisciplinary Studies', description: 'Crossing fields, translation, method blending, concept transfer, boundary work, synthesis, epistemic tension, and how problems exceed one discipline', group: 'strategy_method_organisation' },
  australian_legal_discourse: { title: 'Australian Legal Discourse', description: 'Common law, statute, precedent, jurisdiction, rights, obligations, evidence, administrative language, settler legality, and institutional reasoning in Australia', group: 'strategy_method_organisation' },
  architectural_theories: { title: 'Architectural Theories', description: 'Space, form, dwelling, structure, circulation, atmosphere, programme, materiality, design intention, and how built environments shape life', group: 'strategy_method_organisation' },
  swot_analysis: { title: 'SWOT Analysis', description: 'Strengths, weaknesses, opportunities, threats, and strategic positioning', group: 'strategy_method_organisation' },
  grounded_theory: { title: 'Grounded Theory', description: 'Open coding, constant comparison, memos, categories, theoretical sampling, emergence, saturation, and theory built from lived data', group: 'strategy_method_organisation' },
  autoethnography: { title: 'Autoethnography', description: 'Personal experience as cultural evidence, reflexive voice, situated memory, vulnerability, ethics, embodiment, and social interpretation', group: 'strategy_method_organisation' },
  conflict_management: { title: 'Conflict Management', description: 'Escalation, negotiation, mediation, interests, positions, repair, communication breakdown, power asymmetry, and practical strategies for working through conflict', group: 'strategy_method_organisation' },
  group_work_theories: { title: 'Group Work Theories', description: 'Roles, coordination, trust, task division, collective process, facilitation, conflict, cohesion, and how groups succeed or fail together', group: 'strategy_method_organisation' },
  feasibility_analysis: { title: 'Feasibility Analysis', description: 'Practical viability, resources, constraints, dependencies, costs, and implementation readiness', group: 'strategy_method_organisation' },
  risk_analysis: { title: 'Risk Analysis', description: 'Likelihood, impact, uncertainty, exposure, prevention, mitigation, and contingency', group: 'strategy_method_organisation' },
  transitional_theory: { title: 'Transitional Theory', description: 'Liminal movement, phased change, rites of passage, continuity, and transformation', group: 'strategy_method_organisation' },
  socio_technical_transitions_mlp: { title: 'Socio-Technical Transitions and the Multi-Level Perspective', description: 'Niches, regimes, landscape pressures, transition pathways, socio-technical change, sustainability transitions, system lock-in, and long-term transformation', group: 'strategy_method_organisation' },
  organisational_theories: { title: 'Organisational Theories', description: 'Structures, culture, governance, roles, incentives, coordination, and institutional change', group: 'strategy_method_organisation' },
  organisational_transformation: { title: 'Organisational Transformation', description: 'Change processes, leadership, culture shift, stakeholder alignment, resistance, capability building, implementation, and sustained institutional renewal', group: 'strategy_method_organisation' },
  social_movement_theories: { title: 'Theories Growing a Social Movement', description: 'Collective action, mobilization, framing, resources, leadership, and movement ecology', group: 'strategy_method_organisation' },
  andre_baier_tins_d_analysis: { title: "André Baier's TINS_D Analysis", description: 'Reciprocal relations among Technology, Individuals, Nature, Society, and Democracy; critical sustainability education; engineering responsibility; participatory learning; and individual and collective action that democratises socio-technical change', group: 'strategy_method_organisation' },
  tacktical_methodological_analysis: { title: "Louisa Bufardeci's Tacktical Methodology", description: 'Tacking obliquely to prevailing power, placing relation at the centre of practice, string-figure collaboration, situated unknowing, privilege critique, First Nations and feminist philosophies of relationality, and changing procedure to make more just relations possible', group: 'strategy_method_organisation' },
  study_frameworks: { title: 'Study Frameworks', description: 'Scaffolding, revision cycles, note systems, concept mapping, spaced repetition, synthesis, workload design, and structured ways of learning from complex material', group: 'strategy_method_organisation' },
  transformative_futures: { title: 'Imagining Transformative Futures', description: 'Speculation, prefiguration, scenario imagination, world-building, and emancipatory possibility', group: 'strategy_method_organisation' }
};

const PERSPECTIVE_HEADING_ALIASES: Record<string, string[]> = {
  marxian_analysis: ['Marxian Analysis', 'Marx and Engels Historical Materialism', 'Marx and Engels', 'Marx and Engels Perspective'],
  lgbtq_studies_perspective: ['LGBTQ+ Studies'],
  feasibility_analysis: ['Feasability Analysis'],
  tacktical_methodological_analysis: ['Tactical Methodological Analysis', 'Tacktical Methodological Analysis', "Louisa Bufardeci's Tacktical Methodology"],
  confucianism_analysis: ['Confucianism', 'Confusionism'],
  francis_bacon_empiricism: ['Francis Bacon', "Francis Bacon's Experimental Method"],
  metaethics_analysis: ['Metaethics'],
  schelling_nature_philosophy: ['Schelling', 'F.W.J. Schelling', "Schelling's Nature Philosophy"],
  ralph_waldo_emerson_environmental_thought: ['Ralph Waldo Emerson', "Ralph Waldo Emerson's Environmental Thought"],
  bergson_duration_creativity: ['Bergson', "Henri Bergson's Duration and Creativity"],
  william_james_pragmatism: ['William James', "William James' Pragmatism"],
  maslow_hierarchy_needs: ["Marlow's Hierarchy of Needs", "Maslow's Hierarchy of Human Needs"],
  descartes_cogito_subject: ["Rene Descartes' Cogito and Subject"],
  hannah_arendt_action_plurality: ['Arendt', "Hannah Arendt's Action and Plurality", "Hannah Arendt's Political Action"],
  amartya_sen_capability_approach: ['Amartya Sen', "Amartya Sen's Capability Approach"],
  edith_cowan_civic_reform: ['Edith Cowen', "Edith Cowan's Civic Reform"],
  diane_ding_dyason_practical_ethics: ['Diane Ding Dyason', `Diane "Ding" Dyason`, `Diane "Ding" Dyason's Practical Ethics`, 'Diana Ding Dyason', `Diana "Ding" Dyason`, `Diana "Ding" Dyason's History and Philosophy of Science`],
  bernard_williams_personal_identity: ["Barnard Williams' Personal Identity", 'Barnard Williams Personal Identity'],
  pf_strawson_personhood: ["P.F. Strawson's Personhood", "PF Strawson's Personhood"],
  jl_austin_speech_acts: ['J.L. Austin', 'JL Austin', 'J. L. Austin', "J. L. Austin's Speech Act Philosophy", "Austin's Speech Act Theory"],
  analytic_moral_philosophy: ['Analytic Moral Philosophy'],
  continental_moral_philosophy: ['Continental Moral Philosophy'],
  moral_philosophy_analysis: ['Moral Philosophy'],
  value_theory_analysis: ['Value Theory', 'Axiology', 'Theory of Value'],
  feminist_ethics: ['Feminist Ethics'],
  continental_feminist_philosophy: ['Continental Feminist Philosophy', 'Continental Feminist Philosophy Analysis'],
  enactivism_analysis: ['Enactivism'],
  leibniz_monadology_perspective: ["Leibniz's Monadology", 'Leibniz'],
  levinasian_ethics: ["Levinas' Ethics of the Other", 'Levinasian Ethics'],
  habermasian_communicative_subject: ["Habermas' Communicative Subject", 'Habermasian Communicative Subject'],
  discourse_ethics_analysis: ['Discourse Ethics', 'Habermasian Discourse Ethics'],
  jean_luc_nancy_being_with: ["Jean Luc Nancy's Being-With", 'Jean-Luc Nancy'],
  fanonian_analysis: ['Franz Fanon Analysis', 'Frantz Fanon Analysis'],
  kristevan_abjection_semiotic: ["Julia Kristeva's Abjection and the Semiotic", 'Kristevan Analysis', 'Julia Kristeva'],
  irigarayian_perspective: ['Irigarayian Feminine', "Luce Irigaray's Feminine", 'Irigarayian Perspective', 'Luce Irigaray'],
  gallagher_pattern_theory_self: ["Gallagher's Pattern Theory of Self", 'A Pattern Theory of Self', 'Pattern Theory of Self'],
  husserlian_phenomenology: ["Husserl's Phenomenology", 'Edmund Husserl', 'Husserl'],
  whitehead_process_philosophy: ["Whitehead's Process Philosophy", 'Alfred North Whitehead', 'Whitehead'],
  aesthetics_untranslatables: ['Aesthetics', 'Aesthetics and the Untranslatable', 'Dictionary of Untranslatables Aesthetics'],
  celtic_religion_interpretation: ['Celtic Religion', 'Celtic Religion Interpretation'],
  herbalism_analysis: ['Herbalism'],
  witchcraft_analysis: ['Witch Craft', 'Witchcraft'],
  ancient_egyptian_interpretation: ['Ancient Egyptian Interpretation', 'Ancient Egyptian', 'Ancient Egyption', 'Ancient Egyptian Religion'],
  anthropology_analysis: ['Anthropology'],
  archaeology_analysis: ['Archeology', 'Archaeology'],
  public_policy_analytics: ['Public Policy Analytics'],
  structuralism_analysis: ['Structuralism'],
  textual_analysis: ['Textual Analysis'],
  intertextuality_analysis: ['Intertextuality'],
  psychology_analysis: ['Psychology'],
  anti_psychiatry_analysis: ['Anti-Psychiatry', 'Anti-Psychiiatry', 'Antipsychiatry'],
  general_practice_diagnosis: ['General Practice Medical Doctor Practice and Diagnosis', 'General Practice Medical Diagnosis', 'GP Diagnosis'],
  emotional_intelligence_analysis: ['Emotional Intelligence'],
  crip_studies: ['Crip', 'Crip Studies', 'Crip Theory'],
  steiner_education: ['Steiner Education', 'Waldorf Education', 'Rudolf Steiner Education'],
  freirean_pedagogy: ['Freirean Pedagogy', 'Paulo Freire'],
  vitalism_analysis: ['Vitalism'],
  organicism_analysis: ['Organicism'],
  adorno_negative_dialectics: ['Adorno', "Adorno's Negative Dialectics", 'Negative Dialectics'],
  althusser_ideology_analysis: ['Althusser', "Althusser's Ideology and Apparatuses"],
  foucauldian_discourse_analysis: ['Foucauldian Discourse Analysis', 'Foucaultian Discourse Analysis'],
  womens_studies: ["Women's Studies", 'Womens Studies'],
  feminist_epistemology: ['Feminist Epistemology'],
  feminist_methodologies: ['Feminist Methodologies'],
  anti_colonial_studies: ['Anti-Colonial Studies', 'Anticolonial Studies'],
  postcolonial_studies: ['Postcolonial', 'Postcolonial Studies'],
  pluriversal_politics: ['Pluriversal Politics'],
  edouard_glissant_relation_poetics: ['Edouard Glissant', "Glissant's Poetics of Relation"],
  moten_harney_undercommons: ['Moten and Harney', 'Moten & Harney', 'Undercommons'],
  james_lovelock_gaia: ['James Lovelock', "Lovelock's Gaia Theory", 'Gaia Theory'],
  spivak_subaltern_analysis: ['Gayatry Chacravorty Spivak', 'Gayatri Chakravorty Spivak', "Spivak's Subaltern Analysis"],
  jasper_hoffmeyer_biosemiotics: ['Jasper Hoffmeyer', 'Jesper Hoffmeyer', "Hoffmeyer's Biosemiotics"],
  andre_baier_tins_d_analysis: ["André Baier's TINS_D Analysis", "Andre Baier's TINS_D Analysis", 'TINS_D Analysis'],
  donna_haraway_situated_knowledges: ["Donna Haraway's Situated Knowledges", 'Donna Haraway', 'Situated Knowledges'],
  socio_technical_transitions_mlp: ['Multi-Level Perspective', 'Socio-Technical Transitions', 'Socio-technical Transitions and the Multi-Level Perspective'],
  food_sovereignty_analysis: ['Food Sovereignty', 'Food Soverienty'],
  poetics_analysis: ['Poetry', 'Poetics'],
  isabelle_stengers_cosmopolitics: ['Isobella Stengers', 'Isabelle Stengers', "Stengers' Cosmopolitics"],
  metascience_analysis: ['MetaScience', 'Metascience'],
  french_philosophy_of_science_relation: ['French Philosophy of Science and Relation'],
  bourdieu_analysis: ['Bourdieu', 'Pierre Bourdieu', 'Bourdieusian Analysis', "Pierre Bourdieu's Theory of Practice"],
  baudrillard_analysis: ['Baudrillard', 'Jean Baudrillard', 'Baudrillardian Analysis', 'Simulacra and Hyperreality'],
  continental_political_aesthetics: ['Continental Political Aesthetics'],
  frankfurt_school_analysis: ['Frankfurt School', 'Frankfurt School Critical Theory', 'Frankfurt School Analysis'],
  interdisciplinary_studies: ['Interdisciplinary', 'Interdisciplinary Studies'],
  architectural_theories: ['Architectural Theories', 'Architecture Theory'],
  electronics_analysis: ['Electronics'],
  conflict_management: ['Conflict Management'],
  group_work_theories: ['Group Work Theories'],
  study_frameworks: ['Study Frameworks'],
  set_theory_analysis: ['Set Theory', 'Cantorian Set Theory', "Georg Cantor's Set Theory"]
};

const PERSPECTIVE_CHRONOLOGY: string[] = [
  'indigenous_australian_philosophy_accumulated',
  'ancient_religious_interpretation',
  'ancient_egyptian_interpretation',
  'pagan_interpretation',
  'herbalism_analysis',
  'witchcraft_analysis',
  'greek_gods_interpretation',
  'first_testament_hebrew_interpretation',
  'buddhist_psychology_perspective',
  'confucianism_analysis',
  'platonic_perspective',
  'aristotle_argonic_teachings',
  'cynics_perspective',
  'druidic_interpretation',
  'celtic_religion_interpretation',
  'stoicism_perspective',
  'roman_gods_interpretation',
  'second_testament_christian_interpretation',
  'bible_teachings_perspective',
  'muslim_interpretation',
  'cartographic_analysis',
  'geography_analysis',
  'anthropology_analysis',
  'archaeology_analysis',
  'metaphysical_analysis',
  'ontological_analysis',
  'ethical_analysis',
  'moral_philosophy_analysis',
  'value_theory_analysis',
  'philosophy_of_mind_perspective',
  'francis_bacon_empiricism',
  'descartes_cogito_subject',
  'spinoza_theologic_ethico_perspective',
  'leibniz_monadology_perspective',
  'lockean_personal_identity',
  'humean_bundle_self',
  'rousseau_political_thought',
  'aesthetics_untranslatables',
  'kantian_transcendental_subject',
  'hegelian_recognition_subject',
  'schelling_nature_philosophy',
  'kierkegaard_existential_faith',
  'schopenhauer_will_representation',
  'ralph_waldo_emerson_environmental_thought',
  'marxian_analysis',
  'political_thought',
  'theories_of_world_politics',
  'democracy_analysis',
  'critique_of_human_rights',
  'healthy_in_all_policies',
  'social_policy_analysis',
  'nietzschean_perspective',
  'bergson_duration_creativity',
  'william_james_pragmatism',
  'psychiatry_perspective',
  'psychology_analysis',
  'freudian_psychoanalysis',
  'jungian_perspective',
  'lacanian_perspective',
  'collingwood_historical_imagination',
  'logics_analysis',
  'set_theory_analysis',
  'epistemology_analysis',
  'linguistic_analysis',
  'semiotic_analysis',
  'structuralism_analysis',
  'argumentation_construction_analysis',
  'textual_analysis',
  'husserlian_phenomenology',
  'phenomenology_perspective',
  'heideggerian_dasein_analysis',
  'whitehead_process_philosophy',
  'process_philosophical_analysis',
  'vitalism_analysis',
  'organicism_analysis',
  'bataillean_analysis',
  'levinasian_ethics',
  'hermeneutics_perspective',
  'existential_perspective',
  'sartrean_subjectivity',
  'de_beauvoir_situated_subject',
  'merleau_ponty_embodied_subject',
  'enactivism_analysis',
  'continental_moral_philosophy',
  'feminist_philosophy',
  'continental_feminist_philosophy',
  'feminist_ethics',
  'feminist_perspective',
  'standpoint_theory',
  'radical_feminism',
  'ecofeminism',
  'womens_studies',
  'feminist_epistemology',
  'feminist_methodologies',
  'kristevan_abjection_semiotic',
  'intertextuality_analysis',
  'critical_theory_perspective',
  'frankfurt_school_analysis',
  'horkheimer_critical_theory',
  'adorno_negative_dialectics',
  'althusser_ideology_analysis',
  'hannah_arendt_action_plurality',
  'wittgenstein_language_games',
  'jl_austin_speech_acts',
  'analytic_moral_philosophy',
  'metaethics_analysis',
  'philosophy_of_language_analysis',
  'pf_strawson_personhood',
  'social_theories_of_deviance',
  'discourse_analysis',
  'foucauldian_discourse_analysis',
  'sociology_analysis',
  'public_policy_analytics',
  'social_research_methods',
  'montessori_method',
  'steiner_education',
  'piaget_developmental_theory',
  'vygotsky_sociocultural_theory',
  'freirean_pedagogy',
  'primary_pedagogy',
  'secondary_pedagogy',
  'tertiary_pedagogy',
  'trades_pedagogy',
  'critical_theory_perspective',
  'bourdieu_analysis',
  'harry_frankfurt_volitional_self',
  'sydney_shoemaker_self_knowledge',
  'bernard_williams_personal_identity',
  'paul_ricoeur_narrative_identity',
  'derek_parfit_reductionist_identity',
  'habermasian_communicative_subject',
  'discourse_ethics_analysis',
  'amartya_sen_capability_approach',
  'charles_taylor_sources_self',
  'macintyre_narrative_self',
  'edith_cowan_civic_reform',
  'diane_ding_dyason_practical_ethics',
  'jean_luc_nancy_being_with',
  'irigarayian_perspective',
  'bell_hooks_love_pedagogy',
  'elizabeth_grosz_corporeal_feminism',
  'judith_butler_performativity',
  'catriona_mackenzie_relational_autonomy',
  'christine_korsgaard_self_constitution',
  'marya_schechtman_narrative_self',
  'linda_alcoff_visible_identities',
  'anthony_appiah_identity_ethics',
  'adriana_cavarero_relational_uniqueness',
  'dan_zahavi_minimal_self',
  'shaun_gallagher_embodied_self',
  'gallagher_pattern_theory_self',
  'donna_haraway_situated_knowledges',
  'rosi_braidotti_nomadic_subjectivity',
  'simondonian_analysis',
  'foucaultian_analysis',
  'derridian_analysis',
  'baudrillard_analysis',
  'post_structuralism_analysis',
  'schizoanalytic_insights',
  'continental_political_aesthetics',
  'jacques_ranciere_politics_aesthetics',
  'zizekian_analysis',
  'spivak_subaltern_analysis',
  'posthumanism_perspective',
  'topological_analysis',
  'narrative_psychology_perspective',
  'creative_nonfiction_perspective',
  'music_songwriting_analysis',
  'idiotextual_analysis',
  'frame_analysis',
  'goffman_frame_analysis',
  'media_studies',
  'poetics_analysis',
  'art_theory_analysis',
  'susan_sontag_interpretation',
  'tessa_laird_cinemal',
  'attachment_theory_perspective',
  'anti_psychiatry_analysis',
  'general_practice_diagnosis',
  'gestalt_perspective',
  'transpersonal_perspective',
  'maslow_hierarchy_needs',
  MYERS_BRIGGS_PERSPECTIVE_KEY,
  'cbt_perspective',
  'positive_psychology_perspective',
  'emotional_intelligence_analysis',
  'asian_japanese_parental_guidance',
  'african_zimbabwean_parental_guidance',
  'western_parental_guidance',
  'advice_from_grandma',
  'lgbtq_studies_perspective',
  'sexualities_studies',
  'gender_studies',
  'queer_theory_perspective',
  'trans_studies',
  'identity_politics_analysis',
  'anti_colonial_studies',
  'fanonian_analysis',
  'critical_race_studies',
  'postcolonial_studies',
  'decolonial_studies',
  'pluriversal_politics',
  'edouard_glissant_relation_poetics',
  'moten_harney_undercommons',
  'crip_studies',
  'fat_studies',
  'mad_studies',
  'ecology_perspective',
  'traditional_ecological_knowledges',
  'quantum_theory_analysis',
  'chaos_theory_analysis',
  'gregory_bateson_ecology_mind',
  'james_lovelock_gaia',
  'science_technology_studies',
  'latourian_analysis',
  'karen_barad_agential_realism',
  'isabelle_stengers_cosmopolitics',
  'new_materialisms',
  'moral_naturalism_perspective',
  'naturalism_analysis',
  'philosophy_of_science_analysis',
  'philosophy_of_physics_analysis',
  'feyerabend_epistemological_anarchism',
  'french_philosophy_of_science_relation',
  'michel_serres_relations',
  'resilience_analysis',
  'social_ecological_systems_theory',
  'critical_food_systems_analysis',
  'food_sovereignty_analysis',
  'feminist_food_studies',
  'biomimicry_perspective',
  'environmental_humanities',
  'ecopoiesis_perspective',
  'rewilding_analysis',
  'regenerative_design',
  'permaculture',
  'landscape_design_theory',
  'reciprocity_mutual_aid',
  'jasper_hoffmeyer_biosemiotics',
  'mechanical_engineering_analysis',
  'electronics_analysis',
  'computer_science_analysis',
  'data_science_analysis',
  'metascience_analysis',
  'interdisciplinary_studies',
  'australian_legal_discourse',
  'architectural_theories',
  'swot_analysis',
  'grounded_theory',
  'autoethnography',
  'conflict_management',
  'group_work_theories',
  'feasibility_analysis',
  'risk_analysis',
  'transitional_theory',
  'socio_technical_transitions_mlp',
  'organisational_theories',
  'organisational_transformation',
  'social_movement_theories',
  'andre_baier_tins_d_analysis',
  'tacktical_methodological_analysis',
  'study_frameworks',
  'transformative_futures'
];

// Date-first ordering anchors. Negative values are BCE; positive values are CE.
// Broad and living traditions use the earliest recognisable formation, while
// modern disciplines and methods use their emergence as recognisable fields.
// The existing chronology array remains only as a stable tie-breaker.
const PERSPECTIVE_CHRONOLOGY_YEAR: Record<string, number> = {
  indigenous_australian_philosophy_accumulated: -60000,
  ancient_religious_interpretation: -10000,
  herbalism_analysis: -8000,
  traditional_ecological_knowledges: -7000,
  pagan_interpretation: -5000,
  witchcraft_analysis: -4000,
  ancient_egyptian_interpretation: -3100,
  music_songwriting_analysis: -2000,
  greek_gods_interpretation: -1600,
  first_testament_hebrew_interpretation: -1200,
  bible_teachings_perspective: -1000,
  african_zimbabwean_parental_guidance: -1000,
  advice_from_grandma: -1000,
  buddhist_psychology_perspective: -500,
  confucianism_analysis: -500,
  asian_japanese_parental_guidance: -500,
  metaphysical_analysis: -450,
  ontological_analysis: -450,
  ethical_analysis: -450,
  moral_philosophy_analysis: -450,
  value_theory_analysis: 1890,
  political_thought: -450,
  democracy_analysis: -450,
  epistemology_analysis: -450,
  platonic_perspective: -380,
  argumentation_construction_analysis: -350,
  aristotle_argonic_teachings: -350,
  cynics_perspective: -350,
  poetics_analysis: -335,
  textual_analysis: -335,
  logics_analysis: -330,
  druidic_interpretation: -300,
  celtic_religion_interpretation: -300,
  stoicism_perspective: -300,
  roman_gods_interpretation: -250,
  architectural_theories: -25,
  second_testament_christian_interpretation: 30,
  muslim_interpretation: 610,
  tertiary_pedagogy: 1200,
  cartographic_analysis: 1500,
  francis_bacon_empiricism: 1620,
  descartes_cogito_subject: 1637,
  western_parental_guidance: 1690,
  spinoza_theologic_ethico_perspective: 1677,
  lockean_personal_identity: 1689,
  leibniz_monadology_perspective: 1714,
  aesthetics_untranslatables: 1735,
  art_theory_analysis: 1750,
  humean_bundle_self: 1739,
  rousseau_political_thought: 1755,
  vitalism_analysis: 1778,
  kantian_transcendental_subject: 1781,
  schelling_nature_philosophy: 1797,
  landscape_design_theory: 1800,
  hegelian_recognition_subject: 1807,
  psychiatry_perspective: 1808,
  schopenhauer_will_representation: 1818,
  geography_analysis: 1820,
  hermeneutics_perspective: 1820,
  ralph_waldo_emerson_environmental_thought: 1836,
  sociology_analysis: 1838,
  social_policy_analysis: 1840,
  kierkegaard_existential_faith: 1843,
  existential_perspective: 1843,
  continental_moral_philosophy: 1843,
  marxian_analysis: 1848,
  mechanical_engineering_analysis: 1847,
  primary_pedagogy: 1850,
  secondary_pedagogy: 1850,
  trades_pedagogy: 1850,
  archaeology_analysis: 1850,
  naturalism_analysis: 1850,
  anthropology_analysis: 1860,
  ecology_perspective: 1866,
  nietzschean_perspective: 1872,
  set_theory_analysis: 1874,
  psychology_analysis: 1879,
  linguistic_analysis: 1880,
  bergson_duration_creativity: 1889,
  william_james_pragmatism: 1890,
  edith_cowan_civic_reform: 1890,
  social_research_methods: 1890,
  social_theories_of_deviance: 1895,
  freudian_psychoanalysis: 1895,
  semiotic_analysis: 1900,
  husserlian_phenomenology: 1900,
  phenomenology_perspective: 1900,
  quantum_theory_analysis: 1900,
  moral_naturalism_perspective: 1903,
  analytic_moral_philosophy: 1903,
  metaethics_analysis: 1903,
  australian_legal_discourse: 1901,
  electronics_analysis: 1904,
  montessori_method: 1907,
  transitional_theory: 1909,
  jungian_perspective: 1912,
  structuralism_analysis: 1916,
  theories_of_world_politics: 1919,
  steiner_education: 1919,
  organicism_analysis: 1920,
  philosophy_of_language_analysis: 1921,
  risk_analysis: 1921,
  piaget_developmental_theory: 1923,
  vygotsky_sociocultural_theory: 1925,
  heideggerian_dasein_analysis: 1927,
  whitehead_process_philosophy: 1929,
  process_philosophical_analysis: 1929,
  frankfurt_school_analysis: 1930,
  critical_theory_perspective: 1930,
  lacanian_perspective: 1932,
  bataillean_analysis: 1933,
  collingwood_historical_imagination: 1935,
  horkheimer_critical_theory: 1937,
  interdisciplinary_studies: 1920,
  maslow_hierarchy_needs: 1943,
  sartrean_subjectivity: 1943,
  myers_briggs_perspective: 1944,
  merleau_ponty_embodied_subject: 1945,
  de_beauvoir_situated_subject: 1949,
  feminist_philosophy: 1949,
  computer_science_analysis: 1946,
  conflict_management: 1947,
  group_work_theories: 1947,
  general_practice_diagnosis: 1950,
  philosophy_of_mind_perspective: 1950,
  public_policy_analytics: 1951,
  gestalt_perspective: 1951,
  discourse_analysis: 1952,
  fanonian_analysis: 1952,
  wittgenstein_language_games: 1953,
  pf_strawson_personhood: 1959,
  attachment_theory_perspective: 1958,
  simondonian_analysis: 1958,
  hannah_arendt_action_plurality: 1958,
  diane_ding_dyason_practical_ethics: 1950,
  philosophy_of_science_analysis: 1920,
  philosophy_of_physics_analysis: 1920,
  french_philosophy_of_science_relation: 1930,
  foucaultian_analysis: 1961,
  levinasian_ethics: 1961,
  jl_austin_speech_acts: 1962,
  sydney_shoemaker_self_knowledge: 1963,
  chaos_theory_analysis: 1963,
  media_studies: 1964,
  susan_sontag_interpretation: 1964,
  swot_analysis: 1965,
  topological_analysis: 1965,
  post_structuralism_analysis: 1966,
  intertextuality_analysis: 1966,
  adorno_negative_dialectics: 1966,
  radical_feminism: 1967,
  derridian_analysis: 1967,
  grounded_theory: 1967,
  freirean_pedagogy: 1968,
  feminist_perspective: 1968,
  foucauldian_discourse_analysis: 1969,
  kristevan_abjection_semiotic: 1969,
  transpersonal_perspective: 1969,
  bernard_williams_personal_identity: 1970,
  althusser_ideology_analysis: 1970,
  womens_studies: 1970,
  gender_studies: 1970,
  lgbtq_studies_perspective: 1970,
  harry_frankfurt_volitional_self: 1971,
  schizoanalytic_insights: 1972,
  gregory_bateson_ecology_mind: 1972,
  bourdieu_analysis: 1972,
  james_lovelock_gaia: 1972,
  resilience_analysis: 1973,
  frame_analysis: 1974,
  goffman_frame_analysis: 1974,
  ecofeminism: 1974,
  feyerabend_epistemological_anarchism: 1975,
  sexualities_studies: 1976,
  identity_politics_analysis: 1977,
  permaculture: 1978,
  postcolonial_studies: 1978,
  science_technology_studies: 1970,
  critical_race_studies: 1970,
  anti_psychiatry_analysis: 1960,
  cbt_perspective: 1960,
  data_science_analysis: 1960,
  metascience_analysis: 1960,
  feasibility_analysis: 1930,
  organisational_theories: 1900,
  organisational_transformation: 1950,
  social_movement_theories: 1940,
  study_frameworks: 1950,
  transformative_futures: 1970,
  amartya_sen_capability_approach: 1979,
  baudrillard_analysis: 1981,
  macintyre_narrative_self: 1981,
  feminist_ethics: 1982,
  discourse_ethics_analysis: 1983,
  derek_parfit_reductionist_identity: 1984,
  irigarayian_perspective: 1984,
  bell_hooks_love_pedagogy: 1984,
  paul_ricoeur_narrative_identity: 1985,
  jean_luc_nancy_being_with: 1986,
  narrative_psychology_perspective: 1986,
  latourian_analysis: 1987,
  donna_haraway_situated_knowledges: 1988,
  spivak_subaltern_analysis: 1988,
  charles_taylor_sources_self: 1989,
  zizekian_analysis: 1989,
  feminist_epistemology: 1980,
  feminist_methodologies: 1980,
  standpoint_theory: 1983,
  critical_food_systems_analysis: 1980,
  michel_serres_relations: 1980,
  habermasian_communicative_subject: 1981,
  queer_theory_perspective: 1990,
  enactivism_analysis: 1991,
  emotional_intelligence_analysis: 1990,
  edouard_glissant_relation_poetics: 1990,
  rewilding_analysis: 1990,
  environmental_humanities: 1990,
  ecopoiesis_perspective: 1990,
  new_materialisms: 1990,
  posthumanism_perspective: 1990,
  trans_studies: 1990,
  decolonial_studies: 1990,
  pluriversal_politics: 1990,
  fat_studies: 1990,
  jasper_hoffmeyer_biosemiotics: 1990,
  socio_technical_transitions_mlp: 1990,
  autoethnography: 1990,
  feminist_food_studies: 1990,
  rosi_braidotti_nomadic_subjectivity: 1994,
  elizabeth_grosz_corporeal_feminism: 1994,
  judith_butler_performativity: 1990,
  christine_korsgaard_self_constitution: 1996,
  marya_schechtman_narrative_self: 1996,
  food_sovereignty_analysis: 1996,
  isabelle_stengers_cosmopolitics: 1997,
  adriana_cavarero_relational_uniqueness: 1997,
  biomimicry_perspective: 1997,
  positive_psychology_perspective: 1998,
  social_ecological_systems_theory: 1998,
  regenerative_design: 1998,
  catriona_mackenzie_relational_autonomy: 2000,
  continental_feminist_philosophy: 1970,
  continental_political_aesthetics: 1935,
  jacques_ranciere_politics_aesthetics: 2000,
  linda_alcoff_visible_identities: 2006,
  anthony_appiah_identity_ethics: 2005,
  dan_zahavi_minimal_self: 2005,
  shaun_gallagher_embodied_self: 2005,
  critique_of_human_rights: 1980,
  healthy_in_all_policies: 2006,
  karen_barad_agential_realism: 2007,
  reciprocity_mutual_aid: 1902,
  creative_nonfiction_perspective: 1969,
  anti_colonial_studies: 1900,
  mad_studies: 2000,
  crip_studies: 2000,
  tessa_laird_cinemal: 2025,
  gallagher_pattern_theory_self: 2013,
  moten_harney_undercommons: 2013,
  andre_baier_tins_d_analysis: 2000,
  tacktical_methodological_analysis: 2000,
  idiotextual_analysis: 2000
};

const PERSPECTIVE_PRECISE_CHRONOLOGY: Record<string, string> = {
  descartes_cogito_subject: '1637 CE (Discourse on the Method)',
  spinoza_theologic_ethico_perspective: '1677 CE (Ethics)',
  lockean_personal_identity: '1689 CE (An Essay Concerning Human Understanding)',
  humean_bundle_self: '1739 CE (A Treatise of Human Nature)',
  kantian_transcendental_subject: '1781 CE (Critique of Pure Reason)',
  hegelian_recognition_subject: '1807 CE (Phenomenology of Spirit)',
  schopenhauer_will_representation: '1818 CE (The World as Will and Representation)',
  ralph_waldo_emerson_environmental_thought: '1836 CE (Nature; major essays through 1841)',
  kierkegaard_existential_faith: '1843 CE (Either/Or and Fear and Trembling)',
  marxian_analysis: '1848 CE (The Communist Manifesto; Capital 1867)',
  nietzschean_perspective: '1872 CE (The Birth of Tragedy; later works through 1887)',
  bergson_duration_creativity: '1889 CE (Time and Free Will)',
  william_james_pragmatism: '1890 CE (The Principles of Psychology)',
  freudian_psychoanalysis: '1895 CE (Studies on Hysteria; Interpretation of Dreams 1900)',
  husserlian_phenomenology: '1900–1901 CE (Logical Investigations)',
  heideggerian_dasein_analysis: '1927 CE (Being and Time)'
};

function getChronologicalPerspectiveKeys(): string[] {
  const knownPerspectiveKeys = Object.keys(PERSPECTIVES);
  const tieBreakPosition = new Map(PERSPECTIVE_CHRONOLOGY.map((key, index) => [key, index]));
  const seen = new Set<string>();
  const orderedKeys = knownPerspectiveKeys.sort((left, right) => {
    const leftYear = PERSPECTIVE_CHRONOLOGY_YEAR[left] ?? Number.POSITIVE_INFINITY;
    const rightYear = PERSPECTIVE_CHRONOLOGY_YEAR[right] ?? Number.POSITIVE_INFINITY;
    if (leftYear !== rightYear) return leftYear - rightYear;
    return (tieBreakPosition.get(left) ?? Number.POSITIVE_INFINITY) - (tieBreakPosition.get(right) ?? Number.POSITIVE_INFINITY);
  }).filter((key) => {
    if (!PERSPECTIVES[key] || seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  for (const key of knownPerspectiveKeys) {
    if (!seen.has(key)) {
      orderedKeys.push(key);
      seen.add(key);
    }
  }

  return orderedKeys;
}

function getChronologicalGroupKeys(): string[] {
  const seen = new Set<string>();
  const orderedGroups: string[] = [];

  for (const key of getChronologicalPerspectiveKeys()) {
    const groupKey = PERSPECTIVES[key]?.group;
    if (!groupKey || seen.has(groupKey) || !PERSPECTIVE_GROUPS[groupKey]) continue;
    seen.add(groupKey);
    orderedGroups.push(groupKey);
  }

  for (const groupKey of Object.keys(PERSPECTIVE_GROUPS)) {
    if (!seen.has(groupKey)) {
      seen.add(groupKey);
      orderedGroups.push(groupKey);
    }
  }

  return orderedGroups;
}

const SEMIOTIC_LINGUISTIC_PERSPECTIVE_KEYS = ['linguistic_analysis', 'semiotic_analysis'];
const PHILOSOPHY_LINEAGE_PERSPECTIVE_KEYS = ['husserlian_phenomenology', 'whitehead_process_philosophy'];
const ACCUMULATED_CHRONOLOGY_PERSPECTIVE_KEYS = [
  'indigenous_australian_philosophy_accumulated',
  'tessa_laird_cinemal',
  'asian_japanese_parental_guidance',
  'african_zimbabwean_parental_guidance',
  'western_parental_guidance',
  'ecology_perspective',
  'social_ecological_systems_theory',
  'mechanical_engineering_analysis',
  'australian_legal_discourse',
  'grounded_theory',
  'autoethnography'
];
const SELF_SUBJECTIVITY_PERSPECTIVE_KEYS = [
  'descartes_cogito_subject',
  'lockean_personal_identity',
  'humean_bundle_self',
  'kantian_transcendental_subject',
  'hegelian_recognition_subject',
  'heideggerian_dasein_analysis',
  'sartrean_subjectivity',
  'de_beauvoir_situated_subject',
  'merleau_ponty_embodied_subject',
  'pf_strawson_personhood',
  'harry_frankfurt_volitional_self',
  'sydney_shoemaker_self_knowledge',
  'bernard_williams_personal_identity',
  'paul_ricoeur_narrative_identity',
  'derek_parfit_reductionist_identity',
  'charles_taylor_sources_self',
  'macintyre_narrative_self',
  'judith_butler_performativity',
  'catriona_mackenzie_relational_autonomy',
  'christine_korsgaard_self_constitution',
  'marya_schechtman_narrative_self',
  'linda_alcoff_visible_identities',
  'anthony_appiah_identity_ethics',
  'adriana_cavarero_relational_uniqueness',
  'dan_zahavi_minimal_self',
  'shaun_gallagher_embodied_self',
  'gallagher_pattern_theory_self',
  'rosi_braidotti_nomadic_subjectivity'
];
const MATERIAL_DISCURSIVE_PERSPECTIVE_KEYS = [
  'leibniz_monadology_perspective',
  'moral_naturalism_perspective',
  'levinasian_ethics',
  'habermasian_communicative_subject',
  'jean_luc_nancy_being_with',
  'kristevan_abjection_semiotic',
  'music_songwriting_analysis',
  'marxian_analysis',
  'bataillean_analysis',
  'fanonian_analysis',
  'gregory_bateson_ecology_mind',
  'quantum_theory_analysis',
  'karen_barad_agential_realism'
];
const DEVELOPMENTAL_GUIDANCE_PERSPECTIVE_KEYS = [
  'maslow_hierarchy_needs',
  'montessori_method',
  'steiner_education',
  'piaget_developmental_theory',
  'vygotsky_sociocultural_theory'
];
const ORGANISATIONAL_TRANSFORMATION_PERSPECTIVE_KEYS = ['organisational_transformation'];
const VALUE_THEORY_PERSPECTIVE_KEYS = ['value_theory_analysis'];

const GROUP_DEFAULT_METADATA: Record<string, PerspectiveMetadata> = {
  [PHILOSOPHY_GROUP_KEY]: {
    tradition: 'Philosophy and first-principles inquiry',
    orientation: 'Mixed across pre-divide, continental, analytic, and bridge traditions',
    lineage: 'Cross-historical philosophical lineages'
  },
  religious_mythic_interpretation: {
    tradition: 'Religious, mythic, and sacred traditions',
    orientation: 'Outside the later analytic/continental divide',
    lineage: 'Ancient and living ritual, textual, and mythic inheritances'
  },
  social_spatial_research: {
    tradition: 'Social science, spatial inquiry, and research method',
    orientation: 'Methodological rather than analytic/continental',
    lineage: 'Geographical, sociological, and empirical inquiry traditions'
  },
  narrative_media_frame: {
    tradition: 'Language, poetics, narrative, media, and interaction studies',
    orientation: 'Mixed humanities and social theory',
    lineage: 'Rhetoric and poetics, philology, semiotics, structuralism, narrative theory, media studies, and interaction analysis'
  },
  psychoanalytic_clinical: {
    tradition: 'Psychological, psychiatric, psychoanalytic, developmental, and clinical traditions',
    orientation: 'Mixed clinical and theoretical lineages',
    lineage: 'Psychiatric, psychological, psychoanalytic, developmental, and therapeutic traditions'
  },
  family_care_guidance: {
    tradition: 'Education, development, and family guidance',
    orientation: 'Applied developmental and sociocultural traditions',
    lineage: 'Pedagogical, developmental, and kinship guidance traditions'
  },
  archeo_genealogical_deconstruction: {
    tradition: 'Historical materialist, genealogical, and deconstructive theory',
    orientation: 'Mostly continental critical theory',
    lineage: 'Marx -> Nietzsche -> psychoanalytic and post-structural critique'
  },
  gender_sexuality_queer: {
    tradition: 'Women’s studies, feminist, queer, gender, and sexuality studies',
    orientation: 'Mostly continental and interdisciplinary critical theory',
    lineage: 'Women’s studies, feminist theory, lesbian and gay studies, queer theory, trans studies, and sexuality studies lineages'
  },
  race_coloniality_embodiment: {
    tradition: 'Critical race, decolonial, and embodiment studies',
    orientation: 'Interdisciplinary critical traditions',
    lineage: 'Anticolonial, decolonial, abolitionist, and embodiment critique'
  },
  systems_ecology_food: {
    tradition: 'Ecology, systems, science studies, and food futures',
    orientation: 'Interdisciplinary systems and ecological traditions',
    lineage: 'Ecology, cybernetics, STS, resilience, and environmental humanities'
  },
  strategy_method_organisation: {
    tradition: 'Organisation, planning, method, and implementation',
    orientation: 'Applied strategy and research traditions',
    lineage: 'Management, design, law, engineering, and movement strategy'
  }
};

const PERSPECTIVE_METADATA: Record<string, PerspectiveMetadata> = {
  ancient_religious_interpretation: {
    tradition: 'Ancient religious and ritual worlds',
    orientation: 'Outside the later analytic/continental divide',
    chronology: 'Prehistory and antiquity',
    lineage: 'Ritual, ancestor relation, sacred order, cosmology, omen, and sacrifice across early societies'
  },
  ancient_egyptian_interpretation: {
    tradition: 'Ancient Egyptian religion and philosophy',
    orientation: 'Outside the later analytic/continental divide',
    chronology: 'Ancient Egypt, from the 4th millennium BCE onward',
    lineage: "Temple worlds, divine kingship, Ma'at, funerary traditions, and sacred writing"
  },
  pagan_interpretation: {
    tradition: 'Pagan and polytheistic traditions',
    orientation: 'Outside the later analytic/continental divide',
    chronology: 'Ancient and ongoing',
    lineage: 'Land-based, polytheistic, seasonal, animist, household, and reconstructionist traditions'
  },
  greek_gods_interpretation: {
    tradition: 'Ancient Greek religion and mythology',
    orientation: 'Outside the later analytic/continental divide',
    chronology: 'Bronze Age and classical antiquity',
    lineage: 'Mycenaean, archaic, classical, civic, household, poetic, and mystery traditions'
  },
  first_testament_hebrew_interpretation: {
    tradition: 'Ancient Hebrew and First Testament traditions',
    orientation: 'Outside the later analytic/continental divide',
    chronology: '1st millennium BCE and ongoing reception',
    lineage: 'Covenant, law, prophecy, wisdom, lament, exile, return, and rabbinic inheritances'
  },
  druidic_interpretation: {
    tradition: 'Druidic and Celtic learned traditions',
    orientation: 'Outside the later analytic/continental divide',
    chronology: 'Iron Age antiquity and later reconstruction',
    lineage: 'Oral learning, ritual authority, land relation, bardic memory, and modern Druidic renewal'
  },
  roman_gods_interpretation: {
    tradition: 'Ancient Roman religion',
    orientation: 'Outside the later analytic/continental divide',
    chronology: 'Roman antiquity',
    lineage: 'Household cult, civic ritual, inherited Italic traditions, Greek encounter, republic, and empire'
  },
  second_testament_christian_interpretation: {
    tradition: 'Second Testament and Christian traditions',
    orientation: 'Outside the later analytic/continental divide',
    chronology: '1st century CE and ongoing',
    lineage: 'Jewish Second Temple worlds -> Jesus movements -> diverse Christian textual and lived traditions'
  },
  bible_teachings_perspective: {
    tradition: 'Biblical wisdom and interpretation',
    orientation: 'Outside the later analytic/continental divide',
    chronology: '1st millennium BCE to 1st century CE, with ongoing reception',
    lineage: 'First Testament and Second Testament texts -> Jewish and Christian interpretive histories'
  },
  muslim_interpretation: {
    tradition: 'Islamic traditions',
    orientation: 'Outside the later analytic/continental divide',
    chronology: '7th century CE and ongoing',
    lineage: 'Qur’an, prophetic practice, jurisprudence, theology, philosophy, mysticism, and diverse lived Muslim traditions'
  },
  indigenous_australian_philosophy_accumulated: {
    tradition: 'Australian Indigenous philosophies and sovereign knowledge traditions',
    orientation: 'Outside the later analytic/continental divide',
    chronology: 'Ancient and ongoing',
    lineage: 'Country, kinship, law, story, and custodial continuities'
  },
  buddhist_psychology_perspective: {
    tradition: 'Buddhist philosophy and psychology',
    orientation: 'Outside the later analytic/continental divide',
    chronology: 'Ancient and ongoing',
    lineage: 'Buddhist philosophical and contemplative traditions'
  },
  confucianism_analysis: {
    tradition: 'Confucian philosophy',
    orientation: 'Outside the later analytic/continental divide',
    chronology: 'Ancient and ongoing',
    lineage: 'Classical Chinese thought -> Confucius, Mencius, Xunzi, and later Neo-Confucian traditions'
  },
  platonic_perspective: {
    tradition: 'Classical Greek philosophy',
    orientation: 'Pre-divide',
    chronology: 'Classical antiquity',
    lineage: 'Socratic -> Platonic'
  },
  aristotle_argonic_teachings: {
    tradition: 'Classical Greek philosophy',
    orientation: 'Pre-divide',
    chronology: 'Classical antiquity',
    lineage: 'Platonic Academy -> Aristotle -> rhetoric, ethics, logic'
  },
  cynics_perspective: {
    tradition: 'Hellenistic philosophy',
    orientation: 'Pre-divide',
    chronology: 'Classical and Hellenistic antiquity',
    lineage: 'Socratic and Cynic lineages'
  },
  stoicism_perspective: {
    tradition: 'Hellenistic philosophy',
    orientation: 'Pre-divide',
    chronology: 'Hellenistic and Roman antiquity',
    lineage: 'Cynic and Stoic ethical lineages'
  },
  descartes_cogito_subject: {
    tradition: 'Early modern rationalism',
    orientation: 'Pre-divide',
    chronology: '17th century',
    lineage: 'Rationalist philosophy -> modern subjectivity debates'
  },
  spinoza_theologic_ethico_perspective: {
    tradition: 'Early modern rationalism and immanence',
    orientation: 'Pre-divide',
    chronology: '17th century',
    lineage: 'Rationalism -> immanence -> later materialist and affect theory'
  },
  leibniz_monadology_perspective: {
    tradition: 'Early modern rationalism and metaphysics',
    orientation: 'Pre-divide',
    chronology: '17th to early 18th century',
    lineage: 'Rationalist metaphysics -> idealist and systems lineages'
  },
  lockean_personal_identity: {
    tradition: 'Early modern empiricism and political philosophy',
    orientation: 'Pre-divide',
    chronology: '17th century',
    lineage: 'Empiricism -> personal identity debates'
  },
  humean_bundle_self: {
    tradition: 'Empiricism and skepticism',
    orientation: 'Pre-divide',
    chronology: '18th century',
    lineage: 'British empiricism -> skepticism -> later analytic debates'
  },
  moral_philosophy_analysis: {
    tradition: 'Moral philosophy',
    orientation: 'Mixed across pre-divide, analytic, and continental traditions',
    chronology: 'Ancient to contemporary',
    lineage: 'Greek ethics -> religious moral reflection -> modern moral theory -> contemporary normative debate'
  },
  value_theory_analysis: {
    tradition: 'Axiology and value theory',
    orientation: 'Mixed across analytic, continental, pragmatist, and interdisciplinary traditions',
    chronology: 'Late 19th century to contemporary, with ancient and early modern roots',
    lineage: 'Ancient accounts of the good -> Hume, Kant, Bentham, and Nietzsche -> Lotze, Brentano, Moore, Scheler, Dewey, and contemporary theories of value'
  },
  francis_bacon_empiricism: {
    tradition: 'Early modern empiricism and scientific method',
    orientation: 'Pre-divide',
    chronology: '16th and 17th century',
    lineage: 'Renaissance natural philosophy -> Bacon -> experimental method and scientific inquiry'
  },
  moral_naturalism_perspective: {
    tradition: 'Ethics and metaethics',
    orientation: 'Mostly analytic',
    chronology: 'Modern and contemporary',
    lineage: 'Aristotle and naturalist ethics -> contemporary metaethics'
  },
  metaethics_analysis: {
    tradition: 'Metaethics',
    orientation: 'Mostly analytic with some bridge traditions',
    chronology: '20th and 21st century',
    lineage: 'Hume, Moore, Stevenson, Hare, Blackburn, Korsgaard, Scanlon, and contemporary debates about moral truth and reasons'
  },
  kantian_transcendental_subject: {
    tradition: 'German idealism and transcendental philosophy',
    orientation: 'Pre-divide',
    chronology: '18th century',
    lineage: 'Kant -> idealism, phenomenology, and analytic moral philosophy'
  },
  hegelian_recognition_subject: {
    tradition: 'German idealism',
    orientation: 'Pre-divide to continental lineage',
    chronology: '19th century',
    lineage: 'Kant -> Hegel -> Marx, existentialism, recognition theory'
  },
  schelling_nature_philosophy: {
    tradition: 'German idealism and Naturphilosophie',
    orientation: 'Pre-divide',
    chronology: 'Late 18th and early 19th century',
    lineage: 'Kant -> Schelling -> romantic science, nature philosophy, and later ecological and process thought'
  },
  marxian_analysis: {
    tradition: 'Marxism and historical materialism',
    orientation: 'Pre-divide to continental critical lineage',
    chronology: '19th century',
    lineage: 'Hegel -> Marx and Engels -> critical theory, cultural materialism, ideology critique'
  },
  nietzschean_perspective: {
    tradition: 'Genealogical philosophy and critique of values',
    orientation: 'Pre-divide to continental lineage',
    chronology: '19th century',
    lineage: 'Nietzsche -> Freud, Foucault, Deleuze, genealogy'
  },
  ralph_waldo_emerson_environmental_thought: {
    tradition: 'Transcendentalism and environmental thought',
    orientation: 'Pre-divide',
    chronology: '19th century',
    lineage: 'Romanticism and American transcendentalism -> Emerson -> environmental ethics and literary nature writing'
  },
  bergson_duration_creativity: {
    tradition: 'Philosophy of life and process thought',
    orientation: 'Pre-divide to continental lineage',
    chronology: 'Late 19th and early 20th century',
    lineage: 'Vitalism, psychology, and French spiritualism -> Bergson -> Deleuze, process thought, and theories of creativity'
  },
  william_james_pragmatism: {
    tradition: 'Pragmatism and psychology',
    orientation: 'Bridge across philosophy and psychology',
    chronology: 'Late 19th and early 20th century',
    lineage: 'American pragmatism and psychology -> James -> pluralism, radical empiricism, and framing traditions'
  },
  husserlian_phenomenology: {
    tradition: 'Phenomenology',
    orientation: 'Pre-divide to continental lineage',
    chronology: 'Late 19th to early 20th century',
    lineage: 'Brentano -> Husserl -> Heidegger, Sartre, de Beauvoir, Merleau-Ponty, Zahavi, Gallagher'
  },
  phenomenology_perspective: {
    tradition: 'Phenomenology',
    orientation: 'Mostly continental',
    chronology: '20th century onward',
    lineage: 'Husserl -> existential, hermeneutic, embodied, and postphenomenological currents'
  },
  heideggerian_dasein_analysis: {
    tradition: 'Phenomenology and existential ontology',
    orientation: 'Continental',
    chronology: '20th century',
    lineage: 'Husserl -> Heidegger -> existentialism, hermeneutics, deconstruction'
  },
  hermeneutics_perspective: {
    tradition: 'Hermeneutics',
    orientation: 'Mostly continental',
    chronology: '19th and 20th century onward',
    lineage: 'Schleiermacher and Dilthey -> Heidegger -> Gadamer and Ricoeur'
  },
  existential_perspective: {
    tradition: 'Existentialism and existential phenomenology',
    orientation: 'Continental',
    chronology: '19th and 20th century',
    lineage: 'Kierkegaard and Nietzsche -> Heidegger -> Sartre, de Beauvoir, Merleau-Ponty'
  },
  sartrean_subjectivity: {
    tradition: 'Existentialism and existential phenomenology',
    orientation: 'Continental',
    chronology: '20th century',
    lineage: 'Husserl and Heidegger -> Sartre -> postwar existentialism'
  },
  de_beauvoir_situated_subject: {
    tradition: 'Existentialism, feminist philosophy, and situated freedom',
    orientation: 'Continental',
    chronology: '20th century',
    lineage: 'Hegel and existential phenomenology -> de Beauvoir -> feminist existential lineages'
  },
  merleau_ponty_embodied_subject: {
    tradition: 'Phenomenology and existential phenomenology',
    orientation: 'Continental',
    chronology: '20th century',
    lineage: 'Husserl -> Merleau-Ponty -> embodiment, perception, postphenomenology'
  },
  enactivism_analysis: {
    tradition: 'Enactivism and embodied cognition',
    orientation: 'Bridge across continental phenomenology and cognitive science',
    chronology: 'Late 20th and 21st century',
    lineage: 'Phenomenology, biology, cybernetics, and cognitive science -> Varela, Thompson, Rosch -> enactive mind'
  },
  levinasian_ethics: {
    tradition: 'Phenomenology and ethics',
    orientation: 'Continental',
    chronology: '20th century',
    lineage: 'Husserl and Heidegger -> Levinas -> ethics of alterity'
  },
  continental_moral_philosophy: {
    tradition: 'Continental moral philosophy',
    orientation: 'Continental',
    chronology: '19th and 20th century onward',
    lineage: 'Hegel, Kierkegaard, Nietzsche, phenomenology, existentialism, and critical theory -> continental ethics'
  },
  whitehead_process_philosophy: {
    tradition: 'Process philosophy',
    orientation: 'Bridge across analytic and continental reception',
    chronology: '20th century',
    lineage: 'Mathematics and metaphysics -> Whitehead -> process thought, theology, ecology'
  },
  process_philosophical_analysis: {
    tradition: 'Process philosophy',
    orientation: 'Bridge across analytic and continental reception',
    chronology: '20th century onward',
    lineage: 'Whitehead -> process philosophy, process theology, ecological and relational thought'
  },
  vitalism_analysis: {
    tradition: 'Vitalism and philosophy of life',
    orientation: 'Pre-divide to mixed modern reception',
    chronology: '18th to 20th century',
    lineage: 'Life-force debates -> vitalism -> Bergson, philosophy of biology, and organismic thought'
  },
  organicism_analysis: {
    tradition: 'Organicism and philosophy of biology',
    orientation: 'Bridge across philosophy and life sciences',
    chronology: '19th and 20th century',
    lineage: 'Aristotelian organism, romantic science, biology, systems thought -> organicism'
  },
  pf_strawson_personhood: {
    tradition: 'Ordinary language philosophy and analytic metaphysics',
    orientation: 'Analytic',
    chronology: '20th century',
    lineage: 'Analytic philosophy -> personhood and reactive attitudes debates'
  },
  harry_frankfurt_volitional_self: {
    tradition: 'Analytic action theory and moral psychology',
    orientation: 'Analytic',
    chronology: '20th century',
    lineage: 'Analytic philosophy of action -> autonomy and second-order desire debates'
  },
  sydney_shoemaker_self_knowledge: {
    tradition: 'Analytic philosophy of mind',
    orientation: 'Analytic',
    chronology: '20th century',
    lineage: 'Analytic philosophy of language and mind -> self-knowledge debates'
  },
  bernard_williams_personal_identity: {
    tradition: 'Analytic ethics and philosophy of mind',
    orientation: 'Analytic',
    chronology: '20th century',
    lineage: 'Analytic personal identity debates with historical depth'
  },
  paul_ricoeur_narrative_identity: {
    tradition: 'Hermeneutics and phenomenology',
    orientation: 'Continental',
    chronology: '20th century',
    lineage: 'Hermeneutics and phenomenology -> Ricoeur -> narrative identity'
  },
  derek_parfit_reductionist_identity: {
    tradition: 'Analytic ethics and personal identity',
    orientation: 'Analytic',
    chronology: '20th century',
    lineage: 'Analytic reductionist identity debates'
  },
  habermasian_communicative_subject: {
    tradition: 'Critical theory and communicative action',
    orientation: 'Continental',
    chronology: '20th century',
    lineage: 'Frankfurt School -> Habermas -> discourse ethics and deliberation'
  },
  discourse_ethics_analysis: {
    tradition: 'Critical theory and practical philosophy',
    orientation: 'Continental',
    chronology: 'Late 20th century',
    lineage: 'Apel and Habermas -> discourse ethics, deliberative legitimacy, and reciprocal norm justification'
  },
  hannah_arendt_action_plurality: {
    tradition: 'Continental political philosophy',
    orientation: 'Continental',
    chronology: '20th century',
    lineage: 'Greek political thought, phenomenology, and anti-totalitarian reflection -> Arendt'
  },
  amartya_sen_capability_approach: {
    tradition: 'Political philosophy and development ethics',
    orientation: 'Bridge across analytic, political, and applied traditions',
    chronology: 'Late 20th and 21st century',
    lineage: 'Welfare economics, public reasoning, and moral philosophy -> Sen -> capability and justice debates'
  },
  charles_taylor_sources_self: {
    tradition: 'Political philosophy and hermeneutic moral philosophy',
    orientation: 'Bridge across analytic and continental reception',
    chronology: '20th and 21st century',
    lineage: 'Hegelian and hermeneutic currents -> Taylor'
  },
  macintyre_narrative_self: {
    tradition: 'Virtue ethics and tradition-constituted reasoning',
    orientation: 'Bridge across analytic and continental reception',
    chronology: '20th and 21st century',
    lineage: 'Aristotle and Marx -> MacIntyre -> practices and narrative unity'
  },
  edith_cowan_civic_reform: {
    tradition: 'Civic reform, public ethics, and social policy',
    orientation: 'Applied public philosophy and reform tradition',
    chronology: 'Late 19th and early 20th century',
    lineage: 'Women’s political leadership, education reform, and welfare advocacy in public life -> Edith Cowan'
  },
  diane_ding_dyason_practical_ethics: {
    tradition: 'History and philosophy of science and medicine',
    orientation: 'Interdisciplinary historical and philosophical inquiry',
    chronology: '20th-century Australian history and philosophy of science',
    lineage: 'Physiology, history of medicine, public health, original-source teaching, and institutional HPS -> Diana "Ding" Dyason'
  },
  jean_luc_nancy_being_with: {
    tradition: 'Post-Heideggerian continental philosophy',
    orientation: 'Continental',
    chronology: 'Late 20th and 21st century',
    lineage: 'Heidegger and deconstruction -> Nancy'
  },
  judith_butler_performativity: {
    tradition: 'Gender theory, post-structuralism, and feminist philosophy',
    orientation: 'Continental and interdisciplinary',
    chronology: 'Late 20th and 21st century',
    lineage: 'Hegel, Foucault, psychoanalysis -> Butler'
  },
  catriona_mackenzie_relational_autonomy: {
    tradition: 'Feminist ethics and relational autonomy',
    orientation: 'Mostly analytic with interdisciplinary feminist lineages',
    chronology: '21st century',
    lineage: 'Feminist ethics and autonomy debates -> relational autonomy'
  },
  christine_korsgaard_self_constitution: {
    tradition: 'Kantian ethics and analytic moral philosophy',
    orientation: 'Analytic',
    chronology: '20th and 21st century',
    lineage: 'Kant -> analytic moral philosophy -> constitutive agency'
  },
  marya_schechtman_narrative_self: {
    tradition: 'Analytic personal identity and narrative theory',
    orientation: 'Analytic',
    chronology: '20th and 21st century',
    lineage: 'Analytic identity debates -> narrative self'
  },
  linda_alcoff_visible_identities: {
    tradition: 'Feminist philosophy, race theory, and phenomenology',
    orientation: 'Continental and interdisciplinary',
    chronology: 'Late 20th and 21st century',
    lineage: 'Phenomenology, feminism, and race theory -> Alcoff'
  },
  anthony_appiah_identity_ethics: {
    tradition: 'Ethics, social philosophy, and cosmopolitanism',
    orientation: 'Analytic and bridge traditions',
    chronology: 'Late 20th and 21st century',
    lineage: 'Analytic ethics and social identity debates -> Appiah'
  },
  adriana_cavarero_relational_uniqueness: {
    tradition: 'Continental feminist philosophy',
    orientation: 'Continental',
    chronology: 'Late 20th and 21st century',
    lineage: 'Arendtian and feminist lineages -> Cavarero'
  },
  dan_zahavi_minimal_self: {
    tradition: 'Phenomenology and philosophy of mind',
    orientation: 'Continental with analytic dialogue',
    chronology: '21st century',
    lineage: 'Husserl -> Zahavi -> self-awareness debates'
  },
  shaun_gallagher_embodied_self: {
    tradition: 'Phenomenology, cognitive science, and philosophy of mind',
    orientation: 'Bridge across analytic and continental reception',
    chronology: '21st century',
    lineage: 'Husserl and Merleau-Ponty -> enactivism and embodied cognition'
  },
  gallagher_pattern_theory_self: {
    tradition: 'Phenomenology, enactivism, and interdisciplinary self theory',
    orientation: 'Bridge across analytic and continental reception',
    chronology: '21st century',
    lineage: 'Phenomenology, cognitive science, narrative theory -> Gallagher'
  },
  rosi_braidotti_nomadic_subjectivity: {
    tradition: 'Continental feminist and posthuman philosophy',
    orientation: 'Continental',
    chronology: 'Late 20th and 21st century',
    lineage: 'Deleuze, feminism, and posthuman thought -> Braidotti'
  },
  topological_analysis: {
    tradition: 'Topology-inflected continental and spatial theory',
    orientation: 'Continental and interdisciplinary',
    chronology: 'Contemporary',
    lineage: 'Phenomenology, Deleuze, spatial and relational theory'
  },
  kristevan_abjection_semiotic: {
    tradition: 'Psychoanalysis, semiotics, and post-structuralism',
    orientation: 'Continental',
    chronology: 'Late 20th and 21st century',
    lineage: 'Freud, Lacan, semiotics, and feminism -> Kristeva'
  },
  psychiatry_perspective: {
    tradition: 'Psychiatry and clinical diagnosis',
    orientation: 'Medical-clinical tradition',
    chronology: '19th century onward',
    lineage: 'Medical observation, psychiatric nosology, phenomenological psychiatry, community psychiatry, and contemporary diagnostic practice'
  },
  psychology_analysis: {
    tradition: 'Psychology',
    orientation: 'Bridge across scientific, humanistic, and clinical traditions',
    chronology: '19th century onward',
    lineage: 'Experimental psychology, pragmatism, psychoanalysis, behaviourism, cognitive science, and social psychology'
  },
  freudian_psychoanalysis: {
    tradition: 'Psychoanalysis',
    orientation: 'Pre-divide to mixed modern reception',
    chronology: 'Late 19th and early 20th century',
    lineage: 'Freud -> psychoanalytic traditions'
  },
  jungian_perspective: {
    tradition: 'Analytical psychology',
    orientation: 'Outside the analytic/continental divide in a strict sense',
    chronology: '20th century',
    lineage: 'Freud -> Jungian depth psychology'
  },
  lacanian_perspective: {
    tradition: 'Psychoanalysis and structuralism',
    orientation: 'Continental',
    chronology: '1930s to late 20th century',
    lineage: 'Freud -> Lacan -> post-structural and Žižekian lineages'
  },
  anti_psychiatry_analysis: {
    tradition: 'Anti-psychiatry and mad critique',
    orientation: 'Interdisciplinary critical and clinical counter-tradition',
    chronology: 'Mid-20th century onward',
    lineage: 'Existential psychiatry, institutional critique, survivor knowledge, and mad studies -> anti-psychiatry'
  },
  general_practice_diagnosis: {
    tradition: 'General practice and primary care medicine',
    orientation: 'Medical-clinical tradition',
    chronology: '20th and 21st century',
    lineage: 'Primary care, family medicine, differential diagnosis, and continuity-of-care practice'
  },
  critical_theory_perspective: {
    tradition: 'Critical theory',
    orientation: 'Continental',
    chronology: '20th century',
    lineage: 'Marx -> Frankfurt School -> critique of modernity'
  },
  adorno_negative_dialectics: {
    tradition: 'Frankfurt School critical theory',
    orientation: 'Continental',
    chronology: '20th century',
    lineage: 'Hegel, Marx, Freud -> Adorno -> negative dialectics, immanent critique, and culture industry analysis'
  },
  althusser_ideology_analysis: {
    tradition: 'Structural Marxism and ideology critique',
    orientation: 'Continental',
    chronology: '20th century',
    lineage: 'Marx, Spinoza, structuralism, psychoanalysis -> Althusser -> ideology critique and reproduction theory'
  },
  simondonian_analysis: {
    tradition: 'Continental philosophy of technics and individuation',
    orientation: 'Continental',
    chronology: '20th century',
    lineage: 'Postwar French philosophy -> Simondon -> Deleuze and technics studies'
  },
  foucaultian_analysis: {
    tradition: 'Genealogy and post-structuralism',
    orientation: 'Continental',
    chronology: '20th century',
    lineage: 'Nietzsche -> Foucault -> genealogy, discourse, governmentality'
  },
  foucauldian_discourse_analysis: {
    tradition: 'Foucauldian discourse analysis',
    orientation: 'Continental and interdisciplinary',
    chronology: 'Late 20th century onward',
    lineage: 'Nietzsche -> Foucault -> archaeology, genealogy, discourse studies, and critical policy analysis'
  },
  derridian_analysis: {
    tradition: 'Deconstruction',
    orientation: 'Continental',
    chronology: '20th century',
    lineage: 'Phenomenology and structuralism -> Derrida -> deconstruction'
  },
  schizoanalytic_insights: {
    tradition: 'Deleuzian and Guattarian schizoanalysis',
    orientation: 'Continental',
    chronology: 'Late 20th century',
    lineage: 'Nietzsche, Marx, Freud -> Deleuze and Guattari'
  },
  zizekian_analysis: {
    tradition: 'Lacanian Hegelian ideology critique',
    orientation: 'Continental',
    chronology: 'Late 20th and 21st century',
    lineage: 'Hegel, Marx, Lacan -> Žižek'
  },
  posthumanism_perspective: {
    tradition: 'Posthumanism',
    orientation: 'Continental and interdisciplinary',
    chronology: 'Late 20th and 21st century',
    lineage: 'Nietzsche, feminism, STS, and ecological thought'
  },
  quantum_theory_analysis: {
    tradition: 'Physics and philosophy of science',
    orientation: 'Outside the analytic/continental divide in a strict sense',
    chronology: '20th century onward',
    lineage: 'Modern physics -> philosophy of science and material-discursive interpretation'
  },
  gregory_bateson_ecology_mind: {
    tradition: 'Cybernetics, systems theory, and ecology of mind',
    orientation: 'Bridge across philosophy, anthropology, and systems thought',
    chronology: '20th century',
    lineage: 'Cybernetics and anthropology -> Bateson -> systems ecology'
  },
  latourian_analysis: {
    tradition: 'Science and technology studies',
    orientation: 'Continental and interdisciplinary',
    chronology: 'Late 20th and 21st century',
    lineage: 'STS -> actor-network theory -> Latour'
  },
  bourdieu_analysis: {
    tradition: 'Sociology and theory of practice',
    orientation: 'Interdisciplinary social theory with continental and anthropological lineages',
    chronology: 'Late 20th century',
    lineage: 'Marx, Weber, Durkheim, structuralism, and anthropology -> Bourdieu -> practice theory, class, and cultural reproduction'
  },
  baudrillard_analysis: {
    tradition: 'Media theory, social theory, and post-structural critique',
    orientation: 'Continental and interdisciplinary',
    chronology: 'Late 20th century',
    lineage: 'Marx, semiotics, structuralism, and media critique -> Baudrillard -> simulation, sign value, and hyperreality debates'
  },
  karen_barad_agential_realism: {
    tradition: 'Feminist science studies and new materialism',
    orientation: 'Continental and interdisciplinary',
    chronology: '21st century',
    lineage: 'Bohr, feminist theory, STS -> Barad'
  },
  rousseau_political_thought: {
    tradition: 'Modern political philosophy and education',
    orientation: 'Pre-divide',
    chronology: '18th century',
    lineage: 'Republican and social contract traditions -> Rousseau -> democracy and education'
  },
  aesthetics_untranslatables: {
    tradition: 'Aesthetics and philosophical lexicon',
    orientation: 'Pre-divide to contemporary contested field',
    chronology: 'Ancient Greek roots, 18th century disciplinary crystallization, and contemporary translation debates',
    lineage: 'Aisthesis -> Baumgarten and Kant -> aesthetics, art theory, Ranciere, Sontag, and debates on the sensible and the untranslatable'
  },
  kierkegaard_existential_faith: {
    tradition: 'Existential Christianity and philosophy',
    orientation: 'Pre-divide to continental lineage',
    chronology: '19th century',
    lineage: 'Christian existential thought -> Kierkegaard -> existentialism'
  },
  schopenhauer_will_representation: {
    tradition: 'Post-Kantian philosophy',
    orientation: 'Pre-divide',
    chronology: '19th century',
    lineage: 'Kant -> Schopenhauer -> Nietzsche and pessimism debates'
  },
  collingwood_historical_imagination: {
    tradition: 'Philosophy of history and idealism',
    orientation: 'Bridge across analytic and continental reception',
    chronology: '20th century',
    lineage: 'British idealism and historical method -> Collingwood'
  },
  logics_analysis: {
    tradition: 'Logic',
    orientation: 'Pre-divide to analytic reception',
    chronology: 'Ancient to contemporary',
    lineage: 'Aristotle -> symbolic logic -> analytic method'
  },
  set_theory_analysis: {
    tradition: 'Mathematical logic and foundations of mathematics',
    orientation: 'Pre-divide to analytic and formal traditions',
    chronology: 'Late 19th and 20th century onward',
    lineage: 'Cantor -> Frege, Russell, Zermelo-Fraenkel, mathematical logic, and formal ontology'
  },
  epistemology_analysis: {
    tradition: 'Epistemology',
    orientation: 'Mixed across pre-divide, analytic, and continental traditions',
    chronology: 'Ancient to contemporary',
    lineage: 'Plato and Aristotle -> empiricism and rationalism -> contemporary epistemology'
  },
  feminist_philosophy: {
    tradition: 'Feminist philosophy',
    orientation: 'Mixed across analytic and continental feminist traditions',
    chronology: '20th and 21st century',
    lineage: 'de Beauvoir, Irigaray, hooks, Butler, Mackenzie, Grosz, Haraway, and feminist epistemology'
  },
  continental_feminist_philosophy: {
    tradition: 'Continental feminist philosophy',
    orientation: 'Continental',
    chronology: '20th and 21st century',
    lineage: 'Phenomenology, psychoanalysis, deconstruction, and sexual-difference feminism -> de Beauvoir, Irigaray, Kristeva, Cixous, Grosz, Butler'
  },
  feminist_ethics: {
    tradition: 'Feminist ethics',
    orientation: 'Mixed analytic, continental, and interdisciplinary feminist traditions',
    chronology: 'Late 20th and 21st century',
    lineage: 'Care ethics, feminist philosophy, Black feminism, and relational autonomy debates -> feminist ethics'
  },
  philosophy_of_language_analysis: {
    tradition: 'Philosophy of language',
    orientation: 'Mostly analytic with broader linguistic and hermeneutic dialogue',
    chronology: '20th century onward',
    lineage: 'Frege, Wittgenstein, ordinary language philosophy, speech-act theory'
  },
  wittgenstein_language_games: {
    tradition: 'Ordinary language philosophy and analytic philosophy',
    orientation: 'Analytic',
    chronology: '20th century',
    lineage: 'Analytic philosophy -> Wittgenstein -> ordinary language and rule-following debates'
  },
  jl_austin_speech_acts: {
    tradition: 'Ordinary language philosophy and speech act theory',
    orientation: 'Analytic',
    chronology: '20th century',
    lineage: 'Ordinary language philosophy -> Austin -> speech act theory, pragmatics, and social philosophy of language'
  },
  analytic_moral_philosophy: {
    tradition: 'Analytic moral philosophy',
    orientation: 'Analytic',
    chronology: '20th and 21st century',
    lineage: 'Moore, Ross, Hare, Foot, Williams, Korsgaard, Scanlon, and contemporary normativity debates'
  },
  naturalism_analysis: {
    tradition: 'Naturalism',
    orientation: 'Mostly analytic with broader philosophical uptake',
    chronology: '19th century onward',
    lineage: 'Scientific naturalism and immanent explanation traditions'
  },
  philosophy_of_science_analysis: {
    tradition: 'Philosophy of science',
    orientation: 'Mostly analytic with interdisciplinary dialogue',
    chronology: '20th century onward',
    lineage: 'Philosophy of science, scientific realism debates, and methodology'
  },
  philosophy_of_physics_analysis: {
    tradition: 'Philosophy of physics',
    orientation: 'Mostly analytic with scientific dialogue',
    chronology: '20th century onward',
    lineage: 'Modern physics -> philosophy of time, causation, and laws'
  },
  feyerabend_epistemological_anarchism: {
    tradition: 'Philosophy of science',
    orientation: 'Bridge across analytic and continental reception',
    chronology: '20th century',
    lineage: 'Philosophy of science -> Feyerabend -> methodological pluralism'
  },
  french_philosophy_of_science_relation: {
    tradition: 'French philosophy of science and relation',
    orientation: 'Continental and interdisciplinary',
    chronology: '20th century onward',
    lineage: 'Bachelard, Canguilhem, Simondon, Serres, and Stengers -> historical epistemology, relation, and milieus of knowledge'
  },
  michel_serres_relations: {
    tradition: 'Continental philosophy of relation and science',
    orientation: 'Continental',
    chronology: 'Late 20th and 21st century',
    lineage: 'French philosophy of science and relation -> Serres'
  },
  continental_political_aesthetics: {
    tradition: 'Continental political aesthetics',
    orientation: 'Continental',
    chronology: 'Late 20th and 21st century',
    lineage: 'Aesthetics, phenomenology, Marxism, and post-Althusserian thought -> politics of appearance, sensation, and dissensus'
  },
  jacques_ranciere_politics_aesthetics: {
    tradition: 'Continental political aesthetics',
    orientation: 'Continental',
    chronology: 'Late 20th and 21st century',
    lineage: 'Post-Althusserian thought -> Rancière -> dissensus and aesthetics'
  },
  frankfurt_school_analysis: {
    tradition: 'Frankfurt School critical theory',
    orientation: 'Continental and interdisciplinary critical theory',
    chronology: '20th century',
    lineage: 'Marx, Lukacs, Freud, Weber -> Horkheimer, Adorno, Benjamin, Marcuse, Fromm, Habermas -> critique of domination and modernity'
  },
  horkheimer_critical_theory: {
    tradition: 'Frankfurt School critical theory',
    orientation: 'Continental',
    chronology: '20th century',
    lineage: 'Marx -> Horkheimer -> critical theory and critique of instrumental reason'
  },
  post_structuralism_analysis: {
    tradition: 'Post-structuralism',
    orientation: 'Continental',
    chronology: 'Late 20th century',
    lineage: 'Structuralism and phenomenology -> Foucault, Derrida, Deleuze, Kristeva, Butler, Spivak'
  },
  spivak_subaltern_analysis: {
    tradition: 'Postcolonial theory and deconstruction',
    orientation: 'Continental and interdisciplinary',
    chronology: 'Late 20th and 21st century',
    lineage: 'Marxism, deconstruction, feminism -> Spivak'
  },
  standpoint_theory: {
    tradition: 'Feminist epistemology',
    orientation: 'Mixed analytic, continental, and interdisciplinary feminist traditions',
    chronology: 'Late 20th and 21st century',
    lineage: 'Feminist epistemology -> standpoint theory -> situated knowledge debates'
  },
  womens_studies: {
    tradition: 'Women’s studies',
    orientation: 'Interdisciplinary feminist tradition',
    chronology: 'Late 20th century onward',
    lineage: 'Second-wave feminism, women’s history, and interdisciplinary gender critique -> women’s studies'
  },
  feminist_epistemology: {
    tradition: 'Feminist epistemology',
    orientation: 'Mixed analytic, continental, and interdisciplinary feminist traditions',
    chronology: 'Late 20th and 21st century',
    lineage: 'Standpoint theory, science studies, and feminist philosophy -> feminist epistemology'
  },
  feminist_methodologies: {
    tradition: 'Feminist methodologies',
    orientation: 'Interdisciplinary feminist tradition',
    chronology: 'Late 20th and 21st century',
    lineage: 'Feminist research ethics, standpoint theory, participatory inquiry, and reflexive method -> feminist methodologies'
  },
  radical_feminism: {
    tradition: 'Radical feminism',
    orientation: 'Interdisciplinary feminist tradition',
    chronology: 'Late 20th century onward',
    lineage: 'Second-wave feminism -> radical feminist critique of patriarchy and sex-class -> later disputes with liberal, queer, and transfeminist approaches'
  },
  bell_hooks_love_pedagogy: {
    tradition: 'Black feminist thought and critical pedagogy',
    orientation: 'Interdisciplinary critical tradition',
    chronology: 'Late 20th and 21st century',
    lineage: 'Black feminism and Freirean pedagogy -> bell hooks'
  },
  elizabeth_grosz_corporeal_feminism: {
    tradition: 'Continental feminist philosophy',
    orientation: 'Continental',
    chronology: 'Late 20th and 21st century',
    lineage: 'Deleuze, Bergson, feminism -> Grosz'
  },
  donna_haraway_situated_knowledges: {
    tradition: 'Feminist science studies and technoscience',
    orientation: 'Interdisciplinary critical tradition',
    chronology: 'Late 20th and 21st century',
    lineage: 'Feminist epistemology, STS, posthuman thought -> Haraway'
  },
  science_technology_studies: {
    tradition: 'Science and Technology Studies',
    orientation: 'Interdisciplinary',
    chronology: 'Late 20th and 21st century',
    lineage: 'History and sociology of science and technology -> STS -> Latour, Haraway, Barad'
  },
  isabelle_stengers_cosmopolitics: {
    tradition: 'Continental philosophy of science and cosmopolitics',
    orientation: 'Continental and interdisciplinary',
    chronology: 'Late 20th and 21st century',
    lineage: 'Philosophy of science, Whitehead, STS -> Stengers'
  },
  socio_technical_transitions_mlp: {
    tradition: 'Socio-technical transitions research',
    orientation: 'Interdisciplinary systems and innovation studies',
    chronology: 'Late 20th and 21st century',
    lineage: 'Innovation studies, sociology of technology, sustainability transitions -> Multi-Level Perspective'
  },
  interdisciplinary_studies: {
    tradition: 'Interdisciplinary studies',
    orientation: 'Interdisciplinary',
    chronology: '20th and 21st century',
    lineage: 'Boundary-crossing research, area studies, cultural studies, and integrative method -> interdisciplinary studies'
  },
  metascience_analysis: {
    tradition: 'Metascience and research evaluation',
    orientation: 'Interdisciplinary methodological tradition',
    chronology: '21st century',
    lineage: 'Philosophy of science, statistics, research methodology -> metascience'
  },
  andre_baier_tins_d_analysis: {
    tradition: 'Critical sustainability education and democracy education',
    orientation: 'Applied interdisciplinary pedagogy',
    chronology: '21st century',
    lineage: 'Engineering responsibility, sustainability education, democratic pedagogy -> André Baier and TINS_D'
  },
  celtic_religion_interpretation: {
    tradition: 'Celtic religion and mythic traditions',
    orientation: 'Outside the later analytic/continental divide',
    chronology: 'Ancient and reconstructed historical traditions',
    lineage: 'Celtic ritual worlds, oral myth, sovereignty traditions, and later reconstructionist practice'
  },
  herbalism_analysis: {
    tradition: 'Herbalism and traditional healing practice',
    orientation: 'Practical and ritual knowledge tradition',
    chronology: 'Ancient and ongoing',
    lineage: 'Plant lore, domestic medicine, apothecary traditions, and land-based healing practice'
  },
  witchcraft_analysis: {
    tradition: 'Witchcraft and magical practice',
    orientation: 'Outside the later analytic/continental divide',
    chronology: 'Ancient to contemporary',
    lineage: 'Folk magic, ritual craft, occult knowledge, persecuted practice, and contemporary witchcraft traditions'
  },
  anthropology_analysis: {
    tradition: 'Anthropology',
    orientation: 'Interdisciplinary social science',
    chronology: '19th century onward',
    lineage: 'Ethnography, kinship studies, symbolic anthropology, political anthropology, and material culture analysis'
  },
  archaeology_analysis: {
    tradition: 'Archaeology',
    orientation: 'Historical and material research tradition',
    chronology: '19th century onward',
    lineage: 'Antiquarian study, stratigraphy, material culture analysis, and archaeological interpretation'
  },
  public_policy_analytics: {
    tradition: 'Public policy analysis',
    orientation: 'Applied policy and social research tradition',
    chronology: '20th and 21st century',
    lineage: 'Policy studies, public administration, evaluation research, and institutional analysis'
  },
  structuralism_analysis: {
    tradition: 'Structuralism',
    orientation: 'Continental and interdisciplinary',
    chronology: '20th century',
    lineage: 'Saussurean linguistics, anthropology, literary theory, and psychoanalysis -> structuralism'
  },
  textual_analysis: {
    tradition: 'Textual criticism and close reading',
    orientation: 'Humanities interpretive tradition',
    chronology: 'Ancient rhetoric to contemporary criticism',
    lineage: 'Rhetoric, philology, literary criticism, close reading, and textual scholarship'
  },
  narrative_psychology_perspective: {
    tradition: 'Narrative psychology and hermeneutic social science',
    orientation: 'Interdisciplinary',
    chronology: 'Late 20th and 21st century',
    lineage: 'Bruner, Ricoeur, McAdams, and life-story research -> narrative psychology'
  },
  music_songwriting_analysis: {
    tradition: 'Song studies, poetics, and composition',
    orientation: 'Interdisciplinary artistic tradition',
    chronology: 'Ancient to contemporary',
    lineage: 'Poetics, oral song, lyric writing, music theory, and contemporary songwriting craft'
  },
  idiotextual_analysis: {
    tradition: 'Textual singularity and media philosophy',
    orientation: 'Continental and interdisciplinary',
    chronology: 'Late 20th and 21st century',
    lineage: 'Literary textuality, singular inscription, and Bernard Stiegler’s idiotext -> idiosyncratic textual worlds'
  },
  intertextuality_analysis: {
    tradition: 'Intertextuality and literary theory',
    orientation: 'Continental and interdisciplinary',
    chronology: 'Late 20th century onward',
    lineage: 'Bakhtin, Kristeva, Barthes, and literary theory of textual relation -> intertextuality'
  },
  frame_analysis: {
    tradition: 'Frame analysis and interpretive sociology',
    orientation: 'Interdisciplinary social theory',
    chronology: '20th century onward',
    lineage: 'Pragmatism, Bateson, symbolic interactionism, and social movement framing -> frame analysis'
  },
  goffman_frame_analysis: {
    tradition: 'Interactionist sociology and frame analysis',
    orientation: 'Interdisciplinary social theory',
    chronology: '20th century',
    lineage: 'William James, pragmatism, Bateson, symbolic interactionism -> Goffman -> frame analysis'
  },
  media_studies: {
    tradition: 'Media and cultural studies',
    orientation: 'Interdisciplinary humanities and social theory',
    chronology: '20th century onward',
    lineage: 'Rhetoric, poetics, film theory, semiotics, political economy, and cultural studies -> media studies'
  },
  poetics_analysis: {
    tradition: 'Poetics and literary theory',
    orientation: 'Humanities interpretive tradition',
    chronology: 'Ancient to contemporary',
    lineage: 'Plato and Aristotle -> rhetoric, literary theory, structuralism, and contemporary poetics'
  },
  irigarayian_perspective: {
    tradition: 'Continental feminist philosophy and Lacanian psychoanalysis',
    orientation: 'Continental',
    chronology: '1970s onward',
    lineage: 'Freud -> Lacan -> Irigaray -> sexual-difference feminism and critique of phallocentrism'
  },
  freirean_pedagogy: {
    tradition: 'Critical pedagogy',
    orientation: 'Interdisciplinary emancipatory tradition',
    chronology: '20th century onward',
    lineage: 'Liberation pedagogy, anti-oppressive education, and dialogical method -> Paulo Freire'
  },
  anti_colonial_studies: {
    tradition: 'Anti-colonial thought',
    orientation: 'Interdisciplinary critical tradition',
    chronology: '20th century onward',
    lineage: 'Liberation struggle, anti-imperial theory, and decolonization movements -> anti-colonial thought'
  },
  postcolonial_studies: {
    tradition: 'Postcolonial studies',
    orientation: 'Interdisciplinary critical tradition',
    chronology: 'Late 20th and 21st century',
    lineage: 'Anticolonial thought, literary theory, feminism, and discourse analysis -> postcolonial studies'
  },
  pluriversal_politics: {
    tradition: 'Decolonial and pluriversal politics',
    orientation: 'Interdisciplinary critical tradition',
    chronology: '21st century',
    lineage: 'Indigenous, decolonial, and relational political thought -> pluriversal politics'
  },
  edouard_glissant_relation_poetics: {
    tradition: 'Poetics of relation and postcolonial thought',
    orientation: 'Continental and interdisciplinary',
    chronology: 'Late 20th and 21st century',
    lineage: 'Caribbean thought, decolonial poetics, and relation philosophy -> Glissant'
  },
  moten_harney_undercommons: {
    tradition: 'Black study and fugitive social thought',
    orientation: 'Interdisciplinary critical tradition',
    chronology: '21st century',
    lineage: 'Black radical tradition, critical university studies, and insurgent collectivity -> Moten and Harney'
  },
  traditional_ecological_knowledges: {
    tradition: 'Traditional ecological knowledges and Indigenous environmental knowledge',
    orientation: 'Land-based and custodial knowledge traditions',
    chronology: 'Ancient and ongoing',
    lineage: 'Indigenous custodial knowledge, seasonal observation, relational land practice, and intergenerational ecological teaching'
  },
  james_lovelock_gaia: {
    tradition: 'Earth systems theory and ecological thought',
    orientation: 'Interdisciplinary scientific tradition',
    chronology: 'Late 20th and 21st century',
    lineage: 'Earth system science, atmospheric chemistry, and planetary feedback thought -> Lovelock and Gaia theory'
  },
  food_sovereignty_analysis: {
    tradition: 'Food sovereignty and agrarian politics',
    orientation: 'Interdisciplinary ecological and political tradition',
    chronology: 'Late 20th and 21st century',
    lineage: 'Peasant movements, agrarian justice, Indigenous food systems, and agroecology -> food sovereignty'
  },
  electronics_analysis: {
    tradition: 'Electronics and systems engineering',
    orientation: 'Technical and applied tradition',
    chronology: '20th and 21st century',
    lineage: 'Electrical engineering, signal theory, control systems, and practical electronics'
  },
  architectural_theories: {
    tradition: 'Architectural theory',
    orientation: 'Interdisciplinary design tradition',
    chronology: 'Ancient to contemporary',
    lineage: 'Vitruvius, modernism, phenomenology of space, urban theory, and contemporary architectural criticism'
  },
  conflict_management: {
    tradition: 'Conflict management and mediation studies',
    orientation: 'Applied interdisciplinary tradition',
    chronology: '20th and 21st century',
    lineage: 'Negotiation theory, mediation practice, peace studies, and organizational conflict research'
  },
  group_work_theories: {
    tradition: 'Group dynamics and collaborative practice',
    orientation: 'Applied interdisciplinary tradition',
    chronology: '20th and 21st century',
    lineage: 'Social psychology, organizational behaviour, facilitation studies, and group development theory'
  },
  study_frameworks: {
    tradition: 'Learning science and study skills',
    orientation: 'Applied educational tradition',
    chronology: '20th and 21st century',
    lineage: 'Educational psychology, cognitive science, pedagogy, and self-regulated learning frameworks'
  },
  emotional_intelligence_analysis: {
    tradition: 'Emotional intelligence and socio-emotional learning',
    orientation: 'Applied psychological tradition',
    chronology: 'Late 20th and 21st century',
    lineage: 'Affect studies, social psychology, SEL, and organizational psychology -> emotional intelligence'
  }
};

function getPerspectiveMetadata(key: string, perspective: PerspectiveDefinition): PerspectiveMetadata {
  return {
    ...(GROUP_DEFAULT_METADATA[perspective.group] || {}),
    ...(PERSPECTIVE_METADATA[key] || {}),
    // Only sources with a defensible publication or formulation anchor get
    // an exact display label. Broad traditions such as Druidic practice keep
    // their careful historical ranges even though they still sort by an
    // approximate anchor in PERSPECTIVE_CHRONOLOGY_YEAR.
    ...(PERSPECTIVE_PRECISE_CHRONOLOGY[key] ? { chronology: PERSPECTIVE_PRECISE_CHRONOLOGY[key] } : {})
  };
}

function buildPerspectiveHistoryLabel(key: string, perspective: PerspectiveDefinition): string {
  const metadata = getPerspectiveMetadata(key, perspective);
  const parts = [
    metadata.tradition ? `Tradition: ${metadata.tradition}` : '',
    metadata.orientation ? `Placement: ${metadata.orientation}` : '',
    metadata.chronology ? `Chronology: ${metadata.chronology}` : '',
    metadata.lineage ? `Lineage: ${metadata.lineage}` : ''
  ].filter(Boolean);

  return parts.join(' | ');
}

function buildPerspectiveSituationLabel(key: string, perspective: PerspectiveDefinition): string {
  const metadata = getPerspectiveMetadata(key, perspective);
  const family = PERSPECTIVE_GROUPS[perspective.group]?.title || perspective.group;
  return [
    metadata.chronology ? `Period: ${metadata.chronology}` : '',
    family ? `Family: ${family}` : '',
    metadata.tradition ? `Tradition: ${metadata.tradition}` : ''
  ].filter(Boolean).join(' · ');
}

function buildPerspectivePromptDescriptor(key: string, perspective: PerspectiveDefinition): string {
  const groupTitle = PERSPECTIVE_GROUPS[perspective.group]?.title || perspective.group;
  const historyLabel = buildPerspectiveHistoryLabel(key, perspective);
  const guidance = buildLensAnalysisGuidance(key, perspective);
  const protocol = [
    `Method: ${guidance.method}`,
    `Evidence to notice: ${guidance.evidenceToNotice.join('; ')}`,
    `Required moves: ${guidance.requiredMoves.join('; ')}`,
    `Guardrails: ${guidance.guardrails.join('; ')}`,
    guidance.sourceNote ? `Basis note: ${guidance.sourceNote}` : ''
  ].filter(Boolean).join(' | ');

  return `${key}: ${perspective.title} [${groupTitle}] - ${perspective.description}${historyLabel ? ` | ${historyLabel}` : ''}\n  Analysis protocol (${guidance.basis}): ${protocol}`;
}

const PRE_HIERARCHY_PERSPECTIVE_KEYS = [
  'lacanian_perspective',
  'schizoanalytic_insights',
  'irigarayian_perspective',
  'jungian_perspective',
  'attachment_theory_perspective',
  'positive_psychology_perspective',
  'narrative_psychology_perspective',
  'phenomenology_perspective',
  'existential_perspective',
  'feminist_perspective',
  'queer_theory_perspective',
  'lgbtq_studies_perspective',
  'critical_theory_perspective',
  'posthumanism_perspective',
  'buddhist_psychology_perspective',
  'nietzschean_perspective',
  'gestalt_perspective',
  'transpersonal_perspective',
  'cbt_perspective',
  'hermeneutics_perspective',
  'stoicism_perspective',
  'psychiatry_perspective',
  MYERS_BRIGGS_PERSPECTIVE_KEY
];

const ASSESSMENT_QUESTIONS = [
  { trait: 'openness', question: 'I enjoy exploring new ideas and concepts, even if they seem unconventional.', reverse: false },
  { trait: 'openness', question: 'I prefer sticking to familiar routines rather than trying new approaches.', reverse: true },
  { trait: 'openness', question: 'I find abstract art and complex literature fascinating.', reverse: false },
  { trait: 'conscientiousness', question: 'I always complete tasks on time and rarely procrastinate.', reverse: false },
  { trait: 'conscientiousness', question: 'I tend to leave things until the last minute.', reverse: true },
  { trait: 'conscientiousness', question: 'I keep my living and working spaces well-organized.', reverse: false },
  { trait: 'extraversion', question: 'I feel energized after spending time with large groups of people.', reverse: false },
  { trait: 'extraversion', question: 'I prefer quiet evenings at home over social gatherings.', reverse: true },
  { trait: 'extraversion', question: 'I often take the lead in group situations.', reverse: false },
  { trait: 'agreeableness', question: 'I go out of my way to help others, even strangers.', reverse: false },
  { trait: 'agreeableness', question: "I tend to be skeptical of others' motives.", reverse: true },
  { trait: 'agreeableness', question: 'I avoid conflicts and try to maintain harmony.', reverse: false },
  { trait: 'neuroticism', question: 'I often worry about things that might go wrong.', reverse: false },
  { trait: 'neuroticism', question: 'I remain calm under pressure and in stressful situations.', reverse: true },
  { trait: 'neuroticism', question: 'My emotions tend to fluctuate significantly throughout the day.', reverse: false }
];

const MYERS_BRIGGS_QUESTIONS = [
  { dimension: 'ei', prompt: 'After a demanding week, what restores you more?', leftLabel: 'Quiet time alone', rightLabel: 'Time with other people' },
  { dimension: 'ei', prompt: 'In a new group, what feels more natural?', leftLabel: 'Observe first', rightLabel: 'Jump in and interact' },
  { dimension: 'sn', prompt: 'When learning something new, what do you trust more first?', leftLabel: 'Concrete facts', rightLabel: 'Patterns and possibilities' },
  { dimension: 'sn', prompt: 'What kind of conversation holds you longer?', leftLabel: 'Practical detail', rightLabel: 'Future ideas' },
  { dimension: 'tf', prompt: 'When making a hard decision, what usually leads?', leftLabel: 'Logic and consistency', rightLabel: 'Values and people impact' },
  { dimension: 'tf', prompt: 'What criticism are you more likely to accept?', leftLabel: 'It is not efficient', rightLabel: 'It felt hurtful' },
  { dimension: 'jp', prompt: 'What makes you calmer?', leftLabel: 'A settled plan', rightLabel: 'Room to adapt' },
  { dimension: 'jp', prompt: 'How do you tend to handle deadlines?', leftLabel: 'Finish early or on schedule', rightLabel: 'Work flexibly close to the deadline' }
] as const;

const MASLOW_QUESTIONS = [
  { need: 'physiological', question: 'My basic sleep, food, hydration, and rest needs feel reasonably met lately.', reverse: false },
  { need: 'physiological', question: 'Physical exhaustion or neglect of my body has been getting in the way.', reverse: true },
  { need: 'safety', question: 'I feel materially and emotionally safe enough to think beyond immediate survival.', reverse: false },
  { need: 'safety', question: 'Instability, uncertainty, or threat often dominates my attention.', reverse: true },
  { need: 'belonging', question: 'I feel meaningfully connected to other people, groups, or communities.', reverse: false },
  { need: 'belonging', question: 'Loneliness or disconnection has been shaping my daily life.', reverse: true },
  { need: 'esteem', question: 'I have a workable sense of self-respect and belief in my capacities.', reverse: false },
  { need: 'esteem', question: 'Self-doubt or lack of recognition often blocks me from acting.', reverse: true },
  { need: 'self_actualization', question: 'I have some space to pursue purpose, creativity, growth, or deeper meaning.', reverse: false },
  { need: 'self_actualization', question: 'My life feels too constrained for me to develop in the directions that matter to me.', reverse: true }
] as const;

const SCALE_LABELS = ['Strongly Disagree', 'Disagree', 'Slightly Disagree', 'Neutral', 'Slightly Agree', 'Agree', 'Strongly Agree'];

const GOAL_CATEGORIES: Record<string, string> = {
  emotional_regulation: 'Emotional regulation', self_awareness: 'Self awareness',
  relationships: 'Relationships', personal_growth: 'Personal growth', behavioral_change: 'Behavioral change'
};

const ENTRY_TYPES: Record<string, string> = {
  morning_reflection: 'Morning reflection', evening_analysis: 'Evening analysis',
  breakthrough_moment: 'Breakthrough moment', free_form: 'Free form'
};

const SAFETY_DISCLAIMER = 'The Deleometer is a reflective conversation and journaling tool, not a medical device, diagnosis, treatment, or substitute for medication, therapy, crisis support, or professional care. AI can make mistakes and can sound more certain than it is. Treat responses as invitations to think with, question, revise, and discuss, not as truth to absorb undiluted.';
const PRIVACY_SECURITY_NOTICE = 'AI analysis sends journal, chat, goal, and context text to the AI provider selected in settings. OpenAI mode sends context to OpenAI. Local Ollama mode sends context only to the configured local endpoint and never falls back to OpenAI automatically. Saved analyses, chats, goals, author memory, and plugin settings are stored as local Obsidian data or Markdown, not encrypted by The Deleometer. Other installed Obsidian plugins, vault sync tools, backups, or anyone with device access may be able to read them.';

const ZPD_LEVELS: Record<string, { label: string; prompt: string }> = {
  primary_year_5: {
    label: 'Grade 5 primary student',
    prompt: 'Write for a curious Grade 5 primary student. Use plain everyday language, explain every key term, and gently stretch the reader one step beyond what a beginner would know.'
  },
  secondary_year_5: {
    label: 'Year 5 secondary student',
    prompt: 'Write for a Year 5 secondary student. Use clear school-level explanations, define specialist terms, and connect abstractions to concrete examples from the journal entry.'
  },
  tertiary_year_2: {
    label: 'Second-year tertiary student',
    prompt: 'Write for a second-year tertiary student. Teach the frame carefully, define key terms in context, and show how the interpretation was built from details in the journal entry.'
  },
  postgraduate: {
    label: 'Postgraduate',
    prompt: 'Write for a postgraduate reader. Use disciplinary vocabulary, but still gloss key terms and make the interpretive method explicit.'
  },
  postdoc: {
    label: 'Postdoc',
    prompt: 'Write for a postdoctoral reader. Permit technical nuance and methodological density while still explaining how each claim follows from the journal entry.'
  },
  professor: {
    label: 'Professor',
    prompt: 'Write for a professor. Use advanced theoretical language, but avoid name-dropping without interpretation and make the transdisciplinary stakes explicit.'
  }
};

const OUTPUT_LANGUAGES: Record<string, OutputLanguageOption> = {
  english: {
    label: 'English',
    prompt: 'Write all user-facing generated prose in English.'
  },
  french: {
    label: 'French',
    prompt: 'Write all user-facing generated prose in French. Keep proper names, exact perspective keys, required JSON keys, and original work titles when translating them would be misleading.'
  },
  german: {
    label: 'German',
    prompt: 'Write all user-facing generated prose in German. Keep proper names, exact perspective keys, required JSON keys, and original work titles when translating them would be misleading.'
  }
};

const DICTIONARY_MODES: Record<string, { label: string; prompt: string }> = {
  engage: {
    label: 'Engage the dictionary',
    prompt: 'When a perspective draws on a dictionary or lexicon, treat it as a living conceptual resource to interpret with rather than something to quote or mimic mechanically.'
  },
  copy: {
    label: 'Copy the dictionary style',
    prompt: 'When a perspective draws on a dictionary or lexicon, you may echo dictionary-like definitional phrasing and lexical contrast more closely, while still interpreting the journal entry rather than copying source text.'
  }
};

interface BigFiveScores { openness: number; conscientiousness: number; extraversion: number; agreeableness: number; neuroticism: number; }
interface PersonalityProfile { theory: string; big_five_scores: BigFiveScores; assessment_date: string; dominant_traits: string[]; psychological_type: string; growth_areas: string[]; }
interface MyersBriggsDimensions { ei: number; sn: number; tf: number; jp: number; }
interface MyersBriggsProfile {
  theory: string;
  assessment_date: string;
  type_code: string;
  dimension_scores: MyersBriggsDimensions;
  summary: string;
  strengths: string[];
  growth_areas: string[];
}
interface MaslowNeedsScores {
  physiological: number;
  safety: number;
  belonging: number;
  esteem: number;
  self_actualization: number;
}
interface MaslowProfile {
  theory: string;
  assessment_date: string;
  needs_scores: MaslowNeedsScores;
  strongest_needs: string[];
  growth_areas: string[];
  summary: string;
}
interface Milestone { title: string; completed: boolean; completion_date?: string; }
interface GoalSuggestion { title: string; description: string; category: string; targetDate?: string; milestones: string[]; sourcePerspectives: string[]; sourceAnalysisPath?: string; }
interface InspirationalSong {
  title: string;
  rationale: string;
  mood: string;
  tempoBpm: number;
  keyCenter: string;
  scaleMode: 'major' | 'minor';
  chordProgression: string[];
  motifDegrees: number[];
  hookLine: string;
  lyrics: string;
  audioFilePath?: string;
}
type SongAudioEngine = 'instrumental_preview' | 'ace_step';
type AceStepVocalType = 'female' | 'male' | 'non_specific';
interface AceStepSongRequest {
  prompt: string;
  lyrics: string;
  thinking: boolean;
  vocal_language: string;
  audio_format: 'wav';
  model: string;
  task_type: 'text2music';
  bpm: number;
  key_scale: string;
  time_signature: '4';
  audio_duration: number;
  batch_size: 1;
  use_random_seed: boolean;
  use_format: boolean;
  use_cot_caption: boolean;
  use_cot_language: boolean;
}
type SongTimbre = 'warm' | 'pluck' | 'bell' | 'air' | 'reed' | 'bass';
interface ParsedSongChord {
  root: string;
  quality: 'major' | 'minor' | 'diminished' | 'sus2' | 'sus4';
  minor: boolean;
  rootMidi: number;
}
interface AnalysisPayload {
  perspectives: Record<string, string>;
  furtherReadings: Record<string, string[]>;
  perspectiveSongs: Record<string, InspirationalSong>;
  groupSyntheses: Record<string, string>;
  philosophicalReaccumulation: string;
  inspirationalSong: InspirationalSong | null;
  authorMemorySummary: string;
  goalSuggestions: GoalSuggestion[];
  analysisWarnings: string[];
}
interface GoalFileData {
  file: TFile;
  title: string;
  description: string;
  category: string;
  targetDate?: string;
  milestones: string[];
  created: string;
  sourceAnalysisPath?: string;
  sourcePerspectives: string[];
  status: string;
}
interface GoalMergeDraft {
  sourceGoals: GoalFileData[];
  mergedTitle: string;
  mergedDescription: string;
  mergedCategory: string;
  mergedTargetDate?: string;
  mergedMilestones: string[];
  mergedSourceAnalysisPath?: string;
  mergedSourcePerspectives: string[];
}
interface MilestoneFileData {
  file: TFile;
  title: string;
  description: string;
  targetDate?: string;
  goalPath?: string;
  goalTitle?: string;
  milestoneIndex?: number;
  status: string;
  created: string;
  sourceAnalysisPath?: string;
  sourcePerspectives: string[];
}
interface MilestoneMergeDraft {
  sourceMilestones: MilestoneFileData[];
  mergedTitle: string;
  mergedDescription: string;
  mergedTargetDate?: string;
  mergedGoalPaths: string[];
  mergedGoalTitles: string[];
  mergedSourceAnalysisPath?: string;
  mergedSourcePerspectives: string[];
}

interface DeleometerSettings {
  aiProvider: AIProvider;
  openaiApiKey: string;
  openaiModel: string;
  localEndpoint: string;
  localModel: string;
  localModelToInstall: string;
  lastLocalModelNames: string[];
  lastLocalModelDigest: string;
  lastLocalModelLibrarySignature: string;
  lastLocalModelLibraryCheckedAt: string;
  journalFolder: string;
  goalsFolder: string;
  milestonesFolder: string;
  songsFolder: string;
  chatsFolder: string;
  fullCalendarFolder: string;
  autoSyncGoalsToFullCalendar: boolean;
  generateInspirationalSong: boolean;
  songAudioEngine: SongAudioEngine;
  aceStepEndpoint: string;
  aceStepVocalType: AceStepVocalType;
  aceStepVocalStyle: string;
  aceStepDurationSeconds: number;
  redactSensitiveDataBeforeAI: boolean;
  enableAuthorMemory: boolean;
  includeAuthorMemoryInAI: boolean;
  includePersonalityProfileInAI: boolean;
  sendFullJournalToChat: boolean;
  selectedPerspectives: string[];
  zpdLevel: string;
  outputLanguage: string;
  dictionaryMode: string;
  personalityProfile: PersonalityProfile | null;
  myersBriggsProfile: MyersBriggsProfile | null;
  maslowProfile: MaslowProfile | null;
  authorMemorySummary: string;
}

const DEFAULT_SETTINGS: DeleometerSettings = {
  aiProvider: 'openai',
  openaiApiKey: '',
  openaiModel: 'gpt-6-luna',
  localEndpoint: 'http://localhost:11434',
  localModel: 'llama3.1',
  localModelToInstall: 'llama3.1',
  lastLocalModelNames: [],
  lastLocalModelDigest: '',
  lastLocalModelLibrarySignature: '',
  lastLocalModelLibraryCheckedAt: '',
  journalFolder: 'Deleometer/Journal', goalsFolder: 'Deleometer/Goals',
  milestonesFolder: 'Deleometer/Milestones', songsFolder: 'Deleometer/Songs', chatsFolder: 'Deleometer/Chats', fullCalendarFolder: 'Deleometer/Calendar', autoSyncGoalsToFullCalendar: true,
  generateInspirationalSong: true,
  songAudioEngine: 'instrumental_preview',
  aceStepEndpoint: 'http://127.0.0.1:8001',
  aceStepVocalType: 'female',
  aceStepVocalStyle: 'Warm, expressive alto lead with clear diction; intimate verses that build into a soaring, memorable chorus; contemporary alternative pop with organic drums, piano, bass, guitars, and cinematic strings; dynamic, emotionally committed performance; an original melody that does not imitate any named artist or existing song.',
  aceStepDurationSeconds: 180,
  redactSensitiveDataBeforeAI: true, enableAuthorMemory: true, includeAuthorMemoryInAI: true,
  includePersonalityProfileInAI: true, sendFullJournalToChat: false,
  selectedPerspectives: getChronologicalPerspectiveKeys(), zpdLevel: 'tertiary_year_2', outputLanguage: 'english', dictionaryMode: 'engage',
  personalityProfile: null,
  myersBriggsProfile: null,
  maslowProfile: null,
  authorMemorySummary: ''
};

const RECOMMENDED_LOCAL_MODELS: Record<string, string> = {
  'llama3.1': 'General-purpose starter model',
  'qwen2.5': 'Strong general reasoning model',
  'mistral': 'Smaller general-purpose model',
  'gemma2': 'Compact general-purpose model'
};
const OLLAMA_DOWNLOAD_URL = 'https://ollama.com/download';
const ACE_STEP_DOWNLOAD_URL = 'https://github.com/ACE-Music/ACE-Step-1.5';
const OPENAI_CHAT_COMPLETIONS_URL = 'https://api.openai.com/v1/chat/completions';
const GPT_6_LUNA_INPUT_USD_PER_1M = 0.10;
const GPT_6_LUNA_OUTPUT_USD_PER_1M = 0.50;
const RETIRED_OPENAI_MODELS = new Set([
  'gpt-4o', 'gpt-4o-2024-05-13', 'gpt-4o-2024-08-06', 'gpt-4o-2024-11-20',
  'gpt-4o-mini', 'gpt-4o-mini-2024-07-18',
  'gpt-4.1', 'gpt-4.1-2025-04-14',
  'gpt-4.1-mini', 'gpt-4.1-mini-2025-04-14'
]);

function normalizeOpenAIModel(value: string | undefined): string {
  const model = value?.trim();
  return !model || RETIRED_OPENAI_MODELS.has(model) ? DEFAULT_SETTINGS.openaiModel : model;
}

interface ChatContext {
  chatKind?: 'perspective' | 'group_synthesis';
  perspective: string;
  journalContent: string;
  initialAnalysis: string;
  sourceFilePath?: string;
  sourceGroupKey?: string;
  sourceTitle?: string;
  sourceDescription?: string;
}

interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
}

type AnalysisProgressCallback = (message: string) => void | Promise<void>;
type AIProvider = 'openai' | 'ollama';
type AIMessageRole = 'system' | 'user' | 'assistant';
type AIMessage = {
  role: AIMessageRole;
  content: string;
};
type AIResponseFormat = { type: 'json_object' };

interface AIRequestError extends Error {
  provider?: AIProvider;
  status?: number;
  headers?: Record<string, string | null | undefined>;
}

interface AIChatCompletionRequest {
  messages: AIMessage[];
  max_tokens?: number;
  response_format?: AIResponseFormat;
  temperature?: number;
}

interface LocalModelInfo {
  name: string;
  model?: string;
  modified_at?: string;
  digest?: string;
  size?: number;
}

interface OpenAIChatCompletionResponse {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
  error?: {
    message?: string;
  };
}

interface OllamaChatResponse {
  message?: {
    content?: string;
  };
  error?: string;
}

interface OllamaModelsResponse {
  models?: LocalModelInfo[];
  error?: string;
}

interface OllamaPullResponse {
  error?: string;
  status?: string;
}

export default class DeleometerPlugin extends Plugin {
  settings: DeleometerSettings;
  pendingChatContext: ChatContext | null = null;
  activeAnalysisJobs: Map<string, { filePath: string; fileLabel: string; status: string; startedAt: number }> = new Map();
  authorMemoryUpdateQueue: Promise<void> = Promise.resolve();

  async onload() {
    await this.loadSettings();
    this.initializeAIProvider();

    this.registerView(VIEW_TYPE_DASHBOARD, (leaf) => new DashboardView(leaf, this));
    this.registerView(VIEW_TYPE_AI_CHAT, (leaf) => new AIChatView(leaf, this));

    this.addRibbonIcon('book-open', 'New journal entry', () => this.openJournalModal());
    this.addRibbonIcon('message-circle', 'AI emotional chat', () => this.activateAIChatView());
    this.addRibbonIcon('bar-chart-3', 'Emotional dashboard', () => this.activateDashboardView());
    this.addRibbonIcon('target', 'New goal', () => this.openGoalModal());
    this.addRibbonIcon('brain', 'Personality assessment', () => this.openPersonalityAssessment());

    this.addCommand({ id: 'create-journal-entry', name: 'Create new journal entry', callback: () => this.openJournalModal() });
    this.addCommand({ id: 'open-ai-chat', name: 'Open AI emotional chat', callback: () => this.activateAIChatView() });
    this.addCommand({ id: 'open-dashboard', name: 'Open emotional dashboard', callback: () => this.activateDashboardView() });
    this.addCommand({ id: 'analyze-current-note', name: 'Analyze current note emotions', editorCallback: (editor) => this.analyzeCurrentNote(editor) });
    this.addCommand({ id: 'create-goal', name: 'Create new goal', callback: () => this.openGoalModal() });
    this.addCommand({ id: 'personality-assessment', name: 'Take personality assessment', callback: () => this.openPersonalityAssessment() });
    this.addCommand({ id: 'backfill-analysis-chat-links', name: 'Backfill analysis chat and song links for current note', callback: async () => this.backfillAnalysisChatLinksForActiveFile() });
    this.addCommand({ id: 'sync-goals-to-full-calendar', name: 'Sync goals to calendar', callback: async () => this.syncAllGoalsToFullCalendar(true) });
    this.addCommand({ id: 'sync-milestones-to-folder', name: 'Sync milestones to folder', callback: async () => this.syncAllGoalMilestonesToFolder(true) });
    this.addCommand({ id: 'consolidate-similar-goals', name: 'Consolidate similar goals', callback: async () => this.openGoalConsolidationModal() });
    this.addCommand({ id: 'consolidate-similar-milestones', name: 'Consolidate similar milestones', callback: async () => this.openMilestoneConsolidationModal() });
    this.addCommand({ id: 'repair-goal-frontmatter', name: 'Repair goal note frontmatter', callback: async () => this.repairAllGoalFrontmatter(true) });
    this.addCommand({ id: 'run-analysis-regression-check', name: 'Run analysis regression check', callback: async () => this.runAnalysisRegressionDebugCommand() });

    this.addSettingTab(new DeleometerSettingTab(this.app, this));
    this.registerEvent(this.app.vault.on('delete', (file) => {
      if (!(file instanceof TFile)) return;
      if (!this.isManagedGoalPath(file.path)) return;
      void this.handleGoalFileDeleted(file.path);
    }));
    this.registerMarkdownPostProcessor((element) => {
      element.querySelectorAll('a[href^="deleometer://chat?"]').forEach((linkEl) => {
        const link = linkEl as HTMLAnchorElement;
        link.onclick = async (event) => {
          event.preventDefault();
          try {
            const url = new URL(link.href);
            const perspective = url.searchParams.get('perspective') || '';
            const group = url.searchParams.get('group') || '';
            const source = url.searchParams.get('source') || '';
            if (!this.getVaultMarkdownFile(source)) {
              new Notice('Invalid or unsafe chat link context');
              return;
            }
            if (perspective && PERSPECTIVES[perspective]) {
              await this.openChatFromSourceNote(source, perspective);
              return;
            }
            if (group && PERSPECTIVE_GROUPS[group]) {
              await this.openGroupChatFromSourceNote(source, group);
              return;
            }
            new Notice('Invalid or unsafe chat link context');
          } catch (error) {
            new Notice('Could not open chat from note link');
            this.logError('Could not open chat from note link', error);
          }
        };
      });
      element.querySelectorAll('a[href^="deleometer://song?"]').forEach((linkEl) => {
        const link = linkEl as HTMLAnchorElement;
        link.onclick = async (event) => {
          event.preventDefault();
          try {
            const url = new URL(link.href);
            const perspective = url.searchParams.get('perspective') || '';
            const source = url.searchParams.get('source') || '';
            if (!this.getVaultMarkdownFile(source) || !PERSPECTIVES[perspective]) {
              new Notice('Invalid or unsafe song link context');
              return;
            }
            await this.createPerspectiveSongFromSourceNote(source, perspective);
          } catch (error) {
            new Notice(this.getAIErrorMessage(error, 'Could not create song from note link'));
            this.logError('Could not create song from note link', error);
          }
        };
      });
      element.querySelectorAll('a[href^="deleometer://goals?"]').forEach((linkEl) => {
        const link = linkEl as HTMLAnchorElement;
        link.onclick = async (event) => {
          event.preventDefault();
          try {
            const url = new URL(link.href);
            const source = url.searchParams.get('source') || '';
            if (!this.getVaultMarkdownFile(source)) {
              new Notice('Invalid or unsafe goal draft context');
              return;
            }
            await this.openGoalDraftsFromSourceNote(source);
          } catch (error) {
            new Notice('Could not open goal drafts from note link');
            this.logError('Could not open goal drafts from note link', error);
          }
        };
      });
    });
  }

  isOllamaAvailableOnCurrentDevice(): boolean {
    return !Platform.isMobileApp;
  }

  initializeAIProvider() {
    if (this.settings.aiProvider === 'ollama' && this.isOllamaAvailableOnCurrentDevice()) {
      void this.checkLocalModelLibrary(false);
    }
  }

  hasAIProviderConfigured(): boolean {
    if (this.settings.aiProvider === 'openai') return !!this.settings.openaiApiKey.trim();
    if (this.settings.aiProvider === 'ollama') {
      return this.isOllamaAvailableOnCurrentDevice() && !!this.settings.localEndpoint.trim() && !!this.settings.localModel.trim();
    }
    return false;
  }

  getAIProviderSetupNotice(): string {
    if (this.settings.aiProvider === 'ollama') {
      if (!this.isOllamaAvailableOnCurrentDevice()) {
        return 'Local Ollama mode is unavailable on mobile. Switch the AI provider to OpenAI on this device.';
      }
      return 'Configure a local Ollama endpoint and model in settings before using AI features';
    }
    return 'Please set your OpenAI API key in settings';
  }

  getAIProviderPrivacyNotice(): string {
    if (this.settings.aiProvider === 'ollama') {
      if (!this.isOllamaAvailableOnCurrentDevice()) {
        return 'Local Ollama mode is unavailable on mobile. OpenAI mode remains available on mobile when an API key is configured.';
      }

      try {
        return `Local AI mode: journal and chat context is sent only to ${this.getConfiguredOllamaEndpoint()}. The Deleometer will not fall back to OpenAI automatically.`;
      } catch {
        return 'Local AI mode: journal and chat context is sent only to your configured Ollama endpoint. The Deleometer will not fall back to OpenAI automatically.';
      }
    }
    return 'OpenAI mode: journal and chat context is sent to OpenAI when you use AI features.';
  }

  getConfiguredOllamaEndpoint(): string {
    const endpoint = (this.settings.localEndpoint || DEFAULT_SETTINGS.localEndpoint).trim();
    let url: URL;
    try {
      url = new URL(endpoint);
    } catch {
      throw new Error('Local Ollama endpoint must be a valid http:// or https:// URL.');
    }

    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      throw new Error('Local Ollama endpoint must use http:// or https://.');
    }

    url.hash = '';
    url.search = '';
    return url.toString().replace(/\/+$/, '');
  }

  buildOllamaApiUrl(path: string): string {
    return new URL(path, `${this.getConfiguredOllamaEndpoint()}/`).toString();
  }

  getHeadersRecord(headers?: Headers | Record<string, string> | null): Record<string, string | null | undefined> {
    if (!headers) return {};
    if (headers instanceof Headers) {
      const entries: Record<string, string> = {};
      headers.forEach((value, key) => {
        entries[key.toLowerCase()] = value;
      });
      return entries;
    }
    const entries: Record<string, string> = {};
    for (const [key, value] of Object.entries(headers)) {
      entries[key.toLowerCase()] = value;
    }
    return entries;
  }

  createAIRequestError(
    provider: AIProvider,
    fallback: string,
    options: {
      message?: string;
      status?: number;
      headers?: Record<string, string | null | undefined>;
    } = {}
  ): AIRequestError {
    const error = new Error(this.redactSensitiveText(options.message?.trim() || fallback)) as AIRequestError;
    error.provider = provider;
    error.status = options.status;
    error.headers = options.headers;
    return error;
  }

  extractRemoteErrorMessage(data: unknown, fallback: string): string {
    if (data && typeof data === 'object') {
      const record = data as Record<string, unknown>;
      if (typeof record.error === 'string' && record.error.trim()) {
        return record.error.trim();
      }
      if (record.error && typeof record.error === 'object') {
        const nestedError = record.error as Record<string, unknown>;
        if (typeof nestedError.message === 'string' && nestedError.message.trim()) {
          return nestedError.message.trim();
        }
      }
      if (typeof record.message === 'string' && record.message.trim()) {
        return record.message.trim();
      }
    }
    return fallback;
  }

  async fetchJson(
    url: string,
    provider: AIProvider,
    fallback: string,
    init: RequestInit
  ): Promise<{ status: number; headers: Record<string, string | null | undefined>; data: unknown }> {
    const method = init.method || 'GET';
    const headers = Object.fromEntries(
      Object.entries((init.headers as Record<string, string> | undefined) || {}).map(([key, value]) => [key, value])
    );

    let response: Awaited<ReturnType<typeof requestUrl>>;
    try {
      response = await requestUrl({
        url,
        method,
        headers,
        body: typeof init.body === 'string' ? init.body : undefined,
        throw: false
      });
    } catch (error) {
      throw this.createAIRequestError(provider, fallback, {
        message: this.getErrorMessage(error)
      });
    }

    const responseHeaders = this.getHeadersRecord(response.headers);
    const responseJson: unknown = response.json;
    const data = responseJson ?? (response.text ? { message: response.text } : null);

    if (response.status >= 400) {
      throw this.createAIRequestError(provider, fallback, {
        status: response.status,
        headers: responseHeaders,
        message: this.extractRemoteErrorMessage(data, fallback)
      });
    }

    return { status: response.status, headers: responseHeaders, data };
  }

  async callOpenAIChatCompletion(request: AIChatCompletionRequest): Promise<string> {
    const apiKey = this.settings.openaiApiKey.trim();
    if (!apiKey) throw new Error(this.getAIProviderSetupNotice());

    const model = normalizeOpenAIModel(this.settings.openaiModel);
    const usesGPT6 = model.startsWith('gpt-6');
    const { data } = await this.fetchJson(
      OPENAI_CHAT_COMPLETIONS_URL,
      'openai',
      'OpenAI request failed.',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model,
          response_format: request.response_format,
          ...(usesGPT6 ? {
            max_completion_tokens: request.max_tokens,
            reasoning_effort: 'none'
          } : {
            max_tokens: request.max_tokens,
            temperature: request.temperature
          }),
          messages: request.messages
        })
      }
    );

    const response = data as OpenAIChatCompletionResponse;
    return typeof response.choices?.[0]?.message?.content === 'string'
      ? response.choices[0].message.content
      : '';
  }

  async callOllamaGenerateOrChat(request: AIChatCompletionRequest): Promise<string> {
    if (!this.isOllamaAvailableOnCurrentDevice()) {
      throw new Error(this.getAIProviderSetupNotice());
    }

    const { data } = await this.fetchJson(
      this.buildOllamaApiUrl('/api/chat'),
      'ollama',
      `Local Ollama request failed. Check that Ollama is running and model "${this.settings.localModel}" is installed.`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: this.settings.localModel,
          messages: request.messages.map((message) => ({
            role: message.role,
            content: message.content
          })),
          stream: false,
          format: request.response_format?.type === 'json_object' ? 'json' : undefined,
          options: {
            temperature: request.temperature,
            num_predict: request.max_tokens
          }
        })
      }
    );

    const response = data as OllamaChatResponse;
    if (response.error) {
      throw this.createAIRequestError('ollama', response.error, { message: response.error });
    }
    return response.message?.content || '';
  }

  async createAIChatCompletion(request: AIChatCompletionRequest): Promise<string> {
    if (!this.hasAIProviderConfigured()) throw new Error(this.getAIProviderSetupNotice());

    if (this.settings.aiProvider === 'ollama') {
      return this.callOllamaGenerateOrChat(request);
    }

    return this.callOpenAIChatCompletion(request);
  }

  async listOllamaModels(): Promise<LocalModelInfo[]> {
    if (!this.isOllamaAvailableOnCurrentDevice()) {
      throw new Error(this.getAIProviderSetupNotice());
    }

    const { data } = await this.fetchJson(
      this.buildOllamaApiUrl('/api/tags'),
      'ollama',
      'Could not read local model library.',
      { method: 'GET' }
    );
    const response = data as OllamaModelsResponse;
    if (response.error) {
      throw this.createAIRequestError('ollama', response.error, { message: response.error });
    }
    return Array.isArray(response.models) ? response.models : [];
  }

  async pullOllamaModel(modelName: string): Promise<void> {
    if (!this.isOllamaAvailableOnCurrentDevice()) {
      throw new Error(this.getAIProviderSetupNotice());
    }

    const name = modelName.trim();
    if (!name) throw new Error('Choose or type a model name to download into Ollama.');
    const { data } = await this.fetchJson(
      this.buildOllamaApiUrl('/api/pull'),
      'ollama',
      `Could not download "${name}" into Ollama. Check that Ollama is running and the model name is valid.`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, stream: false })
      }
    );
    const response = data as OllamaPullResponse;
    if (response.error) {
      throw this.createAIRequestError('ollama', response.error, { message: response.error });
    }
    this.settings.localModel = name;
    this.settings.localModelToInstall = name;
    await this.saveSettings();
    await this.checkLocalModelLibrary(false);
  }

  getLocalModelName(model: LocalModelInfo): string {
    return model.name || model.model || '';
  }

  getLocalModelNames(models: LocalModelInfo[]): string[] {
    return models
      .map((model) => this.getLocalModelName(model).trim())
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b));
  }

  getLocalModelSetupHelp(): string {
    return [
      'Local Ollama mode requires the Ollama app/server to be installed and running on this computer.',
      'The Deleometer cannot use a local model until at least one model has been downloaded in Ollama.',
      'Recommended starter commands: ollama pull llama3.1, ollama pull qwen2.5, or ollama pull mistral.'
    ].join(' ');
  }

  getLocalModelLibrarySignature(models: LocalModelInfo[]): string {
    return models
      .map((model) => `${model.name}|${model.digest || ''}|${model.modified_at || ''}|${model.size || ''}`)
      .sort()
      .join('\n');
  }

  async checkLocalModelLibrary(showNotice: boolean = true): Promise<void> {
    if (this.settings.aiProvider !== 'ollama') return;
    try {
      const models = await this.listOllamaModels();
      const signature = this.getLocalModelLibrarySignature(models);
      const modelNames = this.getLocalModelNames(models);
      const previousSignature = this.settings.lastLocalModelLibrarySignature;
      const previousDigest = this.settings.lastLocalModelDigest;
      const selectedModelName = modelNames.includes(this.settings.localModel)
        ? this.settings.localModel
        : modelNames[0] || this.settings.localModel;
      const selectedModel = models.find((model) => model.name === selectedModelName || model.model === selectedModelName);
      const nextDigest = selectedModel?.digest || '';

      this.settings.lastLocalModelLibrarySignature = signature;
      this.settings.lastLocalModelNames = modelNames;
      this.settings.lastLocalModelDigest = nextDigest;
      this.settings.lastLocalModelLibraryCheckedAt = new Date().toISOString();
      this.settings.localModel = selectedModelName;
      await this.saveSettings();

      if (modelNames.length === 0 && showNotice) {
        new Notice('Local AI is available, but no local models are installed. Download one in the local model runtime, then refresh local models again.', 12000);
      } else if (previousDigest && nextDigest && previousDigest !== nextDigest) {
        new Notice(`Your selected local model "${this.settings.localModel}" has been updated locally.`, 12000);
      } else if (previousSignature && previousSignature !== signature) {
        new Notice('Your local model library has changed. Review the selected model in settings.', 12000);
      } else if (showNotice) {
        new Notice(`Local model library checked. ${models.length} model${models.length === 1 ? '' : 's'} available.`);
      }
    } catch (error) {
      if (showNotice) new Notice(this.getAIErrorMessage(error, 'Could not check local model library'));
      this.logError('Could not check local model library', error);
    }
  }

  async ensureFolder(path: string) {
    const normalizedPath = path.split('/').map((part) => part.trim()).filter(Boolean).join('/');
    if (!normalizedPath) return;
    const parts = normalizedPath.split('/');
    let currentPath = '';
    for (const part of parts) {
      currentPath = currentPath ? `${currentPath}/${part}` : part;
      if (!this.app.vault.getAbstractFileByPath(currentPath)) await this.app.vault.createFolder(currentPath);
    }
  }

  redactSensitiveData(text: string): string {
    return text
      .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[redacted email]')
      .replace(/\b(?:https?:\/\/|www\.)\S+/gi, '[redacted url]')
      .replace(/\b(?:\+?\d[\d\s().-]{7,}\d)\b/g, '[redacted phone]')
      .replace(/\b\d{1,5}\s+[A-Za-z0-9.'-]+(?:\s+[A-Za-z0-9.'-]+){0,4}\s+(?:Street|St|Road|Rd|Avenue|Ave|Boulevard|Blvd|Drive|Dr|Court|Ct|Place|Pl|Lane|Ln|Way|Terrace|Tce)\b/gi, '[redacted address]');
  }

  prepareTextForAI(text: string): string {
    return this.settings.redactSensitiveDataBeforeAI ? this.redactSensitiveData(text) : text;
  }

  getPersonalityContextForAI(): string {
    if (!this.settings.includePersonalityProfileInAI) {
      return 'Personality profile: unavailable or not shared with AI';
    }

    const parts: string[] = [];
    const profile = this.settings.personalityProfile;
    if (profile) {
      const theory = profile.theory || 'Five-Factor Model (Big Five) reflective profile';
      parts.push(
        `Big Five / Five-Factor Model:\n- Theory: ${theory}\n- Type: ${profile.psychological_type}\n- Dominant traits: ${profile.dominant_traits.join(', ')}\n- Growth areas: ${profile.growth_areas.join(', ')}`
      );
    }
    const mbti = this.settings.myersBriggsProfile;
    if (mbti) {
      parts.push(
        `Myers-Briggs reflective profile:\n- Theory: ${mbti.theory}\n- Type: ${mbti.type_code}\n- Summary: ${mbti.summary}\n- Strengths: ${mbti.strengths.join(', ')}\n- Growth areas: ${mbti.growth_areas.join(', ')}`
      );
    }
    const maslow = this.settings.maslowProfile;
    if (maslow) {
      parts.push(
        `Maslow needs profile:\n- Theory: ${maslow.theory}\n- Strongest needs currently supported: ${maslow.strongest_needs.join(', ')}\n- Growth areas: ${maslow.growth_areas.join(', ')}\n- Summary: ${maslow.summary}`
      );
    }

    if (parts.length === 0) {
      return 'Personality profile: unavailable or not shared with AI';
    }

    return this.prepareTextForAI(`Reflective assessment profiles:\n${parts.join('\n\n')}`);
  }

  getAuthorMemoryContextForAI(): string {
    if (!this.settings.enableAuthorMemory) {
      return 'Existing author memory summary: disabled by user settings';
    }
    if (!this.settings.includeAuthorMemoryInAI) {
      return 'Existing author memory summary: stored locally but not shared with AI by user settings';
    }
    if (!this.settings.authorMemorySummary.trim()) {
      return 'Existing author memory summary: none yet';
    }

    return this.prepareTextForAI(`Existing author memory summary:\n${this.settings.authorMemorySummary.trim()}`);
  }

  getChatJournalContextForAI(journalContent: string): string {
    const prepared = this.prepareTextForAI(journalContent);
    if (this.settings.sendFullJournalToChat || prepared.length <= 4000) {
      return prepared;
    }

    return [
      'Journal entry excerpted for chat privacy. Full journal sharing is off in settings.',
      '',
      'Opening excerpt:',
      prepared.slice(0, 2000),
      '',
      'Closing excerpt:',
      prepared.slice(-2000)
    ].join('\n');
  }

  isSafeVaultMarkdownPath(path: string): boolean {
    return !!path
      && !path.startsWith('/')
      && !path.includes('\\')
      && !path.split('/').some((part) => part === '..')
      && path.toLowerCase().endsWith('.md');
  }

  getVaultMarkdownFile(path: string): TFile | null {
    if (!this.isSafeVaultMarkdownPath(path)) return null;
    const abstractFile = this.app.vault.getAbstractFileByPath(path);
    if (!(abstractFile instanceof TFile) || abstractFile.extension !== 'md') return null;
    return abstractFile;
  }

  openJournalModal() { new JournalEntryModal(this.app, this).open(); }
  openGoalModal() { new GoalModal(this.app, this).open(); }
  openPersonalityAssessment() { new PersonalityAssessmentModal(this.app, this).open(); }

  async activateDashboardView() {
    const { workspace } = this.app;
    let leaf = workspace.getLeavesOfType(VIEW_TYPE_DASHBOARD)[0];
    if (!leaf) { leaf = workspace.getRightLeaf(false)!; await leaf.setViewState({ type: VIEW_TYPE_DASHBOARD, active: true }); }
    await workspace.revealLeaf(leaf);
  }

  async activateAIChatView() {
    const { workspace } = this.app;
    let leaf = workspace.getLeavesOfType(VIEW_TYPE_AI_CHAT)[0];
    let created = false;
    if (!leaf) {
      leaf = workspace.getRightLeaf(false)!;
      await leaf.setViewState({ type: VIEW_TYPE_AI_CHAT, active: true });
      created = true;
    }
    await workspace.revealLeaf(leaf);

    const view = leaf.view;
    if (!created && view instanceof AIChatView) {
      await view.onOpen();
    }
  }

  async analyzeCurrentNote(editor: Editor) {
    if (!this.hasAIProviderConfigured()) { new Notice(this.getAIProviderSetupNotice()); return; }
    const content = editor.getValue();
    const sourceFile = this.app.workspace.getActiveFile();
    const estimateText = this.getAnalysisEstimateText(content);
    new Notice(`Analyzing emotions with multiple perspectives. ${estimateText}`, 15000);
    try {
      const analysis = await this.getMultiPerspectiveAnalysis(content, (message) => {
        new Notice(message);
      });
      new AnalysisResultModal(this.app, this, analysis, content, sourceFile).open();
    } catch (error) {
      new Notice(this.getAIErrorMessage(error, 'Error analyzing emotions'));
      this.logError('Error analyzing emotions', error);
    }
  }

  isAnalysisRunningForFile(filePath: string): boolean {
    return Array.from(this.activeAnalysisJobs.values()).some((job) => job.filePath === filePath);
  }

  beginAnalysisJob(sourceFile: TFile): string {
    const jobId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    this.activeAnalysisJobs.set(jobId, {
      filePath: sourceFile.path,
      fileLabel: sourceFile.basename,
      status: 'Queued',
      startedAt: Date.now()
    });
    return jobId;
  }

  updateAnalysisJobStatus(jobId: string, status: string) {
    const job = this.activeAnalysisJobs.get(jobId);
    if (!job) return;
    job.status = status;
    this.activeAnalysisJobs.set(jobId, job);
  }

  finishAnalysisJob(jobId: string) {
    this.activeAnalysisJobs.delete(jobId);
  }

  getActiveAnalysisJobCount(): number {
    return this.activeAnalysisJobs.size;
  }

  async queueAuthorMemorySummaryUpdate(authorMemorySummary: string) {
    if (!this.settings.enableAuthorMemory || !authorMemorySummary) return;

    this.authorMemoryUpdateQueue = this.authorMemoryUpdateQueue
      .catch(() => {})
      .then(async () => {
        if (authorMemorySummary === this.settings.authorMemorySummary) return;
        this.settings.authorMemorySummary = authorMemorySummary;
        await this.saveSettings();
      });

    await this.authorMemoryUpdateQueue;
  }

  async runJournalAnalysisForFile(sourceFile: TFile, journalContent: string): Promise<AnalysisPayload> {
    if (!this.hasAIProviderConfigured()) throw new Error(this.getAIProviderSetupNotice());
    if (this.isAnalysisRunningForFile(sourceFile.path)) {
      throw new Error('An analysis is already running for this note');
    }

    const estimateText = this.getAnalysisEstimateText(journalContent);
    const jobId = this.beginAnalysisJob(sourceFile);
    const activeCount = this.getActiveAnalysisJobCount();
    new Notice(
      activeCount > 1
        ? `Analysis started for ${sourceFile.basename}. ${activeCount} analyses are now running in parallel.`
        : `Analyzing with multiple perspectives. ${estimateText}`,
      15000
    );

    try {
      this.updateAnalysisJobStatus(jobId, `Analysis started. ${estimateText}`);
      await this.writeAnalysisStatusToFile(sourceFile, `Analysis started. ${estimateText}`);
      const analysis = await this.getMultiPerspectiveAnalysis(journalContent, async (message) => {
        this.updateAnalysisJobStatus(jobId, message);
        new Notice(message);
        await this.writeAnalysisStatusToFile(sourceFile, message);
      });
      await this.appendAnalysisToFile(sourceFile, analysis);
      this.updateAnalysisJobStatus(jobId, 'Completed');
      return analysis;
    } catch (error) {
      this.updateAnalysisJobStatus(jobId, `Failed: ${this.getErrorMessage(error)}`);
      await this.writeAnalysisStatusToFile(sourceFile, `Analysis could not be completed: ${this.getErrorMessage(error)}`);
      throw error;
    } finally {
      this.finishAnalysisJob(jobId);
    }
  }

  countStandaloneHorizontalRules(content: string): number {
    return content
      .split(/\r?\n/)
      .filter((line) => /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line))
      .length;
  }

  findBlankRenderedPerspectiveSections(content: string, perspectiveKeys: string[]): string[] {
    const blankSections: string[] = [];

    for (const key of perspectiveKeys) {
      const bounds = this.findPerspectiveSectionBounds(content, key);
      if (!bounds) continue;

      const section = content.slice(bounds.start, bounds.end);
      const body = section
        .replace(/^###\s+.*$/m, '')
        .replace(/^\*Group:.*$/gm, '')
        .replace(/^\*\*Continue Chat:\*\*.*$/gm, '')
        .replace(/#### Further readings[\s\S]*$/m, '')
        .trim();

      if (!body) {
        blankSections.push(PERSPECTIVES[key]?.title || key);
      }
    }

    return blankSections;
  }

  async runAnalysisRegressionDebugCommand() {
    const debugPerspectiveKeys = [
      'lacanian_perspective',
      'jungian_perspective',
      'phenomenology_perspective'
    ].filter((key) => PERSPECTIVES[key]);
    const previousSelectedPerspectives = [...this.settings.selectedPerspectives];
    const previousGenerateInspirationalSong = this.settings.generateInspirationalSong;
    const journalFolder = this.settings.journalFolder || DEFAULT_SETTINGS.journalFolder;
    const debugPath = `${journalFolder}/Deleometer Analysis Regression Check.md`;
    const debugContent = [
      '# Deleometer Analysis Regression Check',
      '',
      'Today I noticed I kept postponing one difficult message. I felt tense, hopeful, and embarrassed, then made tea and wrote down one honest sentence I could send tomorrow.'
    ].join('\n');
    let debugFile: TFile | null = null;

    try {
      this.settings.selectedPerspectives = debugPerspectiveKeys;
      this.settings.generateInspirationalSong = false;
      await this.saveSettings();

      await this.ensureFolder(journalFolder);
      const existingFile = this.app.vault.getAbstractFileByPath(debugPath);
      if (existingFile instanceof TFile) {
        debugFile = existingFile;
        await this.app.vault.modify(debugFile, debugContent);
      } else if (existingFile) {
        throw new Error(`${debugPath} exists but is not a Markdown file`);
      } else {
        debugFile = await this.app.vault.create(debugPath, debugContent);
      }

      const analysis = await this.runJournalAnalysisForFile(debugFile, debugContent);
      const finalContent = await this.app.vault.read(debugFile);
      const nonEmptyPerspectiveCount = debugPerspectiveKeys
        .filter((key) => analysis.perspectives[key]?.trim())
        .length;
      const horizontalRuleCount = this.countStandaloneHorizontalRules(finalContent);
      const analysisHeadingCount = finalContent.match(/^##\s+.*AI Analysis.*$/gm)?.length || 0;
      const blankSections = this.findBlankRenderedPerspectiveSections(finalContent, debugPerspectiveKeys);

      if (nonEmptyPerspectiveCount === 0) {
        throw new Error('No selected regression perspective produced non-empty analysis text');
      }
      if (horizontalRuleCount > 2 || analysisHeadingCount !== 1) {
        throw new Error('Regression note contains repeated AI analysis separators or headings');
      }
      if (blankSections.length > 0) {
        throw new Error(`Blank rendered perspective sections: ${blankSections.join(', ')}`);
      }

      new Notice(`Analysis regression check passed with ${nonEmptyPerspectiveCount}/${debugPerspectiveKeys.length} perspectives.`, 12000);
    } catch (error) {
      if (debugFile) {
        const finalContent = await this.app.vault.read(debugFile);
        const horizontalRuleCount = this.countStandaloneHorizontalRules(finalContent);
        const analysisHeadingCount = finalContent.match(/^##\s+.*AI Analysis.*$/gm)?.length || 0;
        if (horizontalRuleCount > 2 || analysisHeadingCount > 1) {
          new Notice('Analysis regression check failed and the debug note contains repeated separators. See console for details.', 12000);
        } else {
          new Notice(`Analysis regression check failed: ${this.getErrorMessage(error)}`, 12000);
        }
      } else {
        new Notice(`Analysis regression check failed: ${this.getErrorMessage(error)}`, 12000);
      }
      this.logError('Analysis regression check failed', error);
    } finally {
      this.settings.selectedPerspectives = previousSelectedPerspectives;
      this.settings.generateInspirationalSong = previousGenerateInspirationalSong;
      await this.saveSettings();
    }
  }

  async backfillAnalysisChatLinksForActiveFile(editor?: Editor) {
    const file = this.app.workspace.getActiveFile();
    if (!file) {
      new Notice('Open a note with AI analysis first');
      return;
    }

    const resolvedEditor = editor || this.app.workspace.getActiveViewOfType(MarkdownView)?.editor;
    if (!resolvedEditor) {
      new Notice('Open the note in Markdown editing view first');
      return;
    }

    try {
      const content = resolvedEditor.getValue();
      const analysis = this.extractAnalysisPayloadFromNote(content);
      if (Object.keys(analysis.perspectives).length === 0) {
        new Notice('No AI analysis headings found in this note');
        return;
      }

      await this.ensurePerspectiveChatLinks(file, analysis);
      new Notice('Backfilled AI chat and perspective-song links for this note');
    } catch (error) {
      new Notice('Could not backfill analysis chat links');
      this.logError('Could not backfill analysis chat links', error);
    }
  }

  async getMultiPerspectiveAnalysis(content: string, onProgress?: AnalysisProgressCallback): Promise<AnalysisPayload> {
    if (!this.hasAIProviderConfigured()) throw new Error(this.getAIProviderSetupNotice());
    const selectedPerspectiveKeys = new Set(this.settings.selectedPerspectives);
    const perspectives = getChronologicalPerspectiveKeys()
      .filter((key) => selectedPerspectiveKeys.has(key))
      .map((key) => ({ key, perspective: PERSPECTIVES[key] }))
      .filter((item) => item.perspective);

    if (perspectives.length === 0) {
      return {
        perspectives: {},
        furtherReadings: {},
        perspectiveSongs: {},
        groupSyntheses: {},
        philosophicalReaccumulation: '',
        inspirationalSong: null,
        authorMemorySummary: this.settings.enableAuthorMemory ? this.settings.authorMemorySummary : '',
        goalSuggestions: [],
        analysisWarnings: []
      };
    }

    const analysisContent = await this.prepareJournalContentForAnalysis(this.prepareTextForAI(content), onProgress);
    const selectedGroupKeys = [...new Set(perspectives.map(({ perspective }) => perspective.group))]
      .filter((groupKey) => PERSPECTIVE_GROUPS[groupKey]);
    const personalityContext = this.getPersonalityContextForAI();
    const authorMemoryContext = this.getAuthorMemoryContextForAI();
    const readerContext = this.getReaderContextPrompt();
    const dateContext = this.getLocalDateContext();
    const results: Record<string, string> = {};
    const furtherReadings: Record<string, string[]> = {};
    const groupSyntheses: Record<string, string> = {};
    const analysisWarnings: string[] = [];
    const chronologicalBatchSize = perspectives.length > 180 ? 3 : 4;
    const chronologicalChunks = this.chunkArray(perspectives, chronologicalBatchSize);

    for (let chunkIndex = 0; chunkIndex < chronologicalChunks.length; chunkIndex += 1) {
      const chunk = chronologicalChunks[chunkIndex];

      try {
        await onProgress?.(`Analyzing chronological sequence, batch ${chunkIndex + 1}/${chronologicalChunks.length}...`);
        const batchResult = await this.getChronologicalPerspectiveAnalysis(analysisContent, chunk, personalityContext, authorMemoryContext, readerContext);
        Object.assign(results, batchResult.perspectives);
        Object.assign(furtherReadings, batchResult.furtherReadings);
      } catch (error) {
        if (this.isSystemicAIRequestError(error)) throw error;
        const warning = `Chronological batch ${chunkIndex + 1} could not be generated: ${this.getErrorMessage(error)}`;
        analysisWarnings.push(warning);
        this.logError(`Chronological batch ${chunkIndex + 1} could not be generated`, error);
      }

      const missingPerspectives = chunk.filter(({ key }) => !results[key]);
      for (const item of missingPerspectives) {
        try {
          await onProgress?.(`Recovering omitted perspective: ${item.perspective.title}...`);
          const fallback = await this.getSingleGeneratedPerspectiveAnalysis(analysisContent, item.key, item.perspective, personalityContext, authorMemoryContext, readerContext);
          if (fallback.analysis) results[item.key] = fallback.analysis;
          if (fallback.furtherReadings.length > 0) furtherReadings[item.key] = fallback.furtherReadings;
        } catch (error) {
          if (this.isSystemicAIRequestError(error)) throw error;
          const warning = `${item.perspective.title} could not be generated: ${this.getErrorMessage(error)}`;
          analysisWarnings.push(warning);
          this.logError(`${item.perspective.title} could not be generated`, error);
        }
      }
    }

    if (Object.keys(results).length === 0) {
      const warningSummary = analysisWarnings.length > 0
        ? ` ${analysisWarnings.slice(0, 3).join(' ')}`
        : '';
      throw new Error(`Analysis response did not include any usable perspectives.${warningSummary}`);
    }

    const missingFurtherReadings = perspectives.filter(({ key }) => results[key] && (furtherReadings[key]?.length || 0) < 3);
    const furtherReadingBatchSize = perspectives.length > 180 ? 6 : 8;
    const furtherReadingChunks = this.chunkArray(missingFurtherReadings, furtherReadingBatchSize);
    for (let chunkIndex = 0; chunkIndex < furtherReadingChunks.length; chunkIndex += 1) {
      const chunk = furtherReadingChunks[chunkIndex];
      if (chunk.length === 0) continue;

      try {
        await onProgress?.(`Backfilling further readings, batch ${chunkIndex + 1}/${furtherReadingChunks.length}...`);
        const batchReadings = await this.getPerspectiveFurtherReadingsBatch(
          analysisContent,
          chunk,
          results,
          personalityContext,
          authorMemoryContext,
          readerContext
        );
        for (const { key } of chunk) {
          if (batchReadings[key]?.length) {
            furtherReadings[key] = batchReadings[key];
          }
        }
      } catch (error) {
        const warning = `Further reading batch ${chunkIndex + 1} could not be generated: ${this.getErrorMessage(error)}`;
        analysisWarnings.push(warning);
        this.logError(`Further reading batch ${chunkIndex + 1} could not be generated`, error);
      }
    }

    // Validate and complete readings after every batch. This prevents a model
    // from leaking the adjacent perspective's author/work into the current
    // section, and guarantees a useful baseline when a response contains only
    // one suggestion or omits the array entirely.
    for (const { key } of perspectives) {
      const completedReadings = this.completePerspectiveFurtherReadings(key, furtherReadings[key] || [], perspectives);
      if (completedReadings.length > 0) furtherReadings[key] = completedReadings;
    }

    // A model can obey the analysis request while omitting, reshaping, or
    // contaminating a bibliography. Retry only the lenses still below the
    // three-reading minimum, in smaller batches that are easier to complete.
    const incompleteReadings = perspectives.filter(
      ({ key }) => results[key] && (furtherReadings[key]?.length || 0) < 3
    );
    const readingRecoveryChunks = this.chunkArray(incompleteReadings, 3);
    for (let chunkIndex = 0; chunkIndex < readingRecoveryChunks.length; chunkIndex += 1) {
      const chunk = readingRecoveryChunks[chunkIndex];
      if (chunk.length === 0) continue;
      try {
        await onProgress?.(`Recovering incomplete further readings, batch ${chunkIndex + 1}/${readingRecoveryChunks.length}...`);
        const recovered = await this.getPerspectiveFurtherReadingsBatch(
          analysisContent,
          chunk,
          results,
          personalityContext,
          authorMemoryContext,
          readerContext
        );
        for (const { key } of chunk) {
          const merged = this.completePerspectiveFurtherReadings(
            key,
            [...(furtherReadings[key] || []), ...(recovered[key] || [])],
            perspectives
          );
          if (merged.length > 0) furtherReadings[key] = merged;
        }
      } catch (error) {
        const warning = `Further reading recovery batch ${chunkIndex + 1} could not be generated: ${this.getErrorMessage(error)}`;
        analysisWarnings.push(warning);
        this.logError(`Further reading recovery batch ${chunkIndex + 1} could not be generated`, error);
      }
    }

    for (const { key, perspective } of perspectives) {
      if (!results[key]) continue;
      const completed = this.completePerspectiveFurtherReadings(key, furtherReadings[key] || [], perspectives);
      if (completed.length > 0) furtherReadings[key] = completed;
      if (completed.length < 3) {
        analysisWarnings.push(
          `${perspective.title} returned ${completed.length} verified further reading${completed.length === 1 ? '' : 's'} after recovery; omitted or cross-contaminated suggestions were not displayed.`
        );
      }
    }

    if (results.druidic_interpretation) {
      results.druidic_interpretation = this.ensureDruidicBardicCoda(results.druidic_interpretation, analysisContent);
    }

    for (let groupIndex = 0; groupIndex < selectedGroupKeys.length; groupIndex += 1) {
      const groupKey = selectedGroupKeys[groupIndex];
      const group = PERSPECTIVE_GROUPS[groupKey];
      const groupPerspectiveKeys = perspectives
        .filter(({ key, perspective }) => perspective.group === groupKey && !!results[key])
        .map(({ key }) => key);

      if (groupPerspectiveKeys.length === 0) continue;

      try {
        await onProgress?.(`Synthesizing ${group?.title || groupKey} lineage (${groupIndex + 1}/${selectedGroupKeys.length})...`);
        const groupSynthesis = await this.getLineageGroupSynthesis(analysisContent, groupKey, groupPerspectiveKeys, results, personalityContext, authorMemoryContext, readerContext);
        if (groupSynthesis) {
          groupSyntheses[groupKey] = groupSynthesis;
        }
      } catch (error) {
        const warning = `${group?.title || groupKey} lineage synthesis could not be generated: ${this.getErrorMessage(error)}`;
        analysisWarnings.push(warning);
        this.logError(`${group?.title || groupKey} lineage synthesis could not be generated`, error);
      }
    }

    await onProgress?.('Synthesizing the full analysis and three proposed goals...');
    const synthesis = await this.getWholeAnalysisSynthesis(analysisContent, selectedGroupKeys, results, groupSyntheses, personalityContext, authorMemoryContext, readerContext, dateContext);
    let inspirationalSong: InspirationalSong | null = null;
    if (this.settings.generateInspirationalSong) {
      try {
        await onProgress?.('Composing an inspirational song sketch...');
        const songResult = await this.getInspirationalSong(
          analysisContent,
          results,
          groupSyntheses,
          synthesis.philosophicalReaccumulation,
          personalityContext,
          authorMemoryContext,
          readerContext
        );
        inspirationalSong = songResult.song;
        if (songResult.warning) {
          analysisWarnings.push(songResult.warning);
        }
      } catch (error) {
        const warning = `Inspirational song could not be generated: ${this.getErrorMessage(error)}`;
        analysisWarnings.push(warning);
        this.logError('Inspirational song could not be generated', error);
      }
    }
    const authorMemorySummary = this.settings.enableAuthorMemory
      ? synthesis.authorMemorySummary || this.settings.authorMemorySummary
      : '';

    if (this.settings.enableAuthorMemory && authorMemorySummary) {
      await this.queueAuthorMemorySummaryUpdate(authorMemorySummary);
    }

    return {
      perspectives: results,
      furtherReadings,
      perspectiveSongs: {},
      groupSyntheses,
      philosophicalReaccumulation: synthesis.philosophicalReaccumulation,
      inspirationalSong,
      authorMemorySummary,
      goalSuggestions: [],
      analysisWarnings
    };
  }

  isSystemicAIRequestError(error: unknown): boolean {
    if (!error || typeof error !== 'object') return false;
    const requestError = error as AIRequestError;
    return (requestError.provider === 'openai' || requestError.provider === 'ollama')
      && typeof requestError.status === 'number'
      && requestError.status >= 400
      && requestError.status < 500;
  }

  chunkArray<T>(items: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let index = 0; index < items.length; index += size) {
      chunks.push(items.slice(index, index + size));
    }
    return chunks;
  }

  parseJsonObject(rawContent: string): Record<string, unknown> {
    const trimmed = rawContent.trim().replace(/^\uFEFF/, '');
    const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i)?.[1]?.trim() || trimmed;
    const objectStart = fenced.indexOf('{');
    const objectEnd = fenced.lastIndexOf('}');
    const extracted = objectStart !== -1 && objectEnd > objectStart
      ? fenced.slice(objectStart, objectEnd + 1)
      : fenced;
    const withoutTrailingCommas = extracted.replace(/,\s*([}\]])/g, '$1');
    const quotedBareKeys = withoutTrailingCommas.replace(/([{,]\s*)([A-Za-z_][A-Za-z0-9_-]*)(\s*:)/g, '$1"$2"$3');
    const inferredMissingCommas = quotedBareKeys.replace(
      /(\}|\]|\btrue\b|\bfalse\b|\bnull\b|"[^"]*"|-?\d+(?:\.\d+)?)(\s*)("[A-Za-z_][A-Za-z0-9_-]*"\s*:)/g,
      '$1,$2$3'
    );
    const closedJson = this.closeJsonCandidate(inferredMissingCommas).replace(/,\s*([}\]])/g, '$1');
    const candidates = [trimmed, fenced, extracted, withoutTrailingCommas, quotedBareKeys, inferredMissingCommas, closedJson];
    let lastError: unknown = null;

    for (const candidate of candidates) {
      try {
        const parsed = JSON.parse(candidate) as unknown;
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return parsed as Record<string, unknown>;
        }
      } catch (error) {
        lastError = error;
      }
    }

    throw lastError instanceof Error ? lastError : new Error('Could not parse JSON response');
  }

  parseJsonObjectOrNull(rawContent: string): Record<string, unknown> | null {
    try {
      return this.parseJsonObject(rawContent);
    } catch (error) {
      this.logError('Could not parse JSON response', error);
      return null;
    }
  }

  stripResponseFences(rawContent: string): string {
    const trimmed = rawContent.trim().replace(/^\uFEFF/, '');
    return trimmed.match(/^```(?:json|markdown|md)?\s*([\s\S]*?)\s*```$/i)?.[1]?.trim() || trimmed;
  }

  normalizePerspectiveLookupKey(value: string): string {
    return value.toLowerCase().replace(/[^a-z0-9]+/g, '');
  }

  extractGeneratedText(value: unknown, seen = new WeakSet<object>()): string {
    if (typeof value === 'string') return value.trim();
    if (Array.isArray(value)) {
      for (const item of value) {
        const text = this.extractGeneratedText(item, seen);
        if (text) return text;
      }
      return '';
    }
    if (!value || typeof value !== 'object') return '';
    if (seen.has(value)) return '';
    seen.add(value);
    const record = value as Record<string, unknown>;
    for (const field of [
      'analysis',
      'content',
      'text',
      'response',
      'interpretation',
      'summary',
      'body',
      'markdown',
      'message',
      'output',
      'result',
      'value'
    ]) {
      const text = this.extractGeneratedText(record[field], seen);
      if (text) return text;
    }
    return '';
  }

  getPerspectiveMatchLabels(value: unknown, seen = new WeakSet<object>()): string[] {
    if (typeof value === 'string') return [value];
    if (Array.isArray(value)) {
      return value.flatMap((item) => this.getPerspectiveMatchLabels(item, seen));
    }
    if (!value || typeof value !== 'object') return [];
    if (seen.has(value)) return [];
    seen.add(value);

    const record = value as Record<string, unknown>;
    const labels: string[] = [];
    for (const field of [
      'key',
      'perspective',
      'perspective_key',
      'perspectiveKey',
      'title',
      'name',
      'id',
      'frame',
      'frame_key',
      'frameKey',
      'label'
    ]) {
      labels.push(...this.getPerspectiveMatchLabels(record[field], seen));
    }
    return labels.filter(Boolean);
  }

  findPerspectiveAnalysisText(
    source: unknown,
    wanted: Set<string>,
    seen = new WeakSet<object>()
  ): string {
    if (Array.isArray(source)) {
      for (const item of source) {
        const text = this.findPerspectiveAnalysisText(item, wanted, seen);
        if (text) return text;
      }
      return '';
    }

    if (!source || typeof source !== 'object') return '';
    if (seen.has(source)) return '';
    seen.add(source);

    const record = source as Record<string, unknown>;
    const labels = this.getPerspectiveMatchLabels(record);
    if (labels.some((label) => wanted.has(this.normalizePerspectiveLookupKey(label)))) {
      const text = this.extractGeneratedText(record);
      if (text) return text;
    }

    for (const [entryKey, value] of Object.entries(record)) {
      if (wanted.has(this.normalizePerspectiveLookupKey(entryKey))) {
        const text = this.extractGeneratedText(value);
        if (text) return text;
      }
    }

    for (const value of Object.values(record)) {
      const text = this.findPerspectiveAnalysisText(value, wanted, seen);
      if (text) return text;
    }

    return '';
  }

  extractPerspectiveAnalysis(
    source: unknown,
    key: string,
    perspective: PerspectiveDefinition
  ): string {
    const wanted = new Set([
      this.normalizePerspectiveLookupKey(key),
      this.normalizePerspectiveLookupKey(perspective.title)
    ]);
    return this.findPerspectiveAnalysisText(source, wanted);
  }

  getRawPerspectiveHeadingKey(
    line: string,
    perspectives: { key: string; perspective: PerspectiveDefinition }[]
  ): string | null {
    const heading = line
      .trim()
      .replace(/^#{1,6}\s+/, '')
      .replace(/^\d+[.)]\s+/, '')
      .replace(/^\*\*(.*?)\*\*:?\s*$/, '$1')
      .replace(/:$/, '')
      .trim();
    if (!heading || heading.length > 180) return null;

    const normalizedHeading = this.normalizePerspectiveLookupKey(heading);
    for (const { key, perspective } of perspectives) {
      const normalizedKey = this.normalizePerspectiveLookupKey(key);
      const normalizedTitle = this.normalizePerspectiveLookupKey(perspective.title);
      const normalizedAliases = (PERSPECTIVE_HEADING_ALIASES[key] || [])
        .map((alias) => this.normalizePerspectiveLookupKey(alias));

      if (
        normalizedHeading === normalizedKey ||
        normalizedHeading === normalizedTitle ||
        normalizedAliases.some((alias) => normalizedHeading === alias)
      ) {
        return key;
      }
    }

    const perspectiveKey = this.getPerspectiveKeyForHeading(heading);
    return perspectiveKey && perspectives.some(({ key }) => key === perspectiveKey)
      ? perspectiveKey
      : null;
  }

  extractRawPerspectiveAnalyses(
    rawContent: string,
    perspectives: { key: string; perspective: PerspectiveDefinition }[]
  ): Record<string, string> {
    const text = this.stripResponseFences(rawContent).trim();
    if (!text) return {};

    const lines = text.split(/\r?\n/);
    const sections: { key: string; startLine: number; endLine: number }[] = [];

    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index].trim();
      if (!line) continue;

      const key = this.getRawPerspectiveHeadingKey(line, perspectives);
      if (!key) continue;

      const previous = sections[sections.length - 1];
      if (previous) previous.endLine = index;
      sections.push({ key, startLine: index + 1, endLine: lines.length });
    }

    const results: Record<string, string> = {};
    for (const section of sections) {
      const body = lines.slice(section.startLine, section.endLine).join('\n').trim();
      if (body && !results[section.key]) {
        results[section.key] = body;
      }
    }

    if (Object.keys(results).length === 0 && perspectives.length > 0) {
      results[perspectives[0].key] = text;
    }

    return results;
  }

  closeJsonCandidate(candidate: string): string {
    let result = candidate.trim();
    const stack: string[] = [];
    let inString = false;
    let escaped = false;

    for (const char of result) {
      if (inString) {
        if (escaped) {
          escaped = false;
        } else if (char === '\\') {
          escaped = true;
        } else if (char === '"') {
          inString = false;
        }
        continue;
      }

      if (char === '"') {
        inString = true;
      } else if (char === '{' || char === '[') {
        stack.push(char);
      } else if (char === '}' && stack[stack.length - 1] === '{') {
        stack.pop();
      } else if (char === ']' && stack[stack.length - 1] === '[') {
        stack.pop();
      }
    }

    if (inString) {
      result += '"';
    }

    for (let index = stack.length - 1; index >= 0; index -= 1) {
      result += stack[index] === '{' ? '}' : ']';
    }

    return result;
  }

  async prepareJournalContentForAnalysis(content: string, onProgress?: AnalysisProgressCallback): Promise<string> {
    if (!this.hasAIProviderConfigured()) throw new Error(this.getAIProviderSetupNotice());
    const maxDirectAnalysisChars = 12000;
    if (content.length <= maxDirectAnalysisChars) return content;

    await onProgress?.('Creating a compact analysis brief for this long journal entry...');
    try {
      const rawContent = await this.createAIChatCompletion({
        response_format: { type: 'json_object' },
        max_tokens: 2500,
        messages: [
          {
            role: 'system',
            content: 'You prepare faithful analysis briefs for long journal entries. Return valid JSON only.'
          },
          {
            role: 'user',
            content:
              `Create a compact but specific analysis brief for the journal entry below.\n\n` +
              `Return JSON with key analysis_brief. The brief must preserve concrete events, images, emotional turns, voice, repeated phrases, conflicts, questions, material conditions, relationships, and possible stakes. Do not diagnose. Do not flatten the author's style.\n\n` +
              `Journal entry:\n${content}`
          }
        ]
      });
      if (!rawContent) throw new Error('No analysis brief returned');
      const parsed = this.parseJsonObject(rawContent);
      const brief = typeof parsed.analysis_brief === 'string' ? parsed.analysis_brief.trim() : '';
      if (!brief) throw new Error('Analysis brief was empty');

      return [
        'Long journal entry analysis brief:',
        brief,
        '',
        'Opening excerpt from the original entry:',
        content.slice(0, 3000),
        '',
        'Closing excerpt from the original entry:',
        content.slice(-3000)
      ].join('\n');
    } catch (error) {
      this.logError('Could not create a compact analysis brief', error);
      await onProgress?.('Could not create a long-entry brief; analyzing opening and closing excerpts instead...');
      return [
        'Long journal entry excerpted for analysis because compact briefing failed.',
        '',
        'Opening excerpt:',
        content.slice(0, 6000),
        '',
        'Closing excerpt:',
        content.slice(-6000)
      ].join('\n');
    }
  }

  getReaderContextPrompt(): string {
    const level = ZPD_LEVELS[this.settings.zpdLevel] || ZPD_LEVELS.tertiary_year_2;
    return `Reader zone of proximal development: ${level.label}. ${level.prompt}`;
  }

  getDictionaryModePrompt(): string {
    const mode = DICTIONARY_MODES[this.settings.dictionaryMode] || DICTIONARY_MODES.engage;
    return `Dictionary mode: ${mode.label}. ${mode.prompt}`;
  }

  getOutputLanguagePrompt(): string {
    const language = OUTPUT_LANGUAGES[this.settings.outputLanguage] || OUTPUT_LANGUAGES.english;
    return [
      `Output language: ${language.label}. ${language.prompt}`,
      this.settings.outputLanguage === 'english'
        ? "Use Australian/British English preference where relevant. For the past tense of 'learn', use 'learnt', not 'learned'."
        : '',
      'Keep required JSON property names, enum values, exact perspective keys, file paths, and Markdown link targets exactly as requested by the app.'
    ].filter(Boolean).join(' ');
  }

  normalizeGeneratedEnglishUsage(text: string): string {
    if (!text || this.settings.outputLanguage !== 'english') return text;
    return text.replace(/\blearned\b/g, (match) => {
      if (match === 'LEARNED') return 'LEARNT';
      if (match === 'Learned') return 'Learnt';
      return 'learnt';
    });
  }

  normalizeGeneratedEnglishUsageArray(values: string[]): string[] {
    return values.map((value) => this.normalizeGeneratedEnglishUsage(value));
  }

  normalizeGeneratedEnglishUsageRecord(values: Record<string, string>): Record<string, string> {
    return Object.fromEntries(
      Object.entries(values).map(([key, value]) => [key, this.normalizeGeneratedEnglishUsage(value)])
    );
  }

  normalizeGeneratedFurtherReadings(values: Record<string, string[]>): Record<string, string[]> {
    return Object.fromEntries(
      Object.entries(values).map(([key, entries]) => [key, this.normalizeGeneratedEnglishUsageArray(entries)])
    );
  }

  getFurtherReadingStrings(value: unknown): string[] {
    if (typeof value === 'string') {
      return value
        .split(/\r?\n/)
        .map((item) => item.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim())
        .filter(Boolean)
        .slice(0, 5);
    }
    if (Array.isArray(value)) {
      return value
        .map((item) => {
          if (typeof item === 'string') return item.trim();
          if (!item || typeof item !== 'object') return '';
          const reading = item as Record<string, unknown>;
          const author = typeof reading.author === 'string' ? reading.author.trim() : '';
          const work = typeof reading.work === 'string'
            ? reading.work.trim()
            : (typeof reading.title === 'string' ? reading.title.trim() : '');
          const reason = typeof reading.reason === 'string'
            ? reading.reason.trim()
            : (typeof reading.why === 'string'
              ? reading.why.trim()
              : (typeof reading.relevance === 'string' ? reading.relevance.trim() : ''));
          if (!author || !work) return '';
          return `${author}, ${work}${reason ? ` — ${reason}` : ''}`;
        })
        .filter(Boolean)
        .slice(0, 5);
    }
    if (value && typeof value === 'object') {
      const readingObject = value as Record<string, unknown>;
      for (const key of ['further_readings', 'furtherReadings', 'readings', 'recommendations', 'items']) {
        const readings = this.getFurtherReadingStrings(readingObject[key]);
        if (readings.length > 0) return readings;
      }
    }
    return [];
  }

  getFurtherReadingRecord(parsed: Record<string, unknown>): Record<string, unknown> {
    for (const key of ['further_readings', 'furtherReadings', 'readings', 'recommendations']) {
      const value = parsed[key];
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        return value as Record<string, unknown>;
      }
    }
    return {};
  }

  getPerspectiveReadingMarkers(key: string): string[] {
    const markers: Record<string, string[]> = {
      hermeneutics_perspective: ['hermeneutics', 'hermeneutic', 'schleiermacher', 'dilthey', 'heidegger', 'gadamer', 'ricoeur', 'interpretation', 'understanding'],
      druidic_interpretation: ['druid', 'druidic', 'celtic', 'bard', 'bardic', 'land', 'oral', 'ritual', 'tree', 'seasonal'],
      kierkegaard_existential_faith: ['kierkegaard', 'existential', 'faith', 'anxiety', 'despair', 'inwardness', 'repetition', 'leap'],
      nietzschean_perspective: ['nietzsche', 'genealogy', 'genealogical', 'will to power', 'self-overcoming', 'values', 'ressentiment', 'metamorphosis']
    };
    return markers[key] || [];
  }

  getPerspectiveReadingAuthorMarkers(key: string): string[] {
    const markers: Record<string, string[]> = {
      hermeneutics_perspective: ['schleiermacher', 'dilthey', 'heidegger', 'gadamer', 'ricoeur'],
      druidic_interpretation: ['cunliffe', 'hutton', 'green', 'ollivier'],
      kierkegaard_existential_faith: ['kierkegaard'],
      nietzschean_perspective: ['nietzsche']
    };
    return markers[key] || [];
  }

  getPerspectiveReadingExclusionMarkers(
    key: string,
    perspectives: { key: string; perspective: PerspectiveDefinition }[]
  ): string[] {
    const markers: string[] = [];
    for (const item of perspectives) {
      if (item.key === key) continue;
      markers.push(...this.getPerspectiveReadingAuthorMarkers(item.key));
      const title = item.perspective.title.toLowerCase();
      const authorPart = title.split(/'s\b|’s\b/)[0].trim();
      if (authorPart.length >= 5 && !/^(?:the|a|an)\b/.test(authorPart)) markers.push(authorPart);
    }
    return Array.from(new Set(markers.filter(Boolean)));
  }

  sanitizePerspectiveFurtherReadings(
    key: string,
    readings: string[],
    perspectives: { key: string; perspective: PerspectiveDefinition }[] = []
  ): string[] {
    const exclusionMarkers = this.getPerspectiveReadingExclusionMarkers(key, perspectives);
    const currentMarkers = this.getPerspectiveReadingMarkers(key);
    return Array.from(new Set(readings
      .map((reading) => this.normalizeGeneratedEnglishUsage(reading.trim()))
      .filter(Boolean)
      .filter((reading) => {
        const lower = reading.toLowerCase();
        // This is a particularly common contamination pattern: Emerson is a
        // neighbouring nineteenth-century frame, not a hermeneutics reading.
        if (key === 'hermeneutics_perspective' && /\b(?:ralph\s+waldo\s+)?emerson\b|\bself[- ]reliance\b/.test(lower)) return false;
        if (
          exclusionMarkers.some((marker) => lower.includes(marker))
          && !(currentMarkers.length > 0 && currentMarkers.some((marker) => lower.includes(marker)))
        ) return false;
        // When a frame has an explicit vocabulary, discard suggestions that
        // have no traceable relationship to it instead of displaying generic
        // or copied recommendations.
        return currentMarkers.length === 0 || currentMarkers.some((marker) => lower.includes(marker));
      })))
      .slice(0, 5);
  }

  getDefaultPerspectiveFurtherReadings(key: string): string[] {
    const defaults: Record<string, string[]> = {
      hermeneutics_perspective: [
        'Friedrich Schleiermacher, Hermeneutics and Criticism — foundational account of interpretation and the relation between part and whole.',
        'Wilhelm Dilthey, The Rise of Hermeneutics — explains historical understanding and the human sciences.',
        'Martin Heidegger, Being and Time, §§31–34 — shows interpretation as a structure of situated being, not a technique added afterwards.',
        'Hans-Georg Gadamer, Truth and Method — develops historically effected understanding, dialogue, and prejudice.',
        'Paul Ricoeur, Interpretation Theory — connects hermeneutics with text, distanciation, suspicion, and meaning.'
      ],
      druidic_interpretation: [
        'Barry Cunliffe, Druids: A Very Short Introduction — a careful introduction to the evidence and limits of claims about ancient Druids.',
        'Ronald Hutton, Blood and Mistletoe — distinguishes ancient evidence from modern Druidic revival and reconstruction.',
        'Miranda Green, The World of the Druids — surveys ritual, symbolism, and archaeological evidence without treating speculation as fact.',
        'Miranda Aldhouse-Green, Caesar’s Druids — examines classical descriptions and their political and historical contexts.'
      ],
      kierkegaard_existential_faith: [
        'Søren Kierkegaard, Either/Or — explores choice, aesthetic life, ethical commitment, and becoming a self.',
        'Søren Kierkegaard, Fear and Trembling — examines faith, inwardness, anxiety, and the limits of public explanation.',
        'Søren Kierkegaard, The Sickness Unto Death — analyses despair and the task of becoming a self in relation.',
        'Søren Kierkegaard, Works of Love — develops love as a demanding practice rather than a passing feeling.'
      ],
      nietzschean_perspective: [
        'Friedrich Nietzsche, The Birth of Tragedy — introduces the Apollonian/Dionysian tension and the problem of culture.',
        'Friedrich Nietzsche, Beyond Good and Evil — critiques inherited moral categories and examines the will to power.',
        'Friedrich Nietzsche, On the Genealogy of Morality — traces how values arise through conflict, ressentiment, and interpretation.',
        'Friedrich Nietzsche, Thus Spoke Zarathustra — stages self-overcoming, transformation, and the creation of values.'
      ]
    };
    return defaults[key] || [];
  }

  completePerspectiveFurtherReadings(
    key: string,
    readings: string[],
    perspectives: { key: string; perspective: PerspectiveDefinition }[] = []
  ): string[] {
    const clean = this.sanitizePerspectiveFurtherReadings(key, readings, perspectives);
    const defaults = this.sanitizePerspectiveFurtherReadings(key, this.getDefaultPerspectiveFurtherReadings(key), perspectives);
    return Array.from(new Set([...clean, ...defaults])).slice(0, 5);
  }

  ensureDruidicBardicCoda(analysis: string, content: string): string {
    const trimmed = analysis.trim();
    if (!trimmed) return trimmed;
    if (/(?:^|\n)\s*(?:#{1,6}\s*|[*_]+)?bardic\s+(?:coda|poem|speech)\b/i.test(trimmed)) return trimmed;

    const sourceWords = (content.match(/[A-Za-z][A-Za-z'-]{3,}/g) || [])
      .filter((word) => !/^(?:that|with|from|this|have|your|they|them|there|where|when|what|about|still|just|into|then|keep|returning|relation|notices|entry|asks|stayed)$/i.test(word));
    const image = sourceWords[0] || 'oak';
    const motion = sourceWords[1] || 'river';
    const coda = [
      'Bardic Coda',
      `By ${image}, keep the ember bright;`,
      `Let ${motion} carry what the heart can name;`,
      'The old road listens beneath your feet,',
      'And each true step returns a living flame.'
    ].join('\n');
    return `${trimmed}\n\n${coda}`;
  }

  ensureDruidicSongLyrics(song: InspirationalSong, content: string): InspirationalSong {
    if (/(?:^|\n)\s*(?:\[?\s*|[*_]+)?bardic\s+(?:refrain|coda|verse|poem)\b/i.test(song.lyrics)) return song;
    const sourceWords = (content.match(/[A-Za-z][A-Za-z'-]{3,}/g) || [])
      .filter((word) => !/^(?:that|with|from|this|have|your|they|them|there|where|when|what|about|still|just|into|then|keep|returning|relation|notices|entry|asks|stayed)$/i.test(word));
    const image = sourceWords[0] || 'oak';
    const motion = sourceWords[1] || 'river';
    const bardicRefrain = [
      '',
      'Bardic Refrain',
      `By ${image}, I remember;`,
      `Through ${motion}, I return;`,
      'The song becomes a path beneath me,',
      'And every honest footstep burns.'
    ].join('\n');
    return { ...song, lyrics: `${song.lyrics.trim()}${bardicRefrain}` };
  }

  buildFallbackPerspectiveSong(content: string, perspectiveKey: string, interpretation: string): InspirationalSong {
    const base = this.buildFallbackInspirationalSong(content, interpretation);
    const perspective = PERSPECTIVES[perspectiveKey];
    if (perspectiveKey !== 'druidic_interpretation') {
      return {
        ...base,
        title: `${perspective?.title || 'Perspective'} Song`,
        rationale: `A local song sketch was composed from the ${perspective?.title || perspectiveKey} interpretation because the AI response was incomplete. ${base.rationale}`
      };
    }

    const druidicSong: InspirationalSong = {
      ...base,
      title: `${base.title}: A Bardic Refrain`,
      mood: 'earth-held, oral, resilient, renewing',
      rationale: `A local bardic song sketch was composed from the Druidic interpretation because the AI response was incomplete. It keeps land, memory, refrain, and forward movement together without inventing restricted or private ritual knowledge.`,
      hookLine: base.hookLine
    };
    return this.ensureDruidicSongLyrics(druidicSong, content);
  }

  getLocalDateContext(): string {
    const now = new Date();
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'local timezone';
    return [
      `Current local date: ${this.formatDateOnly(now)}`,
      `Current local date and time: ${now.toLocaleString()}`,
      `User timezone: ${timezone}`,
      'All generated goal targetDate values must be in YYYY-MM-DD format and must be today or a future date in the user timezone. Do not use dates before the current local date.'
    ].join('\n');
  }

  async getGroupPerspectiveAnalysis(
    content: string,
    groupKey: string,
    perspectives: { key: string; perspective: PerspectiveDefinition }[],
    personalityContext: string,
    authorMemoryContext: string,
    readerContext: string
  ): Promise<{ perspectives: Record<string, string>; furtherReadings: Record<string, string[]>; groupSynthesis: string }> {
    if (!this.hasAIProviderConfigured()) throw new Error(this.getAIProviderSetupNotice());
    const group = PERSPECTIVE_GROUPS[groupKey];
    const perspectiveList = perspectives
      .map(({ key, perspective }) => `- ${buildPerspectivePromptDescriptor(key, perspective)}`)
      .join('\n');

    const rawContent = await this.createAIChatCompletion({
      response_format: { type: 'json_object' },
      max_tokens: 12000,
      messages: [
        {
          role: 'system',
          content:
            'You are an empathetic interdisciplinary analysis assistant. Return valid JSON only. ' +
            'Teach the analytic frame instead of name-dropping it. Produce useful outputs that can be shown directly in an app.'
        },
        {
          role: 'user',
          content:
            `Analyze the journal entry from every requested perspective in this group.\n\n` +
            `Return JSON with exactly these top-level keys:\n` +
            `- perspectives: an object where each key is the exact perspective key and each value is a string of 220-360 words.\n` +
            `- further_readings: an object where each key is the exact perspective key and each value is an array of 3-5 reading suggestions. Each suggestion should name an author and work, then briefly say why it helps with this frame.\n` +
            `- group_synthesis: a string of 260-420 words that synthesizes this group's individual analyses after they have all been explicated.\n\n` +
            `For each perspective:\n` +
            `- preserve the requested order. The order is intentionally arranged as a rough chronology, moving from earlier traditions toward more recent theories so the reader can see a progression in thought.\n` +
            `- create a synthetic interpretation of the entry through that frame, not a generic psychological reading.\n` +
            `- explain key terms in reader-friendly language and show how the interpretation was built from details, voice, images, tensions, or omissions in the entry.\n` +
            `- include interpretation, implication, likely outcome if the pattern continues, and a precise next step.\n` +
            `- empower the author, but also offer a fair critique where the frame warrants it.\n` +
            `- when a phrase like "pathway", "practice", "boundary", or "agency" appears, explain what it means materially and practically.\n` +
            `- use the supplied tradition, placement, chronology, and lineage markers as situating cues. They are guides to philosophical history, not rigid ownership claims.\n` +
            `- for Aristotle, include Rhetoric where relevant: ethos, pathos, logos, audience, persuasion, demonstration, causes, practical judgment, material conditions, and action.\n` +
            `- for Plato, avoid broad Platonism; show the specific dialectical movement, image, desire, education, appearance, or form being used.\n` +
            `- for self and subjectivity philosophers, distinguish self, person, subject, identity, agency, embodiment, autonomy, continuity, recognition, and responsibility. Teach the philosopher's method through the journal entry rather than turning every frame into ordinary psychology.\n` +
            `- for Gallagher's Pattern Theory of Self, map the entry across embodied, experiential, affective, intersubjective, narrative, extended, ecological, and normative dimensions without reducing the self to one single essence.\n` +
            `- for Australian Indigenous Philosophy Accumulated, respect Aboriginal and Torres Strait Islander knowledges as plural, living, sovereign, and tied to Country. Do not invent sacred or restricted knowledge. Work with public concepts such as Country, kinship, custodianship, relational obligation, story, survival, and settler-colonial pressure.\n` +
            `- for religious, mythic, and pagan interpretations, write comparatively and respectfully. Do not proselytize, pronounce divine judgment, or present one tradition as universally true. Interpret through the tradition's symbols, practices, sacred narratives, ethical tensions, and lived forms of meaning.\n` +
            `- for Druidic Interpretation, end with the exact heading "Bardic Coda" followed by a short bardic poem or brief bardic speech of 2-4 lines that grows from the journal entry and the interpretation you have just given.\n` +
            `- for Pagan Interpretation, you may end with a short seasonal or ritual verse of 2-4 lines when it genuinely fits; do not present invented ritual as historical fact.\n` +
            `- for Marx, Bataille, Fanon, Habermas, Levinas, Nancy, Barad, moral naturalism, Leibniz, quantum theory, and songwriting, make the frame's distinctive method explicit rather than using only familiar keywords. Show what kind of evidence the frame treats as important.\n` +
            `- for Julia Kristeva, include both her psychoanalysis and her philosophy. Explain abjection, the semiotic, the symbolic, maternal borders, intertextuality, foreignness, revolt, and subject formation through concrete details in the entry.\n` +
            `- for Luce Irigaray, include both her philosophy and her psychoanalysis. Explain sexual difference, desire, embodiment, mimicry, speech, maternal relation, and the critique of phallocentric language through concrete details in the entry.\n` +
            `- distinguish psychiatry, psychology, and psychoanalysis. Do not treat psychiatry as derived from psychoanalysis; make their different histories, institutions, evidence, and aims visible when those frames appear.\n` +
            `- for Idiotextual Analysis, attend to singular wording, recurring idiosyncratic phrases, self-made idiom, and if relevant the idea of the idiotext as a uniquely inscribed textual world rather than generic style commentary.\n` +
            `- for Maslow, Montessori, Piaget, and Vygotsky, interpret needs, development, learning, environment, scaffolding, independence, play, and social support as practical conditions, not abstract labels.\n` +
            `- for organisational transformation, connect culture, structure, leadership, resistance, capability, implementation, and sustained change to specific patterns in the entry.\n` +
            `- for Gregory Bateson, interpret communication, feedback loops, learning levels, double binds, relational patterns, and ecology of mind as systems that shape the entry's situation.\n` +
            `- for music songwriting, interpret the entry as potential song material: voice, rhythm, image, emotional arc, refrain, lyric tension, possible structure, and what a listener could feel.\n` +
            `- for Aesthetics, treat the term as contested rather than fixed. Explain whether the frame is operating through sensation (aisthesis), beauty, art, taste, judgment, or the distribution of the sensible, and why that sense fits this entry.\n` +
            `- for quantum theory and Barad, avoid fake scientific certainty. Use quantum concepts carefully as analytic models for measurement, relation, indeterminacy, apparatus, entanglement, and mattering.\n` +
            `- for Tessa Laird's Cinemal, make the frame unmistakable. Ask how the entry could behave like experimental film becoming-animal rather than merely mentioning animals. Work through whichever of these are materially supported: colour-as-animal and iridescence; speed, repetition, pacing, and movement-malady; scratch-and-sniff tactility and the skin/material marks of film; cries, barks, howls, echolocation, polyphony, and territory; camera or mechanical-eye perception; animacy, animation, animism, shimmering, ecological unease, and more-than-human co-authorship. Name at least three Cinemal concepts, tie each to a concrete word, image, rhythm, texture, movement, colour, silence, or sound in the entry, and explain what the lens cannot establish. Do not reduce the frame to generic ecology, animal metaphor, or Deleuzian becoming.\n` +
            `- for cartography and geography, interpret place, scale, orientation, borders, movement, landscape, and omission. Explain how maps and spatial thinking make some relations visible while hiding others.\n` +
            `- for sociology and social research methods, identify social structures, institutions, norms, groups, roles, evidence, ethics, positionality, fieldwork, and what kind of inquiry could test or deepen the interpretation.\n` +
            `- for parental guidance practices, avoid stereotypes. Explain each cultural frame as a situated set of practices and expectations, and compare guidance, care, discipline, autonomy, obligation, kinship, and social belonging materially.\n` +
            `- for legal, engineering, ecological, social-ecological, grounded theory, and autoethnographic frames, make the method visible: show what counts as evidence, what the frame notices, what it misses, and what practical consequence follows.\n` +
            `- avoid stopping early. Return one complete individual analysis for every requested key.\n\n` +
            `${personalityContext}\n\n` +
            `${authorMemoryContext}\n\n` +
            `${readerContext}\n\n` +
            `${this.getDictionaryModePrompt()}\n\n` +
            `${this.getOutputLanguagePrompt()}\n\n` +
            `Perspective group: ${groupKey}: ${group?.title || groupKey} - ${group?.description || ''}\n\n` +
            `Requested perspectives in this group:\n${perspectiveList}\n\n` +
            `Journal entry:\n${content}`
        }
      ]
    });
    if (!rawContent) throw new Error('No analysis returned');

    let parsed: Record<string, unknown>;
    try {
      parsed = this.parseJsonObject(rawContent);
    } catch (error) {
      const rawPerspectives = this.extractRawPerspectiveAnalyses(rawContent, perspectives);
      if (Object.keys(rawPerspectives).length > 0) {
        return {
          perspectives: this.normalizeGeneratedEnglishUsageRecord(rawPerspectives),
          furtherReadings: {},
          groupSynthesis: ''
        };
      }
      throw error;
    }
    const parsedPerspectives = parsed.perspectives && typeof parsed.perspectives === 'object'
      ? parsed.perspectives
      : parsed;
    const results: Record<string, string> = {};

    for (const { key, perspective } of perspectives) {
      const value = this.extractPerspectiveAnalysis(parsedPerspectives, key, perspective);
      if (value) {
        results[key] = key === 'druidic_interpretation'
          ? this.ensureDruidicBardicCoda(value, content)
          : value;
      }
    }

    const parsedFurtherReadings = this.getFurtherReadingRecord(parsed);
    const furtherReadings: Record<string, string[]> = {};

    for (const { key } of perspectives) {
      const value = parsedFurtherReadings[key] ?? parsed[`${key}_further_readings`];
      const readings = this.getFurtherReadingStrings(value);
      if (readings.length > 0) {
        furtherReadings[key] = this.sanitizePerspectiveFurtherReadings(key, readings, perspectives);
      }
    }

    const groupSynthesis = typeof parsed.group_synthesis === 'string'
      ? this.normalizeGeneratedEnglishUsage(parsed.group_synthesis.trim())
      : '';

    return {
      perspectives: this.normalizeGeneratedEnglishUsageRecord(results),
      furtherReadings: this.normalizeGeneratedFurtherReadings(furtherReadings),
      groupSynthesis
    };
  }

  async getChronologicalPerspectiveAnalysis(
    content: string,
    perspectives: { key: string; perspective: PerspectiveDefinition }[],
    personalityContext: string,
    authorMemoryContext: string,
    readerContext: string
  ): Promise<{ perspectives: Record<string, string>; furtherReadings: Record<string, string[]> }> {
    if (!this.hasAIProviderConfigured()) throw new Error(this.getAIProviderSetupNotice());
    const perspectiveList = perspectives
      .map(({ key, perspective }) => `- ${buildPerspectivePromptDescriptor(key, perspective)}`)
      .join('\n');

    const rawContent = await this.createAIChatCompletion({
      response_format: { type: 'json_object' },
      max_tokens: 11000,
      messages: [
        {
          role: 'system',
          content:
            'You are an empathetic interdisciplinary analysis assistant. Return valid JSON only. ' +
            'Teach each analytic frame instead of name-dropping it. Produce useful outputs that can be shown directly in an app.'
        },
        {
          role: 'user',
          content:
            `Analyze the journal entry from every requested perspective in this chronological batch.\n\n` +
            `Return JSON with exactly these top-level keys:\n` +
            `- perspectives: an object where each key is the exact perspective key and each value is a string of 220-360 words.\n` +
            `- further_readings: an object where each key is the exact perspective key and each value is an array of 3-5 reading suggestions. Each suggestion should name an author and work, then briefly say why it helps with this frame.\n\n` +
            `The requested order is strict chronology. Preserve the sequence exactly, even when adjacent perspectives come from different groups. Treat each group title as a lineage marker, not as the primary order.\n\n` +
            `For each perspective:\n` +
            `- create a synthetic interpretation of the entry through that frame, not a generic psychological reading.\n` +
            `- explain key terms in reader-friendly language and show how the interpretation was built from details, voice, images, tensions, or omissions in the entry.\n` +
            `- include interpretation, implication, likely outcome if the pattern continues, and a precise next step.\n` +
            `- empower the author, but also offer a fair critique where the frame warrants it.\n` +
            `- when a phrase like "pathway", "practice", "boundary", or "agency" appears, explain what it means materially and practically.\n` +
            `- for Aristotle, include Rhetoric where relevant: ethos, pathos, logos, audience, persuasion, demonstration, causes, practical judgment, material conditions, and action.\n` +
            `- for Plato, avoid broad Platonism; show the specific dialectical movement, image, desire, education, appearance, or form being used.\n` +
            `- for self and subjectivity philosophers, distinguish self, person, subject, identity, agency, embodiment, autonomy, continuity, recognition, and responsibility. Teach the philosopher's method through the journal entry rather than turning every frame into ordinary psychology.\n` +
            `- use the supplied tradition, placement, chronology, and lineage markers as situating cues. They are guides to philosophical history, not rigid ownership claims.\n` +
            `- for Gallagher's Pattern Theory of Self, map the entry across embodied, experiential, affective, intersubjective, narrative, extended, ecological, and normative dimensions without reducing the self to one single essence.\n` +
            `- for Australian Indigenous Philosophy Accumulated, respect Aboriginal and Torres Strait Islander knowledges as plural, living, sovereign, and tied to Country. Do not invent sacred or restricted knowledge. Work with public concepts such as Country, kinship, custodianship, relational obligation, story, survival, and settler-colonial pressure.\n` +
            `- for religious, mythic, and pagan interpretations, write comparatively and respectfully. Do not proselytize, pronounce divine judgment, or present one tradition as universally true. Interpret through the tradition's symbols, practices, sacred narratives, ethical tensions, and lived forms of meaning.\n` +
            `- for Druidic Interpretation, end with the exact heading "Bardic Coda" followed by a short bardic poem or brief bardic speech of 2-4 lines that grows from the journal entry and the interpretation you have just given.\n` +
            `- for Pagan Interpretation, you may end with a short seasonal or ritual verse of 2-4 lines when it genuinely fits; do not present invented ritual as historical fact.\n` +
            `- for Marx, Bataille, Fanon, Habermas, Levinas, Nancy, Barad, moral naturalism, Leibniz, quantum theory, and songwriting, make the frame's distinctive method explicit rather than using only familiar keywords. Show what kind of evidence the frame treats as important.\n` +
            `- for Julia Kristeva, include both her psychoanalysis and her philosophy. Explain abjection, the semiotic, the symbolic, maternal borders, intertextuality, foreignness, revolt, and subject formation through concrete details in the entry.\n` +
            `- for Luce Irigaray, include both her philosophy and her psychoanalysis. Explain sexual difference, desire, embodiment, mimicry, speech, maternal relation, and the critique of phallocentric language through concrete details in the entry.\n` +
            `- distinguish psychiatry, psychology, and psychoanalysis. Do not treat psychiatry as derived from psychoanalysis; make their different histories, institutions, evidence, and aims visible when those frames appear.\n` +
            `- for Idiotextual Analysis, attend to singular wording, recurring idiosyncratic phrases, self-made idiom, and if relevant the idea of the idiotext as a uniquely inscribed textual world rather than generic style commentary.\n` +
            `- for Maslow, Montessori, Piaget, and Vygotsky, interpret needs, development, learning, environment, scaffolding, independence, play, and social support as practical conditions, not abstract labels.\n` +
            `- for organisational transformation, connect culture, structure, leadership, resistance, capability, implementation, and sustained change to specific patterns in the entry.\n` +
            `- for Gregory Bateson, interpret communication, feedback loops, learning levels, double binds, relational patterns, and ecology of mind as systems that shape the entry's situation.\n` +
            `- for music songwriting, interpret the entry as potential song material: voice, rhythm, image, emotional arc, refrain, lyric tension, possible structure, and what a listener could feel.\n` +
            `- for Aesthetics, treat the term as contested rather than fixed. Explain whether the frame is operating through sensation (aisthesis), beauty, art, taste, judgment, or the distribution of the sensible, and why that sense fits this entry.\n` +
            `- for quantum theory and Barad, avoid fake scientific certainty. Use quantum concepts carefully as analytic models for measurement, relation, indeterminacy, apparatus, entanglement, and mattering.\n` +
            `- for Tessa Laird's Cinemal, make the frame unmistakable. Ask how the entry could behave like experimental film becoming-animal rather than merely mentioning animals. Work through whichever of these are materially supported: colour-as-animal and iridescence; speed, repetition, pacing, and movement-malady; scratch-and-sniff tactility and the skin/material marks of film; cries, barks, howls, echolocation, polyphony, and territory; camera or mechanical-eye perception; animacy, animation, animism, shimmering, ecological unease, and more-than-human co-authorship. Name at least three Cinemal concepts, tie each to a concrete word, image, rhythm, texture, movement, colour, silence, or sound in the entry, and explain what the lens cannot establish. Do not reduce the frame to generic ecology, animal metaphor, or Deleuzian becoming.\n` +
            `- for cartography and geography, interpret place, scale, orientation, borders, movement, landscape, and omission. Explain how maps and spatial thinking make some relations visible while hiding others.\n` +
            `- for sociology and social research methods, identify social structures, institutions, norms, groups, roles, evidence, ethics, positionality, fieldwork, and what kind of inquiry could test or deepen the interpretation.\n` +
            `- for parental guidance practices, avoid stereotypes. Explain each cultural frame as a situated set of practices and expectations, and compare guidance, care, discipline, autonomy, obligation, kinship, and social belonging materially.\n` +
            `- for legal, engineering, ecological, social-ecological, grounded theory, and autoethnographic frames, make the method visible: show what counts as evidence, what the frame notices, what it misses, and what practical consequence follows.\n` +
            `- avoid stopping early. Return one complete individual analysis for every requested key.\n\n` +
            `${personalityContext}\n\n` +
            `${authorMemoryContext}\n\n` +
            `${readerContext}\n\n` +
            `${this.getDictionaryModePrompt()}\n\n` +
            `${this.getOutputLanguagePrompt()}\n\n` +
            `Requested perspectives in strict chronological order:\n${perspectiveList}\n\n` +
            `Journal entry:\n${content}`
        }
      ]
    });
    if (!rawContent) throw new Error('No analysis returned');

    let parsed: Record<string, unknown>;
    try {
      parsed = this.parseJsonObject(rawContent);
    } catch (error) {
      const rawPerspectives = this.extractRawPerspectiveAnalyses(rawContent, perspectives);
      if (Object.keys(rawPerspectives).length > 0) {
        return {
          perspectives: this.normalizeGeneratedEnglishUsageRecord(rawPerspectives),
          furtherReadings: {}
        };
      }
      throw error;
    }
    const parsedPerspectives = parsed.perspectives && typeof parsed.perspectives === 'object'
      ? parsed.perspectives
      : parsed;
    const results: Record<string, string> = {};

    for (const { key, perspective } of perspectives) {
      const value = this.extractPerspectiveAnalysis(parsedPerspectives, key, perspective);
      if (value) {
        results[key] = key === 'druidic_interpretation'
          ? this.ensureDruidicBardicCoda(value, content)
          : value;
      }
    }

    const parsedFurtherReadings = this.getFurtherReadingRecord(parsed);
    const furtherReadings: Record<string, string[]> = {};

    for (const { key } of perspectives) {
      const value = parsedFurtherReadings[key] ?? parsed[`${key}_further_readings`];
      const readings = this.getFurtherReadingStrings(value);
      if (readings.length > 0) {
        furtherReadings[key] = this.sanitizePerspectiveFurtherReadings(key, readings, perspectives);
      }
    }

    return {
      perspectives: this.normalizeGeneratedEnglishUsageRecord(results),
      furtherReadings: this.normalizeGeneratedFurtherReadings(furtherReadings)
    };
  }

  async getLineageGroupSynthesis(
    content: string,
    groupKey: string,
    perspectiveKeys: string[],
    perspectiveAnalyses: Record<string, string>,
    personalityContext: string,
    authorMemoryContext: string,
    readerContext: string
  ): Promise<string> {
    if (!this.hasAIProviderConfigured()) throw new Error(this.getAIProviderSetupNotice());
    const group = PERSPECTIVE_GROUPS[groupKey];
    const analysisList = perspectiveKeys
      .map((key) => {
        const title = PERSPECTIVES[key]?.title || key;
        const excerpt = (perspectiveAnalyses[key] || '').slice(0, 650);
        return `- ${title} (${key}): ${excerpt}`;
      })
      .join('\n');

    const rawContent = await this.createAIChatCompletion({
      max_tokens: 1200,
      messages: [
        {
          role: 'system',
          content:
            'You are an empathetic interdisciplinary analysis assistant. Write directly and do not include a heading.'
        },
        {
          role: 'user',
          content:
            `Synthesize this lineage group after the individual analyses have already been explicated.\n\n` +
            `Write 260-420 words. Chronology is the primary order of the whole analysis; this synthesis should use the group as a secondary lineage marker. Show how the perspectives in this group speak to one another, what they collectively reveal about the journal entry, where they disagree, what they make visible, what they miss, and what practical next movement follows.\n\n` +
            `${personalityContext}\n\n${authorMemoryContext}\n\n${readerContext}\n\n${this.getOutputLanguagePrompt()}\n\n` +
            `Group: ${groupKey}: ${group?.title || groupKey} - ${group?.description || ''}\n\n` +
            `Individual analysis excerpts from this group:\n${analysisList}\n\n` +
            `Journal entry:\n${content.slice(0, 6000)}`
        }
      ]
    });

    return this.normalizeGeneratedEnglishUsage(rawContent.trim());
  }

  async getSingleGeneratedPerspectiveAnalysis(
    content: string,
    key: string,
    perspective: PerspectiveDefinition,
    personalityContext: string,
    authorMemoryContext: string,
    readerContext: string
  ): Promise<{ analysis: string; furtherReadings: string[] }> {
    if (!this.hasAIProviderConfigured()) throw new Error(this.getAIProviderSetupNotice());
    const rawContent = await this.createAIChatCompletion({
      response_format: { type: 'json_object' },
      max_tokens: 2500,
      messages: [
        {
          role: 'system',
          content: 'You are an empathetic interdisciplinary analysis assistant. Return valid JSON only.'
        },
        {
          role: 'user',
          content:
            `The previous batch omitted this perspective. Analyze the journal entry through this exact frame.\n\n` +
            `Return JSON with keys analysis and further_readings.\n` +
            `- analysis must be 220-360 words, teach the frame, explain key terms, interpret the entry, show implications, predict likely outcomes, and give a precise next step.\n` +
            `- further_readings must be an array of 3-5 strings naming author/work and why it helps.\n\n` +
            `If the frame is Aesthetics, treat the term as contested rather than fixed. Explain whether the interpretation turns on sensation, beauty, art, taste, judgment, or the sensible, and why.\n\n` +
            `If the frame is Julia Kristeva, include both her psychoanalysis and her philosophy.\n` +
            `If the frame is Luce Irigaray, include both her philosophy and her psychoanalysis.\n\n` +
            `Distinguish psychiatry, psychology, and psychoanalysis. Do not treat psychiatry as derived from psychoanalysis.\n` +
            `If the frame is Idiotextual Analysis, attend to singular wording, recurring idiosyncratic phrases, self-made idiom, and if relevant the idea of the idiotext as a uniquely inscribed textual world rather than generic style commentary.\n\n` +
            `If the frame is Druidic Interpretation, end with the exact heading "Bardic Coda" followed by a short bardic poem or brief bardic speech of 2-4 lines that grows from the journal entry and the interpretation. If the frame is Pagan Interpretation, a short seasonal or ritual verse may be added when it genuinely fits, without presenting invented ritual as historical fact.\n\n` +
            `${personalityContext}\n\n${authorMemoryContext}\n\n${readerContext}\n\n` +
            `${this.getDictionaryModePrompt()}\n\n${this.getOutputLanguagePrompt()}\n\n` +
            `Perspective: ${buildPerspectivePromptDescriptor(key, perspective)}\n\n` +
            `Journal entry:\n${content}`
        }
      ]
    });
    if (!rawContent) return { analysis: '', furtherReadings: [] };
    const parsed = this.parseJsonObjectOrNull(rawContent);
    if (!parsed) {
      return {
        analysis: this.normalizeGeneratedEnglishUsage(this.stripResponseFences(rawContent)),
        furtherReadings: []
      };
    }
    const analysis = typeof parsed.analysis === 'string'
      ? this.normalizeGeneratedEnglishUsage(parsed.analysis.trim())
      : this.normalizeGeneratedEnglishUsage(this.extractPerspectiveAnalysis(parsed, key, perspective));
    const rawFallback = this.stripResponseFences(rawContent).trim();
    const fallbackAnalysis = analysis || (rawFallback.startsWith('{') ? '' : this.normalizeGeneratedEnglishUsage(rawFallback));
    const resolvedAnalysis = key === 'druidic_interpretation' && fallbackAnalysis
      ? this.ensureDruidicBardicCoda(fallbackAnalysis, content)
      : fallbackAnalysis;
    const furtherReadings = this.normalizeGeneratedEnglishUsageArray(
      this.getFurtherReadingStrings(parsed.further_readings ?? parsed.furtherReadings ?? parsed.readings)
    );
    return { analysis: resolvedAnalysis, furtherReadings };
  }

  async getPerspectiveFurtherReadingsBatch(
    content: string,
    perspectives: { key: string; perspective: PerspectiveDefinition }[],
    perspectiveAnalyses: Record<string, string>,
    personalityContext: string,
    authorMemoryContext: string,
    readerContext: string
  ): Promise<Record<string, string[]>> {
    if (!this.hasAIProviderConfigured()) throw new Error(this.getAIProviderSetupNotice());
    const perspectiveList = perspectives
      .map(({ key, perspective }) => {
        const analysisExcerpt = (perspectiveAnalyses[key] || '').slice(0, 800);
        return `- ${buildPerspectivePromptDescriptor(key, perspective)}\n  Existing analysis excerpt: ${analysisExcerpt}`;
      })
      .join('\n');

    const rawContent = await this.createAIChatCompletion({
      response_format: { type: 'json_object' },
      max_tokens: 5000,
      messages: [
        {
          role: 'system',
          content: 'You are an interdisciplinary reading guide. Return valid JSON only.'
        },
        {
          role: 'user',
          content:
            `Generate only the missing further reading suggestions for these already-completed analyses.\n\n` +
            `Return JSON with exactly one top-level key: further_readings.\n` +
            `- further_readings must be an object where each key is the exact perspective key and each value is an array of 3-5 reading suggestions.\n` +
            `- Each suggestion should name an author and work, then briefly say why it helps with this frame.\n` +
            `- Make the readings specific to the exact analytic frame, not general theory reading. Do not copy a reading from an adjacent requested perspective. For example, do not put Ralph Waldo Emerson under Hermeneutics merely because Emerson appears nearby in the historical sequence.\n` +
            `- Use the existing analysis excerpt to infer which canonical or especially useful texts fit that lens.\n\n` +
            `${personalityContext}\n\n${authorMemoryContext}\n\n${readerContext}\n\n${this.getOutputLanguagePrompt()}\n\n` +
            `Requested perspectives needing further readings:\n${perspectiveList}\n\n` +
            `Journal entry:\n${content}`
        }
      ]
    });
    if (!rawContent) return {};

    const parsed = this.parseJsonObjectOrNull(rawContent);
    if (!parsed) return {};
    const parsedFurtherReadings = this.getFurtherReadingRecord(parsed);
    const furtherReadings: Record<string, string[]> = {};

    for (const { key } of perspectives) {
      const value = parsedFurtherReadings[key] ?? parsed[`${key}_further_readings`];
      const readings = this.getFurtherReadingStrings(value);
      if (readings.length > 0) {
        furtherReadings[key] = this.sanitizePerspectiveFurtherReadings(key, readings, perspectives);
      }
    }

    return this.normalizeGeneratedFurtherReadings(furtherReadings);
  }

  async getWholeAnalysisSynthesis(
    content: string,
    selectedGroupKeys: string[],
    perspectives: Record<string, string>,
    groupSyntheses: Record<string, string>,
    personalityContext: string,
    authorMemoryContext: string,
    readerContext: string,
    dateContext: string
  ): Promise<{ philosophicalReaccumulation: string; authorMemorySummary: string }> {
    if (!this.hasAIProviderConfigured()) throw new Error(this.getAIProviderSetupNotice());
    const groupList = selectedGroupKeys
      .map((groupKey) => `- ${groupKey}: ${PERSPECTIVE_GROUPS[groupKey]?.title || groupKey}\n${groupSyntheses[groupKey] || 'No group synthesis returned.'}`)
      .join('\n\n');
    const perspectiveSummaries = Object.entries(perspectives)
      .map(([key, value]) => `- ${key}: ${value.slice(0, 700)}`)
      .join('\n');

    const rawContent = await this.createAIChatCompletion({
      response_format: { type: 'json_object' },
      max_tokens: 4500,
      messages: [
        {
          role: 'system',
          content: 'You are an empathetic interdisciplinary analysis assistant. Return valid JSON only.'
        },
        {
          role: 'user',
          content:
            `Synthesize the completed individual and group analyses of a journal entry.\n\n` +
            `Return JSON with exactly these keys:\n` +
            `- philosophical_reaccumulation: 360-520 words. Iteratively recombine the group syntheses into Philosophy as the first discipline. Treat this as an archeo-genealogical recombination of subdisciplines, theories, and analyses into an overarching philosophical orientation. Include interpretation, critique, implications, likely outcomes, further steps, and imaginative futures.\n` +
            `- author_memory_summary: under 220 words, updating enduring patterns, strengths, values, risks, supports, and recurring concerns.\n\n` +
            `${personalityContext}\n\n${authorMemoryContext}\n\n${readerContext}\n\n${dateContext}\n\n` +
            `${this.getOutputLanguagePrompt()}\n\n` +
            `Group syntheses:\n${groupList}\n\n` +
            `Individual analysis excerpts:\n${perspectiveSummaries}\n\n` +
            `Journal entry:\n${content}`
        }
      ]
    });
    if (!rawContent) {
      return { philosophicalReaccumulation: '', authorMemorySummary: this.settings.authorMemorySummary };
    }

    const parsed = this.parseJsonObjectOrNull(rawContent);
    if (!parsed) {
      return {
        philosophicalReaccumulation: this.normalizeGeneratedEnglishUsage(this.stripResponseFences(rawContent)),
        authorMemorySummary: this.settings.authorMemorySummary
      };
    }
    const philosophicalReaccumulation = typeof parsed.philosophical_reaccumulation === 'string'
      ? this.normalizeGeneratedEnglishUsage(parsed.philosophical_reaccumulation.trim())
      : '';
    const authorMemorySummary = typeof parsed.author_memory_summary === 'string'
      ? this.normalizeGeneratedEnglishUsage(parsed.author_memory_summary.trim())
      : this.settings.authorMemorySummary;

    return { philosophicalReaccumulation, authorMemorySummary };
  }

  async generateGoalSuggestionsFromAnalysis(
    content: string,
    analysis: AnalysisPayload,
    sourceAnalysisPath: string = ''
  ): Promise<GoalSuggestion[]> {
    if (!this.hasAIProviderConfigured()) throw new Error(this.getAIProviderSetupNotice());

    const selectedGroupKeys = Object.keys(analysis.groupSyntheses);
    const groupList = selectedGroupKeys.length > 0
      ? selectedGroupKeys
          .map((groupKey) => `- ${groupKey}: ${PERSPECTIVE_GROUPS[groupKey]?.title || groupKey}\n${analysis.groupSyntheses[groupKey] || 'No group synthesis returned.'}`)
          .join('\n\n')
      : 'No group syntheses available.';
    const perspectiveSummaries = Object.entries(analysis.perspectives)
      .map(([key, value]) => `- ${key}: ${value.slice(0, 700)}`)
      .join('\n');
    const personalityContext = this.getPersonalityContextForAI();
    const authorMemoryContext = this.getAuthorMemoryContextForAI();
    const readerContext = this.getReaderContextPrompt();
    const dateContext = this.getLocalDateContext();

    const rawContent = await this.createAIChatCompletion({
      response_format: { type: 'json_object' },
      max_tokens: 2500,
      messages: [
        {
          role: 'system',
          content: 'You are an empathetic interdisciplinary analysis assistant. Return valid JSON only.'
        },
        {
          role: 'user',
          content:
            `Using the completed journal analyses below, generate goals only when explicitly requested.\n\n` +
            `Return JSON with exactly one top-level key:\n` +
            `- goal_suggestions: exactly 3 objects with keys title, description, category, targetDate, milestones, sourcePerspectives.\n\n` +
            `These must synthesize the whole gamut of analytic frames into the three most salient next steps. Categories must be one of: ${Object.keys(GOAL_CATEGORIES).join(', ')}. targetDate must be YYYY-MM-DD and must be today or later in the user's timezone. When suggesting a form of activity, include concrete real-life examples of that form, such as types of groups, everyday actions, practices, scenes, public activities, mutual aid settings, study circles, creative routines, community organisations, or other realistic examples relevant to the journal entry. Mention other possible goals inside the descriptions as smaller intimations, not as extra goal objects.\n\n` +
            `${personalityContext}\n\n${authorMemoryContext}\n\n${readerContext}\n\n${dateContext}\n\n` +
            `${this.getOutputLanguagePrompt()}\n\n` +
            `Group syntheses:\n${groupList}\n\n` +
            `Individual analysis excerpts:\n${perspectiveSummaries}\n\n` +
            `Journal entry:\n${content}`
        }
      ]
    });
    if (!rawContent) return [];
    const parsed = this.parseJsonObjectOrNull(rawContent);
    if (!parsed) return [];
    return this.parseGoalSuggestions(parsed.goal_suggestions)
      .slice(0, 3)
      .map((goal) => ({
        ...goal,
        sourceAnalysisPath: goal.sourceAnalysisPath || sourceAnalysisPath
      }));
  }

  async getInspirationalSong(
    content: string,
    perspectives: Record<string, string>,
    groupSyntheses: Record<string, string>,
    philosophicalReaccumulation: string,
    personalityContext: string,
    authorMemoryContext: string,
    readerContext: string
  ): Promise<{ song: InspirationalSong | null; warning?: string }> {
    if (!this.hasAIProviderConfigured()) throw new Error(this.getAIProviderSetupNotice());

    const perspectiveSummaries = Object.entries(perspectives)
      .slice(0, 24)
      .map(([key, value]) => `- ${key}: ${value.slice(0, 320)}`)
      .join('\n');
    const synthesisSummaries = Object.entries(groupSyntheses)
      .map(([key, value]) => `- ${PERSPECTIVE_GROUPS[key]?.title || key}: ${value.slice(0, 320)}`)
      .join('\n');
    const craftRequirements = this.getSongwritingCraftRequirements();

    const rawContent = await this.createAIChatCompletion({
      response_format: { type: 'json_object' },
      max_tokens: 2200,
      messages: [
        {
          role: 'system',
          content: 'You create original, singable songs from private journal material and reflective interpretations. Return valid JSON only.'
        },
        {
          role: 'user',
          content:
            `Create an original, singable lyric from this private journal entry and its completed Deleometer readings.\n\n` +
            `Return JSON with exactly these keys:\n` +
            `- title: short song title.\n` +
            `- rationale: 60-120 words describing the song's emotional and musical approach and how it grows from the entry.\n` +
            `- mood: a short phrase such as "steady, luminous, determined".\n` +
            `- tempo_bpm: integer from 72 to 124.\n` +
            `- key_center: one of C, D, Eb, E, F, G, A, or Bb.\n` +
            `- scale_mode: major. Inspirational songs must have a clear major-key centre and an uplifting harmonic destination.\n` +
            `- chord_progression: array of exactly 4 coherent chord symbols. Roots may include # or b and qualities may be m, dim, sus2, or sus4, for example ["D", "A", "Bm", "G"]. Keep the chords diatonic to the named major key and make the progression feel as though it can resolve home.\n` +
            `- motif_degrees: array of exactly 8 integers from 1 to 7.\n` +
            `- hook_line: one memorable, encouraging line under 14 words.\n` +
            `- lyrics: an original song of roughly 20-32 lines with clearly labelled verses, a chorus or refrain, and a bridge or contrasting section when it strengthens the emotional turn.\n\n` +
            `${craftRequirements}\n\n` +
            `Do not imitate or name a living artist. Do not diagnose, prescribe, or claim hidden truth. Preserve privacy by avoiding unnecessary identifying details. Keep the song grounded in the author's actual language, images, tensions, and material situation. It may be hopeful, unresolved, fierce, tender, comic, grieving, or ambivalent as the entry requires; do not force positivity, become saccharine, preachy, or falsely triumphant.\n` +
            `If a Druidic reading is present, favour an oral bardic quality, land imagery, memory, and refrain. If a Pagan reading is present, a seasonal or ritual cadence may be used without presenting invented ritual as historical fact.\n\n` +
            `${personalityContext}\n\n${authorMemoryContext}\n\n${readerContext}\n\n${this.getOutputLanguagePrompt()}\n\n` +
            `Philosophy re-accumulation:\n${philosophicalReaccumulation}\n\n` +
            `Group syntheses:\n${synthesisSummaries}\n\n` +
            `Selected individual analysis excerpts:\n${perspectiveSummaries}\n\n` +
            `Journal entry excerpt:\n${content.slice(0, 5000)}`
        }
      ]
    });
    if (!rawContent) {
      return {
        song: this.buildFallbackInspirationalSong(content, philosophicalReaccumulation),
        warning: 'Inspirational song used a local fallback because the AI returned no song payload.'
      };
    }

    try {
      const parsedSong = this.parseInspirationalSong(
        this.parseJsonObject(rawContent),
        philosophicalReaccumulation,
        content
      );
      if (parsedSong) {
        const resolvedSong = this.resolveInspirationalSongHarmony(parsedSong);
        const qualityIssues = this.getSongLyricQualityIssues(resolvedSong, content);
        if (qualityIssues.length === 0) return { song: resolvedSong };

        const repairedSong = await this.repairInspirationalSong(
          resolvedSong,
          content,
          philosophicalReaccumulation,
          qualityIssues
        );
        if (repairedSong) return { song: repairedSong };

        return {
          song: this.buildFallbackInspirationalSong(content, philosophicalReaccumulation),
          warning: `The first AI lyric was replaced because it failed the song-quality check: ${qualityIssues.join('; ')}.`
        };
      }
    } catch (error) {
      this.logError('Could not parse inspirational song response', error);
    }

    return {
      song: this.buildFallbackInspirationalSong(content, philosophicalReaccumulation),
      warning: 'Inspirational song used a local fallback because the AI song payload was incomplete.'
    };
  }

  getSongwritingCraftRequirements(): string {
    return [
      'Write a song rather than a prose summary broken into short lines.',
      'Build an emotional sequence: open in a concrete scene, develop a conflict or desire, turn somewhere new, and let the chorus earn its lift.',
      'Use at least three specific sensory, material, spatial, or verbal details from the journal entry. Do not merely list the entry’s themes.',
      'Give the verses distinct work to do. Verse 2 must change the situation, perspective, image, or stakes rather than paraphrasing Verse 1.',
      'Make the chorus concise, melodic, and memorable. Repetition belongs mainly in the hook or chorus; do not recycle complete verse lines.',
      'Vary line length and stress naturally enough to sing aloud. Prefer strong verbs, concrete nouns, internal echo, and surprising but intelligible images.',
      'Inspiration must come from agency, connection, candour, humour, survival, desire, or a credible opening—not automatic sunshine or empty reassurance.',
      'Avoid stock AI-song phrases and their close variants, including “I carried the weight”, “I carried the weather”, “rise from the ashes”, “through the darkness”, “find my way”, “the storm will pass”, “brighter day”, “one step at a time”, “I won’t break”, and “keep moving”.',
      'Do not begin several lines with the same phrase or make most lines begin with “I”.',
      'Before returning the JSON, silently replace any line that could be pasted unchanged into a song about an unrelated journal entry.'
    ].join('\n');
  }

  getSongEntryAnchorWords(content: string): string[] {
    const stopWords = new Set([
      'about', 'after', 'again', 'also', 'always', 'analysis', 'another', 'author', 'because', 'before',
      'being', 'could', 'does', 'entry', 'every', 'feeling', 'felt', 'from', 'have', 'having', 'journal',
      'might', 'more', 'myself', 'other', 'really', 'should', 'some', 'something', 'still', 'their', 'them',
      'then', 'there', 'these', 'they', 'thing', 'think', 'this', 'those', 'through', 'today', 'very', 'want',
      'wanted', 'were', 'what', 'when', 'where', 'which', 'while', 'with', 'would', 'your'
    ]);
    const words = content.match(/[A-Za-z][A-Za-z'-]{3,}/g) || [];
    const anchors: string[] = [];
    const seen = new Set<string>();
    for (const word of words) {
      const normalized = word.toLowerCase().replace(/^['-]+|['-]+$/g, '');
      if (!normalized || stopWords.has(normalized) || seen.has(normalized)) continue;
      seen.add(normalized);
      anchors.push(normalized);
      if (anchors.length >= 12) break;
    }
    return anchors;
  }

  getSongLyricQualityIssues(song: InspirationalSong, content: string): string[] {
    const issues: string[] = [];
    const lyric = song.lyrics.trim();
    const stockPatterns = [
      /\bi carried the weight\b/i,
      /\bi carried the weather\b/i,
      /\brise from the ashes\b/i,
      /\bthrough the darkness\b/i,
      /\bfind my way\b/i,
      /\bthe storm will pass\b/i,
      /\bbrighter day\b/i,
      /\bone step at a time\b/i,
      /\bi (?:will not|won't) break\b/i,
      /\bkeep moving\b/i
    ];
    if (stockPatterns.some((pattern) => pattern.test(lyric))) {
      issues.push('it relies on a stock AI-song phrase');
    }

    const lines = lyric
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .filter((line) => !/^\[?(?:verse|pre-chorus|chorus|refrain|bridge|outro|coda|final chorus)\b/i.test(line));
    if (lines.length < 14) issues.push('it has too little developed lyric material');

    // A repeated chorus is intentional. Check repetition in the developing verses instead.
    let isChorus = false;
    const developingLines = lyric.split(/\r?\n/).map((line) => line.trim()).filter((line) => {
      if (/^\[?(?:verse|pre-chorus|chorus|refrain|bridge|outro|coda|final chorus)\b/i.test(line)) {
        isChorus = /^\[?(?:chorus|refrain|final chorus)\b/i.test(line);
        return false;
      }
      return !!line && !isChorus;
    });
    const normalizedLines = developingLines.map((line) => line.toLowerCase().replace(/[^a-z0-9' ]+/g, '').replace(/\s+/g, ' ').trim());
    const duplicateCount = normalizedLines.length - new Set(normalizedLines).size;
    if (duplicateCount > 3) issues.push('it repeats too many complete lines');

    const firstPersonStarts = lines.filter((line) => /^(?:i|i'm|i’ve|i'll|my)\b/i.test(line)).length;
    if (lines.length >= 12 && firstPersonStarts / lines.length > 0.55) {
      issues.push('too many lines begin with the same first-person construction');
    }

    const anchors = this.getSongEntryAnchorWords(content);
    const lyricLower = lyric.toLowerCase();
    const groundedAnchors = anchors.filter((anchor) => lyricLower.includes(anchor));
    if (anchors.length >= 3 && groundedAnchors.length < 2) {
      issues.push('it is not grounded in enough distinctive language from the journal entry');
    }

    if (!/(?:^|\n)\s*\[?(?:chorus|refrain)\b/i.test(lyric)) issues.push('it has no identifiable chorus or refrain');
    if (!/(?:^|\n)\s*\[?verse\s*(?:1|one)?\b/i.test(lyric)) issues.push('it has no developed verse structure');
    return issues;
  }

  async repairInspirationalSong(
    song: InspirationalSong,
    content: string,
    philosophicalReaccumulation: string,
    qualityIssues: string[]
  ): Promise<InspirationalSong | null> {
    const rawContent = await this.createAIChatCompletion({
      response_format: { type: 'json_object' },
      max_tokens: 2600,
      messages: [
        {
          role: 'system',
          content: 'You are a rigorous songwriter and lyric editor. Rewrite weak AI lyrics into an original, singable song. Return valid JSON only.'
        },
        {
          role: 'user',
          content:
            `Rewrite the complete song because it failed these quality checks: ${qualityIssues.join('; ')}.\n\n` +
            `Return the same JSON fields as the supplied draft: title, rationale, mood, tempo_bpm, key_center, scale_mode, chord_progression, motif_degrees, hook_line, and lyrics. Rewrite the title, hook, and all lyric sections when necessary; do not patch only one line. Keep scale_mode major and return 20-32 lyric lines.\n\n` +
            `${this.getSongwritingCraftRequirements()}\n\n` +
            `Journal entry:\n${content.slice(0, 6000)}\n\n` +
            `Reflective synthesis:\n${philosophicalReaccumulation.slice(0, 3000)}\n\n` +
            `Rejected draft:\n${JSON.stringify(song)}`
        }
      ]
    });
    if (!rawContent) return null;
    const parsed = this.parseJsonObjectOrNull(rawContent);
    if (!parsed) return null;
    const repaired = this.parseInspirationalSong(parsed, philosophicalReaccumulation, content);
    if (!repaired) return null;
    const resolved = this.resolveInspirationalSongHarmony(repaired);
    return this.getSongLyricQualityIssues(resolved, content).length === 0 ? resolved : null;
  }

  resolveInspirationalSongHarmony(song: InspirationalSong): InspirationalSong {
    if (song.scaleMode === 'major') return song;
    const majorProgressions: Record<string, string[]> = {
      C: ['C', 'G', 'Am', 'F'],
      D: ['D', 'A', 'Bm', 'G'],
      Eb: ['Eb', 'Bb', 'Cm', 'Ab'],
      E: ['E', 'B', 'C#m', 'A'],
      F: ['F', 'C', 'Dm', 'Bb'],
      G: ['G', 'D', 'Em', 'C'],
      A: ['A', 'E', 'F#m', 'D'],
      Bb: ['Bb', 'F', 'Gm', 'Eb']
    };
    const keyCenter = majorProgressions[song.keyCenter] ? song.keyCenter : 'G';
    return {
      ...song,
      keyCenter,
      scaleMode: 'major',
      chordProgression: majorProgressions[keyCenter]
    };
  }

  async getPerspectiveSong(
    content: string,
    perspectiveKey: string,
    interpretation: string
  ): Promise<InspirationalSong> {
    if (!this.hasAIProviderConfigured()) throw new Error(this.getAIProviderSetupNotice());
    const perspective = PERSPECTIVES[perspectiveKey];
    if (!perspective) throw new Error('Unknown analysis perspective');
    const metadata = getPerspectiveMetadata(perspectiveKey, perspective);
    const localFallback = this.buildFallbackPerspectiveSong(content, perspectiveKey, interpretation);
    const craftRequirements = this.getSongwritingCraftRequirements();
    const specialTreatment = perspectiveKey === 'druidic_interpretation'
      ? 'Give the lyric an oral bardic quality with land imagery, memory, musical repetition, and a strong refrain. Include a clearly labelled "Bardic Refrain" or "Bardic Coda" stanza in the lyrics.'
      : perspectiveKey === 'pagan_interpretation'
        ? 'A seasonal or ritual cadence may be used when it genuinely fits, without presenting invented ritual as historical fact.'
        : 'Let this perspective shape the lyric\'s images, structure, emotional movement, and sense of evidence; do not merely name its concepts.';

    const rawContent = await this.createAIChatCompletion({
      response_format: { type: 'json_object' },
      max_tokens: 2400,
      messages: [
        {
          role: 'system',
          content: 'You create original, singable songs from private journal material and one attached Deleometer interpretation. Return valid JSON only.'
        },
        {
          role: 'user',
          content:
            `Create an original, singable lyric from the journal entry and the attached ${perspective.title} interpretation below.\n\n` +
            `Return JSON with exactly these keys:\n` +
            `- title: a short, memorable song title.\n` +
            `- rationale: 60-120 words serving as a style note: explain the emotional and musical approach and how the perspective shaped it.\n` +
            `- mood: a short musical-emotional phrase.\n` +
            `- tempo_bpm: an integer from 72 to 124.\n` +
            `- key_center: one of C, D, Eb, E, F, G, A, or Bb.\n` +
            `- scale_mode: either major or minor.\n` +
            `- chord_progression: exactly 4 musically coherent chord symbols. Roots may include # or b and qualities may be m, dim, sus2, or sus4. Keep the progression consistent with the named key and mode.\n` +
            `- motif_degrees: exactly 8 integers from 1 to 7.\n` +
            `- hook_line: one memorable line under 14 words.\n` +
            `- lyrics: an original song of roughly 20-32 lines with clearly labelled verses, a chorus or refrain, and a bridge or contrasting section when useful.\n\n` +
            `${craftRequirements}\n\n` +
            `Do not imitate or name a living artist. Do not diagnose, prescribe, or claim hidden truth. Preserve privacy by avoiding unnecessary identifying details. Do not force uplift: retain ambiguity, difficulty, humour, anger, grief, desire, or hope as the entry requires.\n` +
            `${specialTreatment}\n\n` +
            `${this.getReaderContextPrompt()}\n\n${this.getOutputLanguagePrompt()}\n\n` +
            `Perspective: ${perspective.title}\n` +
            `Period: ${metadata.chronology || 'See the perspective history'}\n` +
            `Conceptual focus: ${perspective.description}\n` +
            `${metadata.lineage ? `Lineage: ${metadata.lineage}\n` : ''}\n` +
            `Attached interpretation:\n${interpretation}\n\n` +
            `Journal entry:\n${content.slice(0, 12000)}`
        }
      ]
    });
    if (!rawContent) {
      this.logError('The AI returned no perspective-song payload', new Error(perspective.title));
      return localFallback;
    }
    const parsed = this.parseJsonObjectOrNull(rawContent);
    if (!parsed) {
      this.logError('The AI returned an unreadable perspective-song payload', new Error(perspective.title));
      return localFallback;
    }
    const parsedSong = this.parseInspirationalSong(parsed, interpretation, content);
    const song = parsedSong && this.getSongLyricQualityIssues(parsedSong, content).length === 0
      ? parsedSong
      : localFallback;
    return perspectiveKey === 'druidic_interpretation'
      ? this.ensureDruidicSongLyrics(song, content)
      : song;
  }

  parseGoalSuggestions(rawGoalSuggestions: unknown): GoalSuggestion[] {
    return (Array.isArray(rawGoalSuggestions) ? rawGoalSuggestions : [])
      .map((goal): GoalSuggestion | null => {
        if (!goal || typeof goal !== 'object') return null;
        const suggestion = goal as Record<string, unknown>;
        const title = typeof suggestion.title === 'string' ? this.normalizeGeneratedEnglishUsage(suggestion.title.trim()) : '';
        const description = typeof suggestion.description === 'string' ? this.normalizeGeneratedEnglishUsage(suggestion.description.trim()) : '';
        if (!title || !description) return null;

        const category = typeof suggestion.category === 'string' && GOAL_CATEGORIES[suggestion.category]
          ? suggestion.category
          : 'personal_growth';
        const rawTargetDate = typeof suggestion.targetDate === 'string' && suggestion.targetDate.trim()
          ? suggestion.targetDate.trim()
          : '';
        const targetDate = this.isUsableGoalTargetDate(rawTargetDate) ? rawTargetDate : '';
        const milestones = Array.isArray(suggestion.milestones)
          ? this.normalizeGeneratedEnglishUsageArray(
              suggestion.milestones.filter((item): item is string => typeof item === 'string').map((item) => item.trim()).filter(Boolean)
            )
          : [];
        const sourcePerspectives = Array.isArray(suggestion.sourcePerspectives)
          ? suggestion.sourcePerspectives.filter((item): item is string => typeof item === 'string').filter((item) => !!PERSPECTIVES[item])
          : [];

        return { title, description, category, targetDate, milestones, sourcePerspectives };
      })
      .filter((goal): goal is GoalSuggestion => !!goal);
  }

  getSongStringValue(song: Record<string, unknown>, keys: string[]): string {
    for (const key of keys) {
      const value = song[key];
      if (typeof value === 'string' && value.trim()) {
        return this.normalizeGeneratedEnglishUsage(value.trim());
      }
      if (Array.isArray(value)) {
        const joined = value
          .filter((item): item is string => typeof item === 'string')
          .map((item) => item.trim())
          .filter(Boolean)
          .join('\n');
        if (joined) {
          return this.normalizeGeneratedEnglishUsage(joined);
        }
      }
    }
    return '';
  }

  getSongNumberValue(song: Record<string, unknown>, keys: string[]): number | null {
    for (const key of keys) {
      const value = song[key];
      if (typeof value === 'number' && Number.isFinite(value)) return value;
      if (typeof value === 'string') {
        const numeric = Number(value);
        if (Number.isFinite(numeric)) return numeric;
      }
    }
    return null;
  }

  getSongChordProgression(song: Record<string, unknown>): string[] {
    const directKeys = ['chord_progression', 'chordProgression', 'chords'];
    const normalizeChord = (value: string) => value
      .trim()
      .replace(/♭/g, 'b')
      .replace(/♯/g, '#');
    const isSimpleChord = (value: string) => /^[A-G](?:#|b)?(?:m|dim|sus2|sus4)?$/.test(value);
    for (const key of directKeys) {
      const value = song[key];
      if (Array.isArray(value)) {
        const chords = value
          .filter((item): item is string => typeof item === 'string')
          .map(normalizeChord)
          .filter(isSimpleChord)
          .slice(0, 4);
        if (chords.length > 0) return chords;
      }
      if (typeof value === 'string') {
        const chords = (value
          .replace(/♭/g, 'b')
          .replace(/♯/g, '#')
          .match(/[A-G](?:#|b)?(?:dim|sus2|sus4|m)?/g) || [])
          .map(normalizeChord)
          .filter(isSimpleChord)
          .slice(0, 4);
        if (chords.length > 0) return chords;
      }
    }
    return [];
  }

  getSongMotifDegrees(song: Record<string, unknown>): number[] {
    const directKeys = ['motif_degrees', 'motifDegrees', 'motif', 'melody_degrees'];
    for (const key of directKeys) {
      const value = song[key];
      if (Array.isArray(value)) {
        const degrees = value
          .map((item) => typeof item === 'number' ? item : Number(item))
          .filter((item) => Number.isFinite(item))
          .map((item) => Math.max(1, Math.min(7, Math.round(item))))
          .slice(0, 8);
        if (degrees.length > 0) return degrees;
      }
      if (typeof value === 'string') {
        const degrees = value
          .split(/[^0-9]+/)
          .map((item) => Number(item))
          .filter((item) => Number.isFinite(item))
          .map((item) => Math.max(1, Math.min(7, Math.round(item))))
          .slice(0, 8);
        if (degrees.length > 0) return degrees;
      }
    }
    return [];
  }

  buildFallbackInspirationalSong(content: string, philosophicalReaccumulation: string): InspirationalSong {
    const seedText = `${content}\n${philosophicalReaccumulation}`.trim();
    const musicalSeed = this.hashString(seedText || 'A New Chorus');
    const upliftingPresets = [
      { keyCenter: 'C', chords: ['C', 'G', 'Am', 'F'], motif: [1, 3, 5, 6, 5, 3, 2, 1] },
      { keyCenter: 'D', chords: ['D', 'A', 'Bm', 'G'], motif: [1, 2, 3, 5, 6, 5, 3, 2] },
      { keyCenter: 'Eb', chords: ['Eb', 'Bb', 'Cm', 'Ab'], motif: [3, 5, 6, 5, 4, 3, 2, 1] },
      { keyCenter: 'E', chords: ['E', 'B', 'C#m', 'A'], motif: [1, 5, 3, 6, 5, 4, 2, 3] },
      { keyCenter: 'F', chords: ['F', 'C', 'Dm', 'Bb'], motif: [1, 3, 4, 5, 6, 5, 3, 1] },
      { keyCenter: 'G', chords: ['G', 'D', 'Em', 'C'], motif: [1, 2, 5, 3, 6, 5, 2, 1] },
      { keyCenter: 'A', chords: ['A', 'E', 'F#m', 'D'], motif: [1, 3, 5, 3, 2, 6, 5, 1] },
      { keyCenter: 'Bb', chords: ['Bb', 'F', 'Gm', 'Eb'], motif: [5, 3, 1, 2, 3, 5, 6, 5] }
    ];
    const musicalPreset = upliftingPresets[musicalSeed % upliftingPresets.length];
    const anchors = [
      ...this.getSongEntryAnchorWords(content),
      ...this.getSongEntryAnchorWords(philosophicalReaccumulation),
      'threshold',
      'signal',
      'window',
      'rhythm',
      'answer',
      'horizon'
    ].filter((word, index, values) => values.indexOf(word) === index);
    const [anchorA, anchorB, anchorC, anchorD, anchorE, anchorF] = anchors;
    const titleCase = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);
    const titles = [
      `${titleCase(anchorA)} in the Margins`,
      `After ${titleCase(anchorB)}`,
      `${titleCase(anchorA)} / ${titleCase(anchorC)}`,
      `The Shape of ${titleCase(anchorD)}`
    ];
    const hooks = [
      'I am not finished with tomorrow',
      'Let the next honest choice be mine',
      'Turn this room toward what can live',
      'A new chorus starts where I decide'
    ];
    const variation = musicalSeed % 4;
    const title = titles[variation];
    const hookLine = hooks[variation];
    const rationaleSource = philosophicalReaccumulation.trim() || content.trim();
    const rationaleSnippet = rationaleSource
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 240);
    const rationale = this.normalizeGeneratedEnglishUsage(
      `${rationaleSnippet || 'This song stays close to the journal entry and turns difficulty into motion.'} ` +
      `The lyric uses the entry’s own vocabulary as recurring images, gives each verse different dramatic work, and locates inspiration in a credible decision rather than automatic reassurance.`
    );

    const lyricVariations = [
      [
        'Verse 1',
        `“${titleCase(anchorA)}” sat underneath the noise`,
        `“${anchorB}” was the picture I could not shake`,
        'I let the silence finish what it started',
        'Then changed one move the old script could not make',
        '',
        'Pre-Chorus',
        'No borrowed halo, no convenient ending',
        'Just one live nerve, awake and bending',
        '',
        'Chorus',
        hookLine,
        'Put breath behind the words I mean',
        'Let every doubt become a harmony',
        'Loud enough to alter the scene',
        '',
        'Verse 2',
        `Now “${anchorC}” meets “${anchorD}” at the doorway`,
        `“${anchorE}” keeps a pulse beneath the floor`,
        'The room has not become an easy answer',
        'But it is not the same room anymore',
        '',
        'Bridge',
        'The past can keep its facts without directing',
        'Every note that rises from my mouth',
        'Hope is not a slogan or a rescue',
        'It is the sound of choosing something now',
        '',
        'Final Chorus',
        hookLine,
        'Put breath behind the words I mean',
        `Let “${anchorF}” ring against the silence`,
        'Loud enough to alter the scene'
      ].join('\n'),
      [
        'Verse 1',
        `I wrote “${anchorA}” in the margin of the night`,
        `Set “${anchorB}” beside it without disguise`,
        'The easy line arrived and I refused it',
        'A truer rhythm waited underneath',
        '',
        'Pre-Chorus',
        `Between “${anchorC}” and “${anchorD}” something opens`,
        'Small as a breath, stubborn as a beat',
        '',
        'Chorus',
        hookLine,
        'Not because the hard part disappears',
        'Because my voice can change its destination',
        'Because the next note is already here',
        '',
        'Verse 2',
        `“${titleCase(anchorE)}” no longer plays the background`,
        `“${anchorF}” moves forward into sound`,
        'I trade the perfect answer for attention',
        'And find a living tempo on the ground',
        '',
        'Bridge',
        'Leave the polished promises unspoken',
        'Leave a little roughness in the rhyme',
        'What inspires me is not pretending',
        'It is making one clear choice in time',
        '',
        'Final Chorus',
        hookLine,
        'Not because the hard part disappears',
        `Let “${anchorA}” answer “${anchorF}” in the chorus`,
        'The next note is already here'
      ].join('\n'),
      [
        'Verse 1',
        `“${titleCase(anchorA)}” at the table, “${anchorB}” by the door`,
        `“${anchorC}” in the space between the sentences`,
        'I know the shape of going in a circle',
        'So I cut a different entrance in the verse',
        '',
        'Pre-Chorus',
        'Let the bass line hold the contradiction',
        'Let the melody refuse a false resolve',
        '',
        'Chorus',
        hookLine,
        'Give the unfinished part a place to sing',
        'Nothing here is asking for perfection',
        'Only for a change I can begin',
        '',
        'Verse 2',
        `Now “${anchorD}” has a different kind of gravity`,
        `“${anchorE}” turns the angle of the light`,
        `“${anchorF}” is not a verdict but a signal`,
        'And I can answer without calling it all right',
        '',
        'Bridge',
        'Inspiration is the nerve to stay specific',
        'To name the cost and name the opening too',
        'A chorus does not cancel what has happened',
        'It makes a little room for something new',
        '',
        'Final Chorus',
        hookLine,
        'Give the unfinished part a place to sing',
        `Let “${anchorA}” change its meaning in the music`,
        'There is a change I can begin'
      ].join('\n'),
      [
        'Verse 1',
        `The page said “${anchorA}”; the room said “${anchorB}”`,
        `A quiet “${anchorC}” kept time against the wall`,
        'I stopped rehearsing someone else’s answer',
        'And heard the unresolved note underneath it all',
        '',
        'Pre-Chorus',
        'No grand arrival, no miraculous weather',
        'Just the truth with a rhythm of its own',
        '',
        'Chorus',
        hookLine,
        'Let the honest note outlive the fear',
        'What I choose can enter through the music',
        'And make the next part audible from here',
        '',
        'Verse 2',
        `“${titleCase(anchorD)}” takes the harmony off balance`,
        `“${anchorE}” brings the low end into view`,
        `I place “${anchorF}” where the bridge can turn it`,
        'The song gets stronger when the detail stays true',
        '',
        'Bridge',
        'I do not need a victory in neon',
        'I need a line my living voice can hold',
        'Something with enough room for the trouble',
        'And enough desire to make the future bold',
        '',
        'Final Chorus',
        hookLine,
        'Let the honest note outlive the fear',
        `Put “${anchorA}” and “${anchorF}” into motion`,
        'Make the next part audible from here'
      ].join('\n')
    ];

    return {
      title,
      rationale,
      mood: ['luminous, grounded, determined', 'open-hearted, bright, moving', 'warm, resilient, expansive'][musicalSeed % 3],
      tempoBpm: 88 + (musicalSeed % 29),
      keyCenter: musicalPreset.keyCenter,
      scaleMode: 'major',
      chordProgression: musicalPreset.chords,
      motifDegrees: musicalPreset.motif,
      hookLine,
      lyrics: this.normalizeGeneratedEnglishUsage(lyricVariations[variation])
    };
  }

  parseInspirationalSong(rawSong: unknown, philosophicalReaccumulation: string = '', content: string = ''): InspirationalSong | null {
    if (!rawSong || typeof rawSong !== 'object') return null;
    const song = rawSong as Record<string, unknown>;
    const fallback = this.buildFallbackInspirationalSong(content, philosophicalReaccumulation);
    const title = this.getSongStringValue(song, ['title', 'song_title', 'name']);
    const rationale = this.getSongStringValue(song, ['rationale', 'reason', 'summary', 'explanation']);
    const mood = this.getSongStringValue(song, ['mood', 'feeling', 'tone']);
    const hookLine = this.getSongStringValue(song, ['hook_line', 'hookLine', 'hook', 'chorus_hook']);
    const lyrics = this.getSongStringValue(song, ['lyrics', 'lyric', 'verses', 'song_lyrics']);
    const keyCandidate = this.getSongStringValue(song, ['key_center', 'keyCenter', 'key'])
      .replace(/♭/g, 'b')
      .replace(/♯/g, '#');
    const keyCenter = /^[A-G](?:#|b)?$/.test(keyCandidate) ? keyCandidate : '';
    const scaleCandidate = this.getSongStringValue(song, ['scale_mode', 'scaleMode', 'mode']).toLowerCase();
    const scaleMode: 'major' | 'minor' = scaleCandidate === 'minor'
      ? 'minor'
      : (scaleCandidate === 'major' ? 'major' : fallback.scaleMode);
    const rawTempo = this.getSongNumberValue(song, ['tempo_bpm', 'tempoBpm', 'tempo']);
    const tempoBpm = Number.isFinite(rawTempo)
      ? Math.max(72, Math.min(124, Math.round(rawTempo as number)))
      : fallback.tempoBpm;
    const chordProgression = this.getSongChordProgression(song);
    const motifDegrees = this.getSongMotifDegrees(song);

    const resolvedTitle = title || fallback.title;
    const resolvedRationale = rationale || fallback.rationale;
    const resolvedHookLine = hookLine || fallback.hookLine;
    const resolvedLyrics = lyrics || fallback.lyrics;

    if (!resolvedTitle || !resolvedRationale || !resolvedHookLine || !resolvedLyrics) return null;

    return {
      title: resolvedTitle,
      rationale: resolvedRationale,
      mood: mood || fallback.mood,
      tempoBpm,
      keyCenter: keyCenter || fallback.keyCenter,
      scaleMode,
      chordProgression: chordProgression.length === 4 ? chordProgression : fallback.chordProgression,
      motifDegrees: motifDegrees.length === 8 ? motifDegrees : fallback.motifDegrees,
      hookLine: resolvedHookLine,
      lyrics: resolvedLyrics
    };
  }

  async getSinglePerspectiveResponse(
    messages: ConversationMessage[],
    perspective: string,
    contextOverride?: { title?: string; description?: string }
  ): Promise<string> {
    if (!this.hasAIProviderConfigured()) throw new Error(this.getAIProviderSetupNotice());
    const persp = PERSPECTIVES[perspective];
    const authorContext = this.buildAuthorContext();
    const specializationTitle = contextOverride?.title?.trim() || persp?.title || 'reflective analysis';
    const specializationDescription = contextOverride?.description?.trim() || persp?.description || '';
    const systemMessage: AIMessage = {
      role: 'system',
      content: `You are an empathetic analytical companion specializing in ${specializationTitle}. ${specializationDescription}\n\n${this.getReaderContextPrompt()}\n\n${this.getDictionaryModePrompt()}\n\n${this.getOutputLanguagePrompt()}\n\nYou help users explore emotions, thoughts, experiences, contexts, and practical possibilities through this perspective or synthesis. Be warm, insightful, and supportive. Ask thoughtful follow-up questions. Keep responses conversational and under 150 words unless more detail is needed.${authorContext ? `\n\nContext about the journal author:\n${authorContext}` : ''}`
    };
    const conversation: AIMessage[] = messages.map((message) => ({
      role: message.role,
      content: this.prepareTextForAI(message.content)
    }));
    const rawContent = await this.createAIChatCompletion({ messages: [systemMessage, ...conversation] });
    return this.normalizeGeneratedEnglishUsage(rawContent || 'I apologize, I could not generate a response.');
  }

  async getRandomJournalPrompt(): Promise<string> {
    if (!this.hasAIProviderConfigured()) throw new Error(this.getAIProviderSetupNotice());

    const goalStats = this.getGoalStats();
    const activeGoalFiles = goalStats.goals
      .filter((file) => this.app.metadataCache.getFileCache(file)?.frontmatter?.status !== 'completed')
      .slice(0, 8);
    const activeGoals = (await Promise.all(activeGoalFiles.map((file) => this.getGoalFileData(file))))
      .filter((goal): goal is GoalFileData => !!goal)
      .slice(0, 6);
    const recentJournalTitles = this.getJournalStats().recentEntries
      .slice(0, 6)
      .map((file) => this.getFileDisplayName(file.path));
    const goalContext = activeGoals.length > 0
      ? activeGoals
          .map((goal) => {
            const milestoneText = goal.milestones.slice(0, 3).join('; ') || 'No milestones recorded';
            return `- ${goal.title}: ${goal.description || 'No description'}. Milestones: ${milestoneText}`;
          })
          .join('\n')
      : 'No active goals available.';
    const journalContext = recentJournalTitles.length > 0
      ? recentJournalTitles.map((title) => `- ${title}`).join('\n')
      : 'No recent journal entries available.';
    const authorContext = this.buildAuthorContext() || 'No long-term author context available.';
    const preparedGoalContext = this.prepareTextForAI(goalContext);
    const preparedJournalContext = this.prepareTextForAI(journalContext);

    const rawContent = await this.createAIChatCompletion({
      temperature: 1,
      messages: [
        {
          role: 'system',
          content:
            'You generate one reflective journaling prompt at a time. ' +
            'The prompt should feel fresh, specific, emotionally intelligent, and motivating without sounding generic. ' +
            'Return plain text only, no markdown list, no title, no quotation marks.'
        },
        {
          role: 'user',
          content:
            `Create one random but grounded journaling prompt for this author.\n\n` +
            `Use the author context, active goals, milestones, and recent journal themes below. ` +
            `The prompt should help them write something meaningful today, ideally connecting to one or two live goals or milestones when relevant.\n\n` +
            `Requirements:\n` +
            `- 60 to 120 words\n` +
            `- direct second-person voice\n` +
            `- invite reflection, not analysis jargon\n` +
            `- include one concrete angle or scene to write from\n` +
            `- include one optional twist or follow-up question in the same paragraph\n` +
            `- do not mention goals or milestones mechanically\n\n` +
            `${this.getOutputLanguagePrompt()}\n\n` +
            `Author context:\n${authorContext}\n\n` +
            `Active goals:\n${preparedGoalContext}\n\n` +
            `Recent journal titles:\n${preparedJournalContext}`
        }
      ]
    });

    return this.normalizeGeneratedEnglishUsage(
      rawContent.trim() || 'Write about a moment today that quietly echoed one of your deeper goals, and follow that thread until it reveals what you most need right now.'
    );
  }

  async openChatFromSourceNote(sourceFilePath: string, perspectiveKey: string) {
    if (!PERSPECTIVES[perspectiveKey]) {
      throw new Error('Unknown analysis perspective');
    }
    const abstractFile = this.getVaultMarkdownFile(sourceFilePath);
    if (!abstractFile) {
      throw new Error('Source note not found');
    }

    const content = await this.app.vault.read(abstractFile);
    const analysis = this.extractAnalysisPayloadFromNote(content);
    const initialAnalysis = analysis.perspectives[perspectiveKey];
    if (!initialAnalysis) {
      throw new Error('Perspective analysis not found in source note');
    }

    this.pendingChatContext = {
      chatKind: 'perspective',
      perspective: perspectiveKey,
      journalContent: this.getJournalContentBeforeAnalysis(content),
      initialAnalysis,
      sourceFilePath,
      sourceTitle: PERSPECTIVES[perspectiveKey]?.title || perspectiveKey,
      sourceDescription: PERSPECTIVES[perspectiveKey]?.description || ''
    };

    await this.activateAIChatView();
  }

  async createPerspectiveSongFromSourceNote(sourceFilePath: string, perspectiveKey: string) {
    if (!this.hasAIProviderConfigured()) throw new Error(this.getAIProviderSetupNotice());
    if (!PERSPECTIVES[perspectiveKey]) throw new Error('Unknown analysis perspective');
    const sourceFile = this.getVaultMarkdownFile(sourceFilePath);
    if (!sourceFile) throw new Error('Source note not found');
    const content = await this.app.vault.read(sourceFile);
    const analysis = this.extractAnalysisPayloadFromNote(content);
    const interpretation = analysis.perspectives[perspectiveKey];
    if (!interpretation) throw new Error('Perspective analysis not found in source note');
    const perspectiveTitle = PERSPECTIVES[perspectiveKey]?.title || perspectiveKey;
    new Notice(`Writing an original song through ${perspectiveTitle}...`);
    const song = await this.getPerspectiveSong(this.getJournalContentBeforeAnalysis(content), perspectiveKey, interpretation);
    await this.ensurePerspectiveSongFile(sourceFile, perspectiveKey, song);
    analysis.perspectiveSongs[perspectiveKey] = song;
    await this.appendAnalysisToFile(sourceFile, analysis);
    new Notice(`Song created through ${perspectiveTitle} and saved with the analysis.`);
  }

  getDefaultPerspectiveForGroup(groupKey: string): string {
    const firstPerspective = getChronologicalPerspectiveKeys()
      .find((key) => PERSPECTIVES[key]?.group === groupKey);
    return firstPerspective || 'lacanian_perspective';
  }

  async openGroupChatFromSourceNote(sourceFilePath: string, groupKey: string) {
    if (!PERSPECTIVE_GROUPS[groupKey]) {
      throw new Error('Unknown group synthesis');
    }
    const abstractFile = this.getVaultMarkdownFile(sourceFilePath);
    if (!abstractFile) {
      throw new Error('Source note not found');
    }

    const content = await this.app.vault.read(abstractFile);
    const bounds = this.findGroupSynthesisSectionBounds(content, groupKey);
    if (!bounds) {
      throw new Error('Group synthesis not found in source note');
    }

    const initialAnalysis = content.slice(bounds.start, bounds.end)
      .replace(/^###\s+.+$/m, '')
      .replace(/\*\*Continue Group Chat:\*\*.*(?:\n|$)/g, '')
      .replace(/\*\*Continue Chat:\*\*.*(?:\n|$)/g, '')
      .replace(/#### Latest AI Chat[\s\S]*$/m, '')
      .trim();
    const group = PERSPECTIVE_GROUPS[groupKey];

    this.pendingChatContext = {
      chatKind: 'group_synthesis',
      perspective: this.getDefaultPerspectiveForGroup(groupKey),
      journalContent: this.getJournalContentBeforeAnalysis(content),
      initialAnalysis,
      sourceFilePath,
      sourceGroupKey: groupKey,
      sourceTitle: `${group.title} synthesis`,
      sourceDescription: `${group.description}. This chat begins from the synthesis across the perspectives in this lineage group.`
    };

    await this.activateAIChatView();
  }

  async openGoalDraftsFromSourceNote(sourceFilePath: string) {
    const abstractFile = this.getVaultMarkdownFile(sourceFilePath);
    if (!abstractFile) {
      throw new Error('Source note not found');
    }

    const content = await this.app.vault.read(abstractFile);
    const drafts = this.extractGoalSuggestionsFromAnalysisNote(content, sourceFilePath);
    if (drafts.length === 0) {
      new Notice('No suggested goals found in this analysis note');
      return;
    }

    new GoalDraftsModal(this.app, this, drafts, sourceFilePath).open();
  }

  extractGoalSuggestionsFromAnalysisNote(content: string, sourceAnalysisPath: string = ''): GoalSuggestion[] {
    const suggestionsStart = content.search(/^##\s+.*Suggested Goals.*$/m);
    if (suggestionsStart === -1) return [];

    const suggestionsSection = content.slice(suggestionsStart);
    const nextSectionMatch = /^##\s+(?!.*Suggested Goals).*$/m.exec(suggestionsSection.slice(1));
    const boundedSection = nextSectionMatch
      ? suggestionsSection.slice(0, nextSectionMatch.index + 1)
      : suggestionsSection;
    const headingRegex = /^###\s+(.+)$/gm;
    const headingMatches: { title: string; index: number; fullMatch: string }[] = [];
    let match: RegExpExecArray | null;

    while ((match = headingRegex.exec(boundedSection)) !== null) {
      headingMatches.push({ title: match[1].trim(), index: match.index, fullMatch: match[0] });
    }

    return headingMatches
      .map((heading, index): GoalSuggestion | null => {
        const bodyStart = heading.index + heading.fullMatch.length;
        const bodyEnd = index + 1 < headingMatches.length
          ? headingMatches[index + 1].index
          : boundedSection.length;
        const body = boundedSection.slice(bodyStart, bodyEnd).trim();
        const milestones = body
          .split('\n')
          .map((line) => line.trim())
          .filter((line) => line.startsWith('- '))
          .map((line) => line.replace(/^- \[[ xX]\]\s*/, '').replace(/^- /, '').trim())
          .filter(Boolean);
        const description = body
          .split('\n')
          .map((line) => line.trim())
          .filter((line) => line && !line.startsWith('- ') && !line.startsWith('**Draft Goals:**'))
          .join('\n')
          .trim();
        if (!heading.title || !description) return null;

        return {
          title: heading.title,
          description,
          category: 'personal_growth',
          targetDate: '',
          milestones,
          sourcePerspectives: [],
          sourceAnalysisPath
        };
      })
      .filter((goal): goal is GoalSuggestion => !!goal);
  }

  normalizeHeadingText(value: string): string {
    return value
      .toLowerCase()
      .replace(/[*_`#]/g, '')
      .replace(/[^\p{L}\p{N}\s+]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  getPerspectiveKeyForHeading(heading: string): string | null {
    const normalizedHeading = this.normalizeHeadingText(heading);

    for (const [key, perspective] of Object.entries(PERSPECTIVES)) {
      const normalizedTitle = this.normalizeHeadingText(perspective.title);
      const normalizedAliases = (PERSPECTIVE_HEADING_ALIASES[key] || [])
        .map((alias) => this.normalizeHeadingText(alias));
      if (normalizedHeading === normalizedTitle || normalizedAliases.some((alias) => normalizedHeading === alias)) {
        return key;
      }
    }

    for (const [key, perspective] of Object.entries(PERSPECTIVES)) {
      const normalizedTitle = this.normalizeHeadingText(perspective.title);
      const normalizedAliases = (PERSPECTIVE_HEADING_ALIASES[key] || [])
        .map((alias) => this.normalizeHeadingText(alias));
      if (
        normalizedHeading.includes(normalizedTitle) ||
        normalizedTitle.includes(normalizedHeading) ||
        normalizedAliases.some((alias) => normalizedHeading.includes(alias) || alias.includes(normalizedHeading))
      ) {
        return key;
      }
    }

    return null;
  }

  findAnalysisSectionStart(content: string): number {
    const analysisHeadingRegex = /^##\s+(.+)$/gm;
    let match: RegExpExecArray | null;

    while ((match = analysisHeadingRegex.exec(content)) !== null) {
      const headingText = this.normalizeHeadingText(match[1]);
      if (headingText.includes('ai analysis')) {
        return this.findAnalysisSectionStartIncludingLeadingRules(content, match.index);
      }
    }

    return -1;
  }

  findAnalysisSectionStartIncludingLeadingRules(content: string, headingIndex: number): number {
    const prefix = content.slice(0, headingIndex);
    const ruleBlock = prefix.match(/(?:\n[ \t]*)?(?:(?:-{3,}|\*{3,}|_{3,})[ \t]*(?:\n[ \t]*)*)+$/);
    if (!ruleBlock) return headingIndex;

    const candidateStart = headingIndex - ruleBlock[0].length;
    if (content.startsWith('---\n')) {
      const frontmatterEnd = content.indexOf('\n---\n', 4);
      const frontmatterBoundary = frontmatterEnd === -1 ? -1 : frontmatterEnd + 5;
      if (frontmatterBoundary !== -1 && candidateStart < frontmatterBoundary) {
        return headingIndex;
      }
    }

    return candidateStart;
  }

  getJournalContentBeforeAnalysis(content: string): string {
    const withoutFrontmatter = this.stripFrontmatter(content);
    const analysisStart = this.findAnalysisSectionStart(withoutFrontmatter);
    if (analysisStart === -1) {
      return withoutFrontmatter.trim();
    }

    return withoutFrontmatter.slice(0, analysisStart).trim();
  }

  findPerspectiveSectionBounds(content: string, perspectiveKey: string): { start: number; end: number } | null {
    const analysisStart = this.findAnalysisSectionStart(content);
    if (analysisStart === -1) return null;

    const analysisSection = content.slice(analysisStart);
    const headingMatches: { heading: string; index: number; fullMatch: string }[] = [];
    const headingRegex = /^###\s+(.+)$/gm;
    let match: RegExpExecArray | null;

    while ((match = headingRegex.exec(analysisSection)) !== null) {
      headingMatches.push({
        heading: match[1].trim(),
        index: match.index,
        fullMatch: match[0]
      });
    }

    for (let index = 0; index < headingMatches.length; index += 1) {
      const currentHeading = headingMatches[index];
      const matchedPerspectiveKey = this.getPerspectiveKeyForHeading(currentHeading.heading);
      if (matchedPerspectiveKey !== perspectiveKey) continue;

      const start = analysisStart + currentHeading.index;
      const end = index + 1 < headingMatches.length
        ? analysisStart + headingMatches[index + 1].index
        : content.length;

      return { start, end };
    }

    return null;
  }

  findGroupSynthesisSectionBounds(content: string, groupKey: string): { start: number; end: number } | null {
    const group = PERSPECTIVE_GROUPS[groupKey];
    if (!group) return null;

    const groupSynthesesMatch = /^##\s+Group Syntheses\s*$/m.exec(content);
    if (!groupSynthesesMatch || typeof groupSynthesesMatch.index !== 'number') return null;

    const sectionStart = groupSynthesesMatch.index;
    const afterStart = content.slice(sectionStart);
    const nextSectionMatch = /^##\s+(?!Group Syntheses).+$/m.exec(afterStart.slice(groupSynthesesMatch[0].length));
    const sectionEnd = nextSectionMatch
      ? sectionStart + groupSynthesesMatch[0].length + nextSectionMatch.index
      : content.length;
    const sectionContent = content.slice(sectionStart, sectionEnd);
    const headingMatches: { heading: string; index: number; fullMatch: string }[] = [];
    const headingRegex = /^###\s+(.+)$/gm;
    let match: RegExpExecArray | null;

    while ((match = headingRegex.exec(sectionContent)) !== null) {
      headingMatches.push({
        heading: match[1].trim(),
        index: match.index,
        fullMatch: match[0]
      });
    }

    for (let index = 0; index < headingMatches.length; index += 1) {
      const currentHeading = headingMatches[index];
      if (this.normalizeHeadingText(currentHeading.heading) !== this.normalizeHeadingText(group.title)) continue;

      const start = sectionStart + currentHeading.index;
      const end = index + 1 < headingMatches.length
        ? sectionStart + headingMatches[index + 1].index
        : sectionEnd;

      return { start, end };
    }

    return null;
  }

  buildPerspectiveChatLink(sourceFilePath: string, perspectiveKey: string): string {
    const encodedPath = encodeURIComponent(sourceFilePath);
    return `**Continue Chat:** [Open AI Chat](deleometer://chat?perspective=${perspectiveKey}&source=${encodedPath})`;
  }

  buildPerspectiveSongLink(sourceFilePath: string, perspectiveKey: string, hasSong: boolean = false): string {
    const encodedPath = encodeURIComponent(sourceFilePath);
    return `**Perspective Song:** [${hasSong ? 'Create a new version' : 'Create song'}](deleometer://song?perspective=${perspectiveKey}&source=${encodedPath})`;
  }

  buildGroupSynthesisChatLink(sourceFilePath: string, groupKey: string): string {
    const encodedPath = encodeURIComponent(sourceFilePath);
    return `**Continue Group Chat:** [Open AI Chat](deleometer://chat?group=${groupKey}&source=${encodedPath})`;
  }

  extractPerspectiveSongFromSection(section: string): InspirationalSong | null {
    const songStart = section.search(/^####\s+Song from this perspective\s*$/m);
    if (songStart === -1) return null;
    const songSection = section.slice(songStart);
    const title = /^#####\s+(.+)$/m.exec(songSection)?.[1]?.trim() || '';
    const labelValue = (label: string) => {
      const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`^\\*\\*${escaped}:\\*\\*\\s*(.+)$`, 'mi').exec(songSection)?.[1]?.trim() || '';
    };
    const lyrics = /######\s+Lyrics\s*\n([\s\S]*?)(?=\n####\s+Latest AI Chat|\n\*\*Continue Chat:\*\*|\n\*\*Linked Chat:\*\*|\n\*\*Start Chat:\*\*|$)/m.exec(songSection)?.[1]?.trim() || '';
    if (!title || !lyrics) return null;
    const keyParts = labelValue('Key').split(/\s+/);
    const parsed = this.parseInspirationalSong({
      title,
      rationale: labelValue('Style note'),
      mood: labelValue('Mood'),
      tempo_bpm: Number(labelValue('Tempo').replace(/[^0-9.]/g, '')),
      key_center: keyParts[0],
      scale_mode: keyParts[1],
      chord_progression: labelValue('Chords').split(/\s*[–—,|]\s*/).filter(Boolean),
      hook_line: labelValue('Hook'),
      lyrics
    }, '', section);
    if (!parsed) return null;
    const audioFilePath = /\*\*Listen:\*\*\s*!\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/m.exec(songSection)?.[1]?.trim();
    if (audioFilePath) parsed.audioFilePath = audioFilePath;
    return parsed;
  }

  extractAnalysisPayloadFromNote(content: string): AnalysisPayload {
    const perspectives: Record<string, string> = {};
    const perspectiveSongs: Record<string, InspirationalSong> = {};
    const analysisStart = this.findAnalysisSectionStart(content);
    if (analysisStart === -1) {
      return {
        perspectives,
        furtherReadings: {},
        perspectiveSongs: {},
        groupSyntheses: {},
        philosophicalReaccumulation: '',
        inspirationalSong: null,
        authorMemorySummary: '',
        goalSuggestions: [],
        analysisWarnings: []
      };
    }

    const analysisSection = content.slice(analysisStart);
    const headingMatches: { heading: string; index: number; fullMatch: string }[] = [];
    const headingRegex = /^###\s+(.+)$/gm;
    let match: RegExpExecArray | null;

    while ((match = headingRegex.exec(analysisSection)) !== null) {
      headingMatches.push({
        heading: match[1].trim(),
        index: match.index,
        fullMatch: match[0]
      });
    }

    for (let index = 0; index < headingMatches.length; index += 1) {
      const currentHeading = headingMatches[index];
      const headingText = currentHeading.heading;
      const perspectiveKey = this.getPerspectiveKeyForHeading(headingText);
      if (!perspectiveKey) continue;

      const bodyStart = currentHeading.index + currentHeading.fullMatch.length;
      const nextHeadingIndex = index + 1 < headingMatches.length
        ? headingMatches[index + 1].index
        : analysisSection.length;
      const rawSectionBody = analysisSection.slice(bodyStart, nextHeadingIndex);
      const perspectiveSong = this.extractPerspectiveSongFromSection(rawSectionBody);
      if (perspectiveSong) perspectiveSongs[perspectiveKey] = perspectiveSong;
      const sectionBody = rawSectionBody
        .replace(/\*\*Linked Chat:\*\*.*(?:\n|$)/g, '')
        .replace(/\*\*Start Chat:\*\*.*(?:\n|$)/g, '')
        .replace(/\*\*Continue Chat:\*\*.*(?:\n|$)/g, '')
        .replace(/\*\*Perspective Song:\*\*.*(?:\n|$)/g, '')
        .replace(/#### Further readings[\s\S]*?(?=\n####|\n###|$)/g, '')
        .replace(/#### Song from this perspective[\s\S]*?(?=\n#### Latest AI Chat|\n\*\*Continue Chat:\*\*|\n###|$)/g, '')
        .replace(/#### Latest AI Chat[\s\S]*$/m, '')
        .trim();

      if (sectionBody && !perspectives[perspectiveKey]) {
        perspectives[perspectiveKey] = sectionBody;
      }
    }

    return {
      perspectives,
      furtherReadings: {},
      perspectiveSongs,
      groupSyntheses: {},
      philosophicalReaccumulation: '',
      inspirationalSong: null,
      authorMemorySummary: '',
      goalSuggestions: [],
      analysisWarnings: []
    };
  }

  getErrorMessage(error: unknown): string {
    if (error && typeof error === 'object' && 'message' in error) {
      const message = (error as { message?: unknown }).message;
      if (typeof message === 'string' && message.trim()) return this.redactSensitiveText(message.trim());
    }
    return 'Unknown error';
  }

  redactSensitiveText(text: string): string {
    let redacted = text;
    const apiKey = this.settings.openaiApiKey?.trim();
    if (apiKey) {
      redacted = redacted.split(apiKey).join('[redacted-api-key]');
    }

    return redacted
      .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [redacted]')
      .replace(/\bsk-[A-Za-z0-9_-]+\b/g, '[redacted-api-key]')
      .replace(/\bgho_[A-Za-z0-9]+\b/g, '[redacted-token]');
  }

  sanitizeErrorForLog(value: unknown, seen = new WeakSet<object>()): unknown {
    if (typeof value === 'string') {
      return this.redactSensitiveText(value);
    }
    if (!value || typeof value !== 'object') {
      return value;
    }
    if (seen.has(value)) {
      return '[Circular]';
    }
    seen.add(value);
    if (value instanceof Error) {
      return {
        name: value.name,
        message: this.redactSensitiveText(value.message),
        stack: value.stack ? this.redactSensitiveText(value.stack) : undefined,
        ...(typeof (value as AIRequestError).status === 'number' ? { status: (value as AIRequestError).status } : {}),
        ...((value as AIRequestError).provider ? { provider: (value as AIRequestError).provider } : {}),
        ...((value as AIRequestError).headers ? { headers: this.sanitizeErrorForLog((value as AIRequestError).headers, seen) } : {})
      };
    }
    if (Array.isArray(value)) {
      return value.map((item) => this.sanitizeErrorForLog(item, seen));
    }

    return Object.fromEntries(
      Object.entries(value).map(([key, nestedValue]) => [key, this.sanitizeErrorForLog(nestedValue, seen)])
    );
  }

  logError(context: string, error: unknown, ...details: unknown[]) {
    console.error(
      context,
      this.sanitizeErrorForLog(error),
      ...details.map((detail) => this.sanitizeErrorForLog(detail))
    );
  }

  getAIErrorMessage(error: unknown, fallback: string): string {
    if (error && typeof error === 'object') {
      const maybeError = error as AIRequestError & {
        status?: number;
        message?: string;
        headers?: Record<string, string | null | undefined>;
      };
      const providerName = maybeError.provider === 'ollama' ? 'Ollama' : 'OpenAI';
      if (maybeError.status === 429) {
        const retryAfter = this.getRetryAfterMessage(maybeError.headers);
        if (retryAfter) {
          return `⚠️ ${providerName} rate limit reached. ${retryAfter}`;
        }

        return maybeError.provider === 'ollama'
          ? '⚠️ Ollama is rate-limiting requests. Reset time unavailable. Try again shortly.'
          : '⚠️ OpenAI quota exceeded. Reset time unavailable. Check your API billing/usage, then try again.';
      }
      if (typeof maybeError.message === 'string' && maybeError.message.trim()) {
        return `❌ ${this.redactSensitiveText(maybeError.message)}`;
      }
    }

    return `❌ ${this.redactSensitiveText(fallback)}`;
  }

  getRetryAfterMessage(headers?: Record<string, string | null | undefined>): string | null {
    if (!headers) return null;

    const retryAfter = headers['retry-after'];
    if (retryAfter) {
      const seconds = Number(retryAfter);
      if (!Number.isNaN(seconds) && seconds > 0) {
        return `Try again in about ${Math.ceil(seconds)}s.`;
      }
    }

    const resetRequests = headers['x-ratelimit-reset-requests'];
    const resetTokens = headers['x-ratelimit-reset-tokens'];
    const candidate = resetRequests || resetTokens;
    if (!candidate) return null;

    const seconds = this.parseResetDurationSeconds(candidate);
    if (seconds === null) return null;

    return `Try again in about ${seconds}s.`;
  }

  parseResetDurationSeconds(value: string): number | null {
    const trimmed = value.trim();
    if (!trimmed) return null;

    const directSeconds = Number(trimmed);
    if (!Number.isNaN(directSeconds) && directSeconds > 0) {
      return Math.ceil(directSeconds);
    }

    const durationMatch = trimmed.match(/(?:(\d+)h)?(?:(\d+)m)?(?:(\d+(?:\.\d+)?)s)?/);
    if (!durationMatch) return null;

    const hours = Number(durationMatch[1] || 0);
    const minutes = Number(durationMatch[2] || 0);
    const seconds = Number(durationMatch[3] || 0);
    const totalSeconds = Math.ceil(hours * 3600 + minutes * 60 + seconds);

    return totalSeconds > 0 ? totalSeconds : null;
  }

  stripFrontmatter(content: string): string {
    if (!content.startsWith('---\n')) return content.trim();

    const frontmatterEnd = content.indexOf('\n---\n', 4);
    if (frontmatterEnd === -1) return content.trim();

    return content.slice(frontmatterEnd + 5).trim();
  }

  getPreferredPerspective(analysis: Record<string, string>): string | null {
    const preferred = this.settings.selectedPerspectives.find((perspective) => analysis[perspective]);
    if (preferred) return preferred;

    return Object.keys(analysis)[0] || null;
  }

  buildAuthorContext(): string {
    const parts: string[] = [];

    if (this.settings.enableAuthorMemory && this.settings.includeAuthorMemoryInAI && this.settings.authorMemorySummary.trim()) {
      parts.push(`Author memory summary: ${this.settings.authorMemorySummary.trim()}`);
    }

    if (this.settings.includePersonalityProfileInAI && this.settings.personalityProfile) {
      const profile = this.settings.personalityProfile;
      parts.push(
        `Personality profile: ${profile.psychological_type}. Dominant traits: ${profile.dominant_traits.join(', ')}. Growth areas: ${profile.growth_areas.join(', ')}.`
      );
    }

    return this.prepareTextForAI(parts.join('\n'));
  }

  escapeYamlString(value: string): string {
    return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  }

  escapeYamlInlineString(value: string): string {
    return this.escapeYamlString(value.replace(/\r?\n+/g, ' ').replace(/\s+/g, ' ').trim());
  }

  formatYamlStringArray(values: string[]): string {
    return `[${values.map((value) => `"${this.escapeYamlString(value)}"`).join(', ')}]`;
  }

  getWikiLinkTarget(path: string): string {
    return path.replace(/\.md$/i, '');
  }

  getFileDisplayName(path: string): string {
    const wikiTarget = this.getWikiLinkTarget(path);
    const parts = wikiTarget.split('/');
    return parts[parts.length - 1] || wikiTarget;
  }

  normalizeFolderSetting(path: string | undefined, fallback: string): string {
    const normalized = (path || '').split('/').map((part) => part.trim()).filter(Boolean).join('/');
    return normalized || fallback;
  }

  normalizeFullCalendarFolderSetting(path: string | undefined): string {
    const normalized = this.normalizeFolderSetting(path, DEFAULT_SETTINGS.fullCalendarFolder);
    return normalized === 'Deleometer' ? DEFAULT_SETTINGS.fullCalendarFolder : normalized;
  }

  isAbsoluteFolderSetting(path: string | undefined): boolean {
    const trimmed = (path || '').trim();
    return trimmed.startsWith('/') || /^[A-Za-z]:[\\/]/.test(trimmed);
  }

  estimateAnalysisDurationSeconds(content: string): number {
    const selectedPerspectiveCount = this.getSelectedPerspectiveCount();
    const selectedGroupCount = this.getSelectedGroupCount();
    const chronologicalBatches = Math.ceil(selectedPerspectiveCount / 4);
    const furtherReadingBatches = Math.ceil(selectedPerspectiveCount / 8);
    let seconds = 20
      + (selectedPerspectiveCount * 4)
      + (chronologicalBatches * 10)
      + (furtherReadingBatches * 6)
      + (selectedGroupCount * 9)
      + 25;

    if (content.length > 12000) {
      seconds += 35;
    }
    if (this.settings.generateInspirationalSong) {
      seconds += 18;
    }

    return Math.max(45, seconds);
  }

  formatDurationLabel(totalSeconds: number): string {
    const rounded = Math.max(1, Math.ceil(totalSeconds / 15) * 15);
    if (rounded < 90) {
      return `about ${rounded} seconds`;
    }
    const minutes = Math.floor(rounded / 60);
    const seconds = rounded % 60;
    if (seconds === 0) {
      return `about ${minutes} minute${minutes === 1 ? '' : 's'}`;
    }
    return `about ${minutes} minute${minutes === 1 ? '' : 's'} ${seconds} seconds`;
  }

  getAnalysisEstimateText(content: string): string {
    const baselineSeconds = this.estimateAnalysisDurationSeconds(content);
    const lower = Math.max(30, Math.round(baselineSeconds * 0.8));
    const upper = Math.max(lower + 15, Math.round(baselineSeconds * 1.35));
    const selectedPerspectiveCount = getChronologicalPerspectiveKeys()
      .filter((key) => this.settings.selectedPerspectives.includes(key))
      .length;
    return `Estimated analysis time: ${this.formatDurationLabel(lower)} to ${this.formatDurationLabel(upper)} for ${selectedPerspectiveCount} enabled analyses.`;
  }

  getSelectedPerspectiveCount(): number {
    return getChronologicalPerspectiveKeys()
      .filter((key) => this.settings.selectedPerspectives.includes(key))
      .length;
  }

  getSelectedGroupCount(): number {
    return new Set(
      getChronologicalPerspectiveKeys()
        .filter((key) => this.settings.selectedPerspectives.includes(key))
        .map((key) => PERSPECTIVES[key]?.group)
        .filter(Boolean)
    ).size;
  }

  formatUsdRange(lower: number, upper: number): string {
    const format = (value: number) => value < 0.01 ? '<$0.01' : `$${value.toFixed(2)}`;
    return lower === upper ? format(lower) : `${format(lower)}-${format(upper)}`;
  }

  getAIProviderCostEstimateText(): string {
    const selectedPerspectiveCount = this.getSelectedPerspectiveCount();
    const selectedGroupCount = this.getSelectedGroupCount();
    const chronologicalBatches = Math.ceil(selectedPerspectiveCount / 4);
    const furtherReadingBatches = Math.ceil(selectedPerspectiveCount / 8);
    const estimatedInputTokens = 4000
      + (chronologicalBatches * 9000)
      + (furtherReadingBatches * 5000)
      + (selectedGroupCount * 4500)
      + (selectedPerspectiveCount * 450);
    const estimatedOutputTokens = 1200
      + (selectedPerspectiveCount * 950)
      + (selectedGroupCount * 450)
      + (this.settings.generateInspirationalSong ? 900 : 0);
    const lowerInputTokens = Math.round(estimatedInputTokens * 0.7);
    const upperInputTokens = Math.round(estimatedInputTokens * 1.6);
    const lowerOutputTokens = Math.round(estimatedOutputTokens * 0.7);
    const upperOutputTokens = Math.round(estimatedOutputTokens * 1.6);
    const lowerOpenAICost = (lowerInputTokens / 1_000_000 * GPT_6_LUNA_INPUT_USD_PER_1M)
      + (lowerOutputTokens / 1_000_000 * GPT_6_LUNA_OUTPUT_USD_PER_1M);
    const upperOpenAICost = (upperInputTokens / 1_000_000 * GPT_6_LUNA_INPUT_USD_PER_1M)
      + (upperOutputTokens / 1_000_000 * GPT_6_LUNA_OUTPUT_USD_PER_1M);

    if (this.settings.aiProvider === 'ollama') {
      return `Local Ollama estimate for ${selectedPerspectiveCount} selected lenses across ${selectedGroupCount} groups: $0 OpenAI/API cost. Cost is local instead: model download size, disk space, battery/CPU/GPU use, and slower analysis depending on your computer and chosen model.`;
    }

    return `OpenAI estimate for ${selectedPerspectiveCount} selected lenses across ${selectedGroupCount} groups: roughly ${this.formatUsdRange(lowerOpenAICost, upperOpenAICost)} per full analysis on gpt-6-luna pricing ($${GPT_6_LUNA_INPUT_USD_PER_1M}/1M input tokens, $${GPT_6_LUNA_OUTPUT_USD_PER_1M}/1M output tokens). Actual cost varies with journal length, retries, generated goals/songs, and model pricing.`;
  }

  getConfiguredAceStepEndpoint(): string {
    const endpoint = (this.settings.aceStepEndpoint || DEFAULT_SETTINGS.aceStepEndpoint).trim();
    let url: URL;
    try {
      url = new URL(endpoint);
    } catch {
      throw new Error('The ACE-Step endpoint must be a valid http:// or https:// URL.');
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      throw new Error('The ACE-Step endpoint must use http:// or https://.');
    }
    url.hash = '';
    url.search = '';
    return url.toString().replace(/\/+$/, '');
  }

  buildAceStepApiUrl(path: string): string {
    return new URL(path.replace(/^\/+/, ''), `${this.getConfiguredAceStepEndpoint()}/`).toString();
  }

  async requestAceStepJson(path: string, init: RequestInit = {}): Promise<unknown> {
    if (Platform.isMobileApp) {
      throw new Error('Local ACE-Step vocal rendering is available only in desktop Obsidian.');
    }
    let response: Awaited<ReturnType<typeof requestUrl>>;
    try {
      response = await requestUrl({
        url: this.buildAceStepApiUrl(path),
        method: init.method || 'GET',
        headers: {
          ...(init.body ? { 'Content-Type': 'application/json' } : {}),
          ...((init.headers as Record<string, string> | undefined) || {})
        },
        body: typeof init.body === 'string' ? init.body : undefined,
        throw: false
      });
    } catch (error) {
      throw new Error(`Could not reach the local ACE-Step vocal engine: ${this.getErrorMessage(error)}`);
    }
    const jsonData: unknown = response.json;
    if (response.status >= 400) {
      const data: unknown = jsonData ?? response.text;
      throw new Error(this.extractRemoteErrorMessage(data, `ACE-Step returned HTTP ${response.status}.`));
    }
    if (jsonData !== null && jsonData !== undefined) return jsonData;
    if (!response.text) return null;
    const parsedText: unknown = JSON.parse(response.text);
    return parsedText;
  }

  buildAceStepSongRequest(song: InspirationalSong): AceStepSongRequest {
    const style = (this.settings.aceStepVocalStyle || DEFAULT_SETTINGS.aceStepVocalStyle).trim();
    const vocalDirection = this.settings.aceStepVocalType === 'male'
      ? 'Use a clearly masculine adult lead singing voice throughout.'
      : this.settings.aceStepVocalType === 'non_specific'
        ? 'Choose an adult lead singing voice that best serves the song.'
        : 'Use a clearly feminine adult lead singing voice throughout.';
    const duration = Math.round(Math.max(60, Math.min(300,
      Number(this.settings.aceStepDurationSeconds) || DEFAULT_SETTINGS.aceStepDurationSeconds
    )));
    const tempo = Math.round(Math.max(30, Math.min(300, Number(song.tempoBpm) || 100)));
    const scaleLabel = song.scaleMode === 'minor' ? 'Minor' : 'Major';
    const progression = song.chordProgression.filter(Boolean).join(' - ');
    return {
      prompt: [
        'Create a complete, polished vocal song—not an instrumental and not spoken word.',
        vocalDirection,
        style,
        `Emotional direction: ${song.mood}. ${song.rationale}`,
        `Songwriting direction: make the chorus land decisively around the hook “${song.hookLine}”.`,
        progression ? `Harmonic direction: ${progression}.` : '',
        'Use the supplied lyrics as written, preserve their section labels, and sing every section naturally.',
        'Give the track a clear opening, dynamic development, contrasting sections, a memorable chorus, and a resolved ending.',
        'The melody, vocal identity, arrangement, and production must be original. Do not imitate any named artist, singer, or existing recording.'
      ].filter(Boolean).join(' '),
      lyrics: song.lyrics.trim(),
      thinking: true,
      vocal_language: 'en',
      audio_format: 'wav',
      model: 'acestep-v15-turbo',
      task_type: 'text2music',
      bpm: tempo,
      key_scale: `${song.keyCenter} ${scaleLabel}`,
      time_signature: '4',
      audio_duration: duration,
      batch_size: 1,
      use_random_seed: true,
      use_format: false,
      use_cot_caption: true,
      use_cot_language: false
    };
  }

  async checkAceStepConnection(): Promise<string> {
    const response = await this.requestAceStepJson('/health') as {
      data?: { status?: string; service?: string; version?: string };
    };
    if (response?.data?.status !== 'ok') {
      throw new Error('ACE-Step responded, but its health check did not report ready.');
    }
    return [response.data.service || 'ACE-Step API', response.data.version ? `v${response.data.version}` : '']
      .filter(Boolean)
      .join(' ');
  }

  async renderAceStepSong(song: InspirationalSong): Promise<ArrayBuffer> {
    const released = await this.requestAceStepJson('/release_task', {
      method: 'POST',
      body: JSON.stringify(this.buildAceStepSongRequest(song))
    }) as { data?: { task_id?: string }; error?: string | null };
    const taskId = released?.data?.task_id?.trim();
    if (!taskId) {
      throw new Error(released?.error || 'ACE-Step did not return a generation task ID.');
    }

    for (let attempt = 0; attempt < 480; attempt += 1) {
      if (attempt > 0) await new Promise<void>((resolve) => window.setTimeout(resolve, 2500));
      const queried = await this.requestAceStepJson('/query_result', {
        method: 'POST',
        body: JSON.stringify({ task_id_list: [taskId] })
      }) as {
        data?: Array<{ task_id?: string; status?: number; result?: string | unknown[]; error?: string }>;
        error?: string | null;
      };
      const task = queried?.data?.find((candidate) => candidate.task_id === taskId) || queried?.data?.[0];
      if (!task || task.status === 0 || typeof task.status === 'undefined') continue;
      if (task.status === 2) {
        throw new Error(task.error || queried.error || 'ACE-Step could not generate this vocal track.');
      }
      if (task.status !== 1) continue;

      let results: unknown = task.result;
      if (typeof results === 'string') {
        try {
          results = JSON.parse(results);
        } catch {
          throw new Error('ACE-Step completed the track but returned an unreadable result.');
        }
      }
      const firstResult = Array.isArray(results) ? results[0] as { file?: unknown } | undefined : undefined;
      const audioPath = typeof firstResult?.file === 'string' ? firstResult.file.trim() : '';
      if (!audioPath) throw new Error('ACE-Step completed the track but returned no audio file.');

      const endpoint = new URL(`${this.getConfiguredAceStepEndpoint()}/`);
      const audioUrl = new URL(audioPath, endpoint);
      if (audioUrl.origin !== endpoint.origin) {
        throw new Error('ACE-Step returned an audio URL outside the configured local service.');
      }
      const audioResponse = await requestUrl({ url: audioUrl.toString(), method: 'GET', throw: false });
      if (audioResponse.status >= 400 || !audioResponse.arrayBuffer?.byteLength) {
        throw new Error(`ACE-Step generated the track, but its WAV download failed (HTTP ${audioResponse.status}).`);
      }
      return audioResponse.arrayBuffer;
    }
    throw new Error('ACE-Step vocal rendering timed out after 20 minutes. The task may still be visible in ACE-Step.');
  }

  async renderSongAudio(song: InspirationalSong): Promise<ArrayBuffer> {
    if (this.settings.songAudioEngine === 'ace_step') {
      new Notice('Rendering the complete vocal song locally with ACE-Step. This can take several minutes.', 10000);
      return this.renderAceStepSong(song);
    }
    return this.renderInspirationalSongWav(song);
  }

  getSongFolderPath(sourceFilePath: string): string {
    const baseName = this.sanitizeFileNamePart(this.getFileDisplayName(sourceFilePath) || 'journal');
    return `${this.settings.songsFolder}/${baseName}`;
  }

  getSongFilePath(sourceFilePath: string, songTitle: string): string {
    return `${this.getSongFolderPath(sourceFilePath)}/${this.sanitizeFileNamePart(songTitle || 'Inspiration-Song')}.wav`;
  }

  async ensureInspirationalSongFile(sourceFile: TFile, analysis: AnalysisPayload): Promise<void> {
    if (!this.settings.generateInspirationalSong || !analysis.inspirationalSong) return;

    const song = analysis.inspirationalSong;
    await this.ensureFolder(this.settings.songsFolder);
    await this.ensureFolder(this.getSongFolderPath(sourceFile.path));
    const filePath = this.getSongFilePath(sourceFile.path, song.title);
    const existing = this.app.vault.getAbstractFileByPath(filePath);
    if (song.audioFilePath === filePath && existing instanceof TFile) return;
    const audioBuffer = await this.renderSongAudio(song);

    if (existing instanceof TFile) {
      await this.app.vault.modifyBinary(existing, audioBuffer);
    } else {
      await this.app.vault.createBinary(filePath, audioBuffer);
    }

    song.audioFilePath = filePath;
  }

  async ensurePerspectiveSongFile(sourceFile: TFile, perspectiveKey: string, song: InspirationalSong): Promise<void> {
    const perspectiveTitle = PERSPECTIVES[perspectiveKey]?.title || perspectiveKey;
    await this.ensureFolder(this.settings.songsFolder);
    await this.ensureFolder(this.getSongFolderPath(sourceFile.path));
    const filePath = this.getSongFilePath(sourceFile.path, `${perspectiveTitle} - ${song.title}`);
    const existing = this.app.vault.getAbstractFileByPath(filePath);
    if (song.audioFilePath === filePath && existing instanceof TFile) return;
    const audioBuffer = await this.renderSongAudio(song);

    if (existing instanceof TFile) {
      await this.app.vault.modifyBinary(existing, audioBuffer);
    } else {
      await this.app.vault.createBinary(filePath, audioBuffer);
    }

    song.audioFilePath = filePath;
  }

  renderInspirationalSongWav(song: InspirationalSong): ArrayBuffer {
    const sampleRate = 22050;
    const beatsPerBar = 4;
    const bars = 8;
    const totalBeats = bars * beatsPerBar;
    const secondsPerBeat = 60 / Math.max(72, Math.min(124, song.tempoBpm));
    const totalDuration = totalBeats * secondsPerBeat;
    const totalSamples = Math.ceil(totalDuration * sampleRate);
    const buffer = new Float32Array(totalSamples);
    const seedMaterial = [
      song.title,
      song.hookLine,
      song.mood,
      song.rationale,
      song.keyCenter,
      song.scaleMode,
      song.tempoBpm,
      song.chordProgression.join(','),
      song.motifDegrees.join(','),
      song.lyrics
    ].join('|');
    const songSeed = this.hashString(seedMaterial);
    const rng = this.createSeededRng(songSeed);
    const scaleIntervals = song.scaleMode === 'minor'
      ? [0, 2, 3, 5, 7, 8, 10]
      : [0, 2, 4, 5, 7, 9, 11];
    const keySemitone = this.getNoteSemitone(song.keyCenter);
    const progression = song.chordProgression.length ? song.chordProgression : ['C', 'G', 'Am', 'F'];
    const motifDegrees = song.motifDegrees.length ? song.motifDegrees : [1, 3, 5, 3, 6, 5, 3, 2];
    const arrangement = Math.floor(rng() * 4);
    const timbreCharacter = 0.15 + rng() * 0.8;
    const leadTimbres: SongTimbre[] = ['bell', 'pluck', 'air', 'reed'];
    const chordTimbres: SongTimbre[] = ['warm', 'pluck', 'air', 'reed'];
    const leadTimbre = leadTimbres[arrangement];
    const chordTimbre = chordTimbres[arrangement];
    const melodyPatterns = [
      [0, 0.5, 1.5, 2, 3],
      [0, 1, 1.5, 2.5, 3, 3.5],
      [0, 0.75, 1.5, 2.5, 3.25],
      [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5]
    ];
    const melodyOnsets = melodyPatterns[arrangement];
    const melodyBaseMidi = 60 + keySemitone;

    for (let bar = 0; bar < bars; bar += 1) {
      const tonicSymbol = `${song.keyCenter}${song.scaleMode === 'minor' ? 'm' : ''}`;
      const chordSymbol = bar === bars - 1 ? tonicSymbol : progression[bar % progression.length];
      const chord = this.parseSimpleChord(chordSymbol);
      const barStartBeat = bar * beatsPerBar;
      const barStartSeconds = barStartBeat * secondsPerBeat;
      const chordMidi = this.voiceSongChord(this.chordToMidiNotes(chord, 3), (bar + arrangement) % 3);
      const upperChordMidi = this.voiceSongChord(this.chordToMidiNotes(chord, 4), (bar + arrangement + 1) % 3);

      if (arrangement === 0 || arrangement === 2) {
        for (const midi of chordMidi) {
          this.addSynthNote(
            buffer,
            sampleRate,
            barStartSeconds,
            secondsPerBeat * beatsPerBar * 0.96,
            this.midiToFrequency(midi),
            bar === bars - 1 ? 0.055 : 0.042,
            chordTimbre,
            timbreCharacter
          );
        }
      }

      if (arrangement === 1 || arrangement === 2) {
        const arpeggioSteps = arrangement === 1 ? 8 : 4;
        for (let step = 0; step < arpeggioSteps; step += 1) {
          const onsetBeat = step * (beatsPerBar / arpeggioSteps);
          const arpeggioMidi = upperChordMidi[(step + bar) % upperChordMidi.length];
          this.addSynthNote(
            buffer,
            sampleRate,
            barStartSeconds + onsetBeat * secondsPerBeat,
            secondsPerBeat * (arrangement === 1 ? 0.42 : 0.78),
            this.midiToFrequency(arpeggioMidi),
            arrangement === 1 ? 0.055 : 0.045,
            arrangement === 1 ? 'pluck' : 'bell',
            timbreCharacter
          );
        }
      } else if (arrangement === 3) {
        for (let beat = 0; beat < beatsPerBar; beat += 1) {
          for (const midi of upperChordMidi) {
            this.addSynthNote(
              buffer,
              sampleRate,
              barStartSeconds + beat * secondsPerBeat,
              secondsPerBeat * 0.42,
              this.midiToFrequency(midi),
              beat === 0 ? 0.046 : 0.031,
              'reed',
              timbreCharacter
            );
          }
        }
      } else {
        for (const pulseBeat of [0, 2]) {
          const midi = upperChordMidi[(bar + pulseBeat) % upperChordMidi.length];
          this.addSynthNote(
            buffer,
            sampleRate,
            barStartSeconds + pulseBeat * secondsPerBeat,
            secondsPerBeat * 0.7,
            this.midiToFrequency(midi),
            0.048,
            'pluck',
            timbreCharacter
          );
        }
      }

      const bassOnsets = arrangement === 3 ? [0, 1, 2, 3] : arrangement === 1 ? [0, 2.5] : [0, 2];
      for (let bassIndex = 0; bassIndex < bassOnsets.length; bassIndex += 1) {
        const onsetBeat = bassOnsets[bassIndex];
        const bassMidi = bassIndex % 2 === 1 && arrangement === 1
          ? chord.rootMidi + 7
          : chord.rootMidi;
        this.addSynthNote(
          buffer,
          sampleRate,
          barStartSeconds + onsetBeat * secondsPerBeat,
          secondsPerBeat * (arrangement === 3 ? 0.62 : 0.9),
          this.midiToFrequency(bassMidi),
          arrangement === 3 ? 0.058 : 0.075,
          'bass',
          timbreCharacter
        );
      }

      for (let noteIndex = 0; noteIndex < melodyOnsets.length; noteIndex += 1) {
        const onsetBeat = melodyOnsets[noteIndex];
        const nextOnsetBeat = melodyOnsets[noteIndex + 1] ?? beatsPerBar;
        const motifIndex = (bar * 3 + noteIndex + arrangement) % motifDegrees.length;
        const isFinalNote = bar === bars - 1 && noteIndex === melodyOnsets.length - 1;
        const degree = isFinalNote ? 1 : motifDegrees[motifIndex];
        const melodicSemitone = scaleIntervals[(degree - 1) % scaleIntervals.length];
        let melodicMidi = melodyBaseMidi + melodicSemitone + 12;
        if (melodicMidi > 84) melodicMidi -= 12;
        if (bar >= 4 && noteIndex === Math.floor(melodyOnsets.length / 2) && melodicMidi < 79) melodicMidi += 12;
        const pitchDrift = (rng() - 0.5) * (leadTimbre === 'reed' ? 0.18 : 0.08);
        const durationBeats = Math.max(0.28, (nextOnsetBeat - onsetBeat) * (isFinalNote ? 1.2 : 0.86));
        const noteStartSeconds = barStartSeconds + onsetBeat * secondsPerBeat;
        this.addSynthNote(
          buffer,
          sampleRate,
          noteStartSeconds,
          secondsPerBeat * durationBeats,
          this.midiToFrequency(melodicMidi + pitchDrift),
          bar === bars - 1 ? 0.125 : 0.105,
          leadTimbre,
          timbreCharacter
        );

        if ((noteIndex + bar + arrangement) % 4 === 0 && !isFinalNote) {
          const harmonyDegree = ((degree - 1 + 2) % 7) + 1;
          let harmonyMidi = melodyBaseMidi + scaleIntervals[harmonyDegree - 1] + 12;
          if (harmonyMidi > 84) harmonyMidi -= 12;
          this.addSynthNote(
            buffer,
            sampleRate,
            noteStartSeconds,
            secondsPerBeat * durationBeats * 0.84,
            this.midiToFrequency(harmonyMidi),
            0.034,
            arrangement === 2 ? 'air' : 'warm',
            timbreCharacter
          );
        }
      }

      for (let beat = 0; beat < beatsPerBar; beat += 1) {
        const beatSeconds = barStartSeconds + beat * secondsPerBeat;
        if (beat === 0 || (beat === 2 && arrangement !== 2)) {
          this.addSongKick(buffer, sampleRate, beatSeconds, arrangement === 3 ? 0.075 : 0.052, songSeed + bar * 17 + beat);
        }
        if ((beat === 1 || beat === 3) && arrangement !== 2) {
          this.addSongNoiseHit(buffer, sampleRate, beatSeconds, 0.08, arrangement === 3 ? 0.035 : 0.021, songSeed + bar * 31 + beat);
        }
        if (arrangement === 1 || arrangement === 3) {
          this.addSongNoiseHit(buffer, sampleRate, beatSeconds + secondsPerBeat * 0.5, 0.035, 0.012, songSeed + bar * 47 + beat);
        }
      }
    }

    this.applySongEcho(buffer, sampleRate, 0.16 + arrangement * 0.045, arrangement === 2 ? 0.13 : 0.075);
    this.applySongFade(buffer, sampleRate, 0.04, 0.32);
    this.normalizeAudioBuffer(buffer, 0.85);
    return this.encodeMonoWav(buffer, sampleRate);
  }

  hashString(value: string): number {
    let hash = 2166136261;
    for (let index = 0; index < value.length; index += 1) {
      hash ^= value.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  createSeededRng(seed: number): () => number {
    let state = seed || 1;
    return () => {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      return ((state >>> 0) % 1000000) / 1000000;
    };
  }

  getNoteSemitone(note: string): number {
    const normalized = note.trim().replace(/♭/g, 'b').replace(/♯/g, '#');
    const match = normalized.match(/^([A-G])([#b]?)$/);
    const semitones: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
    if (!match) return 0;
    const accidental = match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0;
    return (semitones[match[1]] + accidental + 12) % 12;
  }

  parseSimpleChord(symbol: string): ParsedSongChord {
    const normalized = symbol.trim().replace(/♭/g, 'b').replace(/♯/g, '#');
    const match = normalized.match(/^([A-G](?:#|b)?)(m|dim|sus2|sus4)?$/);
    const root = match?.[1] || 'C';
    const qualityToken = match?.[2] || '';
    const quality: ParsedSongChord['quality'] = qualityToken === 'm'
      ? 'minor'
      : qualityToken === 'dim'
        ? 'diminished'
        : qualityToken === 'sus2'
          ? 'sus2'
          : qualityToken === 'sus4'
            ? 'sus4'
            : 'major';
    return {
      root,
      quality,
      minor: quality === 'minor',
      rootMidi: 48 + this.getNoteSemitone(root)
    };
  }

  chordToMidiNotes(chord: ParsedSongChord, octave: number): number[] {
    const rootMidi = octave * 12 + 12 + this.getNoteSemitone(chord.root);
    const third = rootMidi + (chord.quality === 'minor' || chord.quality === 'diminished'
      ? 3
      : chord.quality === 'sus2'
        ? 2
        : chord.quality === 'sus4'
          ? 5
          : 4);
    const fifth = rootMidi + (chord.quality === 'diminished' ? 6 : 7);
    return [rootMidi, third, fifth];
  }

  voiceSongChord(notes: number[], inversion: number): number[] {
    const voiced = [...notes];
    const rotations = Math.max(0, Math.min(voiced.length - 1, inversion));
    for (let index = 0; index < rotations; index += 1) {
      const lowest = voiced.shift();
      if (typeof lowest === 'number') voiced.push(lowest + 12);
    }
    return voiced;
  }

  midiToFrequency(midi: number): number {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  addSynthNote(
    buffer: Float32Array,
    sampleRate: number,
    startSeconds: number,
    durationSeconds: number,
    frequency: number,
    amplitude: number,
    timbre: SongTimbre,
    character: number
  ) {
    const startSample = Math.max(0, Math.floor(startSeconds * sampleRate));
    const totalSamples = Math.max(1, Math.floor(durationSeconds * sampleRate));
    const attackSeconds = timbre === 'air' || timbre === 'warm' ? 0.035 : 0.006;
    const releaseSeconds = timbre === 'air' ? 0.28 : timbre === 'warm' ? 0.2 : 0.1;
    const attackSamples = Math.max(1, Math.floor(attackSeconds * sampleRate));
    const releaseSamples = Math.max(1, Math.floor(releaseSeconds * sampleRate));

    for (let offset = 0; offset < totalSamples; offset += 1) {
      const sampleIndex = startSample + offset;
      if (sampleIndex >= buffer.length) break;

      const time = offset / sampleRate;
      let envelope = 1;
      if (offset < attackSamples) {
        envelope = offset / attackSamples;
      } else if (offset > totalSamples - releaseSamples) {
        envelope = Math.max(0, (totalSamples - offset) / releaseSamples);
      }

      const phase = 2 * Math.PI * frequency * time;
      const triangle = (2 / Math.PI) * Math.asin(Math.sin(phase));
      let wave = Math.sin(phase);
      if (timbre === 'warm') {
        wave = Math.sin(phase) + (0.2 + character * 0.12) * Math.sin(phase * 2) + 0.08 * Math.sin(phase * 3);
      } else if (timbre === 'pluck') {
        wave = Math.sin(phase) + (0.28 + character * 0.18) * Math.sin(phase * 2) + 0.12 * Math.sin(phase * 3);
        envelope *= Math.exp(-4.2 * time / Math.max(0.01, durationSeconds));
      } else if (timbre === 'bell') {
        wave = Math.sin(phase) + (0.24 + character * 0.16) * Math.sin(phase * 2.01) + 0.16 * Math.sin(phase * 3.98);
        envelope *= Math.exp(-2.4 * time / Math.max(0.01, durationSeconds));
      } else if (timbre === 'air') {
        wave = 0.78 * Math.sin(phase) + 0.16 * Math.sin(phase * 2) + 0.06 * Math.sin(phase * 5);
      } else if (timbre === 'reed') {
        wave = 0.66 * triangle + (0.2 + character * 0.08) * Math.sin(phase) + 0.08 * Math.sin(phase * 2);
      } else if (timbre === 'bass') {
        wave = 0.82 * Math.sin(phase) + 0.18 * triangle;
      }
      buffer[sampleIndex] += wave * amplitude * envelope;
    }
  }

  addSongKick(
    buffer: Float32Array,
    sampleRate: number,
    startSeconds: number,
    amplitude: number,
    seed: number
  ) {
    const startSample = Math.max(0, Math.floor(startSeconds * sampleRate));
    const totalSamples = Math.floor(sampleRate * 0.18);
    const startFrequency = 82 + (seed % 27);
    let phase = 0;
    for (let offset = 0; offset < totalSamples; offset += 1) {
      const sampleIndex = startSample + offset;
      if (sampleIndex >= buffer.length) break;
      const progress = offset / totalSamples;
      const frequency = 42 + (startFrequency - 42) * Math.pow(1 - progress, 2.4);
      phase += 2 * Math.PI * frequency / sampleRate;
      const envelope = Math.pow(1 - progress, 3.2);
      buffer[sampleIndex] += Math.sin(phase) * amplitude * envelope;
    }
  }

  addSongNoiseHit(
    buffer: Float32Array,
    sampleRate: number,
    startSeconds: number,
    durationSeconds: number,
    amplitude: number,
    seed: number
  ) {
    const startSample = Math.max(0, Math.floor(startSeconds * sampleRate));
    const totalSamples = Math.max(1, Math.floor(durationSeconds * sampleRate));
    let noiseState = seed || 1;
    let previousNoise = 0;
    for (let offset = 0; offset < totalSamples; offset += 1) {
      const sampleIndex = startSample + offset;
      if (sampleIndex >= buffer.length) break;
      noiseState = Math.imul(noiseState ^ (noiseState >>> 15), 1 | noiseState);
      noiseState ^= noiseState + Math.imul(noiseState ^ (noiseState >>> 7), 61 | noiseState);
      const noise = (((noiseState ^ (noiseState >>> 14)) >>> 0) / 4294967295) * 2 - 1;
      const brightNoise = noise - previousNoise * 0.72;
      previousNoise = noise;
      const envelope = Math.pow(1 - offset / totalSamples, 2.2);
      buffer[sampleIndex] += brightNoise * amplitude * envelope;
    }
  }

  applySongEcho(buffer: Float32Array, sampleRate: number, delaySeconds: number, mix: number) {
    const delaySamples = Math.max(1, Math.floor(delaySeconds * sampleRate));
    for (let index = delaySamples; index < buffer.length; index += 1) {
      buffer[index] += buffer[index - delaySamples] * mix;
    }
  }

  applySongFade(
    buffer: Float32Array,
    sampleRate: number,
    fadeInSeconds: number,
    fadeOutSeconds: number
  ) {
    const fadeInSamples = Math.max(1, Math.floor(fadeInSeconds * sampleRate));
    const fadeOutSamples = Math.max(1, Math.floor(fadeOutSeconds * sampleRate));
    for (let index = 0; index < Math.min(fadeInSamples, buffer.length); index += 1) {
      buffer[index] *= index / fadeInSamples;
    }
    for (let index = 0; index < Math.min(fadeOutSamples, buffer.length); index += 1) {
      const sampleIndex = buffer.length - 1 - index;
      buffer[sampleIndex] *= index / fadeOutSamples;
    }
  }

  normalizeAudioBuffer(buffer: Float32Array, peakTarget: number) {
    let peak = 0;
    for (let index = 0; index < buffer.length; index += 1) {
      peak = Math.max(peak, Math.abs(buffer[index]));
    }
    if (peak <= 0) return;
    const scale = peakTarget / peak;
    for (let index = 0; index < buffer.length; index += 1) {
      buffer[index] *= scale;
    }
  }

  encodeMonoWav(samples: Float32Array, sampleRate: number): ArrayBuffer {
    const bytesPerSample = 2;
    const dataLength = samples.length * bytesPerSample;
    const buffer = new ArrayBuffer(44 + dataLength);
    const view = new DataView(buffer);

    const writeString = (offset: number, value: string) => {
      for (let index = 0; index < value.length; index += 1) {
        view.setUint8(offset + index, value.charCodeAt(index));
      }
    };

    writeString(0, 'RIFF');
    view.setUint32(4, 36 + dataLength, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * bytesPerSample, true);
    view.setUint16(32, bytesPerSample, true);
    view.setUint16(34, 16, true);
    writeString(36, 'data');
    view.setUint32(40, dataLength, true);

    let offset = 44;
    for (let index = 0; index < samples.length; index += 1) {
      const clamped = Math.max(-1, Math.min(1, samples[index]));
      view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7FFF, true);
      offset += 2;
    }

    return buffer;
  }

  getPerspectiveHeadingTitle(perspectiveKey: string): string {
    return PERSPECTIVES[perspectiveKey]?.title || perspectiveKey;
  }

  sanitizeFileNamePart(value: string): string {
    const normalized = value
      .trim()
      .replace(/[[\\/:*?"<>|#^\]]+/g, ' ')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^\.+|\.+$/g, '');

    return normalized || 'journal';
  }

  getUniqueMarkdownPath(folder: string, baseName: string): string {
    let candidate = `${folder}/${baseName}.md`;
    let counter = 1;

    while (this.app.vault.getAbstractFileByPath(candidate)) {
      counter += 1;
      candidate = `${folder}/${baseName}-${counter}.md`;
    }

    return candidate;
  }

  getMarkdownFilesInFolderRecursive(folderPath: string): TFile[] {
    const folder = this.app.vault.getAbstractFileByPath(folderPath);
    if (!(folder instanceof TFolder)) return [];

    const files: TFile[] = [];
    const walk = (current: TFolder) => {
      for (const child of current.children) {
        if (child instanceof TFile && child.extension === 'md') {
          files.push(child);
        } else if (child instanceof TFolder) {
          walk(child);
        }
      }
    };

    walk(folder);
    return files;
  }

  getOrCreateSplitLeaf(): WorkspaceLeaf {
    const splitLeaf = this.app.workspace.getLeaf('split', 'vertical');
    if (splitLeaf) return splitLeaf;
    return this.app.workspace.getRightLeaf(false) || this.app.workspace.getLeaf(true);
  }

  async openFileInSplit(file: TFile) {
    const leaf = this.getOrCreateSplitLeaf();
    await leaf.openFile(file);
    await this.app.workspace.revealLeaf(leaf);
  }

  buildPerspectiveSourceNoteLink(sourceFilePath: string, perspectiveKey: string): string {
    const perspective = PERSPECTIVES[perspectiveKey];
    if (!perspective) {
      return `[[${this.getWikiLinkTarget(sourceFilePath)}|${this.getFileDisplayName(sourceFilePath)}]]`;
    }
    return `[[${this.getWikiLinkTarget(sourceFilePath)}#${perspective.title}|${perspective.title}]]`;
  }

  getGoalMilestoneFolderPath(goalFilePath: string, goalTitle: string): string {
    const baseName = this.sanitizeFileNamePart(this.getFileDisplayName(goalFilePath) || goalTitle || 'goal');
    return `${this.settings.milestonesFolder}/${baseName}`;
  }

  async saveGeneratedGoal(goal: GoalSuggestion): Promise<TFile> {
    await this.ensureFolder(this.settings.goalsFolder);
    const date = new Date();
    const safeTitle = this.sanitizeFileNamePart(goal.title);
    const fileName = this.getUniqueMarkdownPath(this.settings.goalsFolder, safeTitle);
    const description = this.escapeYamlInlineString(goal.description);
    const title = this.escapeYamlInlineString(goal.title);
    const sourcePerspectives = goal.sourcePerspectives.length ? goal.sourcePerspectives.join(', ') : 'AI synthesis';
    const sourceAnalysisPath = goal.sourceAnalysisPath ? this.escapeYamlString(goal.sourceAnalysisPath) : '';
    const wikiTarget = goal.sourceAnalysisPath ? this.getWikiLinkTarget(goal.sourceAnalysisPath) : '';
    const sourceAnalysisLabel = goal.sourceAnalysisPath ? this.getFileDisplayName(goal.sourceAnalysisPath) : '';
    const sourceAnalysisLink = wikiTarget ? `[[${wikiTarget}|${sourceAnalysisLabel}]]` : '';
    const sourcePerspectiveLinks = wikiTarget
      ? goal.sourcePerspectives
          .map((perspectiveKey) => {
            const perspective = PERSPECTIVES[perspectiveKey];
            if (!perspective) return '';
            return `[[${wikiTarget}#${perspective.title}|${perspective.title}]]`;
          })
          .filter(Boolean)
          .join(', ')
      : '';

    const template = `---
type: goal
title: "${title}"
description: "${description}"
category: ${goal.category}
target_date: ${goal.targetDate || 'null'}
progress_percentage: 0
status: active
created: ${date.toISOString()}
source_perspectives: ${this.formatYamlStringArray(goal.sourcePerspectives)}
source_analysis_note: ${sourceAnalysisPath ? `"${sourceAnalysisPath}"` : 'null'}
milestones: ${this.formatYamlStringArray(goal.milestones)}
---

# 🎯 ${goal.title}

**Category:** ${GOAL_CATEGORIES[goal.category]}
**Target Date:** ${goal.targetDate || 'Not set'}
**Status:** Active
**Source Perspectives:** ${sourcePerspectives}
${sourceAnalysisLink ? `**Source Note:** ${sourceAnalysisLink}\n` : ''}${sourcePerspectiveLinks ? `**Derived From Analysis Types:** ${sourcePerspectiveLinks}\n` : ''}

## Description
${goal.description}

## Milestones
${goal.milestones.map((milestone) => `- [ ] ${milestone}`).join('\n') || '- [ ] Add first milestone'}

## Progress Notes

`;

    const file = await this.app.vault.create(fileName, template);
    await this.syncGoalMilestonesToFolder(file, true);
    const savedGoal = await this.getGoalFileData(file);
    if (savedGoal) {
      await this.app.vault.modify(file, this.buildStandardGoalNote(savedGoal));
      await this.updateGoalLinksInSourceAnalysis(savedGoal);
    }
    await this.syncGoalFileToFullCalendar(file);
    return file;
  }

  getMilestoneFolderFiles(): TFile[] {
    return this.getMarkdownFilesInFolderRecursive(this.settings.milestonesFolder);
  }

  getGoalOwnedMilestoneFiles(goalFilePath: string): TFile[] {
    return this.getMilestoneFolderFiles().filter((file) => {
      const frontmatter = this.app.metadataCache.getFileCache(file)?.frontmatter;
      return frontmatter?.deleometer_owner === 'deleometer'
        && typeof frontmatter.deleometer_goal_path === 'string'
        && frontmatter.deleometer_goal_path === goalFilePath;
    }).sort((a, b) => {
      const frontmatterA = this.app.metadataCache.getFileCache(a)?.frontmatter;
      const frontmatterB = this.app.metadataCache.getFileCache(b)?.frontmatter;
      const indexA = typeof frontmatterA?.deleometer_milestone_index === 'number'
        ? frontmatterA.deleometer_milestone_index
        : Number(frontmatterA?.deleometer_milestone_index || 0);
      const indexB = typeof frontmatterB?.deleometer_milestone_index === 'number'
        ? frontmatterB.deleometer_milestone_index
        : Number(frontmatterB?.deleometer_milestone_index || 0);
      return indexA - indexB;
    });
  }

  isManagedGoalPath(goalFilePath: string): boolean {
    return goalFilePath.startsWith(`${this.settings.goalsFolder}/`) && goalFilePath.toLowerCase().endsWith('.md');
  }

  buildMilestoneNote(event: {
    title: string;
    description: string;
    targetDate?: string;
    goalFile: TFile;
    goalTitle: string;
    milestoneIndex: number;
    sourceAnalysisPath?: string;
    sourcePerspectives?: string[];
  }): string {
    const goalLink = `[[${this.getWikiLinkTarget(event.goalFile.path)}|${event.goalTitle}]]`;
    const sourceNoteLink = event.sourceAnalysisPath
      ? `[[${this.getWikiLinkTarget(event.sourceAnalysisPath)}|${this.getFileDisplayName(event.sourceAnalysisPath)}]]`
      : '';
    const sourceTypeLinks = event.sourceAnalysisPath && event.sourcePerspectives?.length
      ? event.sourcePerspectives
          .map((perspectiveKey) => {
            const perspective = PERSPECTIVES[perspectiveKey];
            if (!perspective) return '';
            return `[[${this.getWikiLinkTarget(event.sourceAnalysisPath!)}#${perspective.title}|${perspective.title}]]`;
          })
          .filter(Boolean)
          .join(', ')
      : '';

    return `---
type: milestone
title: "${this.escapeYamlInlineString(event.title)}"
description: "${this.escapeYamlInlineString(event.description)}"
target_date: ${event.targetDate || 'null'}
status: active
created: ${new Date().toISOString()}
deleometer_owner: deleometer
deleometer_goal_path: "${this.escapeYamlString(event.goalFile.path)}"
deleometer_goal_title: "${this.escapeYamlString(event.goalTitle)}"
deleometer_milestone_index: ${event.milestoneIndex}
source_analysis_note: ${event.sourceAnalysisPath ? `"${this.escapeYamlString(event.sourceAnalysisPath)}"` : 'null'}
source_perspectives: ${this.formatYamlStringArray(event.sourcePerspectives || [])}
---

# ${event.title}

**Goal:** ${goalLink}
**Target Date:** ${event.targetDate || 'Not set'}
**Status:** Active
${sourceNoteLink ? `**Source Note:** ${sourceNoteLink}\n` : ''}${sourceTypeLinks ? `**Derived From:** ${sourceTypeLinks}\n` : ''}

## Description
${event.description}

## Notes

`;
  }

  async upsertGoalMilestoneNote(existingFile: TFile | null, event: {
    title: string;
    description: string;
    targetDate?: string;
    goalFile: TFile;
    goalTitle: string;
    milestoneIndex: number;
    sourceAnalysisPath?: string;
    sourcePerspectives?: string[];
  }): Promise<TFile> {
    const milestoneFolderPath = this.getGoalMilestoneFolderPath(event.goalFile.path, event.goalTitle);
    await this.ensureFolder(milestoneFolderPath);

    if (existingFile) {
      const content = await this.app.vault.cachedRead(existingFile);
      const looseFrontmatter = this.parseLooseFrontmatter(content);
      const cachedFrontmatter = this.app.metadataCache.getFileCache(existingFile)?.frontmatter;
      const frontmatter = looseFrontmatter && cachedFrontmatter
        ? { ...looseFrontmatter, ...cachedFrontmatter }
        : (cachedFrontmatter || looseFrontmatter);
      if (frontmatter?.status === 'merged' || frontmatter?.deleometer_consolidated === true) {
        return existingFile;
      }
    }

    const note = this.buildMilestoneNote(event);
    if (existingFile) {
      const desiredPath = `${milestoneFolderPath}/${this.sanitizeFileNamePart(`Milestone ${event.milestoneIndex} ${event.goalTitle}`)}.md`;
      if (existingFile.path !== desiredPath && !this.app.vault.getAbstractFileByPath(desiredPath)) {
        await this.app.fileManager.renameFile(existingFile, desiredPath);
        const renamed = this.getVaultMarkdownFile(desiredPath);
        if (renamed) existingFile = renamed;
      }
      await this.app.vault.modify(existingFile, note);
      return existingFile;
    }

    const path = this.getUniqueMarkdownPath(
      milestoneFolderPath,
      this.sanitizeFileNamePart(`Milestone ${event.milestoneIndex} ${event.goalTitle}`)
    );
    return await this.app.vault.create(path, note);
  }

  async deleteGoalMilestoneNotesByPath(goalFilePath: string) {
    const files = this.getGoalOwnedMilestoneFiles(goalFilePath);
    for (const file of files) {
      await this.app.fileManager.trashFile(file);
    }
  }

  async deleteGoalMilestoneNotes(goalFile: TFile) {
    await this.deleteGoalMilestoneNotesByPath(goalFile.path);
  }

  async syncGoalMilestonesToFolder(goalFile: TFile, _force: boolean = false): Promise<boolean> {
    if (!this.settings.milestonesFolder?.trim()) return false;

    const goal = await this.getGoalFileData(goalFile);
    if (!goal) return false;

    await this.ensureFolder(this.settings.milestonesFolder);
    await this.ensureFolder(this.getGoalMilestoneFolderPath(goal.file.path, goal.title));

    const existingFiles = this.getGoalOwnedMilestoneFiles(goalFile.path);
    const byIndex = new Map<number, TFile>();
    for (const file of existingFiles) {
      const frontmatter = this.app.metadataCache.getFileCache(file)?.frontmatter;
      const index = typeof frontmatter?.deleometer_milestone_index === 'number'
        ? frontmatter.deleometer_milestone_index
        : (typeof frontmatter?.deleometer_milestone_index === 'string' ? Number(frontmatter.deleometer_milestone_index) : NaN);
      if (Number.isFinite(index)) byIndex.set(index, file);
    }

    const expectedIndexes = new Set<number>();
    const milestoneDates = this.getScheduledMilestoneDates(goal.targetDate, goal.created, goal.milestones.length);
    for (let index = 0; index < goal.milestones.length; index += 1) {
      const milestoneIndex = index + 1;
      const milestoneText = goal.milestones[index];
      expectedIndexes.add(milestoneIndex);
      await this.upsertGoalMilestoneNote(byIndex.get(milestoneIndex) || null, {
        title: milestoneText,
        description: `Milestone ${milestoneIndex} for ${goal.title}`,
        targetDate: milestoneDates[index],
        goalFile,
        goalTitle: goal.title,
        milestoneIndex,
        sourceAnalysisPath: goal.sourceAnalysisPath,
        sourcePerspectives: goal.sourcePerspectives
      });
    }

    for (const [index, file] of Array.from(byIndex.entries())) {
      if (!expectedIndexes.has(index)) {
        await this.app.fileManager.trashFile(file);
      }
    }

    return true;
  }

  async syncAllGoalMilestonesToFolder(showNotice: boolean = false) {
    const goalStats = this.getGoalStats();
    let synced = 0;

    for (const goalFile of goalStats.goals) {
      const result = await this.syncGoalMilestonesToFolder(goalFile, true);
      if (result) synced += 1;
    }

    if (showNotice) {
      new Notice(`Synced milestones from ${synced} goal${synced === 1 ? '' : 's'} to folder`);
    }
  }

  async getMilestoneFileData(milestoneFile: TFile): Promise<MilestoneFileData | null> {
    const content = await this.app.vault.cachedRead(milestoneFile);
    const frontmatter = this.app.metadataCache.getFileCache(milestoneFile)?.frontmatter || this.parseLooseFrontmatter(content);
    if (!frontmatter) return null;

    const type = typeof frontmatter.type === 'string' ? frontmatter.type : '';
    const isOwnedMilestone = frontmatter.deleometer_owner === 'deleometer' && typeof frontmatter.deleometer_goal_path === 'string';
    if (type !== 'milestone' && !isOwnedMilestone) return null;

    const title = typeof frontmatter.title === 'string' && frontmatter.title.trim()
      ? frontmatter.title.trim()
      : milestoneFile.basename;
    const frontmatterDescription = typeof frontmatter.description === 'string' ? frontmatter.description.trim() : '';
    const description = frontmatterDescription || this.extractGoalSection(content, 'Description');
    const targetDate = this.isValidDateString(frontmatter.target_date) ? frontmatter.target_date.trim() : undefined;
    const goalPath = typeof frontmatter.deleometer_goal_path === 'string' ? frontmatter.deleometer_goal_path : undefined;
    const goalTitle = typeof frontmatter.deleometer_goal_title === 'string' ? frontmatter.deleometer_goal_title : undefined;
    const rawIndex = typeof frontmatter.deleometer_milestone_index === 'number'
      ? frontmatter.deleometer_milestone_index
      : (typeof frontmatter.deleometer_milestone_index === 'string' ? Number(frontmatter.deleometer_milestone_index) : NaN);
    const sourcePerspectives = Array.isArray(frontmatter.source_perspectives)
      ? frontmatter.source_perspectives.filter((item): item is string => typeof item === 'string')
      : [];

    return {
      file: milestoneFile,
      title,
      description,
      targetDate,
      goalPath,
      goalTitle,
      milestoneIndex: Number.isFinite(rawIndex) ? rawIndex : undefined,
      status: typeof frontmatter.status === 'string' ? frontmatter.status : 'active',
      created: typeof frontmatter.created === 'string' ? frontmatter.created : new Date(milestoneFile.stat.ctime).toISOString(),
      sourceAnalysisPath: typeof frontmatter.source_analysis_note === 'string' ? frontmatter.source_analysis_note : undefined,
      sourcePerspectives
    };
  }

  getMilestoneSimilarityTokens(value: string): string[] {
    const stopWords = new Set(['the', 'and', 'for', 'with', 'from', 'into', 'your', 'this', 'that', 'about', 'through', 'more', 'than', 'have', 'will', 'goal', 'goals', 'milestone', 'milestones', 'practice', 'develop', 'create']);
    return this.normalizeGoalText(value)
      .split(' ')
      .map((token) => token.trim())
      .filter((token) => token.length > 3 && !stopWords.has(token));
  }

  getMilestoneSimilarityScore(left: MilestoneFileData, right: MilestoneFileData): number {
    const leftText = `${left.title} ${left.description} ${left.goalTitle || ''}`;
    const rightText = `${right.title} ${right.description} ${right.goalTitle || ''}`;
    const leftTokens = new Set(this.getMilestoneSimilarityTokens(leftText));
    const rightTokens = new Set(this.getMilestoneSimilarityTokens(rightText));
    if (leftTokens.size === 0 || rightTokens.size === 0) return 0;

    const shared = Array.from(leftTokens).filter((token) => rightTokens.has(token));
    const union = new Set([...Array.from(leftTokens), ...Array.from(rightTokens)]);
    const jaccard = shared.length / union.size;
    const normalizedLeftTitle = this.normalizeGoalText(left.title);
    const normalizedRightTitle = this.normalizeGoalText(right.title);
    const titleIncludes = normalizedLeftTitle.length > 0 && normalizedRightTitle.length > 0
      && (normalizedLeftTitle.includes(normalizedRightTitle) || normalizedRightTitle.includes(normalizedLeftTitle));
    const sameGoal = !!left.goalPath && left.goalPath === right.goalPath;

    if (sameGoal && shared.length > 0) return Math.max(jaccard, 0.5);
    return titleIncludes ? Math.max(jaccard, 0.62) : jaccard;
  }

  buildMilestoneMergeDraft(milestones: MilestoneFileData[]): MilestoneMergeDraft {
    const sorted = [...milestones].sort((a, b) => b.title.length - a.title.length);
    const primary = sorted[0];
    const descriptions = Array.from(new Set(milestones.map((milestone) => milestone.description.trim()).filter(Boolean)));
    const targetDates = milestones.map((milestone) => milestone.targetDate).filter((value): value is string => !!value).sort();
    const goalPairs: { path: string; title: string }[] = [];
    for (const milestone of milestones) {
      if (!milestone.goalPath || goalPairs.some((pair) => pair.path === milestone.goalPath)) continue;
      goalPairs.push({ path: milestone.goalPath, title: milestone.goalTitle || this.getFileDisplayName(milestone.goalPath) });
    }
    const sourcePerspectives = Array.from(new Set(milestones.flatMap((milestone) => milestone.sourcePerspectives)));
    const sourceAnalysisPath = milestones.find((milestone) => milestone.sourceAnalysisPath)?.sourceAnalysisPath;

    return {
      sourceMilestones: milestones.sort((a, b) => a.title.localeCompare(b.title)),
      mergedTitle: primary.title,
      mergedDescription: descriptions.join('\n\n'),
      mergedTargetDate: targetDates[0],
      mergedGoalPaths: goalPairs.map((pair) => pair.path),
      mergedGoalTitles: goalPairs.map((pair) => pair.title),
      mergedSourceAnalysisPath: sourceAnalysisPath,
      mergedSourcePerspectives: sourcePerspectives
    };
  }

  async getMilestoneConsolidationDrafts(): Promise<MilestoneMergeDraft[]> {
    await this.syncAllGoalMilestonesToFolder(false);
    const milestones = (await Promise.all(this.getMilestoneFolderFiles().map((file) => this.getMilestoneFileData(file))))
      .filter((milestone): milestone is MilestoneFileData => !!milestone)
      .filter((milestone) => milestone.status !== 'completed' && milestone.status !== 'merged');

    const visited = new Set<string>();
    const drafts: MilestoneMergeDraft[] = [];

    for (const milestone of milestones) {
      if (visited.has(milestone.file.path)) continue;
      const group = [milestone];
      visited.add(milestone.file.path);

      for (const candidate of milestones) {
        if (visited.has(candidate.file.path)) continue;
        if (this.getMilestoneSimilarityScore(milestone, candidate) >= 0.42) {
          group.push(candidate);
          visited.add(candidate.file.path);
        }
      }

      if (group.length < 2) continue;
      drafts.push(this.buildMilestoneMergeDraft(group));
    }

    return drafts;
  }

  buildMergedMilestoneNote(draft: MilestoneMergeDraft): string {
    const primary = [...draft.sourceMilestones].sort((a, b) => a.file.path.localeCompare(b.file.path))[0];
    const created = draft.sourceMilestones
      .map((milestone) => milestone.created)
      .filter(Boolean)
      .sort()[0] || new Date().toISOString();
    const sourceLinks = draft.sourceMilestones
      .map((milestone) => `- [[${this.getWikiLinkTarget(milestone.file.path)}|${milestone.title}]]`)
      .join('\n');
    const goalLinks = draft.mergedGoalPaths
      .map((goalPath, index) => {
        const label = draft.mergedGoalTitles[index] || this.getFileDisplayName(goalPath);
        return `- [[${this.getWikiLinkTarget(goalPath)}|${label}]]`;
      })
      .join('\n');
    const sourceNoteLink = draft.mergedSourceAnalysisPath
      ? `[[${this.getWikiLinkTarget(draft.mergedSourceAnalysisPath)}|${this.getFileDisplayName(draft.mergedSourceAnalysisPath)}]]`
      : '';
    const sourcePerspectiveLinks = draft.mergedSourceAnalysisPath
      ? draft.mergedSourcePerspectives
          .map((perspectiveKey) => {
            const perspective = PERSPECTIVES[perspectiveKey];
            if (!perspective) return '';
            return `[[${this.getWikiLinkTarget(draft.mergedSourceAnalysisPath!)}#${perspective.title}|${perspective.title}]]`;
          })
          .filter(Boolean)
          .join(', ')
      : '';

    return `---
type: milestone
title: "${this.escapeYamlInlineString(draft.mergedTitle)}"
description: "${this.escapeYamlInlineString(draft.mergedDescription)}"
target_date: ${draft.mergedTargetDate || 'null'}
status: active
created: ${created}
deleometer_owner: deleometer
deleometer_consolidated: true
deleometer_goal_path: ${primary?.goalPath ? `"${this.escapeYamlString(primary.goalPath)}"` : 'null'}
deleometer_goal_title: ${primary?.goalTitle ? `"${this.escapeYamlString(primary.goalTitle)}"` : 'null'}
deleometer_milestone_index: ${typeof primary?.milestoneIndex === 'number' ? primary.milestoneIndex : 'null'}
source_goal_paths: ${this.formatYamlStringArray(draft.mergedGoalPaths)}
source_goal_titles: ${this.formatYamlStringArray(draft.mergedGoalTitles)}
source_perspectives: ${this.formatYamlStringArray(draft.mergedSourcePerspectives)}
source_analysis_note: ${draft.mergedSourceAnalysisPath ? `"${this.escapeYamlString(draft.mergedSourceAnalysisPath)}"` : 'null'}
merged_from: ${this.formatYamlStringArray(draft.sourceMilestones.map((milestone) => milestone.file.path))}
---

# ${draft.mergedTitle}

**Target Date:** ${draft.mergedTargetDate || 'Not set'}
**Status:** Active
${sourceNoteLink ? `**Source Note:** ${sourceNoteLink}\n` : ''}${sourcePerspectiveLinks ? `**Derived From Analysis Types:** ${sourcePerspectiveLinks}\n` : ''}

## Description
${draft.mergedDescription}

${goalLinks ? `## Related Goals\n${goalLinks}\n\n` : ''}## Merged From Milestones
${sourceLinks}

## Notes

`;
  }

  buildMergedMilestoneSourceNote(targetMilestonePath: string, mergedTitle: string, looseFrontmatter?: Record<string, unknown>): string {
    const created = typeof looseFrontmatter?.created === 'string' ? `created: ${looseFrontmatter.created}\n` : '';
    const goalPath = typeof looseFrontmatter?.deleometer_goal_path === 'string'
      ? `deleometer_goal_path: "${this.escapeYamlString(looseFrontmatter.deleometer_goal_path)}"\n`
      : '';
    const goalTitle = typeof looseFrontmatter?.deleometer_goal_title === 'string'
      ? `deleometer_goal_title: "${this.escapeYamlString(looseFrontmatter.deleometer_goal_title)}"\n`
      : '';
    const rawIndex = typeof looseFrontmatter?.deleometer_milestone_index === 'number'
      ? looseFrontmatter.deleometer_milestone_index
      : (typeof looseFrontmatter?.deleometer_milestone_index === 'string' ? Number(looseFrontmatter.deleometer_milestone_index) : NaN);
    const milestoneIndex = Number.isFinite(rawIndex) ? `deleometer_milestone_index: ${rawIndex}\n` : '';
    return `---
type: milestone
status: merged
merged_into: "${this.escapeYamlInlineString(targetMilestonePath)}"
deleometer_owner: deleometer
${goalPath}${goalTitle}${milestoneIndex}
${created}
---

# Milestone Merged

This milestone has been consolidated into [[${this.getWikiLinkTarget(targetMilestonePath)}|${mergedTitle}]].
`;
  }

  async consolidateMilestoneDrafts(drafts: MilestoneMergeDraft[]) {
    let mergedCount = 0;

    for (const draft of drafts) {
      if (draft.sourceMilestones.length < 2) continue;

      const sortedMilestones = [...draft.sourceMilestones].sort((a, b) => a.file.path.localeCompare(b.file.path));
      const primary = sortedMilestones[0];
      const primaryFile = primary.file;

      await this.app.vault.modify(primaryFile, this.buildMergedMilestoneNote(draft));

      for (const duplicate of sortedMilestones.slice(1)) {
        const content = await this.app.vault.cachedRead(duplicate.file);
        await this.app.vault.modify(
          duplicate.file,
          this.buildMergedMilestoneSourceNote(primaryFile.path, draft.mergedTitle, this.parseLooseFrontmatter(content) || undefined)
        );
      }

      mergedCount += 1;
    }

    if (mergedCount > 0) {
      new Notice(`Consolidated ${mergedCount} similar milestone group${mergedCount === 1 ? '' : 's'}`);
    }
  }

  async openMilestoneConsolidationModal() {
    const drafts = await this.getMilestoneConsolidationDrafts();
    if (drafts.length === 0) {
      new Notice('No similar milestone groups found');
      return;
    }
    new MilestoneConsolidationModal(this.app, this, drafts).open();
  }

  isValidDateString(value: unknown): value is string {
    return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim());
  }

  isUsableGoalTargetDate(value: string): boolean {
    if (!this.isValidDateString(value)) return false;
    const today = this.parseDateOnly(this.formatDateOnly(new Date()));
    const target = this.parseDateOnly(value);
    return target.getTime() >= today.getTime();
  }

  parseDateOnly(value: string): Date {
    return new Date(`${value}T00:00:00`);
  }

  formatDateOnly(value: Date): string {
    const year = value.getFullYear();
    const month = `${value.getMonth() + 1}`.padStart(2, '0');
    const day = `${value.getDate()}`.padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  addDays(value: Date, days: number): Date {
    const next = new Date(value);
    next.setDate(next.getDate() + days);
    return next;
  }

  async getGoalCalendarData(goalFile: TFile): Promise<{
    title: string;
    targetDate?: string;
    milestones: string[];
    created: string;
    sourceAnalysisPath?: string;
    sourcePerspectives: string[];
  } | null> {
    const goal = await this.getGoalFileData(goalFile);
    if (!goal) return null;

    return {
      title: goal.title,
      targetDate: goal.targetDate,
      milestones: goal.milestones,
      created: goal.created,
      sourceAnalysisPath: goal.sourceAnalysisPath,
      sourcePerspectives: goal.sourcePerspectives
    };
  }

  async getGoalFileData(goalFile: TFile): Promise<GoalFileData | null> {
    const content = await this.app.vault.cachedRead(goalFile);
    let frontmatter = this.app.metadataCache.getFileCache(goalFile)?.frontmatter;
    const looseFrontmatter = this.parseLooseFrontmatter(content);
    if (!frontmatter && looseFrontmatter) {
      frontmatter = looseFrontmatter;
    } else if (frontmatter && looseFrontmatter) {
      frontmatter = { ...looseFrontmatter, ...frontmatter };
    }
    if (!frontmatter || !this.isGoalFile(goalFile)) return null;

    const title = typeof frontmatter.title === 'string' && frontmatter.title.trim()
      ? frontmatter.title.trim()
      : goalFile.basename;
    const description = typeof frontmatter.description === 'string' && frontmatter.description.trim()
      ? frontmatter.description.trim()
      : this.extractGoalSection(content, 'Description') || '';
    const category = typeof frontmatter.category === 'string' && Object.prototype.hasOwnProperty.call(GOAL_CATEGORIES, frontmatter.category)
      ? frontmatter.category
      : 'personal_growth';
    const targetDate = this.isValidDateString(frontmatter.target_date) ? frontmatter.target_date : undefined;
    const created = typeof frontmatter.created === 'string' && frontmatter.created
      ? frontmatter.created
      : goalFile.stat.ctime ? new Date(goalFile.stat.ctime).toISOString() : new Date().toISOString();
    const sourceAnalysisPath = typeof frontmatter.source_analysis_note === 'string' && frontmatter.source_analysis_note.trim()
      ? frontmatter.source_analysis_note.trim()
      : undefined;
    const sourcePerspectives = Array.isArray(frontmatter.source_perspectives)
      ? frontmatter.source_perspectives.filter((item): item is string => typeof item === 'string')
      : [];
    const status = typeof frontmatter.status === 'string' ? frontmatter.status : 'active';

    let milestones = Array.isArray(frontmatter.milestones)
      ? frontmatter.milestones.filter((item): item is string => typeof item === 'string').map((item) => item.trim()).filter(Boolean)
      : [];

    if (milestones.length === 0) {
      milestones = this.extractGoalChecklist(content, 'Milestones');
    }

    return { file: goalFile, title, description, category, targetDate, milestones, created, sourceAnalysisPath, sourcePerspectives, status };
  }

  getFrontmatterBlock(content: string): string | null {
    if (!content.startsWith('---\n')) return null;
    const frontmatterEnd = content.indexOf('\n---\n', 4);
    if (frontmatterEnd === -1) return null;
    return content.slice(4, frontmatterEnd);
  }

  parseLooseFrontmatterValue(key: string, rawValue: string): unknown {
    const value = rawValue.trim();
    if (!value) return '';

    try {
      const parsed: unknown = parseYaml(`${key}: ${value}`);
      if (parsed && typeof parsed === 'object' && key in parsed) {
        return (parsed as Record<string, unknown>)[key];
      }
    } catch {
      // Fall through to the looser string-based parser below.
    }

    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      return value.slice(1, -1);
    }

    if (value === 'null') return null;
    if (value === 'true') return true;
    if (value === 'false') return false;

    return value;
  }

  parseLooseFrontmatter(content: string): Record<string, unknown> | null {
    const block = this.getFrontmatterBlock(content);
    if (!block) return null;

    const lines = block.split('\n');
    const frontmatter: Record<string, unknown> = {};

    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index];
      const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*):\s*(.*)$/);
      if (!match) continue;

      const [, key, rawValue] = match;
      frontmatter[key] = this.parseLooseFrontmatterValue(key, rawValue);

      if (rawValue.startsWith('"') && !rawValue.endsWith('"')) {
        while (index + 1 < lines.length && !/^[A-Za-z_][A-Za-z0-9_]*:\s*/.test(lines[index + 1])) {
          index += 1;
        }
      }
    }

    return frontmatter;
  }

  extractGoalSection(content: string, heading: string): string {
    const pattern = new RegExp(`\\n##(?:#+)?\\s+[\\d.]*\\s*${heading}\\b[.:]?([\\s\\S]*?)(?:\\n##(?:#+)?\\s+|\\n#\\s+|$)`, 'i');
    const match = content.match(pattern);
    return match?.[1]?.trim() || '';
  }

  extractGoalChecklist(content: string, heading: string): string[] {
    const section = this.extractGoalSection(content, heading);
    if (!section) return [];
    return section
      .split('\n')
      .map((line) => line.match(/^\s*-\s+\[[ xX]\]\s+(.+?)\s*$/)?.[1]?.trim() || line.match(/^\s*-\s+(.+?)\s*$/)?.[1]?.trim() || '')
      .filter(Boolean);
  }

  normalizeGoalText(value: string): string {
    return value.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  getGoalSimilarityTokens(value: string): string[] {
    const stopWords = new Set(['the', 'and', 'for', 'with', 'from', 'into', 'your', 'this', 'that', 'about', 'through', 'more', 'than', 'have', 'will', 'goal', 'practice', 'develop']);
    return this.normalizeGoalText(value)
      .split(' ')
      .map((token) => token.trim())
      .filter((token) => token.length > 3 && !stopWords.has(token));
  }

  getGoalSimilarityScore(left: GoalFileData, right: GoalFileData): number {
    const leftTokens = new Set(this.getGoalSimilarityTokens(`${left.title} ${left.description}`));
    const rightTokens = new Set(this.getGoalSimilarityTokens(`${right.title} ${right.description}`));
    if (leftTokens.size === 0 || rightTokens.size === 0) return 0;

    const shared = Array.from(leftTokens).filter((token) => rightTokens.has(token));
    const union = new Set([...Array.from(leftTokens), ...Array.from(rightTokens)]);
    const jaccard = shared.length / union.size;
    const titleIncludes = this.normalizeGoalText(left.title).includes(this.normalizeGoalText(right.title))
      || this.normalizeGoalText(right.title).includes(this.normalizeGoalText(left.title));

    if (shared.some((token) => token.includes('mindful') || token.includes('mindfulness'))) {
      return Math.max(jaccard, 0.7);
    }

    return titleIncludes ? Math.max(jaccard, 0.6) : jaccard;
  }

  async getConsolidationDrafts(): Promise<GoalMergeDraft[]> {
    const goalStats = this.getGoalStats();
    const goals = (await Promise.all(goalStats.goals.map((file) => this.getGoalFileData(file))))
      .filter((goal): goal is GoalFileData => !!goal)
      .filter((goal) => goal.status !== 'completed' && goal.status !== 'merged');

    const visited = new Set<string>();
    const drafts: GoalMergeDraft[] = [];

    for (const goal of goals) {
      if (visited.has(goal.file.path)) continue;
      const group = [goal];
      visited.add(goal.file.path);

      for (const candidate of goals) {
        if (visited.has(candidate.file.path)) continue;
        if (this.getGoalSimilarityScore(goal, candidate) >= 0.34) {
          group.push(candidate);
          visited.add(candidate.file.path);
        }
      }

      if (group.length < 2) continue;
      drafts.push(this.buildGoalMergeDraft(group));
    }

    return drafts;
  }

  buildGoalMergeDraft(goals: GoalFileData[]): GoalMergeDraft {
    const sorted = [...goals].sort((a, b) => b.title.length - a.title.length);
    const primary = sorted[0];
    const descriptions = Array.from(new Set(goals.map((goal) => goal.description.trim()).filter(Boolean)));
    const milestones = Array.from(new Set(goals.flatMap((goal) => goal.milestones))).filter(Boolean);
    const targetDates = goals.map((goal) => goal.targetDate).filter((value): value is string => !!value).sort();
    const sourcePerspectives = Array.from(new Set(goals.flatMap((goal) => goal.sourcePerspectives)));
    const sourceAnalysisPath = goals.find((goal) => goal.sourceAnalysisPath)?.sourceAnalysisPath;

    return {
      sourceGoals: goals.sort((a, b) => a.title.localeCompare(b.title)),
      mergedTitle: primary.title,
      mergedDescription: descriptions.join('\n\n'),
      mergedCategory: primary.category,
      mergedTargetDate: targetDates[targetDates.length - 1],
      mergedMilestones: milestones,
      mergedSourceAnalysisPath: sourceAnalysisPath,
      mergedSourcePerspectives: sourcePerspectives
    };
  }

  buildMergedGoalNote(draft: GoalMergeDraft): string {
    const created = draft.sourceGoals
      .map((goal) => goal.created)
      .filter(Boolean)
      .sort()[0] || new Date().toISOString();
    const mergedFromLinks = draft.sourceGoals
      .map((goal) => `- [[${this.getWikiLinkTarget(goal.file.path)}|${goal.title}]]`)
      .join('\n');
    const sourceNoteLink = draft.mergedSourceAnalysisPath
      ? `[[${this.getWikiLinkTarget(draft.mergedSourceAnalysisPath)}|${this.getFileDisplayName(draft.mergedSourceAnalysisPath)}]]`
      : '';
    const sourcePerspectiveLinks = draft.mergedSourceAnalysisPath
      ? draft.mergedSourcePerspectives
          .map((perspectiveKey) => {
            const perspective = PERSPECTIVES[perspectiveKey];
            if (!perspective) return '';
            return `[[${this.getWikiLinkTarget(draft.mergedSourceAnalysisPath!)}#${perspective.title}|${perspective.title}]]`;
          })
          .filter(Boolean)
          .join(', ')
      : '';

    return `---
type: goal
title: "${this.escapeYamlInlineString(draft.mergedTitle)}"
description: "${this.escapeYamlInlineString(draft.mergedDescription)}"
category: ${draft.mergedCategory}
target_date: ${draft.mergedTargetDate || 'null'}
progress_percentage: 0
status: active
created: ${created}
source_perspectives: ${this.formatYamlStringArray(draft.mergedSourcePerspectives)}
source_analysis_note: ${draft.mergedSourceAnalysisPath ? `"${this.escapeYamlString(draft.mergedSourceAnalysisPath)}"` : 'null'}
milestones: ${this.formatYamlStringArray(draft.mergedMilestones)}
merged_from: ${this.formatYamlStringArray(draft.sourceGoals.map((goal) => goal.file.path))}
---

# 🎯 ${draft.mergedTitle}

**Category:** ${GOAL_CATEGORIES[draft.mergedCategory]}
**Target Date:** ${draft.mergedTargetDate || 'Not set'}
**Status:** Active
${sourceNoteLink ? `**Source Note:** ${sourceNoteLink}\n` : ''}${sourcePerspectiveLinks ? `**Derived From Analysis Types:** ${sourcePerspectiveLinks}\n` : ''}

## Description
${draft.mergedDescription}

## Milestones
${draft.mergedMilestones.map((milestone) => `- [ ] ${milestone}`).join('\n') || '- [ ] Add first milestone'}

## Merged From Goals
${mergedFromLinks}

## Progress Notes

`;
  }

  buildMergedSourceNote(targetGoalPath: string, mergedTitle: string): string {
    return `---
type: goal
status: merged
merged_into: "${this.escapeYamlString(targetGoalPath)}"
---

# 🔀 Goal Merged

This goal has been consolidated into [[${this.getWikiLinkTarget(targetGoalPath)}|${mergedTitle}]].
`;
  }

  async deleteGoalCalendarEventsByPath(goalFilePath: string) {
    const files = await this.getGoalOwnedCalendarFiles(goalFilePath);
    for (const file of files) {
      await this.app.fileManager.trashFile(file);
    }
  }

  async deleteGoalCalendarEvents(goalFile: TFile) {
    await this.deleteGoalCalendarEventsByPath(goalFile.path);
  }

  async handleGoalFileDeleted(goalFilePath: string) {
    try {
      await this.deleteGoalMilestoneNotesByPath(goalFilePath);
      await this.deleteGoalCalendarEventsByPath(goalFilePath);
    } catch (error) {
      this.logError('Could not clean up deleted Deleometer goal artifacts', error, goalFilePath);
    }
  }

  buildStandardGoalNote(goal: GoalFileData, extras?: { mergedFrom?: string[]; progressNotes?: string }) {
    const sourceAnalysisPath = goal.sourceAnalysisPath ? this.escapeYamlString(goal.sourceAnalysisPath) : '';
    const sourceNoteLink = goal.sourceAnalysisPath
      ? `[[${this.getWikiLinkTarget(goal.sourceAnalysisPath)}|${this.getFileDisplayName(goal.sourceAnalysisPath)}]]`
      : '';
    const sourcePerspectiveLinks = goal.sourceAnalysisPath
      ? goal.sourcePerspectives
          .map((perspectiveKey) => {
            const perspective = PERSPECTIVES[perspectiveKey];
            if (!perspective) return '';
            return `[[${this.getWikiLinkTarget(goal.sourceAnalysisPath!)}#${perspective.title}|${perspective.title}]]`;
          })
          .filter(Boolean)
          .join(', ')
      : '';
    const mergedFromLinks = extras?.mergedFrom?.length
      ? extras.mergedFrom.map((path) => `- [[${this.getWikiLinkTarget(path)}|${this.getFileDisplayName(path)}]]`).join('\n')
      : '';
    const milestoneFiles = this.getGoalOwnedMilestoneFiles(goal.file.path);
    const milestoneNoteLinks = milestoneFiles.length
      ? milestoneFiles.map((file) => `- [[${this.getWikiLinkTarget(file.path)}|${this.getFileDisplayName(file.path)}]]`).join('\n')
      : '';

    return `---
type: goal
title: "${this.escapeYamlInlineString(goal.title)}"
description: "${this.escapeYamlInlineString(goal.description)}"
category: ${goal.category}
target_date: ${goal.targetDate || 'null'}
progress_percentage: 0
status: ${goal.status || 'active'}
created: ${goal.created}
source_perspectives: ${this.formatYamlStringArray(goal.sourcePerspectives)}
source_analysis_note: ${sourceAnalysisPath ? `"${sourceAnalysisPath}"` : 'null'}
milestones: ${this.formatYamlStringArray(goal.milestones)}
${extras?.mergedFrom?.length ? `merged_from: ${this.formatYamlStringArray(extras.mergedFrom)}\n` : ''}
---

# 🎯 ${goal.title}

**Category:** ${GOAL_CATEGORIES[goal.category] || goal.category}
**Target Date:** ${goal.targetDate || 'Not set'}
**Status:** ${goal.status === 'completed' ? 'Completed' : 'Active'}
${sourceNoteLink ? `**Source Note:** ${sourceNoteLink}\n` : ''}${sourcePerspectiveLinks ? `**Derived From Analysis Types:** ${sourcePerspectiveLinks}\n` : ''}

## Description
${goal.description}

## Milestones
${goal.milestones.map((milestone) => `- [ ] ${milestone}`).join('\n') || '- [ ] Add first milestone'}
${milestoneNoteLinks ? `\n\n## Milestone Notes\n${milestoneNoteLinks}\n` : ''}
${mergedFromLinks ? `\n\n## Merged From Goals\n${mergedFromLinks}\n` : ''}

## Progress Notes
${extras?.progressNotes?.trim() ? `\n${extras.progressNotes.trim()}\n` : '\n'}
`;
  }

  buildMergedRedirectNote(targetGoalPath: string, mergedTitle: string, looseFrontmatter?: Record<string, unknown>) {
    const created = typeof looseFrontmatter?.created === 'string' ? `created: ${looseFrontmatter.created}\n` : '';
    const updated = typeof looseFrontmatter?.updated === 'string' ? `updated: ${looseFrontmatter.updated}\n` : '';
    return `---
type: goal
status: merged
merged_into: "${this.escapeYamlInlineString(targetGoalPath)}"
${created}${updated}
---

# 🔀 Goal Merged

This goal has been consolidated into [[${this.getWikiLinkTarget(targetGoalPath)}|${mergedTitle}]].
`;
  }

  async repairGoalFrontmatterFile(goalFile: TFile): Promise<boolean> {
    const content = await this.app.vault.cachedRead(goalFile);
    const looseFrontmatter = this.parseLooseFrontmatter(content);
    if (!looseFrontmatter) return false;

    if (looseFrontmatter.status === 'merged' && typeof looseFrontmatter.merged_into === 'string') {
      const mergedInto = looseFrontmatter.merged_into;
      const repaired = this.buildMergedRedirectNote(mergedInto, this.getFileDisplayName(mergedInto), looseFrontmatter);
      if (content !== repaired) {
        await this.app.vault.modify(goalFile, repaired);
        return true;
      }
      return false;
    }

    const goal = await this.getGoalFileData(goalFile);
    if (!goal) return false;

    const mergedFrom = Array.isArray(looseFrontmatter.merged_from)
      ? looseFrontmatter.merged_from.filter((item): item is string => typeof item === 'string')
      : [];
    const progressNotes = this.extractGoalSection(content, 'Progress Notes');
    const repaired = this.buildStandardGoalNote(goal, { mergedFrom, progressNotes });

    if (content !== repaired) {
      await this.app.vault.modify(goalFile, repaired);
      return true;
    }

    return false;
  }

  async repairAllGoalFrontmatter(showNotice: boolean = false) {
    const goalFiles = this.getMarkdownFilesInFolderRecursive(this.settings.goalsFolder);
    let repaired = 0;

    for (const file of goalFiles) {
      const changed = await this.repairGoalFrontmatterFile(file);
      if (changed) repaired += 1;
    }

    if (showNotice) {
      new Notice(repaired > 0 ? `🛠️ Repaired ${repaired} goal note${repaired === 1 ? '' : 's'}` : 'No goal notes needed repair');
    }
  }

  async consolidateGoalDrafts(drafts: GoalMergeDraft[]) {
    let mergedCount = 0;

    for (const draft of drafts) {
      if (draft.sourceGoals.length < 2) continue;

      const sortedGoals = [...draft.sourceGoals].sort((a, b) => a.file.path.localeCompare(b.file.path));
      const primary = sortedGoals[0];
      const primaryFile = primary.file;

      await this.app.vault.modify(primaryFile, this.buildMergedGoalNote(draft));
      await this.syncGoalMilestonesToFolder(primaryFile, true);
      await this.syncGoalFileToFullCalendar(primaryFile, true);

      for (const duplicate of sortedGoals.slice(1)) {
        await this.deleteGoalMilestoneNotes(duplicate.file);
        await this.deleteGoalCalendarEvents(duplicate.file);
        await this.app.vault.modify(duplicate.file, this.buildMergedSourceNote(primaryFile.path, draft.mergedTitle));
      }

      mergedCount += 1;
    }

    if (mergedCount > 0) {
      new Notice(`🎯 Consolidated ${mergedCount} similar goal group${mergedCount === 1 ? '' : 's'}`);
    }
  }

  async openGoalConsolidationModal() {
    await this.repairAllGoalFrontmatter(false);
    const drafts = await this.getConsolidationDrafts();
    if (drafts.length === 0) {
      new Notice('No similar goal groups found');
      return;
    }
    new GoalConsolidationModal(this.app, this, drafts).open();
  }

  getScheduledMilestoneDates(targetDate: string | undefined, createdAt: string, milestoneCount: number): string[] {
    if (milestoneCount <= 0) return [];

    const createdDate = Number.isNaN(new Date(createdAt).getTime()) ? new Date() : new Date(createdAt);
    const startDate = this.parseDateOnly(this.formatDateOnly(createdDate));

    if (targetDate && this.isValidDateString(targetDate)) {
      const endDate = this.parseDateOnly(targetDate);
      const totalDays = Math.max(1, Math.round((endDate.getTime() - startDate.getTime()) / 86400000));
      return Array.from({ length: milestoneCount }, (_, index) => {
        const offset = Math.max(0, Math.round((totalDays * (index + 1)) / (milestoneCount + 1)));
        const scheduled = this.addDays(startDate, offset);
        return this.formatDateOnly(scheduled > endDate ? endDate : scheduled);
      });
    }

    return Array.from({ length: milestoneCount }, (_, index) => this.formatDateOnly(this.addDays(startDate, (index + 1) * 7)));
  }

  async getCalendarEventFrontmatter(file: TFile): Promise<Record<string, unknown> | null> {
    const cachedFrontmatter = this.app.metadataCache.getFileCache(file)?.frontmatter;
    const content = await this.app.vault.cachedRead(file);
    const looseFrontmatter = this.parseLooseFrontmatter(content);
    if (cachedFrontmatter && looseFrontmatter) return { ...looseFrontmatter, ...cachedFrontmatter };
    return cachedFrontmatter || looseFrontmatter;
  }

  async getGoalOwnedCalendarFiles(goalFilePath: string): Promise<TFile[]> {
    const ownedFiles: TFile[] = [];
    for (const file of this.getMarkdownFilesInFolderRecursive(this.settings.fullCalendarFolder)) {
      const frontmatter = await this.getCalendarEventFrontmatter(file);
      if (frontmatter?.deleometer_owner === 'deleometer'
        && (frontmatter.deleometer_event_kind === 'goal_due' || frontmatter.deleometer_event_kind === 'milestone')
        && typeof frontmatter.deleometer_goal_path === 'string'
        && frontmatter.deleometer_goal_path === goalFilePath) {
        ownedFiles.push(file);
      }
    }
    return ownedFiles;
  }

  getFullCalendarEventBaseName(event: {
    title: string;
    date: string;
    goalTitle: string;
    kind: 'goal_due' | 'milestone';
    milestoneIndex?: number;
  }): string {
    return `${event.date} ${event.kind === 'goal_due' ? 'Goal Due' : `Milestone ${event.milestoneIndex ?? ''}`} ${event.goalTitle}`.trim();
  }

  getFullCalendarEventPath(event: {
    title: string;
    date: string;
    goalTitle: string;
    kind: 'goal_due' | 'milestone';
    milestoneIndex?: number;
  }): string {
    return `${this.settings.fullCalendarFolder}/${this.sanitizeFileNamePart(this.getFullCalendarEventBaseName(event))}.md`;
  }

  buildFullCalendarEventId(goalFilePath: string, kind: 'goal_due' | 'milestone', milestoneIndex?: number): string {
    const goalId = this.sanitizeFileNamePart(goalFilePath.replace(/\.md$/i, '').replace(/\//g, '-')).toLowerCase();
    const suffix = kind === 'milestone' ? `-${milestoneIndex || 0}` : '';
    return `deleometer-${goalId}-${kind}${suffix}`;
  }

  buildFullCalendarEventNote(event: {
    title: string;
    date: string;
    goalFile: TFile;
    goalTitle: string;
    kind: 'goal_due' | 'milestone';
    milestoneIndex?: number;
    milestoneText?: string;
    sourceAnalysisPath?: string;
    sourcePerspectives?: string[];
  }): string {
    const goalWikiTarget = this.getWikiLinkTarget(event.goalFile.path);
    const goalLink = `[[${goalWikiTarget}|${event.goalTitle}]]`;
    const eventId = this.buildFullCalendarEventId(event.goalFile.path, event.kind, event.milestoneIndex);
    const sourceAnalysisPath = event.sourceAnalysisPath;
    const sourceNoteLink = sourceAnalysisPath
      ? `[[${this.getWikiLinkTarget(sourceAnalysisPath)}|${this.getFileDisplayName(sourceAnalysisPath)}]]`
      : '';
    const sourceTypeLinks = sourceAnalysisPath && event.sourcePerspectives?.length
      ? event.sourcePerspectives
          .map((perspectiveKey) => {
            const perspective = PERSPECTIVES[perspectiveKey];
            if (!perspective) return '';
            return `[[${this.getWikiLinkTarget(sourceAnalysisPath)}#${perspective.title}|${perspective.title}]]`;
          })
          .filter(Boolean)
          .join(', ')
      : '';

    return `---
id: ${eventId}
title: "${this.escapeYamlString(event.title)}"
type: single
date: ${event.date}
allDay: true
deleometer_owner: deleometer
deleometer_event_kind: ${event.kind}
deleometer_goal_path: "${this.escapeYamlString(event.goalFile.path)}"
deleometer_goal_title: "${this.escapeYamlString(event.goalTitle)}"
deleometer_milestone_index: ${typeof event.milestoneIndex === 'number' ? event.milestoneIndex : 'null'}
deleometer_milestone_text: ${event.milestoneText ? `"${this.escapeYamlString(event.milestoneText)}"` : 'null'}
source_analysis_note: ${event.sourceAnalysisPath ? `"${this.escapeYamlString(event.sourceAnalysisPath)}"` : 'null'}
source_perspectives: ${this.formatYamlStringArray(event.sourcePerspectives || [])}
---

# ${event.title}

**Goal:** ${goalLink}
**Date:** ${event.date}
${sourceNoteLink ? `**Source Note:** ${sourceNoteLink}\n` : ''}${sourceTypeLinks ? `**Derived From:** ${sourceTypeLinks}\n` : ''}

${event.kind === 'goal_due'
  ? `This marks the target date for ${goalLink}.`
  : `Recommended milestone for ${goalLink}: ${event.milestoneText || ''}`}
`;
  }

  async upsertGoalCalendarEvent(existingFile: TFile | null, event: {
    title: string;
    date: string;
    goalFile: TFile;
    goalTitle: string;
    kind: 'goal_due' | 'milestone';
    milestoneIndex?: number;
    milestoneText?: string;
    sourceAnalysisPath?: string;
    sourcePerspectives?: string[];
  }) {
    const note = this.buildFullCalendarEventNote(event);
    if (existingFile) {
      const desiredPath = this.getFullCalendarEventPath(event);
      if (existingFile.path !== desiredPath && !this.app.vault.getAbstractFileByPath(desiredPath)) {
        await this.ensureFolder(this.settings.fullCalendarFolder);
        await this.app.fileManager.renameFile(existingFile, desiredPath);
        const renamed = this.getVaultMarkdownFile(desiredPath);
        if (renamed) existingFile = renamed;
      }
      await this.app.vault.modify(existingFile, note);
      return existingFile;
    }

    const desiredPath = this.getFullCalendarEventPath(event);
    const path = this.app.vault.getAbstractFileByPath(desiredPath)
      ? this.getUniqueMarkdownPath(this.settings.fullCalendarFolder, this.sanitizeFileNamePart(this.getFullCalendarEventBaseName(event)))
      : desiredPath;
    return await this.app.vault.create(path, note);
  }

  async syncGoalFileToFullCalendar(goalFile: TFile, force: boolean = false): Promise<boolean> {
    if ((!this.settings.autoSyncGoalsToFullCalendar && !force) || !this.settings.fullCalendarFolder?.trim()) return false;

    const goal = await this.getGoalCalendarData(goalFile);
    if (!goal) return false;

    await this.ensureFolder(this.settings.fullCalendarFolder);

    const existingFiles = await this.getGoalOwnedCalendarFiles(goalFile.path);
    const byKey = new Map<string, TFile>();
    const duplicateFiles: TFile[] = [];
    for (const file of existingFiles) {
      const frontmatter = await this.getCalendarEventFrontmatter(file);
      const kind = typeof frontmatter?.deleometer_event_kind === 'string' ? frontmatter.deleometer_event_kind : '';
      const milestoneIndex = typeof frontmatter?.deleometer_milestone_index === 'number'
        ? frontmatter.deleometer_milestone_index
        : (typeof frontmatter?.deleometer_milestone_index === 'string' ? Number(frontmatter.deleometer_milestone_index) : NaN);
      const key = kind === 'milestone' && Number.isFinite(milestoneIndex) ? `milestone:${milestoneIndex}` : kind;
      if (!key) continue;
      const existing = byKey.get(key);
      if (!existing) {
        byKey.set(key, file);
        continue;
      }
      const existingInCurrentFolder = existing.path.startsWith(`${this.settings.fullCalendarFolder}/`);
      const fileInCurrentFolder = file.path.startsWith(`${this.settings.fullCalendarFolder}/`);
      if (!existingInCurrentFolder && fileInCurrentFolder) {
        duplicateFiles.push(existing);
        byKey.set(key, file);
      } else {
        duplicateFiles.push(file);
      }
    }

    const expectedKeys = new Set<string>();

    if (goal.targetDate) {
      expectedKeys.add('goal_due');
      await this.upsertGoalCalendarEvent(byKey.get('goal_due') || null, {
        title: `Goal Due: ${goal.title}`,
        date: goal.targetDate,
        goalFile,
        goalTitle: goal.title,
        kind: 'goal_due',
        sourceAnalysisPath: goal.sourceAnalysisPath,
        sourcePerspectives: goal.sourcePerspectives
      });
    }

    const milestoneDates = this.getScheduledMilestoneDates(goal.targetDate, goal.created, goal.milestones.length);
    for (let index = 0; index < goal.milestones.length; index += 1) {
      const milestone = goal.milestones[index];
      const milestoneKey = `milestone:${index + 1}`;
      expectedKeys.add(milestoneKey);
      await this.upsertGoalCalendarEvent(byKey.get(milestoneKey) || null, {
        title: `Milestone: ${goal.title} (${index + 1}/${goal.milestones.length})`,
        date: milestoneDates[index],
        goalFile,
        goalTitle: goal.title,
        kind: 'milestone',
        milestoneIndex: index + 1,
        milestoneText: milestone,
        sourceAnalysisPath: goal.sourceAnalysisPath,
        sourcePerspectives: goal.sourcePerspectives
      });
    }

    for (const [key, file] of Array.from(byKey.entries())) {
      if (!expectedKeys.has(key)) {
        await this.app.fileManager.trashFile(file);
      }
    }

    for (const file of duplicateFiles) {
      await this.app.fileManager.trashFile(file);
    }

    return true;
  }

  async syncAllGoalsToFullCalendar(showNotice: boolean = false) {
    const goalStats = this.getGoalStats();
    let synced = 0;

    for (const goalFile of goalStats.goals) {
      const result = await this.syncGoalFileToFullCalendar(goalFile, true);
      if (result) synced += 1;
    }

    if (showNotice) {
      new Notice(`Synced ${synced} goal${synced === 1 ? '' : 's'} to calendar`);
    }
  }

  buildChatFileBaseName(sourceFilePath: string | undefined, perspectiveKey: string, dateStamp?: string, baseLabel?: string): string {
    const perspective = this.sanitizeFileNamePart(baseLabel || this.getPerspectiveHeadingTitle(perspectiveKey));
    const safeDate = this.sanitizeFileNamePart(dateStamp || new Date().toISOString().split('T')[0]);
    if (!sourceFilePath) {
      return `${safeDate}-${perspective}-Chat`;
    }

    return `${safeDate}-${this.sanitizeFileNamePart(this.getFileDisplayName(sourceFilePath))}-${perspective}-Chat`;
  }

  async ensurePerspectiveChatLinks(sourceFile: TFile, analysis: AnalysisPayload) {
    for (const perspectiveKey of Object.keys(analysis.perspectives)) {
      await this.upsertPerspectiveSectionLine(sourceFile.path, perspectiveKey, '**Continue Chat:**', this.buildPerspectiveChatLink(sourceFile.path, perspectiveKey));
      await this.upsertPerspectiveSectionLine(
        sourceFile.path,
        perspectiveKey,
        '**Perspective Song:**',
        this.buildPerspectiveSongLink(sourceFile.path, perspectiveKey, !!analysis.perspectiveSongs?.[perspectiveKey])
      );
    }
  }

  async ensureGroupSynthesisChatLinks(sourceFile: TFile, analysis: AnalysisPayload) {
    for (const groupKey of Object.keys(analysis.groupSyntheses)) {
      await this.upsertGroupSynthesisSectionLine(
        sourceFile.path,
        groupKey,
        '**Continue Group Chat:**',
        this.buildGroupSynthesisChatLink(sourceFile.path, groupKey)
      );
    }
  }

  buildGoalDraftLink(sourceFilePath: string): string {
    const encodedPath = encodeURIComponent(sourceFilePath);
    return `**Draft Goals:** [Open proposed goals](deleometer://goals?source=${encodedPath})`;
  }

  async updateGoalLinksInSourceAnalysis(goal: GoalFileData) {
    if (!goal.sourceAnalysisPath) return;
    const abstractFile = this.getVaultMarkdownFile(goal.sourceAnalysisPath);
    if (!abstractFile) return;

    const currentContent = await this.app.vault.read(abstractFile);
    const suggestionsStart = currentContent.search(/^##\s+.*Suggested Goals.*$/m);
    if (suggestionsStart === -1) return;

    const suggestionsSection = currentContent.slice(suggestionsStart);
    const nextSectionMatch = /^##\s+(?!.*Suggested Goals).*$/m.exec(suggestionsSection.slice(1));
    const boundedLength = nextSectionMatch ? nextSectionMatch.index + 1 : suggestionsSection.length;
    const boundedSection = suggestionsSection.slice(0, boundedLength);
    const headingRegex = /^###\s+(.+)$/gm;
    const headingMatches: { title: string; index: number; fullMatch: string }[] = [];
    let match: RegExpExecArray | null;

    while ((match = headingRegex.exec(boundedSection)) !== null) {
      headingMatches.push({ title: match[1].trim(), index: match.index, fullMatch: match[0] });
    }

    const targetIndex = headingMatches.findIndex((heading) => (
      this.normalizeHeadingText(heading.title) === this.normalizeHeadingText(goal.title)
    ));
    if (targetIndex === -1) return;

    const heading = headingMatches[targetIndex];
    const bodyEnd = targetIndex + 1 < headingMatches.length ? headingMatches[targetIndex + 1].index : boundedSection.length;
    const goalSection = boundedSection.slice(heading.index, bodyEnd);
    const goalLinkLine = `**Saved Goal:** [[${this.getWikiLinkTarget(goal.file.path)}|${goal.title}]]`;
    const milestoneFiles = this.getGoalOwnedMilestoneFiles(goal.file.path);
    const milestoneLinks = milestoneFiles
      .map((file) => `[[${this.getWikiLinkTarget(file.path)}|${this.getFileDisplayName(file.path)}]]`)
      .join(', ');
    const milestoneLinkLine = milestoneLinks ? `**Milestone Notes:** ${milestoneLinks}` : '';
    const upsertLine = (section: string, prefix: string, fullLine: string) => {
      const escapedPrefix = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const lineRegex = new RegExp(`${escapedPrefix}.*(?:\\n|$)`);
      return lineRegex.test(section)
        ? section.replace(lineRegex, `${fullLine}\n`)
        : `${section.trimEnd()}\n${fullLine}\n`;
    };

    let updatedGoalSection = goalSection;
    updatedGoalSection = upsertLine(updatedGoalSection, '**Saved Goal:**', goalLinkLine);
    if (milestoneLinkLine) {
      updatedGoalSection = upsertLine(updatedGoalSection, '**Milestone Notes:**', milestoneLinkLine);
    }

    const updatedBoundedSection = `${boundedSection.slice(0, heading.index)}${updatedGoalSection}${boundedSection.slice(bodyEnd)}`;
    const updatedContent = `${currentContent.slice(0, suggestionsStart)}${updatedBoundedSection}${currentContent.slice(suggestionsStart + boundedLength)}`;
    await this.app.vault.modify(abstractFile, updatedContent);
  }

  async upsertPerspectiveSectionLine(sourceFilePath: string, perspectiveKey: string, linePrefix: string, fullLine: string) {
    if (!PERSPECTIVES[perspectiveKey]) return;
    const abstractFile = this.getVaultMarkdownFile(sourceFilePath);
    if (!abstractFile) return;

    const currentContent = await this.app.vault.read(abstractFile);
    const bounds = this.findPerspectiveSectionBounds(currentContent, perspectiveKey);
    if (!bounds) return;

    const section = currentContent.slice(bounds.start, bounds.end);

    const escapedPrefix = linePrefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const lineRegex = new RegExp(`${escapedPrefix}.*(?:\\n|$)`);
    const updatedSection = lineRegex.test(section)
      ? section.replace(lineRegex, `${fullLine}\n`)
      : `${section.trimEnd()}\n${fullLine}\n`;

    await this.app.vault.modify(
      abstractFile,
      `${currentContent.slice(0, bounds.start)}${updatedSection}${currentContent.slice(bounds.end)}`
    );
  }

  async upsertGroupSynthesisSectionLine(sourceFilePath: string, groupKey: string, linePrefix: string, fullLine: string) {
    if (!PERSPECTIVE_GROUPS[groupKey]) return;
    const abstractFile = this.getVaultMarkdownFile(sourceFilePath);
    if (!abstractFile) return;

    const currentContent = await this.app.vault.read(abstractFile);
    const bounds = this.findGroupSynthesisSectionBounds(currentContent, groupKey);
    if (!bounds) return;

    const section = currentContent.slice(bounds.start, bounds.end);
    const escapedPrefix = linePrefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const lineRegex = new RegExp(`${escapedPrefix}.*(?:\\n|$)`);
    const updatedSection = lineRegex.test(section)
      ? section.replace(lineRegex, `${fullLine}\n`)
      : `${section.trimEnd()}\n${fullLine}\n`;

    await this.app.vault.modify(
      abstractFile,
      `${currentContent.slice(0, bounds.start)}${updatedSection}${currentContent.slice(bounds.end)}`
    );
  }

  async saveChatBackToSourceNote(
    sourceFilePath: string,
    chatMessages: ConversationMessage[],
    chatStartTime: Date,
    options: { perspectiveKey?: string; groupKey?: string; speakerTitle?: string } = {}
  ): Promise<boolean> {
    const abstractFile = this.getVaultMarkdownFile(sourceFilePath);
    if (!abstractFile) return false;

    const currentContent = await this.app.vault.read(abstractFile);
    const bounds = options.groupKey
      ? this.findGroupSynthesisSectionBounds(currentContent, options.groupKey)
      : (options.perspectiveKey ? this.findPerspectiveSectionBounds(currentContent, options.perspectiveKey) : null);
    if (!bounds) return false;

    const speakerTitle = options.speakerTitle
      || (options.groupKey ? `${PERSPECTIVE_GROUPS[options.groupKey]?.title || options.groupKey} synthesis` : '')
      || (options.perspectiveKey ? this.getPerspectiveHeadingTitle(options.perspectiveKey) : 'AI');
    const messagesToPersist = chatMessages.filter((message, index) => {
      if (index === 0 && message.role === 'user' && message.content.startsWith('Here is a journal entry I wrote:')) {
        return false;
      }
      return true;
    });
    const transcript = messagesToPersist
      .map((message) => `${message.role === 'user' ? '**You:**' : `**${speakerTitle}:**`}\n\n${message.content}`)
      .join('\n\n---\n\n');
    const chatBlock = `#### Latest AI Chat (${chatStartTime.toLocaleString()})\n\n${transcript}\n`;
    const section = currentContent.slice(bounds.start, bounds.end);
    const updatedSection = /#### Latest AI Chat[\s\S]*$/m.test(section)
      ? section.replace(/#### Latest AI Chat[\s\S]*$/m, chatBlock)
      : `${section.trimEnd()}\n\n${chatBlock}\n`;

    await this.app.vault.modify(
      abstractFile,
      `${currentContent.slice(0, bounds.start)}${updatedSection}${currentContent.slice(bounds.end)}`
    );
    return true;
  }

  async appendAnalysisToFile(sourceFile: TFile, analysis: AnalysisPayload) {
    try {
      await this.ensureInspirationalSongFile(sourceFile, analysis);
    } catch (error) {
      const warning = `Inspirational song audio could not be rendered: ${this.getErrorMessage(error)}`;
      if (!analysis.analysisWarnings.includes(warning)) {
        analysis.analysisWarnings.push(warning);
      }
      this.logError('Inspirational song audio could not be rendered', error);
    }
    const renderableAnalysis = this.getRenderableAnalysisPayload(analysis);
    const currentContent = await this.app.vault.read(sourceFile);
    const analysisStart = this.findAnalysisSectionStart(currentContent);

    if (analysisStart !== -1) {
      const cleaned = currentContent.slice(0, analysisStart).trimEnd();
      await this.app.vault.modify(sourceFile, `${cleaned.trimEnd()}${this.buildAnalysisMarkdown(renderableAnalysis, sourceFile.path)}`);
    } else {
      await this.app.vault.modify(sourceFile, `${currentContent.trimEnd()}${this.buildAnalysisMarkdown(renderableAnalysis, sourceFile.path)}`);
    }
    await this.ensurePerspectiveChatLinks(sourceFile, renderableAnalysis);
    await this.ensureGroupSynthesisChatLinks(sourceFile, renderableAnalysis);
  }

  async writeAnalysisStatusToFile(sourceFile: TFile, status: string) {
    const currentContent = await this.app.vault.read(sourceFile);
    const analysisStart = this.findAnalysisSectionStart(currentContent);
    const statusMarkdown = this.buildAnalysisStatusMarkdown(status);

    if (analysisStart !== -1) {
      const cleaned = currentContent.slice(0, analysisStart).trimEnd();
      await this.app.vault.modify(sourceFile, `${cleaned.trimEnd()}${statusMarkdown}`);
    } else {
      await this.app.vault.modify(sourceFile, `${currentContent.trimEnd()}${statusMarkdown}`);
    }
  }

  buildAnalysisStatusMarkdown(status: string): string {
    return `\n\n---\n\n## 🔍 AI Analysis\n\n*Status: ${status}*\n\n`;
  }

  getRenderableAnalysisPayload(analysis: AnalysisPayload): AnalysisPayload {
    const perspectives: Record<string, string> = {};
    for (const [key, value] of Object.entries(analysis.perspectives)) {
      const content = value.trim();
      if (content) perspectives[key] = content;
    }

    const furtherReadings: Record<string, string[]> = {};
    for (const [key, readings] of Object.entries(analysis.furtherReadings)) {
      if (!perspectives[key]) continue;
      const cleanedReadings = readings.map((reading) => reading.trim()).filter(Boolean);
      if (cleanedReadings.length > 0) furtherReadings[key] = cleanedReadings;
    }

    const perspectiveSongs: Record<string, InspirationalSong> = {};
    for (const [key, song] of Object.entries(analysis.perspectiveSongs || {})) {
      if (perspectives[key] && song?.title?.trim() && song?.lyrics?.trim()) perspectiveSongs[key] = song;
    }

    const groupSyntheses: Record<string, string> = {};
    for (const [key, value] of Object.entries(analysis.groupSyntheses)) {
      const content = value.trim();
      if (content) groupSyntheses[key] = content;
    }

    const analysisWarnings = analysis.analysisWarnings
      .map((warning) => warning.trim())
      .filter(Boolean);

    return {
      ...analysis,
      perspectives,
      furtherReadings,
      perspectiveSongs,
      groupSyntheses,
      philosophicalReaccumulation: analysis.philosophicalReaccumulation.trim(),
      analysisWarnings
    };
  }

  buildPerspectiveSongMarkdown(song: InspirationalSong): string {
    let markdown = `\n#### Song from this perspective\n`;
    markdown += `##### ${song.title}\n`;
    markdown += `**Style note:** ${song.rationale}\n`;
    markdown += `**Mood:** ${song.mood}\n`;
    markdown += `**Tempo:** ${song.tempoBpm} BPM\n`;
    markdown += `**Key:** ${song.keyCenter} ${song.scaleMode}\n`;
    markdown += `**Chords:** ${song.chordProgression.join(' – ')}\n`;
    markdown += `**Hook:** ${song.hookLine}\n`;
    if (song.audioFilePath) markdown += `**Listen:** ![[${this.getWikiLinkTarget(song.audioFilePath)}]]\n`;
    markdown += `###### Lyrics\n${song.lyrics}\n`;
    return markdown;
  }

  buildAnalysisMarkdown(analysis: AnalysisPayload, sourceFilePath: string = ''): string {
    const renderableAnalysis = this.getRenderableAnalysisPayload(analysis);
    let analysisMarkdown = '\n\n---\n## 🔍 AI Analysis\n';
    analysisMarkdown += `*Analyzed: ${new Date().toLocaleString()}*\n`;
    analysisMarkdown += `*Reading order: chronology first; period and intellectual-family labels are contextual only.*\n`;

    for (const perspKey of getChronologicalPerspectiveKeys()) {
      const content = renderableAnalysis.perspectives[perspKey];
      if (!content) continue;
      const persp = PERSPECTIVES[perspKey];
      analysisMarkdown += `\n### ${persp?.title || perspKey}\n`;
      if (persp) {
        const situation = buildPerspectiveSituationLabel(perspKey, persp);
        if (situation) analysisMarkdown += `*${situation}*\n`;
      }
      analysisMarkdown += `${content}\n`;
      const readings = renderableAnalysis.furtherReadings[perspKey] || [];
      if (readings.length > 0) {
        analysisMarkdown += `#### Further readings\n${readings.map((reading) => `- ${reading}`).join('\n')}\n`;
      }
      const perspectiveSong = renderableAnalysis.perspectiveSongs[perspKey];
      if (perspectiveSong) analysisMarkdown += this.buildPerspectiveSongMarkdown(perspectiveSong);
    }

    if (Object.keys(renderableAnalysis.groupSyntheses).length > 0) {
      analysisMarkdown += `\n## Group Syntheses\n`;
      for (const [groupKey, content] of Object.entries(renderableAnalysis.groupSyntheses)) {
        const group = PERSPECTIVE_GROUPS[groupKey];
        analysisMarkdown += `### ${group?.title || groupKey}\n${content}\n`;
      }
    }

    if (renderableAnalysis.philosophicalReaccumulation) {
      analysisMarkdown += `\n## Philosophy Re-accumulation\n${renderableAnalysis.philosophicalReaccumulation}\n`;
    }

    if (renderableAnalysis.inspirationalSong) {
      const song = renderableAnalysis.inspirationalSong;
      analysisMarkdown += `\n## Inspirational Song\n`;
      analysisMarkdown += `### ${song.title}\n`;
      analysisMarkdown += `**Mood:** ${song.mood}\n`;
      analysisMarkdown += `**Tempo:** ${song.tempoBpm} BPM\n`;
      analysisMarkdown += `**Key:** ${song.keyCenter} ${song.scaleMode}\n`;
      analysisMarkdown += `**Hook:** ${song.hookLine}\n`;
      if (song.audioFilePath) {
        analysisMarkdown += `**Listen:** ![[${this.getWikiLinkTarget(song.audioFilePath)}]]\n`;
      }
      analysisMarkdown += `${song.rationale}\n`;
      analysisMarkdown += `#### Lyrics\n${song.lyrics}\n`;
    }

    if (renderableAnalysis.analysisWarnings.length > 0) {
      analysisMarkdown += `\n## Analysis Notes\n`;
      analysisMarkdown += `${renderableAnalysis.analysisWarnings.map((warning) => `- ${warning}`).join('\n')}\n`;
    }

    if (renderableAnalysis.goalSuggestions.length > 0) {
      analysisMarkdown += `\n## 🎯 Suggested Goals\n`;
      for (const goal of renderableAnalysis.goalSuggestions) {
        analysisMarkdown += `### ${goal.title}\n${goal.description}\n`;
        if (goal.milestones.length > 0) {
          analysisMarkdown += `${goal.milestones.map((milestone) => `- ${milestone}`).join('\n')}\n`;
        }
      }
      if (sourceFilePath) {
        analysisMarkdown += `${this.buildGoalDraftLink(sourceFilePath)}\n`;
      }
    }

    return analysisMarkdown;
  }

  async openJournalAnalysisChat(journalContent: string, analysis: Record<string, string>, preferredPerspective?: string) {
    const perspective = preferredPerspective && analysis[preferredPerspective]
      ? preferredPerspective
      : this.getPreferredPerspective(analysis);

    if (!perspective) throw new Error('No analysis available to open in chat');

    this.pendingChatContext = {
      perspective,
      journalContent,
      initialAnalysis: analysis[perspective]
    };

    await this.activateAIChatView();
  }

  getJournalStats(): { entries: number; avgMood: number; recentEntries: TFile[] } {
    const files = this.getMarkdownFilesInFolderRecursive(this.settings.journalFolder);
    let totalMood = 0, moodCount = 0;
    for (const file of files) {
      const cache = this.app.metadataCache.getFileCache(file);
      if (cache?.frontmatter?.mood_score) { totalMood += cache.frontmatter.mood_score; moodCount++; }
    }
    const sorted = files.sort((a, b) => b.stat.mtime - a.stat.mtime);
    return { entries: files.length, avgMood: moodCount > 0 ? totalMood / moodCount : 0, recentEntries: sorted.slice(0, 5) };
  }

  getGoalStats(): { total: number; completed: number; active: number; goals: TFile[] } {
    const files = this.getMarkdownFilesInFolderRecursive(this.settings.goalsFolder).filter((file) => {
      if (!this.isGoalFile(file)) return false;
      const status: unknown = this.app.metadataCache.getFileCache(file)?.frontmatter?.status;
      return status !== 'merged';
    });
    let completed = 0;
    for (const file of files) {
      const cache = this.app.metadataCache.getFileCache(file);
      if (cache?.frontmatter?.status === 'completed') completed++;
    }
    const active = Math.max(files.length - completed, 0);
    const sorted = files.sort((a, b) => b.stat.mtime - a.stat.mtime);
    return { total: sorted.length, completed, active, goals: sorted };
  }

  isGoalFile(file: TFile): boolean {
    if (file.path.startsWith(this.settings.goalsFolder)) return true;

    const rawFrontmatter = this.app.metadataCache.getFileCache(file)?.frontmatter;
    if (!rawFrontmatter || typeof rawFrontmatter !== 'object') return false;
    const frontmatter = rawFrontmatter as Record<string, unknown>;

    const type: unknown = frontmatter.type;
    const progressPercentage: unknown = frontmatter.progress_percentage;
    const category: unknown = frontmatter.category;
    const milestones: unknown = frontmatter.milestones;

    const isGoalType = type === 'goal';
    const hasProgress = typeof progressPercentage !== 'undefined';
    const hasKnownCategory = typeof category === 'string'
      ? Object.keys(GOAL_CATEGORIES).includes(category)
      : false;
    const hasMilestones = Array.isArray(milestones);

    return isGoalType || hasProgress || hasKnownCategory || hasMilestones;
  }

  async loadSettings() {
    const savedData = await this.loadData() as Partial<DeleometerSettings> | null;
    this.settings = Object.assign({}, DEFAULT_SETTINGS, savedData ?? {});
    this.settings.journalFolder = this.normalizeFolderSetting(this.settings.journalFolder, DEFAULT_SETTINGS.journalFolder);
    this.settings.goalsFolder = this.normalizeFolderSetting(this.settings.goalsFolder, DEFAULT_SETTINGS.goalsFolder);
    this.settings.milestonesFolder = this.normalizeFolderSetting(this.settings.milestonesFolder, DEFAULT_SETTINGS.milestonesFolder);
    this.settings.songsFolder = this.normalizeFolderSetting(this.settings.songsFolder, DEFAULT_SETTINGS.songsFolder);
    this.settings.chatsFolder = this.normalizeFolderSetting(this.settings.chatsFolder, DEFAULT_SETTINGS.chatsFolder);
    this.settings.fullCalendarFolder = this.normalizeFullCalendarFolderSetting(this.settings.fullCalendarFolder);
    if (this.settings.aiProvider !== 'openai' && this.settings.aiProvider !== 'ollama') {
      this.settings.aiProvider = DEFAULT_SETTINGS.aiProvider;
    }
    this.settings.openaiModel = normalizeOpenAIModel(this.settings.openaiModel);
    this.settings.localEndpoint = this.settings.localEndpoint?.trim() || DEFAULT_SETTINGS.localEndpoint;
    this.settings.localModel = this.settings.localModel?.trim() || DEFAULT_SETTINGS.localModel;
    this.settings.localModelToInstall = this.settings.localModelToInstall?.trim() || DEFAULT_SETTINGS.localModelToInstall;
    this.settings.lastLocalModelNames = Array.isArray(this.settings.lastLocalModelNames)
      ? this.settings.lastLocalModelNames.filter((value): value is string => typeof value === 'string' && !!value.trim()).map((value) => value.trim())
      : DEFAULT_SETTINGS.lastLocalModelNames;
    this.settings.lastLocalModelDigest = typeof this.settings.lastLocalModelDigest === 'string'
      ? this.settings.lastLocalModelDigest
      : DEFAULT_SETTINGS.lastLocalModelDigest;
    this.settings.lastLocalModelLibrarySignature = typeof this.settings.lastLocalModelLibrarySignature === 'string'
      ? this.settings.lastLocalModelLibrarySignature
      : DEFAULT_SETTINGS.lastLocalModelLibrarySignature;
    this.settings.lastLocalModelLibraryCheckedAt = typeof this.settings.lastLocalModelLibraryCheckedAt === 'string'
      ? this.settings.lastLocalModelLibraryCheckedAt
      : DEFAULT_SETTINGS.lastLocalModelLibraryCheckedAt;
    if (!ZPD_LEVELS[this.settings.zpdLevel]) {
      this.settings.zpdLevel = DEFAULT_SETTINGS.zpdLevel;
    }
    if (!OUTPUT_LANGUAGES[this.settings.outputLanguage]) {
      this.settings.outputLanguage = DEFAULT_SETTINGS.outputLanguage;
    }
    if (!DICTIONARY_MODES[this.settings.dictionaryMode]) {
      this.settings.dictionaryMode = DEFAULT_SETTINGS.dictionaryMode;
    }
    this.settings.redactSensitiveDataBeforeAI = typeof this.settings.redactSensitiveDataBeforeAI === 'boolean'
      ? this.settings.redactSensitiveDataBeforeAI
      : DEFAULT_SETTINGS.redactSensitiveDataBeforeAI;
    this.settings.enableAuthorMemory = typeof this.settings.enableAuthorMemory === 'boolean'
      ? this.settings.enableAuthorMemory
      : DEFAULT_SETTINGS.enableAuthorMemory;
    this.settings.includeAuthorMemoryInAI = typeof this.settings.includeAuthorMemoryInAI === 'boolean'
      ? this.settings.includeAuthorMemoryInAI
      : DEFAULT_SETTINGS.includeAuthorMemoryInAI;
    this.settings.includePersonalityProfileInAI = typeof this.settings.includePersonalityProfileInAI === 'boolean'
      ? this.settings.includePersonalityProfileInAI
      : DEFAULT_SETTINGS.includePersonalityProfileInAI;
    this.settings.myersBriggsProfile = this.settings.myersBriggsProfile && typeof this.settings.myersBriggsProfile === 'object'
      ? this.settings.myersBriggsProfile
      : DEFAULT_SETTINGS.myersBriggsProfile;
    this.settings.maslowProfile = this.settings.maslowProfile && typeof this.settings.maslowProfile === 'object'
      ? this.settings.maslowProfile
      : DEFAULT_SETTINGS.maslowProfile;
    if (this.settings.personalityProfile && !this.settings.personalityProfile.theory) {
      this.settings.personalityProfile.theory = 'Five-Factor Model (Big Five). A broad trait model across openness, conscientiousness, extraversion, agreeableness, and neuroticism.';
    }
    this.settings.sendFullJournalToChat = typeof this.settings.sendFullJournalToChat === 'boolean'
      ? this.settings.sendFullJournalToChat
      : DEFAULT_SETTINGS.sendFullJournalToChat;
    this.settings.generateInspirationalSong = typeof this.settings.generateInspirationalSong === 'boolean'
      ? this.settings.generateInspirationalSong
      : DEFAULT_SETTINGS.generateInspirationalSong;
    if (this.settings.songAudioEngine !== 'instrumental_preview' && this.settings.songAudioEngine !== 'ace_step') {
      this.settings.songAudioEngine = DEFAULT_SETTINGS.songAudioEngine;
    }
    this.settings.aceStepEndpoint = this.settings.aceStepEndpoint?.trim() || DEFAULT_SETTINGS.aceStepEndpoint;
    if (this.settings.aceStepVocalType !== 'female'
      && this.settings.aceStepVocalType !== 'male'
      && this.settings.aceStepVocalType !== 'non_specific') {
      this.settings.aceStepVocalType = DEFAULT_SETTINGS.aceStepVocalType;
    }
    this.settings.aceStepVocalStyle = this.settings.aceStepVocalStyle?.trim() || DEFAULT_SETTINGS.aceStepVocalStyle;
    this.settings.aceStepDurationSeconds = Math.round(Math.max(60, Math.min(300,
      Number(this.settings.aceStepDurationSeconds) || DEFAULT_SETTINGS.aceStepDurationSeconds
    )));
    const perspectiveKeys = getChronologicalPerspectiveKeys();
    if (!Array.isArray(this.settings.selectedPerspectives) || this.settings.selectedPerspectives.length === 0) {
      this.settings.selectedPerspectives = perspectiveKeys;
      return;
    }
    const selectedPerspectives = this.settings.selectedPerspectives.filter((key) => !!PERSPECTIVES[key]);
    const preValueTheoryPerspectiveKeys = perspectiveKeys
      .filter((key) => !VALUE_THEORY_PERSPECTIVE_KEYS.includes(key));
    const hadEveryPreValueTheoryPerspective = preValueTheoryPerspectiveKeys
      .every((key) => selectedPerspectives.includes(key));
    if (hadEveryPreValueTheoryPerspective) {
      this.settings.selectedPerspectives = perspectiveKeys;
      return;
    }
    const hadEveryPreHierarchyPerspective = PRE_HIERARCHY_PERSPECTIVE_KEYS
      .every((key) => selectedPerspectives.includes(key));
    if (hadEveryPreHierarchyPerspective) {
      this.settings.selectedPerspectives = perspectiveKeys;
      return;
    }
    const preOrganisationalTransformationPerspectiveKeys = perspectiveKeys
      .filter((key) => !ORGANISATIONAL_TRANSFORMATION_PERSPECTIVE_KEYS.includes(key));
    const hadEveryPreOrganisationalTransformationPerspective = preOrganisationalTransformationPerspectiveKeys
      .every((key) => selectedPerspectives.includes(key));
    if (hadEveryPreOrganisationalTransformationPerspective) {
      this.settings.selectedPerspectives = perspectiveKeys;
      return;
    }
    const preDevelopmentalGuidancePerspectiveKeys = perspectiveKeys
      .filter((key) => !DEVELOPMENTAL_GUIDANCE_PERSPECTIVE_KEYS.includes(key) && !ORGANISATIONAL_TRANSFORMATION_PERSPECTIVE_KEYS.includes(key));
    const hadEveryPreDevelopmentalGuidancePerspective = preDevelopmentalGuidancePerspectiveKeys
      .every((key) => selectedPerspectives.includes(key));
    if (hadEveryPreDevelopmentalGuidancePerspective) {
      this.settings.selectedPerspectives = perspectiveKeys;
      return;
    }
    const preMaterialDiscursivePerspectiveKeys = perspectiveKeys
      .filter((key) => !MATERIAL_DISCURSIVE_PERSPECTIVE_KEYS.includes(key) && !DEVELOPMENTAL_GUIDANCE_PERSPECTIVE_KEYS.includes(key) && !ORGANISATIONAL_TRANSFORMATION_PERSPECTIVE_KEYS.includes(key));
    const hadEveryPreMaterialDiscursivePerspective = preMaterialDiscursivePerspectiveKeys
      .every((key) => selectedPerspectives.includes(key));
    if (hadEveryPreMaterialDiscursivePerspective) {
      this.settings.selectedPerspectives = perspectiveKeys;
      return;
    }
    const preSelfSubjectivityPerspectiveKeys = perspectiveKeys
      .filter((key) => !SELF_SUBJECTIVITY_PERSPECTIVE_KEYS.includes(key) && !MATERIAL_DISCURSIVE_PERSPECTIVE_KEYS.includes(key) && !DEVELOPMENTAL_GUIDANCE_PERSPECTIVE_KEYS.includes(key) && !ORGANISATIONAL_TRANSFORMATION_PERSPECTIVE_KEYS.includes(key));
    const hadEveryPreSelfSubjectivityPerspective = preSelfSubjectivityPerspectiveKeys
      .every((key) => selectedPerspectives.includes(key));
    if (hadEveryPreSelfSubjectivityPerspective) {
      this.settings.selectedPerspectives = perspectiveKeys;
      return;
    }
    const preAccumulatedChronologyPerspectiveKeys = perspectiveKeys
      .filter((key) => !ACCUMULATED_CHRONOLOGY_PERSPECTIVE_KEYS.includes(key) && !SELF_SUBJECTIVITY_PERSPECTIVE_KEYS.includes(key) && !MATERIAL_DISCURSIVE_PERSPECTIVE_KEYS.includes(key) && !DEVELOPMENTAL_GUIDANCE_PERSPECTIVE_KEYS.includes(key) && !ORGANISATIONAL_TRANSFORMATION_PERSPECTIVE_KEYS.includes(key));
    const hadEveryPreAccumulatedChronologyPerspective = preAccumulatedChronologyPerspectiveKeys
      .every((key) => selectedPerspectives.includes(key));
    if (hadEveryPreAccumulatedChronologyPerspective) {
      this.settings.selectedPerspectives = perspectiveKeys;
      return;
    }
    const preSemioticLinguisticPerspectiveKeys = perspectiveKeys
      .filter((key) => !SEMIOTIC_LINGUISTIC_PERSPECTIVE_KEYS.includes(key) && !ACCUMULATED_CHRONOLOGY_PERSPECTIVE_KEYS.includes(key) && !SELF_SUBJECTIVITY_PERSPECTIVE_KEYS.includes(key) && !MATERIAL_DISCURSIVE_PERSPECTIVE_KEYS.includes(key) && !DEVELOPMENTAL_GUIDANCE_PERSPECTIVE_KEYS.includes(key) && !ORGANISATIONAL_TRANSFORMATION_PERSPECTIVE_KEYS.includes(key) && !PHILOSOPHY_LINEAGE_PERSPECTIVE_KEYS.includes(key));
    const hadEveryPreSemioticLinguisticPerspective = preSemioticLinguisticPerspectiveKeys
      .every((key) => selectedPerspectives.includes(key));
    if (hadEveryPreSemioticLinguisticPerspective) {
      this.settings.selectedPerspectives = perspectiveKeys;
      return;
    }
    const prePhilosophyLineagePerspectiveKeys = perspectiveKeys
      .filter((key) => !PHILOSOPHY_LINEAGE_PERSPECTIVE_KEYS.includes(key) && !SEMIOTIC_LINGUISTIC_PERSPECTIVE_KEYS.includes(key) && !ACCUMULATED_CHRONOLOGY_PERSPECTIVE_KEYS.includes(key) && !SELF_SUBJECTIVITY_PERSPECTIVE_KEYS.includes(key) && !MATERIAL_DISCURSIVE_PERSPECTIVE_KEYS.includes(key) && !DEVELOPMENTAL_GUIDANCE_PERSPECTIVE_KEYS.includes(key) && !ORGANISATIONAL_TRANSFORMATION_PERSPECTIVE_KEYS.includes(key));
    const hadEveryPrePhilosophyLineagePerspective = prePhilosophyLineagePerspectiveKeys
      .every((key) => selectedPerspectives.includes(key));
    if (hadEveryPrePhilosophyLineagePerspective) {
      this.settings.selectedPerspectives = perspectiveKeys;
      return;
    }
    const existingPerspectiveKeys = perspectiveKeys.filter((key) => key !== MYERS_BRIGGS_PERSPECTIVE_KEY);
    const hadEveryExistingPerspective = existingPerspectiveKeys.every((key) => selectedPerspectives.includes(key));
    if (hadEveryExistingPerspective && !selectedPerspectives.includes(MYERS_BRIGGS_PERSPECTIVE_KEY)) {
      selectedPerspectives.push(MYERS_BRIGGS_PERSPECTIVE_KEY);
    }
    this.settings.selectedPerspectives = selectedPerspectives.length > 0 ? selectedPerspectives : perspectiveKeys;
  }
  async saveSettings() { await this.saveData(this.settings); }
  onunload() {}
}



// Dashboard View
class DashboardView extends ItemView {
  plugin: DeleometerPlugin;

  constructor(leaf: WorkspaceLeaf, plugin: DeleometerPlugin) {
    super(leaf);
    this.plugin = plugin;
  }

  getViewType() { return VIEW_TYPE_DASHBOARD; }
  getDisplayText() { return 'Deleometer dashboard'; }
  getIcon() { return 'bar-chart-3'; }

  getMoodScaleLabel(mood: number): string {
    if (mood <= 2) return 'very low';
    if (mood <= 4) return 'low';
    if (mood <= 6) return 'mid-range';
    if (mood <= 8) return 'high';
    return 'very high';
  }

  onOpen(): Promise<void> {
    const container = this.containerEl.children[1];
    container.empty();
    container.addClass('deleometer-dashboard');

    const header = container.createDiv({ cls: 'deleometer-header' });
    header.createEl('h2', { text: 'Deleometer dashboard' });
    header.createEl('p', { text: 'Your emotional intelligence dashboard', cls: 'deleometer-subtitle' });

    const stats = container.createDiv({ cls: 'deleometer-stats' });
    const journalStats = this.plugin.getJournalStats();
    const goalStats = this.plugin.getGoalStats();

    this.createStatCard(stats, '📝', journalStats.entries.toString(), 'Journal entries', () => {
      new FileListModal(this.app, 'Journal entries', journalStats.recentEntries.length > 0
        ? this.plugin.getMarkdownFilesInFolderRecursive(this.plugin.settings.journalFolder).sort((a, b) => b.stat.mtime - a.stat.mtime)
        : []).open();
    });
    this.createStatCard(stats, '😊', journalStats.avgMood.toFixed(1), 'Average mood');
    this.createStatCard(stats, '🎯', goalStats.total.toString(), 'Total goals', () => {
      new FileListModal(this.app, 'All goals', goalStats.goals).open();
    });
    this.createStatCard(stats, '📌', goalStats.active.toString(), 'Active goals', () => {
      new FileListModal(
        this.app,
        'Active goals',
        goalStats.goals.filter((file) => this.app.metadataCache.getFileCache(file)?.frontmatter?.status !== 'completed')
      ).open();
    });
    this.createStatCard(stats, '✅', goalStats.completed.toString(), 'Completed goals', () => {
      new FileListModal(
        this.app,
        'Completed goals',
        goalStats.goals.filter((file) => this.app.metadataCache.getFileCache(file)?.frontmatter?.status === 'completed')
      ).open();
    });

    // Reflective assessment section
    if (this.plugin.settings.personalityProfile || this.plugin.settings.myersBriggsProfile || this.plugin.settings.maslowProfile) {
      const profileSection = container.createDiv({ cls: 'analysis-section' });
      profileSection.createEl('h3', { text: 'Your reflective assessments' });
      profileSection.createEl('p', {
        text: 'These are reflective summaries. The big five section uses the five-factor model. The myers-briggs and maslow tools are stored separately rather than being inferred from the big five scores.',
        cls: 'analysis-source'
      });

      if (this.plugin.settings.personalityProfile) {
        const profile = this.plugin.settings.personalityProfile;
        const theory = profile.theory || 'Five-Factor Model (Big Five) reflective profile';
        const bigFiveSection = profileSection.createDiv({ cls: 'analysis-section' });
        bigFiveSection.createEl('h4', { text: 'Big five / five-factor model' });
        bigFiveSection.createEl('p', { text: theory, cls: 'analysis-source' });
        const chart = bigFiveSection.createDiv({ cls: 'big-five-chart' });
        const traits = ['openness', 'conscientiousness', 'extraversion', 'agreeableness', 'neuroticism'] as const;
        for (const trait of traits) {
          const score = profile.big_five_scores[trait];
          const bar = chart.createDiv({ cls: 'trait-bar' });
          bar.createDiv({ cls: 'trait-label', text: trait.charAt(0).toUpperCase() + trait.slice(1) });
          const progress = bar.createDiv({ cls: 'trait-progress' });
          const fill = progress.createDiv({ cls: `trait-fill ${trait}` });
          fill.style.width = `${score}%`;
          bar.createDiv({ cls: 'trait-score', text: `${score}` });
        }
        bigFiveSection.createEl('p', { text: `Summary: ${profile.psychological_type}` });
        bigFiveSection.createEl('p', { text: `Dominant traits: ${profile.dominant_traits.join(', ')}` });
        bigFiveSection.createEl('p', { text: `Growth areas: ${profile.growth_areas.join(', ')}` });
      }

      if (this.plugin.settings.myersBriggsProfile) {
        const mbti = this.plugin.settings.myersBriggsProfile;
        const mbtiSection = profileSection.createDiv({ cls: 'analysis-section' });
        mbtiSection.createEl('h4', { text: 'Typology profile' });
        mbtiSection.createEl('p', { text: mbti.theory, cls: 'analysis-source' });
        mbtiSection.createEl('p', { text: `Type: ${mbti.type_code}` });
        mbtiSection.createEl('p', { text: mbti.summary });
        mbtiSection.createEl('p', { text: `Strengths: ${mbti.strengths.join(', ')}` });
        mbtiSection.createEl('p', { text: `Growth areas: ${mbti.growth_areas.join(', ')}` });
      }

      if (this.plugin.settings.maslowProfile) {
        const maslow = this.plugin.settings.maslowProfile;
        const maslowSection = profileSection.createDiv({ cls: 'analysis-section' });
        maslowSection.createEl('h4', { text: 'Maslow needs profile' });
        maslowSection.createEl('p', { text: maslow.theory, cls: 'analysis-source' });
        const needLabels: Array<{ key: keyof MaslowNeedsScores; label: string }> = [
          { key: 'physiological', label: 'Physiological' },
          { key: 'safety', label: 'Safety' },
          { key: 'belonging', label: 'Belonging' },
          { key: 'esteem', label: 'Esteem' },
          { key: 'self_actualization', label: 'Self-actualization' }
        ];
        const needsChart = maslowSection.createDiv({ cls: 'big-five-chart' });
        for (const need of needLabels) {
          const score = maslow.needs_scores[need.key];
          const bar = needsChart.createDiv({ cls: 'trait-bar' });
          bar.createDiv({ cls: 'trait-label', text: need.label });
          const progress = bar.createDiv({ cls: 'trait-progress' });
          const fill = progress.createDiv({ cls: 'progress-fill' });
          fill.style.width = `${score}%`;
          bar.createDiv({ cls: 'trait-score', text: `${score}` });
        }
        maslowSection.createEl('p', { text: `Currently strongest supported needs: ${maslow.strongest_needs.join(', ')}` });
        maslowSection.createEl('p', { text: `Growth areas: ${maslow.growth_areas.join(', ')}` });
        maslowSection.createEl('p', { text: maslow.summary });
      }
    }

    // Mood Trend Chart (Obsidian Charts compatible)
    if (journalStats.entries > 0) {
      const moodChartSection = container.createDiv({ cls: 'analysis-section' });
      moodChartSection.createEl('h3', { text: 'Mood trends' });
      moodChartSection.createEl('p', {
        text: 'This chart shows the last 7 journal entries with mood scores. Each bar is one entry, not an average.',
        cls: 'analysis-source'
      });
      const moodData = this.getMoodTrendData();
      if (moodData.labels.length > 0) {
        this.renderMoodChart(moodChartSection, moodData);
        const scaleSummary = moodChartSection.createDiv({ cls: 'mood-scale-summary' });
        scaleSummary.createEl('p', {
          text: `Average mood ${journalStats.avgMood.toFixed(1)} sits in the ${this.getMoodScaleLabel(journalStats.avgMood)} range on your 1-10 self-rating scale.`,
          cls: 'analysis-source'
        });
        scaleSummary.createEl('p', {
          text: 'Scale guide: 1-2 very low, 3-4 low, 5-6 middle range, 7-8 high, 9-10 very high. The midpoint is 5, not a perfect score.',
          cls: 'analysis-source'
        });
        scaleSummary.createEl('p', {
          text: 'This scale is reflective, not diagnostic. If mood stays unusually low or unusually high, or comes with major changes in sleep, energy, activity, concentration, or risk-taking, speak with a general practitioner, psychologist, psychiatrist, or other health professional. You can also journal those changes here so the pattern is easier to review.',
          cls: 'analysis-source'
        });
      } else {
        moodChartSection.createEl('p', { text: 'Add mood scores to your journal entries to see trends.', cls: 'empty-state' });
      }
    }

    // Goal Progress Chart
    if (goalStats.total > 0) {
      const goalChartSection = container.createDiv({ cls: 'analysis-section' });
      goalChartSection.createEl('h3', { text: 'Goal progress' });
      this.renderGoalChart(goalChartSection, goalStats);

      const consolidateRow = goalChartSection.createDiv({ cls: 'btn-row' });
      const consolidateBtn = consolidateRow.createEl('button', { text: 'Consolidate similar goals', cls: 'btn-secondary btn-small' });
      consolidateBtn.onclick = () => { void this.plugin.openGoalConsolidationModal(); };
      const syncMilestonesBtn = consolidateRow.createEl('button', { text: 'Sync milestones to folder', cls: 'btn-secondary btn-small' });
      syncMilestonesBtn.onclick = () => { void this.plugin.syncAllGoalMilestonesToFolder(true); };
      const consolidateMilestonesBtn = consolidateRow.createEl('button', { text: 'Consolidate similar milestones', cls: 'btn-secondary btn-small' });
      consolidateMilestonesBtn.onclick = () => { void this.plugin.openMilestoneConsolidationModal(); };

      const goalsSection = container.createDiv({ cls: 'deleometer-recent' });
      goalsSection.createEl('h3', { text: 'Goals' });
      const goalList = goalsSection.createEl('ul', { cls: 'recent-list' });
      for (const file of goalStats.goals.slice(0, 8)) {
        const li = goalList.createEl('li');
        const link = li.createEl('a', { text: file.basename, href: '#' });
        link.onclick = (e) => { e.preventDefault(); void this.app.workspace.getLeaf().openFile(file); };
      }

      if (goalStats.goals.length > 8) {
        const viewAll = goalsSection.createEl('button', { text: 'View all goals', cls: 'btn-secondary btn-small' });
        viewAll.onclick = () => new FileListModal(this.app, 'All goals', goalStats.goals).open();
      }
    }

    // Recent Entries
    const recent = container.createDiv({ cls: 'deleometer-recent' });
    recent.createEl('h3', { text: 'Recent journal entries' });
    if (journalStats.recentEntries.length === 0) {
      recent.createEl('p', { text: 'No journal entries yet. Click the 📝 icon to create one!', cls: 'empty-state' });
    } else {
      const list = recent.createEl('ul', { cls: 'recent-list' });
      for (const file of journalStats.recentEntries) {
        const li = list.createEl('li');
        const link = li.createEl('a', { text: file.basename, href: '#' });
        link.onclick = (e) => { e.preventDefault(); void this.app.workspace.getLeaf().openFile(file); };
      }
    }

    // Export Charts Button
    const exportSection = container.createDiv({ cls: 'btn-row' });
    const exportBtn = exportSection.createEl('button', { text: 'Export charts to note', cls: 'btn-primary' });
    exportBtn.onclick = () => { void this.exportChartsToNote(); };
    return Promise.resolve();
  }

  getMoodTrendData(): { labels: string[]; data: number[] } {
    const files = this.plugin.getMarkdownFilesInFolderRecursive(this.plugin.settings.journalFolder);
    const moodEntries: { date: string; mood: number }[] = [];
    for (const file of files) {
      const cache = this.app.metadataCache.getFileCache(file);
      const moodScore: unknown = cache?.frontmatter?.mood_score;
      const entryDate: unknown = cache?.frontmatter?.date;
      if (typeof moodScore === 'number' && typeof entryDate === 'string') {
        moodEntries.push({ date: entryDate.split('T')[0], mood: moodScore });
      }
    }
    moodEntries.sort((a, b) => a.date.localeCompare(b.date));
    const last7 = moodEntries.slice(-7);
    return { labels: last7.map(e => e.date.slice(5)), data: last7.map(e => e.mood) };
  }

  renderMoodChart(container: HTMLElement, data: { labels: string[]; data: number[] }) {
    const chartDiv = container.createDiv({ cls: 'chart-container' });
    // Simple bar chart visualization
    const maxMood = 10;
    const chartBars = chartDiv.createDiv({ cls: 'simple-chart' });
    data.labels.forEach((label, i) => {
      const barWrapper = chartBars.createDiv({ cls: 'chart-bar-wrapper' });
      barWrapper.createDiv({ cls: 'chart-value', text: `${data.data[i]}/10` });
      const bar = barWrapper.createDiv({ cls: 'chart-bar' });
      bar.style.height = `${(data.data[i] / maxMood) * 100}%`;
      bar.style.backgroundColor = this.getMoodColor(data.data[i]);
      barWrapper.createDiv({ cls: 'chart-label', text: label });
    });
    const legend = chartDiv.createDiv({ cls: 'mood-scale-legend' });
    ['1-2 very low', '3-4 low', '5-6 middle', '7-8 high', '9-10 very high'].forEach((label) => {
      legend.createSpan({ text: label, cls: 'legend-item' });
    });
  }

  getMoodColor(mood: number): string {
    if (mood >= 8) return '#10b981';
    if (mood >= 6) return '#3b82f6';
    if (mood >= 4) return '#f59e0b';
    return '#ef4444';
  }

  renderGoalChart(container: HTMLElement, stats: { total: number; completed: number; active: number }) {
    const chartDiv = container.createDiv({ cls: 'goal-chart' });
    const total = stats.total || 1;
    const completedPct = (stats.completed / total) * 100;
    const activePct = (stats.active / total) * 100;
    const otherPct = 100 - completedPct - activePct;

    const progressBar = chartDiv.createDiv({ cls: 'goal-progress-bar' });
    if (completedPct > 0) {
      const completedSegment = progressBar.createDiv({ cls: 'goal-segment completed' });
      completedSegment.style.width = `${completedPct}%`;
    }
    if (activePct > 0) {
      const activeSegment = progressBar.createDiv({ cls: 'goal-segment active' });
      activeSegment.style.width = `${activePct}%`;
    }
    if (otherPct > 0) {
      const otherSegment = progressBar.createDiv({ cls: 'goal-segment other' });
      otherSegment.style.width = `${otherPct}%`;
    }

    const legend = chartDiv.createDiv({ cls: 'goal-legend' });
    legend.createSpan({ text: `✅ Completed: ${stats.completed}`, cls: 'legend-item' });
    legend.createSpan({ text: `🎯 Active: ${stats.active}`, cls: 'legend-item' });
    legend.createSpan({ text: `📋 Other: ${stats.total - stats.completed - stats.active}`, cls: 'legend-item' });
  }

  async exportChartsToNote() {
    const journalStats = this.plugin.getJournalStats();
    const goalStats = this.plugin.getGoalStats();
    const moodData = this.getMoodTrendData();
    const profile = this.plugin.settings.personalityProfile;

    let content = `# 📊 Deleometer Analytics Report\n\n`;
    content += `*Generated: ${new Date().toLocaleString()}*\n\n`;
    content += `## 📈 Summary Stats\n\n`;
    content += `| Metric | Value |\n|--------|-------|\n`;
    content += `| Journal Entries | ${journalStats.entries} |\n`;
    content += `| Average Mood | ${journalStats.avgMood.toFixed(1)} |\n`;
    content += `| Active Goals | ${goalStats.active} |\n`;
    content += `| Completed Goals | ${goalStats.completed} |\n\n`;

    // Obsidian Charts - Mood Trend
    if (moodData.labels.length > 0) {
      content += `## 📈 Mood trend (last 7 entries)\n\n`;
      content += "```chart\ntype: line\nlabels: [" + moodData.labels.map(l => `"${l}"`).join(', ') + "]\nseries:\n  - title: Mood\n    data: [" + moodData.data.join(', ') + "]\ntension: 0.2\nwidth: 80%\nlabelColors: true\nfill: true\nbeginAtZero: true\n```\n\n";
    }

    // Obsidian Charts - Goal Progress
    if (goalStats.total > 0) {
      content += `## 🎯 Goal progress\n\n`;
      content += "```chart\ntype: doughnut\nlabels: [\"Completed\", \"Active\", \"Other\"]\nseries:\n  - title: Goals\n    data: [" + goalStats.completed + ", " + goalStats.active + ", " + (goalStats.total - goalStats.completed - goalStats.active) + "]\nwidth: 50%\nlabelColors: true\n```\n\n";
    }

    // Obsidian Charts - Big Five Profile
    if (profile) {
      content += `## 🧬 Personality profile\n\n`;
      content += "```chart\ntype: radar\nlabels: [\"Openness\", \"Conscientiousness\", \"Extraversion\", \"Agreeableness\", \"Neuroticism\"]\nseries:\n  - title: Your Profile\n    data: [" + profile.big_five_scores.openness + ", " + profile.big_five_scores.conscientiousness + ", " + profile.big_five_scores.extraversion + ", " + profile.big_five_scores.agreeableness + ", " + profile.big_five_scores.neuroticism + "]\nwidth: 60%\nlabelColors: true\n```\n\n";
      content += `**Psychological type:** ${profile.psychological_type}\n\n`;
      content += `**Dominant traits:** ${profile.dominant_traits.join(', ')}\n\n`;
      content += `**Growth areas:** ${profile.growth_areas.join(', ')}\n\n`;
    }

    await this.plugin.ensureFolder('Deleometer');
    const fileName = `Deleometer/Analytics-${new Date().toISOString().split('T')[0]}.md`;
    try {
      const file = await this.app.vault.create(fileName, content);
      await this.app.workspace.getLeaf().openFile(file);
      new Notice('Analytics report exported!');
    } catch {
      new Notice('Report already exists for today');
    }
  }

  createStatCard(parent: HTMLElement, icon: string, value: string, label: string, onClick?: () => void) {
    const card = parent.createDiv({ cls: 'stat-card' });
    card.createDiv({ cls: 'stat-icon', text: icon });
    card.createDiv({ cls: 'stat-number', text: value });
    card.createDiv({ cls: 'stat-label', text: label });
    if (onClick) {
      card.addClass('clickable-card');
      card.onclick = () => onClick();
    }
  }

  async onClose() {}
}

class FileListModal extends Modal {
  title: string;
  files: TFile[];

  constructor(app: App, title: string, files: TFile[]) {
    super(app);
    this.title = title;
    this.files = files;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass('deleometer-modal');
    contentEl.createEl('h2', { text: this.title });

    if (this.files.length === 0) {
      contentEl.createEl('p', { text: 'Nothing to show yet.', cls: 'empty-state' });
      return;
    }

    const list = contentEl.createEl('ul', { cls: 'recent-list' });
    for (const file of this.files) {
      const li = list.createEl('li');
      const link = li.createEl('a', { text: file.basename, href: '#' });
      link.onclick = async (event) => {
        event.preventDefault();
        await this.app.workspace.getLeaf().openFile(file);
        this.close();
      };
    }
  }

  onClose() { this.contentEl.empty(); }
}

// AI Chat View
class AIChatView extends ItemView {
  plugin: DeleometerPlugin;
  chatMessages: ConversationMessage[] = [];
  currentPerspective: string = 'lacanian_perspective';
  sourceChatKind: 'perspective' | 'group_synthesis' = 'perspective';
  sourcePerspectiveKey: string = '';
  sourceGroupKey: string = '';
  sourceTitle: string = '';
  sourceDescription: string = '';
  liveContextTitle: string = '';
  liveContextDescription: string = '';
  messagesContainer: HTMLElement;
  inputArea: HTMLTextAreaElement;
  chatTitle: string = '';
  chatStartTime: Date = new Date();
  journalContext: string = '';
  sourceFilePath: string = '';
  initialAnalysis: string = '';

  constructor(leaf: WorkspaceLeaf, plugin: DeleometerPlugin) {
    super(leaf);
    this.plugin = plugin;
  }

  getViewType() { return VIEW_TYPE_AI_CHAT; }
  getDisplayText() { return 'AI emotional chat'; }
  getIcon() { return 'message-circle'; }

  onOpen(): Promise<void> {
    const container = this.containerEl.children[1].instanceOf(HTMLElement)
      ? this.containerEl.children[1]
      : this.containerEl;
    container.empty();
    container.addClass('deleometer-chat');

    // Reset for new chat
    this.chatMessages = [];
    this.chatStartTime = new Date();
    this.journalContext = '';
    this.sourceFilePath = '';
    this.initialAnalysis = '';
    this.sourceChatKind = 'perspective';
    this.sourcePerspectiveKey = '';
    this.sourceGroupKey = '';
    this.sourceTitle = '';
    this.sourceDescription = '';
    this.liveContextTitle = '';
    this.liveContextDescription = '';

    // Check for pending context from journal analysis
    const context = this.plugin.pendingChatContext;
    if (context) {
      this.sourceChatKind = context.chatKind || 'perspective';
      this.currentPerspective = context.perspective;
      this.sourcePerspectiveKey = this.sourceChatKind === 'perspective' ? context.perspective : '';
      this.sourceGroupKey = context.sourceGroupKey || '';
      this.journalContext = context.journalContent;
      this.sourceTitle = context.sourceTitle || PERSPECTIVES[context.perspective]?.title || context.perspective;
      this.sourceDescription = context.sourceDescription || PERSPECTIVES[context.perspective]?.description || '';
      this.liveContextTitle = this.sourceTitle;
      this.liveContextDescription = this.sourceDescription;
      this.chatTitle = `Journal analysis - ${this.sourceTitle}`;
      this.sourceFilePath = context.sourceFilePath || '';
      this.initialAnalysis = context.initialAnalysis || '';
      this.plugin.pendingChatContext = null; // Clear it
    } else {
      this.chatTitle = `Chat - ${new Date().toLocaleDateString()}`;
    }

    const header = container.createDiv({ cls: 'chat-header' });
    const headerTop = header.createDiv({ cls: 'chat-header-top' });
    headerTop.createEl('h2', { text: 'AI emotional chat' });

    // Action buttons
    const actionBtns = headerTop.createDiv({ cls: 'chat-actions' });
    const saveBtn = actionBtns.createEl('button', { text: 'Save chat', cls: 'btn-secondary btn-small' });
    saveBtn.onclick = () => { void this.saveChat(); };
    const exportBtn = actionBtns.createEl('button', { text: 'Export chat', cls: 'btn-secondary btn-small' });
    exportBtn.onclick = () => { void this.exportToNote(); };
    const newChatBtn = actionBtns.createEl('button', { text: 'New chat', cls: 'btn-secondary btn-small' });
    newChatBtn.onclick = () => this.startNewChat();

    if (context) {
      header.createEl('p', { text: `Continuing analysis with ${this.sourceTitle}`, cls: 'chat-subtitle context-active' });
    } else {
      header.createEl('p', { text: 'Explore your emotions with AI guidance', cls: 'chat-subtitle' });
    }

    // Perspective selector
    const selector = container.createDiv({ cls: 'perspective-selector-container' });
    selector.createEl('label', { text: 'Perspective: ' });
    const select = selector.createEl('select', { cls: 'perspective-selector' });
    for (const [key, persp] of Object.entries(PERSPECTIVES)) {
      const option = select.createEl('option', { text: persp.title, value: key });
      if (key === this.currentPerspective) option.selected = true;
    }
    select.onchange = () => {
      this.currentPerspective = select.value;
      this.liveContextTitle = '';
      this.liveContextDescription = '';
      // Add a system message about perspective change
      this.addMessage('assistant', `I'll now respond from a ${PERSPECTIVES[this.currentPerspective].title} perspective. How can I help you?`);
    };

    const levelSelector = container.createDiv({ cls: 'perspective-selector-container' });
    levelSelector.createEl('label', { text: 'Reader level: ' });
    const levelSelect = levelSelector.createEl('select', { cls: 'perspective-selector' });
    for (const [key, level] of Object.entries(ZPD_LEVELS)) {
      const option = levelSelect.createEl('option', { text: level.label, value: key });
      if (key === this.plugin.settings.zpdLevel) option.selected = true;
    }
    levelSelect.onchange = () => {
      this.plugin.settings.zpdLevel = ZPD_LEVELS[levelSelect.value] ? levelSelect.value : 'tertiary_year_2';
      void this.plugin.saveSettings();
      this.addMessage('assistant', `I'll respond at the ${ZPD_LEVELS[this.plugin.settings.zpdLevel].label} level from here.`);
    };

    this.messagesContainer = container.createDiv({ cls: 'chat-messages' });

    // If we have context from journal analysis, set up the conversation
    if (context) {
      // Show the journal excerpt
      this.addMessage('user', `[From my journal entry]\n\n${context.journalContent.substring(0, 500)}${context.journalContent.length > 500 ? '...' : ''}`);
      const journalContextForAI = this.plugin.getChatJournalContextForAI(context.journalContent);
      this.chatMessages.push({ role: 'user', content: `Here is a journal entry I wrote:\n\n${journalContextForAI}` });

      // Show the initial analysis
      this.addMessage('assistant', context.initialAnalysis);
      this.chatMessages.push({ role: 'assistant', content: context.initialAnalysis });

      // Add follow-up prompt
      this.addMessage('assistant', `I'd love to explore this further with you. What aspects of this analysis resonate with you? Or is there something specific you'd like to discuss more deeply?`);
      this.chatMessages.push({ role: 'assistant', content: `I'd love to explore this further with you. What aspects of this analysis resonate with you? Or is there something specific you'd like to discuss more deeply?` });
    } else {
      this.addMessage('assistant', `Hello! I'm here to help you explore your emotions from a ${PERSPECTIVES[this.currentPerspective].title} perspective. What's on your mind today?`);
    }

    const inputArea = container.createDiv({ cls: 'chat-input-area' });
    this.inputArea = inputArea.createEl('textarea', { cls: 'chat-textarea', attr: { placeholder: 'Share your thoughts...' } });
    const sendBtn = inputArea.createEl('button', { text: 'Send', cls: 'chat-send-btn' });
    sendBtn.onclick = () => { void this.sendMessage(); };
    this.inputArea.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void this.sendMessage(); } };
    return Promise.resolve();
  }

  addMessage(role: 'user' | 'assistant', content: string) {
    const msgDiv = this.messagesContainer.createDiv({ cls: `chat-message ${role}` });
    const actions = msgDiv.createDiv({ cls: 'chat-message-actions' });
    const copyBtn = actions.createEl('button', { text: 'Copy', cls: 'btn-secondary btn-small chat-copy-btn' });
    copyBtn.onclick = async () => {
      try {
        await navigator.clipboard.writeText(content);
        new Notice('Copied to clipboard');
      } catch (error) {
        this.plugin.logError('Could not copy chat message to clipboard', error);
        new Notice('Could not copy to clipboard');
      }
    };
    msgDiv.createEl('p', { text: content, cls: 'chat-message-content' });
    this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
  }

  async sendMessage() {
    const content = this.inputArea.value.trim();
    if (!content) return;
    if (!this.plugin.hasAIProviderConfigured()) { new Notice(this.plugin.getAIProviderSetupNotice()); return; }

    this.inputArea.value = '';
    this.addMessage('user', content);
    this.chatMessages.push({ role: 'user', content });

    const loadingDiv = this.messagesContainer.createDiv({ cls: 'chat-message assistant loading' });
    loadingDiv.createEl('p', { text: 'Thinking...' });

    try {
      const response = await this.plugin.getSinglePerspectiveResponse(
        this.chatMessages,
        this.currentPerspective,
        this.liveContextTitle || this.liveContextDescription
          ? { title: this.liveContextTitle, description: this.liveContextDescription }
          : undefined
      );
      loadingDiv.remove();
      this.addMessage('assistant', response);
      this.chatMessages.push({ role: 'assistant', content: response });
    } catch (error) {
      loadingDiv.remove();
      this.addMessage('assistant', this.plugin.getAIErrorMessage(error, 'I could not process your message.'));
      new Notice(this.plugin.getAIErrorMessage(error, 'Error processing your message'));
      this.plugin.logError('Error processing AI chat message', error);
    }
  }

  async saveChat() {
    if (this.chatMessages.length === 0) {
      new Notice('No messages to save');
      return;
    }
    try {
      if (!this.sourceFilePath) {
        new Notice('This chat is not linked to a journal analysis note. Use export if you want a separate note.');
        return;
      }
      if (!this.sourcePerspectiveKey && !this.sourceGroupKey) {
        new Notice('This chat is missing its source analysis link. Re-open it from the analysis note and try again.');
        return;
      }
      const messagesToSave = this.chatMessages.filter((message, index) => {
        if (index === 0 && message.role === 'user' && message.content.startsWith('Here is a journal entry I wrote:')) {
          return false;
        }
        if (this.initialAnalysis && message.role === 'assistant' && message.content === this.initialAnalysis) {
          return false;
        }
        return true;
      });
      if (messagesToSave.length === 0) {
        new Notice('No new chat messages to save beyond the existing analysis');
        return;
      }
      const saved = await this.plugin.saveChatBackToSourceNote(
        this.sourceFilePath,
        messagesToSave,
        this.chatStartTime,
        {
          perspectiveKey: this.sourcePerspectiveKey || undefined,
          groupKey: this.sourceGroupKey || undefined,
          speakerTitle: this.sourceTitle || undefined
        }
      );
      if (!saved) {
        new Notice('Could not find the source analysis section in the note. Re-open the chat from the note link and try again.');
        return;
      }
      new Notice('Chat saved back to the source analysis section');
    } catch (error) {
      new Notice('Error saving chat');
      this.plugin.logError('Error saving chat', error);
    }
  }

  async exportToNote() {
    if (this.chatMessages.length === 0) {
      new Notice('No messages to export');
      return;
    }

    await this.plugin.ensureFolder(this.plugin.settings.chatsFolder);
    const timestamp = new Date().toISOString().split('T')[0];
    const sourcePerspectiveKey = this.sourcePerspectiveKey || this.currentPerspective;
    const exportTitle = this.sourceTitle || PERSPECTIVES[sourcePerspectiveKey]?.title || PERSPECTIVES[this.currentPerspective]?.title || 'Unknown';
    const fileLabelKey = this.sourcePerspectiveKey || this.currentPerspective;
    const chatBaseName = this.plugin.buildChatFileBaseName(this.sourceFilePath, fileLabelKey, timestamp, exportTitle);
    const fileName = this.plugin.getUniqueMarkdownPath(this.plugin.settings.chatsFolder, chatBaseName);
    let initialAnalysis = this.initialAnalysis;
    if (!initialAnalysis && this.sourceFilePath && this.sourceGroupKey) {
      const sourceFile = this.plugin.getVaultMarkdownFile(this.sourceFilePath);
      if (sourceFile) {
        const sourceContent = await this.app.vault.read(sourceFile);
        const bounds = this.plugin.findGroupSynthesisSectionBounds(sourceContent, this.sourceGroupKey);
        if (bounds) {
          initialAnalysis = sourceContent.slice(bounds.start, bounds.end)
            .replace(/^###\s+.+$/m, '')
            .replace(/\*\*Continue Group Chat:\*\*.*(?:\n|$)/g, '')
            .replace(/#### Latest AI Chat[\s\S]*$/m, '')
            .trim();
        }
      }
    } else if (!initialAnalysis && this.sourceFilePath && sourcePerspectiveKey) {
      const sourceFile = this.plugin.getVaultMarkdownFile(this.sourceFilePath);
      if (sourceFile) {
        const sourceContent = await this.app.vault.read(sourceFile);
        const sourceAnalysis = this.plugin.extractAnalysisPayloadFromNote(sourceContent);
        initialAnalysis = sourceAnalysis.perspectives[sourcePerspectiveKey] || '';
      }
    }

    let content = `# 💬 ${exportTitle} Chat - ${timestamp}\n\n`;
    content += `**Source Analysis:** ${exportTitle}\n`;
    content += `**Date:** ${this.chatStartTime.toLocaleString()}\n`;
    content += `**Exported:** ${new Date().toLocaleString()}\n\n`;
    if (this.sourceFilePath) {
      content += `**Source Note:** [[${this.plugin.getWikiLinkTarget(this.sourceFilePath)}|${this.plugin.getFileDisplayName(this.sourceFilePath)}]]\n\n`;
      if (this.sourceGroupKey && PERSPECTIVE_GROUPS[this.sourceGroupKey]) {
        content += `**Source Group Synthesis:** [[${this.plugin.getWikiLinkTarget(this.sourceFilePath)}#${PERSPECTIVE_GROUPS[this.sourceGroupKey].title}|${PERSPECTIVE_GROUPS[this.sourceGroupKey].title}]]\n\n`;
      } else if (sourcePerspectiveKey) {
        content += `**Source Analysis Lens:** ${this.plugin.buildPerspectiveSourceNoteLink(this.sourceFilePath, sourcePerspectiveKey)}\n\n`;
      }
    }

    if (this.journalContext) {
      content += `## 📝 Original Journal Entry\n\n`;
      content += `${this.journalContext}\n\n`;
    }

    if (initialAnalysis) {
      content += `## 🔍 Linked Analysis\n\n`;
      content += `${initialAnalysis}\n\n`;
    }

    const exportedConversation = this.chatMessages.filter((message, index) => {
      if (index === 0 && message.role === 'user' && message.content.startsWith('Here is a journal entry I wrote:')) {
        return false;
      }
      if (initialAnalysis && message.role === 'assistant' && message.content === initialAnalysis) {
        return false;
      }
      return true;
    });

    content += `---\n\n## 💬 Conversation\n\n`;
    for (const msg of exportedConversation) {
      if (msg.role === 'user') {
        content += `### You\n\n${msg.content}\n\n`;
      } else {
        content += `### ${exportTitle}\n\n${msg.content}\n\n`;
      }
    }

    content += `---\n\n## 🔍 Key Insights\n\n`;
    content += `*(Add your own reflections here)*\n\n`;
    content += `- \n- \n- \n\n`;

    content += `## 📋 Action items\n\n`;
    content += `- [ ] \n- [ ] \n- [ ] \n`;

    try {
      const file = await this.app.vault.create(fileName, content);
      await this.plugin.openFileInSplit(file);
      new Notice('Chat exported to note');
    } catch (error) {
      new Notice('Could not export chat');
      this.plugin.logError('Could not export chat', error);
    }
  }

  startNewChat() {
    this.chatMessages = [];
    this.chatStartTime = new Date();
    this.journalContext = '';
    this.chatTitle = `Chat - ${new Date().toLocaleDateString()}`;
    this.currentPerspective = 'lacanian_perspective';
    this.sourceChatKind = 'perspective';
    this.sourcePerspectiveKey = '';
    this.sourceGroupKey = '';
    this.sourceTitle = '';
    this.sourceDescription = '';
    this.liveContextTitle = '';
    this.liveContextDescription = '';
    this.sourceFilePath = '';
    this.initialAnalysis = '';
    void this.onOpen(); // Re-render
    new Notice('Started a new chat');
  }

  async onClose() {}
}


// Journal Entry Modal
class JournalEntryModal extends Modal {
  plugin: DeleometerPlugin;
  title: string = '';
  content: string = '';
  moodScore: number = 5;
  entryType: string = 'free_form';
  emotionalTags: string[] = [];
  isSaving: boolean = false;
  suggestedPrompt: string = '';
  isGeneratingPrompt: boolean = false;
  contentArea!: HTMLTextAreaElement;
  promptDisplay!: HTMLElement;
  promptUseBtn!: HTMLButtonElement;

  constructor(app: App, plugin: DeleometerPlugin) {
    super(app);
    this.plugin = plugin;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.addClass('deleometer-modal');
    contentEl.createEl('h2', { text: 'New journal entry' });

    // Title
    const titleGroup = contentEl.createDiv({ cls: 'form-group' });
    titleGroup.createEl('label', { text: 'Title' });
    const titleInput = titleGroup.createEl('input', { type: 'text', attr: { placeholder: 'Entry title...' } });
    titleInput.oninput = () => { this.title = titleInput.value; };

    // Entry Type
    const typeGroup = contentEl.createDiv({ cls: 'form-group' });
    typeGroup.createEl('label', { text: 'Entry type' });
    const typeSelect = typeGroup.createEl('select');
    for (const [key, label] of Object.entries(ENTRY_TYPES)) {
      typeSelect.createEl('option', { text: label, value: key });
    }
    typeSelect.onchange = () => { this.entryType = typeSelect.value; };

    const promptGroup = contentEl.createDiv({ cls: 'analysis-section' });
    promptGroup.createEl('label', { text: 'AI writing prompt' });
    const promptBtnRow = promptGroup.createDiv({ cls: 'btn-row' });
    const promptBtn = promptBtnRow.createEl('button', { text: 'Generate prompt', cls: 'btn-secondary' });
    this.promptUseBtn = promptBtnRow.createEl('button', { text: 'Use prompt', cls: 'btn-secondary' });
    this.promptUseBtn.disabled = true;
    this.promptDisplay = promptGroup.createEl('p', {
      text: 'Generate a reflective writing prompt based on your current goals, milestones, and recent patterns.',
      cls: 'analysis-source'
    });
    promptBtn.onclick = () => { void this.generatePrompt(promptBtn); };
    this.promptUseBtn.onclick = () => this.usePrompt();

    // Content
    const contentGroup = contentEl.createDiv({ cls: 'form-group' });
    contentGroup.createEl('label', { text: 'What\'s on your mind?' });
    this.contentArea = contentGroup.createEl('textarea', { attr: { placeholder: 'Write your thoughts...' } });
    this.contentArea.oninput = () => { this.content = this.contentArea.value; };

    // Mood Score
    const moodGroup = contentEl.createDiv({ cls: 'form-group' });
    moodGroup.createEl('label', { text: 'Mood score' });
    const moodSlider = moodGroup.createDiv({ cls: 'mood-slider' });
    moodSlider.createSpan({ text: '😢' });
    const slider = moodSlider.createEl('input', { type: 'range', attr: { min: '1', max: '10', value: '5' } });
    const moodValue = moodSlider.createSpan({ text: '5', cls: 'mood-value' });
    moodSlider.createSpan({ text: '😊' });
    slider.oninput = () => { this.moodScore = parseInt(slider.value); moodValue.textContent = slider.value; };

    // Emotional Tags
    const tagsGroup = contentEl.createDiv({ cls: 'form-group' });
    tagsGroup.createEl('label', { text: 'Emotional tags (comma separated)' });
    const tagsInput = tagsGroup.createEl('input', { type: 'text', attr: { placeholder: 'Anxious, hopeful, confused...' } });
    tagsInput.oninput = () => { this.emotionalTags = tagsInput.value.split(',').map(t => t.trim()).filter(t => t); };

    // Buttons
    const btnRow = contentEl.createDiv({ cls: 'btn-row' });
    const cancelBtn = btnRow.createEl('button', { text: 'Cancel', cls: 'btn-secondary' });
    cancelBtn.onclick = () => this.close();
    const saveBtn = btnRow.createEl('button', { text: 'Save only', cls: 'btn-secondary' });
    saveBtn.onclick = () => { void this.saveEntry(false); };
    const analyzeBtn = btnRow.createEl('button', { text: 'Save and analyze', cls: 'btn-primary' });
    analyzeBtn.onclick = () => { void this.saveEntry(true); };
  }

  async generatePrompt(button: HTMLButtonElement) {
    if (this.isGeneratingPrompt) return;
    if (!this.plugin.hasAIProviderConfigured()) {
      new Notice(this.plugin.getAIProviderSetupNotice());
      return;
    }

    this.isGeneratingPrompt = true;
    button.disabled = true;
    button.setText('Generating...');
    this.promptDisplay.setText('Generating a new prompt...');

    try {
      this.suggestedPrompt = await this.plugin.getRandomJournalPrompt();
      this.promptDisplay.setText(this.suggestedPrompt);
      this.promptUseBtn.disabled = !this.suggestedPrompt;
    } catch (error) {
      this.promptDisplay.setText('Could not generate a prompt right now.');
      new Notice(this.plugin.getAIErrorMessage(error, 'Error generating journal prompt'));
      this.plugin.logError('Error generating journal prompt', error);
    } finally {
      this.isGeneratingPrompt = false;
      button.disabled = false;
      button.setText('Generate prompt');
    }
  }

  usePrompt() {
    if (!this.suggestedPrompt) return;

    const prefix = this.contentArea.value.trim() ? '\n\n' : '';
    this.contentArea.value = `${this.contentArea.value}${prefix}${this.suggestedPrompt}\n\n`;
    this.content = this.contentArea.value;
    this.contentArea.focus();
    this.contentArea.selectionStart = this.contentArea.value.length;
    this.contentArea.selectionEnd = this.contentArea.value.length;
  }

  async saveEntry(analyze: boolean) {
    if (this.isSaving) return;
    if (!this.content.trim()) { new Notice('Please write some content'); return; }
    this.isSaving = true;
    try {
      await this.plugin.ensureFolder(this.plugin.settings.journalFolder);
      const date = new Date();
      const localDate = this.plugin.formatDateOnly(date);
      const safeTitle = this.plugin.sanitizeFileNamePart(this.title || 'journal');
      const fileName = this.plugin.getUniqueMarkdownPath(
        this.plugin.settings.journalFolder,
        `${localDate}-${safeTitle}`
      );
      const template = `---
date: ${localDate}
type: journal
entry_type: ${this.entryType}
mood_score: ${this.moodScore}
emotional_tags: [${this.emotionalTags.map(t => `"${t}"`).join(', ')}]
---

# ${this.title || 'Journal entry'} - ${date.toLocaleDateString()}

${this.content}
`;
      const file = await this.app.vault.create(fileName, template);
      await this.app.workspace.getLeaf().openFile(file);
      new Notice('Journal entry saved!');
      this.close();

      if (analyze) {
        if (!this.plugin.hasAIProviderConfigured()) {
          new Notice(this.plugin.getAIProviderSetupNotice());
          return;
        }
        try {
          const savedContent = await this.app.vault.read(file);
          const journalContent = this.plugin.stripFrontmatter(savedContent);
          const analysis = await this.plugin.runJournalAnalysisForFile(file, journalContent);
          new AnalysisResultModal(this.app, this.plugin, analysis, journalContent, file).open();
          new Notice('Analysis added to the note');
        } catch (error) {
          new Notice(this.plugin.getAIErrorMessage(error, 'Error analyzing journal entry'));
          this.plugin.logError('Error analyzing journal entry', error);
        }
      }
    } catch (error) {
      new Notice('Could not save journal entry');
      this.plugin.logError('Could not save journal entry', error);
    } finally {
      this.isSaving = false;
    }
  }

  onClose() { this.contentEl.empty(); }
}


// Goal Modal
class GoalModal extends Modal {
  plugin: DeleometerPlugin;
  goalTitle: string = '';
  description: string = '';
  category: string = 'personal_growth';
  targetDate: string = '';
  milestones: Milestone[] = [];
  isSaving: boolean = false;

  constructor(app: App, plugin: DeleometerPlugin) {
    super(app);
    this.plugin = plugin;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.addClass('deleometer-modal');
    contentEl.createEl('h2', { text: 'New goal' });

    // Title
    const titleGroup = contentEl.createDiv({ cls: 'form-group' });
    titleGroup.createEl('label', { text: 'Goal title' });
    const titleInput = titleGroup.createEl('input', { type: 'text', attr: { placeholder: 'What do you want to achieve?' } });
    titleInput.oninput = () => { this.goalTitle = titleInput.value; };

    // Description
    const descGroup = contentEl.createDiv({ cls: 'form-group' });
    descGroup.createEl('label', { text: 'Description' });
    const descArea = descGroup.createEl('textarea', { attr: { placeholder: 'Describe your goal in detail...' } });
    descArea.oninput = () => { this.description = descArea.value; };

    // Category
    const catGroup = contentEl.createDiv({ cls: 'form-group' });
    catGroup.createEl('label', { text: 'Category' });
    const catSelect = catGroup.createEl('select');
    for (const [key, label] of Object.entries(GOAL_CATEGORIES)) {
      catSelect.createEl('option', { text: label, value: key });
    }
    catSelect.onchange = () => { this.category = catSelect.value; };

    // Target Date
    const dateGroup = contentEl.createDiv({ cls: 'form-group' });
    dateGroup.createEl('label', { text: 'Target date' });
    const dateInput = dateGroup.createEl('input', { type: 'date' });
    dateInput.oninput = () => { this.targetDate = dateInput.value; };

    // Milestones
    const milestonesGroup = contentEl.createDiv({ cls: 'form-group' });
    milestonesGroup.createEl('label', { text: 'Milestones' });
    const milestonesList = milestonesGroup.createDiv({ cls: 'milestones-list' });
    const addMilestoneDiv = milestonesGroup.createDiv({ cls: 'add-milestone' });
    const milestoneInput = addMilestoneDiv.createEl('input', { type: 'text', attr: { placeholder: 'Add a milestone...' } });
    const addBtn = addMilestoneDiv.createEl('button', { text: '+', cls: 'btn-secondary' });
    addBtn.onclick = () => {
      if (milestoneInput.value.trim()) {
        this.milestones.push({ title: milestoneInput.value.trim(), completed: false });
        this.renderMilestones(milestonesList);
        milestoneInput.value = '';
      }
    };

    // Buttons
    const btnRow = contentEl.createDiv({ cls: 'btn-row' });
    const cancelBtn = btnRow.createEl('button', { text: 'Cancel', cls: 'btn-secondary' });
    cancelBtn.onclick = () => this.close();
    const saveBtn = btnRow.createEl('button', { text: 'Create goal', cls: 'btn-primary' });
    saveBtn.onclick = () => { void this.saveGoal(); };
  }

  renderMilestones(container: HTMLElement) {
    container.empty();
    this.milestones.forEach((m, i) => {
      const item = container.createDiv({ cls: 'milestone-item' });
      item.createSpan({ text: `${i + 1}. ${m.title}`, cls: 'milestone-title' });
      const removeBtn = item.createEl('button', { text: '×', cls: 'btn-secondary' });
      removeBtn.onclick = () => { this.milestones.splice(i, 1); this.renderMilestones(container); };
    });
  }

  async saveGoal() {
    if (this.isSaving) return;
    if (!this.goalTitle.trim() || !this.description.trim()) { new Notice('Please fill in title and description'); return; }
    this.isSaving = true;
    try {
      await this.plugin.ensureFolder(this.plugin.settings.goalsFolder);
      const date = new Date();
      const fileName = this.plugin.getUniqueMarkdownPath(
        this.plugin.settings.goalsFolder,
        this.plugin.sanitizeFileNamePart(this.goalTitle)
      );
      const template = `---
type: goal
title: "${this.plugin.escapeYamlInlineString(this.goalTitle)}"
description: "${this.plugin.escapeYamlInlineString(this.description)}"
category: ${this.category}
target_date: ${this.targetDate || 'null'}
progress_percentage: 0
status: active
created: ${date.toISOString()}
milestones: ${this.plugin.formatYamlStringArray(this.milestones.map((milestone) => milestone.title))}
---

# 🎯 ${this.goalTitle}

**Category:** ${GOAL_CATEGORIES[this.category]}
**Target Date:** ${this.targetDate || 'Not set'}
**Status:** Active

## Description
${this.description}

## Milestones
${this.milestones.map(m => `- [ ] ${m.title}`).join('\n')}

## Progress Notes

`;
      const file = await this.app.vault.create(fileName, template);
      await this.plugin.syncGoalMilestonesToFolder(file, true);
      const savedGoal = await this.plugin.getGoalFileData(file);
      if (savedGoal) {
        await this.app.vault.modify(file, this.plugin.buildStandardGoalNote(savedGoal));
      }
      await this.plugin.syncGoalFileToFullCalendar(file);
      await this.plugin.openFileInSplit(file);
      new Notice('Goal created!');
      this.close();
    } catch (error) {
      new Notice('Could not create goal');
      this.plugin.logError('Could not create goal', error);
    } finally {
      this.isSaving = false;
    }
  }

  onClose() { this.contentEl.empty(); }
}


class GoalDraftsModal extends Modal {
  plugin: DeleometerPlugin;
  drafts: GoalSuggestion[];
  sourceAnalysisPath: string;
  isSaving: boolean = false;

  constructor(app: App, plugin: DeleometerPlugin, drafts: GoalSuggestion[], sourceAnalysisPath: string = '') {
    super(app);
    this.plugin = plugin;
    this.sourceAnalysisPath = sourceAnalysisPath;
    this.drafts = drafts.map((draft) => ({
      ...draft,
      milestones: [...draft.milestones],
      sourcePerspectives: [...draft.sourcePerspectives],
      sourceAnalysisPath: draft.sourceAnalysisPath || sourceAnalysisPath
    }));
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass('deleometer-modal');
    contentEl.addClass('deleometer-modal-wide');
    contentEl.createEl('h2', { text: 'Draft goals from analysis' });
    contentEl.createEl('p', { text: 'Edit these AI-generated goals before saving them to your goals folder.', cls: 'analysis-source' });

    if (this.drafts.length === 0) {
      contentEl.createEl('p', { text: 'No proposed goals remain. Close this modal or return to the analysis.', cls: 'analysis-source' });
    }

    this.drafts.forEach((draft, index) => {
      const section = contentEl.createDiv({ cls: 'analysis-section' });
      const header = section.createDiv({ cls: 'perspective-header' });
      header.createEl('h4', { text: `Goal ${index + 1}` });
      const deleteBtn = header.createEl('button', { text: 'Delete proposed goal', cls: 'btn-secondary' });
      deleteBtn.onclick = () => {
        this.drafts.splice(index, 1);
        this.onOpen();
      };

      const titleGroup = section.createDiv({ cls: 'form-group' });
      titleGroup.createEl('label', { text: 'Title' });
      const titleInput = titleGroup.createEl('input', { type: 'text', value: draft.title });
      titleInput.oninput = () => { draft.title = titleInput.value; };

      const descGroup = section.createDiv({ cls: 'form-group' });
      descGroup.createEl('label', { text: 'Description' });
      const descArea = descGroup.createEl('textarea', { text: draft.description });
      descArea.oninput = () => { draft.description = descArea.value; };

      const categoryGroup = section.createDiv({ cls: 'form-group' });
      categoryGroup.createEl('label', { text: 'Category' });
      const categorySelect = categoryGroup.createEl('select');
      for (const [key, label] of Object.entries(GOAL_CATEGORIES)) {
        const option = categorySelect.createEl('option', { text: label, value: key });
        if (key === draft.category) option.selected = true;
      }
      categorySelect.onchange = () => { draft.category = categorySelect.value; };

      const dateGroup = section.createDiv({ cls: 'form-group' });
      dateGroup.createEl('label', { text: 'Target date' });
      const dateInput = dateGroup.createEl('input', { type: 'date' });
      dateInput.value = draft.targetDate || '';
      dateInput.oninput = () => { draft.targetDate = dateInput.value; };

      const milestonesGroup = section.createDiv({ cls: 'form-group' });
      milestonesGroup.createEl('label', { text: 'Milestones (one per line)' });
      const milestonesArea = milestonesGroup.createEl('textarea', { text: draft.milestones.join('\n') });
      milestonesArea.oninput = () => {
        draft.milestones = milestonesArea.value.split('\n').map((line) => line.trim()).filter(Boolean);
      };

      if (draft.sourcePerspectives.length > 0) {
        section.createEl('p', {
          text: `Source perspectives: ${draft.sourcePerspectives.map((key) => PERSPECTIVES[key]?.title || key).join(', ')}`,
          cls: 'analysis-source'
        });
      }
    });

    const btnRow = contentEl.createDiv({ cls: 'btn-row' });
    const cancelBtn = btnRow.createEl('button', { text: 'Cancel', cls: 'btn-secondary' });
    cancelBtn.onclick = () => this.close();
    const saveBtn = btnRow.createEl('button', { text: 'Save draft goals', cls: 'btn-primary' });
    saveBtn.disabled = this.drafts.length === 0;
    saveBtn.onclick = () => { void this.saveGoals(); };
  }

  async saveGoals() {
    if (this.isSaving) return;
    const validDrafts = this.drafts.filter((draft) => draft.title.trim() && draft.description.trim());
    if (validDrafts.length === 0) {
      new Notice('No valid goal drafts to save');
      return;
    }

    this.isSaving = true;
    try {
      let lastFile: TFile | null = null;
      for (const draft of validDrafts) {
        lastFile = await this.plugin.saveGeneratedGoal(draft);
      }

      if (lastFile) {
        await this.plugin.openFileInSplit(lastFile);
      }

      new Notice(`Saved ${validDrafts.length} goal draft${validDrafts.length === 1 ? '' : 's'}!`);
      this.close();
    } catch (error) {
      new Notice('Could not save goal drafts');
      this.plugin.logError('Could not save goal drafts', error);
    } finally {
      this.isSaving = false;
    }
  }

  onClose() { this.contentEl.empty(); }
}

class GoalConsolidationModal extends Modal {
  plugin: DeleometerPlugin;
  drafts: GoalMergeDraft[];

  constructor(app: App, plugin: DeleometerPlugin, drafts: GoalMergeDraft[]) {
    super(app);
    this.plugin = plugin;
    this.drafts = drafts.map((draft) => ({
      ...draft,
      sourceGoals: [...draft.sourceGoals],
      mergedMilestones: [...draft.mergedMilestones],
      mergedSourcePerspectives: [...draft.mergedSourcePerspectives]
    }));
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass('deleometer-modal');
    contentEl.addClass('deleometer-modal-wide');
    contentEl.createEl('h2', { text: 'Consolidate similar goals' });
    contentEl.createEl('p', { text: 'Review the suggested groups below. Saving will keep one consolidated goal note and mark the others as merged redirects.', cls: 'analysis-source' });

    this.drafts.forEach((draft, index) => {
      const section = contentEl.createDiv({ cls: 'analysis-section' });
      section.createEl('h4', { text: `Group ${index + 1}` });
      section.createEl('p', { text: `Source goals: ${draft.sourceGoals.map((goal) => goal.title).join(', ')}`, cls: 'analysis-source' });

      const titleGroup = section.createDiv({ cls: 'form-group' });
      titleGroup.createEl('label', { text: 'Merged title' });
      const titleInput = titleGroup.createEl('input', { type: 'text', value: draft.mergedTitle });
      titleInput.oninput = () => { draft.mergedTitle = titleInput.value; };

      const descGroup = section.createDiv({ cls: 'form-group' });
      descGroup.createEl('label', { text: 'Merged description' });
      const descArea = descGroup.createEl('textarea', { text: draft.mergedDescription });
      descArea.oninput = () => { draft.mergedDescription = descArea.value; };

      const categoryGroup = section.createDiv({ cls: 'form-group' });
      categoryGroup.createEl('label', { text: 'Category' });
      const categorySelect = categoryGroup.createEl('select');
      for (const [key, label] of Object.entries(GOAL_CATEGORIES)) {
        const option = categorySelect.createEl('option', { text: label, value: key });
        if (draft.mergedCategory === key) option.selected = true;
      }
      categorySelect.onchange = () => { draft.mergedCategory = categorySelect.value; };

      const dateGroup = section.createDiv({ cls: 'form-group' });
      dateGroup.createEl('label', { text: 'Target date' });
      const dateInput = dateGroup.createEl('input', { type: 'date' });
      dateInput.value = draft.mergedTargetDate || '';
      dateInput.oninput = () => { draft.mergedTargetDate = dateInput.value || undefined; };

      const milestonesGroup = section.createDiv({ cls: 'form-group' });
      milestonesGroup.createEl('label', { text: 'Merged milestones (one per line)' });
      const milestonesArea = milestonesGroup.createEl('textarea', { text: draft.mergedMilestones.join('\n') });
      milestonesArea.oninput = () => {
        draft.mergedMilestones = milestonesArea.value.split('\n').map((line) => line.trim()).filter(Boolean);
      };
    });

    const btnRow = contentEl.createDiv({ cls: 'btn-row' });
    const cancelBtn = btnRow.createEl('button', { text: 'Cancel', cls: 'btn-secondary' });
    cancelBtn.onclick = () => this.close();
    const saveBtn = btnRow.createEl('button', { text: 'Merge suggested goals', cls: 'btn-primary' });
    saveBtn.onclick = () => { void this.save(); };
  }

  async save() {
    const validDrafts = this.drafts.filter((draft) => draft.mergedTitle.trim() && draft.mergedDescription.trim() && draft.sourceGoals.length > 1);
    if (validDrafts.length === 0) {
      new Notice('No valid goal consolidations to save');
      return;
    }

    try {
      await this.plugin.consolidateGoalDrafts(validDrafts);
      await this.plugin.syncAllGoalsToFullCalendar(false);
      this.close();
    } catch (error) {
      new Notice('Could not consolidate goals');
      this.plugin.logError('Could not consolidate goals', error);
    }
  }

  onClose() { this.contentEl.empty(); }
}

class MilestoneConsolidationModal extends Modal {
  plugin: DeleometerPlugin;
  drafts: MilestoneMergeDraft[];

  constructor(app: App, plugin: DeleometerPlugin, drafts: MilestoneMergeDraft[]) {
    super(app);
    this.plugin = plugin;
    this.drafts = drafts.map((draft) => ({
      ...draft,
      sourceMilestones: [...draft.sourceMilestones],
      mergedGoalPaths: [...draft.mergedGoalPaths],
      mergedGoalTitles: [...draft.mergedGoalTitles],
      mergedSourcePerspectives: [...draft.mergedSourcePerspectives]
    }));
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass('deleometer-modal');
    contentEl.addClass('deleometer-modal-wide');
    contentEl.createEl('h2', { text: 'Consolidate similar milestones' });
    contentEl.createEl('p', { text: 'Review the suggested groups below. Saving will keep one consolidated milestone note and mark the others as merged redirects.', cls: 'analysis-source' });

    this.drafts.forEach((draft, index) => {
      const section = contentEl.createDiv({ cls: 'analysis-section' });
      section.createEl('h4', { text: `Group ${index + 1}` });
      section.createEl('p', { text: `Source milestones: ${draft.sourceMilestones.map((milestone) => milestone.title).join(', ')}`, cls: 'analysis-source' });

      const titleGroup = section.createDiv({ cls: 'form-group' });
      titleGroup.createEl('label', { text: 'Merged title' });
      const titleInput = titleGroup.createEl('input', { type: 'text', value: draft.mergedTitle });
      titleInput.oninput = () => { draft.mergedTitle = titleInput.value; };

      const descGroup = section.createDiv({ cls: 'form-group' });
      descGroup.createEl('label', { text: 'Merged description' });
      const descArea = descGroup.createEl('textarea', { text: draft.mergedDescription });
      descArea.oninput = () => { draft.mergedDescription = descArea.value; };

      const dateGroup = section.createDiv({ cls: 'form-group' });
      dateGroup.createEl('label', { text: 'Target date' });
      const dateInput = dateGroup.createEl('input', { type: 'date' });
      dateInput.value = draft.mergedTargetDate || '';
      dateInput.oninput = () => { draft.mergedTargetDate = dateInput.value || undefined; };

      const goalsGroup = section.createDiv({ cls: 'form-group' });
      goalsGroup.createEl('label', { text: 'Related goal titles (one per line)' });
      const goalsArea = goalsGroup.createEl('textarea', { text: draft.mergedGoalTitles.join('\n') });
      goalsArea.oninput = () => {
        draft.mergedGoalTitles = goalsArea.value.split('\n').map((line) => line.trim()).filter(Boolean);
      };
    });

    const btnRow = contentEl.createDiv({ cls: 'btn-row' });
    const cancelBtn = btnRow.createEl('button', { text: 'Cancel', cls: 'btn-secondary' });
    cancelBtn.onclick = () => this.close();
    const saveBtn = btnRow.createEl('button', { text: 'Merge suggested milestones', cls: 'btn-primary' });
    saveBtn.onclick = () => { void this.save(); };
  }

  async save() {
    const validDrafts = this.drafts.filter((draft) => draft.mergedTitle.trim() && draft.mergedDescription.trim() && draft.sourceMilestones.length > 1);
    if (validDrafts.length === 0) {
      new Notice('No valid milestone consolidations to save');
      return;
    }

    try {
      await this.plugin.consolidateMilestoneDrafts(validDrafts);
      this.close();
    } catch (error) {
      new Notice('Could not consolidate milestones');
      this.plugin.logError('Could not consolidate milestones', error);
    }
  }

  onClose() { this.contentEl.empty(); }
}


// Personality Assessment Modal
class PersonalityAssessmentModal extends Modal {
  plugin: DeleometerPlugin;

  constructor(app: App, plugin: DeleometerPlugin) {
    super(app);
    this.plugin = plugin;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass('deleometer-modal');
    contentEl.addClass('deleometer-modal-medium');
    contentEl.createEl('h2', { text: 'Reflective assessments' });
    contentEl.createEl('p', {
      text: 'Choose a reflective assessment. The big five uses the five-factor model. The typology and maslow profiles are stored separately rather than being inferred from one another.',
      cls: 'analysis-source'
    });

    const options = contentEl.createDiv({ cls: 'analysis-results' });

    const bigFiveCard = options.createDiv({ cls: 'analysis-section' });
    bigFiveCard.createEl('h3', { text: 'Big five / five-factor model' });
    bigFiveCard.createEl('p', {
      text: 'Trait-based personality model using openness, conscientiousness, extraversion, agreeableness, and neuroticism.',
      cls: 'analysis-source'
    });
    if (this.plugin.settings.personalityProfile) {
      bigFiveCard.createEl('p', { text: `Latest summary: ${this.plugin.settings.personalityProfile.psychological_type}` });
    }
    const bigFiveBtn = bigFiveCard.createEl('button', { text: 'Take big five assessment', cls: 'btn-primary' });
    bigFiveBtn.onclick = () => {
      this.close();
      new BigFiveAssessmentModal(this.app, this.plugin).open();
    };

    const mbtiCard = options.createDiv({ cls: 'analysis-section' });
    mbtiCard.createEl('h3', { text: 'Typology profile' });
    mbtiCard.createEl('p', {
      text: 'Typology-oriented reflective profile across introversion-extraversion, sensing-intuition, thinking-feeling, and judging-perceiving. This short version draws on the myers-briggs tradition but is not an official mbti instrument.',
      cls: 'analysis-source'
    });
    if (this.plugin.settings.myersBriggsProfile) {
      mbtiCard.createEl('p', { text: `Latest type: ${this.plugin.settings.myersBriggsProfile.type_code}` });
    }
    const mbtiBtn = mbtiCard.createEl('button', { text: 'Take typology assessment', cls: 'btn-primary' });
    mbtiBtn.onclick = () => {
      this.close();
      new MyersBriggsAssessmentModal(this.app, this.plugin).open();
    };

    const maslowCard = options.createDiv({ cls: 'analysis-section' });
    maslowCard.createEl('h3', { text: 'Maslow needs profile' });
    maslowCard.createEl('p', {
      text: 'Reflective needs profile across physiological, safety, belonging, esteem, and self-actualization layers.',
      cls: 'analysis-source'
    });
    if (this.plugin.settings.maslowProfile) {
      maslowCard.createEl('p', { text: `Latest summary: ${this.plugin.settings.maslowProfile.summary}` });
    }
    const maslowBtn = maslowCard.createEl('button', { text: 'Take needs assessment', cls: 'btn-primary' });
    maslowBtn.onclick = () => {
      this.close();
      new MaslowAssessmentModal(this.app, this.plugin).open();
    };

    const btnRow = contentEl.createDiv({ cls: 'btn-row' });
    const closeBtn = btnRow.createEl('button', { text: 'Close', cls: 'btn-secondary' });
    closeBtn.onclick = () => this.close();
  }

  onClose() { this.contentEl.empty(); }
}

class BigFiveAssessmentModal extends Modal {
  plugin: DeleometerPlugin;
  currentQuestion: number = 0;
  answers: number[] = [];

  constructor(app: App, plugin: DeleometerPlugin) {
    super(app);
    this.plugin = plugin;
  }

  onOpen() {
    this.renderQuestion();
  }

  renderQuestion() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass('deleometer-modal');

    if (this.currentQuestion >= ASSESSMENT_QUESTIONS.length) {
      this.showResults();
      return;
    }

    const q = ASSESSMENT_QUESTIONS[this.currentQuestion];
    const progress = (this.currentQuestion / ASSESSMENT_QUESTIONS.length) * 100;

    contentEl.createEl('h2', { text: 'Big five assessment' });
    contentEl.createEl('p', {
      text: 'Theory: five-factor model. This short reflective questionnaire estimates five broad personality traits. It is not a clinical or official psychometric instrument.',
      cls: 'analysis-source'
    });

    const progressDiv = contentEl.createDiv({ cls: 'assessment-progress' });
    const progressBar = progressDiv.createDiv({ cls: 'progress-bar' });
    const progressFill = progressBar.createDiv({ cls: 'progress-fill' });
    progressFill.style.width = `${progress}%`;
    progressDiv.createEl('p', { text: `Question ${this.currentQuestion + 1} of ${ASSESSMENT_QUESTIONS.length}`, cls: 'progress-text' });

    const questionDiv = contentEl.createDiv({ cls: 'assessment-question' });
    questionDiv.createEl('h3', { text: q.question });

    const optionsDiv = questionDiv.createDiv({ cls: 'scale-options' });
    SCALE_LABELS.forEach((label, i) => {
      const option = optionsDiv.createDiv({ cls: 'scale-option' });
      option.createSpan({ text: label });
      option.onclick = () => {
        this.answers.push(i + 1);
        this.currentQuestion += 1;
        this.renderQuestion();
      };
    });
  }

  showResults() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass('deleometer-modal');

    const scores = this.calculateScores();
    const profile: PersonalityProfile = {
      theory: 'Five-Factor Model (Big Five). A broad trait model across openness, conscientiousness, extraversion, agreeableness, and neuroticism, estimated here through a short reflective questionnaire.',
      big_five_scores: scores,
      assessment_date: new Date().toISOString(),
      dominant_traits: this.getDominantTraits(scores),
      psychological_type: this.getPsychologicalType(scores),
      growth_areas: this.getGrowthAreas(scores)
    };

    this.plugin.settings.personalityProfile = profile;
    void this.plugin.saveSettings();

    contentEl.createEl('h2', { text: 'Your big five profile' });
    contentEl.createEl('p', { text: profile.theory, cls: 'analysis-source' });

    const chart = contentEl.createDiv({ cls: 'big-five-chart' });
    const traits = ['openness', 'conscientiousness', 'extraversion', 'agreeableness', 'neuroticism'] as const;
    for (const trait of traits) {
      const score = scores[trait];
      const bar = chart.createDiv({ cls: 'trait-bar' });
      bar.createDiv({ cls: 'trait-label', text: trait.charAt(0).toUpperCase() + trait.slice(1) });
      const progress = bar.createDiv({ cls: 'trait-progress' });
      const fill = progress.createDiv({ cls: `trait-fill ${trait}` });
      fill.style.width = `${score}%`;
      bar.createDiv({ cls: 'trait-score', text: `${score}` });
    }

    const summary = contentEl.createDiv({ cls: 'analysis-section' });
    summary.createEl('h4', { text: 'Summary' });
    summary.createEl('p', { text: profile.psychological_type });

    const dominant = contentEl.createDiv({ cls: 'analysis-section' });
    dominant.createEl('h4', { text: 'Dominant traits' });
    dominant.createEl('p', { text: profile.dominant_traits.join(', ') });

    const growth = contentEl.createDiv({ cls: 'analysis-section' });
    growth.createEl('h4', { text: 'Growth areas' });
    growth.createEl('p', { text: profile.growth_areas.join(', ') });

    const btnRow = contentEl.createDiv({ cls: 'btn-row' });
    const backBtn = btnRow.createEl('button', { text: 'Back to assessments', cls: 'btn-secondary' });
    backBtn.onclick = () => {
      this.close();
      new PersonalityAssessmentModal(this.app, this.plugin).open();
    };
    const closeBtn = btnRow.createEl('button', { text: 'Close', cls: 'btn-primary' });
    closeBtn.onclick = () => this.close();
  }

  calculateScores(): BigFiveScores {
    const traitScores: Record<string, number[]> = { openness: [], conscientiousness: [], extraversion: [], agreeableness: [], neuroticism: [] };
    ASSESSMENT_QUESTIONS.forEach((q, i) => {
      let score = this.answers[i];
      if (q.reverse) score = 8 - score;
      traitScores[q.trait].push(score);
    });
    const result: BigFiveScores = { openness: 0, conscientiousness: 0, extraversion: 0, agreeableness: 0, neuroticism: 0 };
    for (const trait of Object.keys(result) as (keyof BigFiveScores)[]) {
      const avg = traitScores[trait].reduce((a, b) => a + b, 0) / traitScores[trait].length;
      result[trait] = Math.round((avg / 7) * 100);
    }
    return result;
  }

  getDominantTraits(scores: BigFiveScores): string[] {
    const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
    return sorted.slice(0, 3).map(([trait]) => trait.charAt(0).toUpperCase() + trait.slice(1));
  }

  getPsychologicalType(scores: BigFiveScores): string {
    const high = Object.entries(scores).filter(([, v]) => v >= 60).map(([k]) => k);
    if (high.includes('openness') && high.includes('extraversion')) return 'Creative explorer - You thrive on new experiences and social connections.';
    if (high.includes('conscientiousness') && high.includes('agreeableness')) return 'Reliable helper - You are dependable and care deeply about others.';
    if (high.includes('openness') && high.includes('neuroticism')) return 'Sensitive artist - You experience emotions deeply and express them creatively.';
    if (high.includes('extraversion') && high.includes('agreeableness')) return 'Social connector - You build bridges between people and communities.';
    return 'Balanced individual - You have a well-rounded personality profile.';
  }

  getGrowthAreas(scores: BigFiveScores): string[] {
    const areas: string[] = [];
    if (scores.openness < 40) areas.push('Exploring new experiences');
    if (scores.conscientiousness < 40) areas.push('Building consistent habits');
    if (scores.extraversion < 40) areas.push('Expanding social connections');
    if (scores.agreeableness < 40) areas.push('Developing empathy');
    if (scores.neuroticism > 60) areas.push('Emotional regulation');
    return areas.length ? areas : ['Continue your balanced growth'];
  }

  onClose() { this.contentEl.empty(); }
}

class MyersBriggsAssessmentModal extends Modal {
  plugin: DeleometerPlugin;
  currentQuestion: number = 0;
  answers: number[] = [];

  constructor(app: App, plugin: DeleometerPlugin) {
    super(app);
    this.plugin = plugin;
  }

  onOpen() {
    this.renderQuestion();
  }

  renderQuestion() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass('deleometer-modal');

    if (this.currentQuestion >= MYERS_BRIGGS_QUESTIONS.length) {
      this.showResults();
      return;
    }

    const q = MYERS_BRIGGS_QUESTIONS[this.currentQuestion];
    const progress = (this.currentQuestion / MYERS_BRIGGS_QUESTIONS.length) * 100;

    contentEl.createEl('h2', { text: 'Typology assessment' });
    contentEl.createEl('p', {
      text: 'Theory: jung-influenced typology. This short reflective version draws on the myers-briggs tradition for orientation and is not an official mbti instrument.',
      cls: 'analysis-source'
    });

    const progressDiv = contentEl.createDiv({ cls: 'assessment-progress' });
    const progressBar = progressDiv.createDiv({ cls: 'progress-bar' });
    const progressFill = progressBar.createDiv({ cls: 'progress-fill' });
    progressFill.style.width = `${progress}%`;
    progressDiv.createEl('p', { text: `Question ${this.currentQuestion + 1} of ${MYERS_BRIGGS_QUESTIONS.length}`, cls: 'progress-text' });

    const questionDiv = contentEl.createDiv({ cls: 'assessment-question' });
    questionDiv.createEl('h3', { text: q.prompt });
    questionDiv.createEl('p', {
      text: 'Move the slider toward the side that feels more true for you right now. Leave it near the middle when both sides fit.',
      cls: 'analysis-source'
    });

    const scaleDiv = questionDiv.createDiv({ cls: 'bipolar-scale' });
    const labelsDiv = scaleDiv.createDiv({ cls: 'bipolar-labels' });
    labelsDiv.createSpan({ text: q.leftLabel });
    labelsDiv.createSpan({ text: q.rightLabel });

    const slider = scaleDiv.createEl('input', {
      type: 'range',
      cls: 'bipolar-slider',
      attr: { min: '1', max: '7', step: '1', value: '4' }
    });
    const currentValue = scaleDiv.createEl('p', {
      text: this.describeTypologySliderValue(4, q.leftLabel, q.rightLabel),
      cls: 'bipolar-current'
    });
    slider.oninput = () => {
      currentValue.setText(this.describeTypologySliderValue(Number(slider.value), q.leftLabel, q.rightLabel));
    };

    new Setting(questionDiv)
      .addButton((button) => button
        .setButtonText(this.currentQuestion === MYERS_BRIGGS_QUESTIONS.length - 1 ? 'See results' : 'Next')
        .setCta()
        .onClick(() => {
          this.answers.push(Number(slider.value));
          this.currentQuestion += 1;
          this.renderQuestion();
        }));
  }

  describeTypologySliderValue(value: number, leftLabel: string, rightLabel: string): string {
    if (value <= 1) return `Strongly toward ${leftLabel.toLowerCase()}`;
    if (value <= 3) return `Somewhat toward ${leftLabel.toLowerCase()}`;
    if (value === 4) return 'Balanced, mixed, or not sure';
    if (value <= 6) return `Somewhat toward ${rightLabel.toLowerCase()}`;
    return `Strongly toward ${rightLabel.toLowerCase()}`;
  }

  calculateProfile(): MyersBriggsProfile {
    const dimensionScores: MyersBriggsDimensions = { ei: 0, sn: 0, tf: 0, jp: 0 };
    const grouped: Record<keyof MyersBriggsDimensions, number[]> = { ei: [], sn: [], tf: [], jp: [] };

    MYERS_BRIGGS_QUESTIONS.forEach((question, index) => {
      grouped[question.dimension].push(this.answers[index]);
    });

    (Object.keys(grouped) as Array<keyof MyersBriggsDimensions>).forEach((dimension) => {
      const avg = grouped[dimension].reduce((sum, value) => sum + value, 0) / grouped[dimension].length;
      dimensionScores[dimension] = Math.round(((avg - 1) / 6) * 100);
    });

    const typeCode = [
      dimensionScores.ei >= 50 ? 'E' : 'I',
      dimensionScores.sn >= 50 ? 'N' : 'S',
      dimensionScores.tf >= 50 ? 'F' : 'T',
      dimensionScores.jp >= 50 ? 'P' : 'J'
    ].join('');

    const strengths: string[] = [];
    const growthAreas: string[] = [];

    if (typeCode[0] === 'E') strengths.push('energising interaction and outward engagement');
    else strengths.push('reflection, focus, and self-directed processing');
    if (typeCode[1] === 'N') strengths.push('pattern recognition and future possibility thinking');
    else strengths.push('practical detail and grounded observation');
    if (typeCode[2] === 'T') strengths.push('logical analysis and consistency');
    else strengths.push('value sensitivity and relational awareness');
    if (typeCode[3] === 'J') strengths.push('structure, closure, and advance planning');
    else strengths.push('adaptability, openness, and responsive improvisation');

    if (typeCode[0] === 'E') growthAreas.push('making room for solitude and slower reflection');
    else growthAreas.push('stepping outward when collaboration is needed');
    if (typeCode[1] === 'N') growthAreas.push('checking ideas against practical detail');
    else growthAreas.push('making room for longer-range imagination');
    if (typeCode[2] === 'T') growthAreas.push('attending to emotional and relational effects');
    else growthAreas.push('holding values alongside firmer decision criteria');
    if (typeCode[3] === 'J') growthAreas.push('keeping flexibility when plans change');
    else growthAreas.push('building more stable routines and commitments');

    const summary = `Type ${typeCode} suggests a preference pattern rather than a fixed identity: ${strengths.slice(0, 2).join(', ')}, with likely growth in ${growthAreas.slice(0, 2).join(' and ')}.`;

    return {
      theory: 'Myers-Briggs / Jungian typology reflective profile. A short preference-oriented exercise across Extraversion-Introversion, Sensing-Intuition, Thinking-Feeling, and Judging-Perceiving. This plugin version is reflective and unofficial.',
      assessment_date: new Date().toISOString(),
      type_code: typeCode,
      dimension_scores: dimensionScores,
      summary,
      strengths,
      growth_areas: growthAreas
    };
  }

  showResults() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass('deleometer-modal');

    const profile = this.calculateProfile();
    this.plugin.settings.myersBriggsProfile = profile;
    void this.plugin.saveSettings();

    contentEl.createEl('h2', { text: 'Your typology profile' });
    contentEl.createEl('p', { text: profile.theory, cls: 'analysis-source' });

    const summary = contentEl.createDiv({ cls: 'analysis-section' });
    summary.createEl('h4', { text: `Type ${profile.type_code}` });
    summary.createEl('p', { text: profile.summary });

    const dimensions = contentEl.createDiv({ cls: 'big-five-chart' });
    const labels: Array<{ key: keyof MyersBriggsDimensions; label: string }> = [
      { key: 'ei', label: 'E / I' },
      { key: 'sn', label: 'N / S' },
      { key: 'tf', label: 'F / T' },
      { key: 'jp', label: 'P / J' }
    ];
    for (const dimension of labels) {
      const score = profile.dimension_scores[dimension.key];
      const bar = dimensions.createDiv({ cls: 'trait-bar' });
      bar.createDiv({ cls: 'trait-label', text: dimension.label });
      const progress = bar.createDiv({ cls: 'trait-progress' });
      const fill = progress.createDiv({ cls: 'progress-fill' });
      fill.style.width = `${score}%`;
      bar.createDiv({ cls: 'trait-score', text: `${score}` });
    }

    const strengths = contentEl.createDiv({ cls: 'analysis-section' });
    strengths.createEl('h4', { text: 'Strengths' });
    strengths.createEl('p', { text: profile.strengths.join(', ') });

    const growth = contentEl.createDiv({ cls: 'analysis-section' });
    growth.createEl('h4', { text: 'Growth areas' });
    growth.createEl('p', { text: profile.growth_areas.join(', ') });

    const btnRow = contentEl.createDiv({ cls: 'btn-row' });
    const backBtn = btnRow.createEl('button', { text: 'Back to assessments', cls: 'btn-secondary' });
    backBtn.onclick = () => {
      this.close();
      new PersonalityAssessmentModal(this.app, this.plugin).open();
    };
    const closeBtn = btnRow.createEl('button', { text: 'Close', cls: 'btn-primary' });
    closeBtn.onclick = () => this.close();
  }

  onClose() { this.contentEl.empty(); }
}

class MaslowAssessmentModal extends Modal {
  plugin: DeleometerPlugin;
  currentQuestion: number = 0;
  answers: number[] = [];

  constructor(app: App, plugin: DeleometerPlugin) {
    super(app);
    this.plugin = plugin;
  }

  onOpen() {
    this.renderQuestion();
  }

  renderQuestion() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass('deleometer-modal');

    if (this.currentQuestion >= MASLOW_QUESTIONS.length) {
      this.showResults();
      return;
    }

    const q = MASLOW_QUESTIONS[this.currentQuestion];
    const progress = (this.currentQuestion / MASLOW_QUESTIONS.length) * 100;

    contentEl.createEl('h2', { text: 'Needs assessment' });
    contentEl.createEl('p', {
      text: 'Theory: maslow hierarchy of needs. This short reflective questionnaire looks at which layers of need feel more supported or more strained right now. It is not a diagnostic tool.',
      cls: 'analysis-source'
    });

    const progressDiv = contentEl.createDiv({ cls: 'assessment-progress' });
    const progressBar = progressDiv.createDiv({ cls: 'progress-bar' });
    const progressFill = progressBar.createDiv({ cls: 'progress-fill' });
    progressFill.style.width = `${progress}%`;
    progressDiv.createEl('p', { text: `Question ${this.currentQuestion + 1} of ${MASLOW_QUESTIONS.length}`, cls: 'progress-text' });

    const questionDiv = contentEl.createDiv({ cls: 'assessment-question' });
    questionDiv.createEl('h3', { text: q.question });

    const optionsDiv = questionDiv.createDiv({ cls: 'scale-options' });
    SCALE_LABELS.forEach((label, i) => {
      const option = optionsDiv.createDiv({ cls: 'scale-option' });
      option.createSpan({ text: label });
      option.onclick = () => {
        this.answers.push(i + 1);
        this.currentQuestion += 1;
        this.renderQuestion();
      };
    });
  }

  calculateProfile(): MaslowProfile {
    const grouped: Record<keyof MaslowNeedsScores, number[]> = {
      physiological: [],
      safety: [],
      belonging: [],
      esteem: [],
      self_actualization: []
    };
    MASLOW_QUESTIONS.forEach((question, index) => {
      let score = this.answers[index];
      if (question.reverse) score = 8 - score;
      grouped[question.need].push(score);
    });

    const needsScores: MaslowNeedsScores = {
      physiological: 0,
      safety: 0,
      belonging: 0,
      esteem: 0,
      self_actualization: 0
    };

    (Object.keys(needsScores) as Array<keyof MaslowNeedsScores>).forEach((need) => {
      const avg = grouped[need].reduce((sum, value) => sum + value, 0) / grouped[need].length;
      needsScores[need] = Math.round((avg / 7) * 100);
    });

    const ranked = Object.entries(needsScores).sort((a, b) => b[1] - a[1]);
    const labelMap: Record<keyof MaslowNeedsScores, string> = {
      physiological: 'physiological',
      safety: 'safety',
      belonging: 'belonging',
      esteem: 'esteem',
      self_actualization: 'self-actualization'
    };
    const strongest = ranked.slice(0, 2).map(([key]) => labelMap[key as keyof MaslowNeedsScores]);
    const growthAreas = ranked.slice(-2).map(([key]) => labelMap[key as keyof MaslowNeedsScores]);
    const summary = `Your current pattern suggests stronger support around ${strongest.join(' and ')}, with more attention likely needed around ${growthAreas.join(' and ')}.`;

    return {
      theory: 'Maslow hierarchy of needs reflective profile. A short exercise across physiological, safety, belonging, esteem, and self-actualization layers, used here as a practical reflection tool rather than a fixed ranking of human worth.',
      assessment_date: new Date().toISOString(),
      needs_scores: needsScores,
      strongest_needs: strongest,
      growth_areas: growthAreas,
      summary
    };
  }

  showResults() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass('deleometer-modal');

    const profile = this.calculateProfile();
    this.plugin.settings.maslowProfile = profile;
    void this.plugin.saveSettings();

    contentEl.createEl('h2', { text: 'Your needs profile' });
    contentEl.createEl('p', { text: profile.theory, cls: 'analysis-source' });

    const needsChart = contentEl.createDiv({ cls: 'big-five-chart' });
    const labels: Array<{ key: keyof MaslowNeedsScores; label: string }> = [
      { key: 'physiological', label: 'Physiological' },
      { key: 'safety', label: 'Safety' },
      { key: 'belonging', label: 'Belonging' },
      { key: 'esteem', label: 'Esteem' },
      { key: 'self_actualization', label: 'Self-actualization' }
    ];
    for (const need of labels) {
      const score = profile.needs_scores[need.key];
      const bar = needsChart.createDiv({ cls: 'trait-bar' });
      bar.createDiv({ cls: 'trait-label', text: need.label });
      const progress = bar.createDiv({ cls: 'trait-progress' });
      const fill = progress.createDiv({ cls: 'progress-fill' });
      fill.style.width = `${score}%`;
      bar.createDiv({ cls: 'trait-score', text: `${score}` });
    }

    const summary = contentEl.createDiv({ cls: 'analysis-section' });
    summary.createEl('h4', { text: 'Summary' });
    summary.createEl('p', { text: profile.summary });

    const strongest = contentEl.createDiv({ cls: 'analysis-section' });
    strongest.createEl('h4', { text: 'Currently strongest supported needs' });
    strongest.createEl('p', { text: profile.strongest_needs.join(', ') });

    const growth = contentEl.createDiv({ cls: 'analysis-section' });
    growth.createEl('h4', { text: 'Growth areas' });
    growth.createEl('p', { text: profile.growth_areas.join(', ') });

    const btnRow = contentEl.createDiv({ cls: 'btn-row' });
    const backBtn = btnRow.createEl('button', { text: 'Back to assessments', cls: 'btn-secondary' });
    backBtn.onclick = () => {
      this.close();
      new PersonalityAssessmentModal(this.app, this.plugin).open();
    };
    const closeBtn = btnRow.createEl('button', { text: 'Close', cls: 'btn-primary' });
    closeBtn.onclick = () => this.close();
  }

  onClose() { this.contentEl.empty(); }
}


// Analysis Result Modal - Shows multi-perspective analysis with option to chat
class AnalysisResultModal extends Modal {
  plugin: DeleometerPlugin;
  analysis: AnalysisPayload;
  originalContent: string;
  sourceFile: TFile | null;
  isGeneratingGoals: boolean = false;

  constructor(app: App, plugin: DeleometerPlugin, analysis: AnalysisPayload, originalContent: string = '', sourceFile: TFile | null = null) {
    super(app);
    this.plugin = plugin;
    this.analysis = analysis;
    this.originalContent = originalContent;
    this.sourceFile = sourceFile;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.addClass('deleometer-modal');
    contentEl.addClass('deleometer-modal-medium');
    contentEl.createEl('h2', { text: 'Multi-perspective analysis' });

    if (this.sourceFile) {
      contentEl.createEl('p', { text: `Analysis of: ${this.sourceFile.basename}`, cls: 'analysis-source' });
    }

    const results = contentEl.createDiv({ cls: 'analysis-results' });
    results.createEl('p', {
      text: 'Perspectives remain in temporal sequence. Period and intellectual-family labels provide context without moving a perspective out of its historical milieu.',
      cls: 'analysis-source'
    });
    for (const perspKey of getChronologicalPerspectiveKeys()) {
      const analysisContent = this.analysis.perspectives[perspKey];
      const persp = PERSPECTIVES[perspKey];
      if (!analysisContent || !persp) continue;

      const card = results.createDiv({ cls: 'perspective-card' });
      const situation = buildPerspectiveSituationLabel(perspKey, persp);
      if (situation) {
        card.createEl('p', { text: situation, cls: 'analysis-source' });
      }

      const header = card.createDiv({ cls: 'perspective-header' });
      header.createEl('h4', { text: persp.title });

      const perspectiveActions = header.createDiv({ cls: 'perspective-actions' });
      const chatBtn = perspectiveActions.createEl('button', { text: 'Chat with this perspective', cls: 'chat-with-btn' });
      chatBtn.onclick = () => { void this.openChatWithPerspective(perspKey, analysisContent); };
      const existingSong = this.analysis.perspectiveSongs?.[perspKey];
      const songBtn = perspectiveActions.createEl('button', {
        text: existingSong ? 'Create a new song' : 'Create song from this perspective',
        cls: 'song-from-perspective-btn'
      });
      songBtn.onclick = () => {
        void this.runButtonAction(
          songBtn,
          () => (this.analysis.perspectiveSongs?.[perspKey] ? 'Create a new song' : 'Create song from this perspective'),
          'Writing song...',
          () => this.createSongForPerspective(perspKey, analysisContent)
        );
      };

      card.createEl('p', { text: analysisContent });
      const readings = this.analysis.furtherReadings[perspKey] || [];
      if (readings.length > 0) {
        card.createEl('h5', { text: 'Further readings' });
        const readingsList = card.createEl('ul');
        for (const reading of readings) {
          readingsList.createEl('li', { text: reading });
        }
      }
      if (existingSong) this.renderPerspectiveSong(card, existingSong);
    }

    if (Object.keys(this.analysis.groupSyntheses).length > 0) {
      const synthesisSection = contentEl.createDiv({ cls: 'analysis-section' });
      synthesisSection.createEl('h3', { text: 'Group syntheses' });
      for (const [groupKey, content] of Object.entries(this.analysis.groupSyntheses)) {
        const group = PERSPECTIVE_GROUPS[groupKey];
        const synthesisCard = synthesisSection.createDiv({ cls: 'perspective-card' });
        const header = synthesisCard.createDiv({ cls: 'perspective-header' });
        header.createEl('h4', { text: group?.title || groupKey });
        const chatBtn = header.createEl('button', { text: 'Chat with this synthesis', cls: 'chat-with-btn' });
        chatBtn.onclick = () => { void this.openChatWithGroupSynthesis(groupKey, content); };
        synthesisCard.createEl('p', { text: content });
      }
    }

    if (this.analysis.philosophicalReaccumulation) {
      const philosophySection = contentEl.createDiv({ cls: 'analysis-section' });
      philosophySection.createEl('h3', { text: 'Philosophy re-accumulation' });
      philosophySection.createEl('p', { text: this.analysis.philosophicalReaccumulation });
    }

    if (this.analysis.inspirationalSong) {
      const songSection = contentEl.createDiv({ cls: 'analysis-section' });
      songSection.createEl('h3', { text: 'Inspirational song' });
      songSection.createEl('h4', { text: this.analysis.inspirationalSong.title });
      songSection.createEl('p', { text: this.analysis.inspirationalSong.rationale });
      songSection.createEl('p', {
        text: `Mood: ${this.analysis.inspirationalSong.mood} | Tempo: ${this.analysis.inspirationalSong.tempoBpm} BPM | Key: ${this.analysis.inspirationalSong.keyCenter} ${this.analysis.inspirationalSong.scaleMode}`
      });
      songSection.createEl('p', { text: `Hook: ${this.analysis.inspirationalSong.hookLine}` });
      songSection.createEl('pre', { text: this.analysis.inspirationalSong.lyrics });
      if (this.analysis.inspirationalSong.audioFilePath) {
        songSection.createEl('p', { text: `Audio file: ${this.plugin.getFileDisplayName(this.analysis.inspirationalSong.audioFilePath)}`, cls: 'analysis-source' });
      }
    }

    if (this.analysis.analysisWarnings.length > 0) {
      const warningSection = contentEl.createDiv({ cls: 'analysis-section' });
      warningSection.createEl('h3', { text: 'Analysis notes' });
      const warningList = warningSection.createEl('ul');
      for (const warning of this.analysis.analysisWarnings) {
        warningList.createEl('li', { text: warning });
      }
    }

    if (this.analysis.authorMemorySummary) {
      const memorySection = contentEl.createDiv({ cls: 'analysis-section' });
      memorySection.createEl('h4', { text: 'Author memory' });
      memorySection.createEl('p', { text: this.analysis.authorMemorySummary });
    }

    // Append analysis to note button
    if (this.sourceFile) {
      const appendBtn = contentEl.createEl('button', {
        text: 'Append analysis to note',
        cls: 'btn-secondary analysis-append-button'
      });
      appendBtn.onclick = () => { void this.runButtonAction(appendBtn, 'Append analysis to note', 'Appending...', () => this.appendAnalysisToNote()); };
    }

    const btnRow = contentEl.createDiv({ cls: 'btn-row' });
    if (this.sourceFile || this.analysis.goalSuggestions.length > 0) {
      const goalBtn = btnRow.createEl('button', {
        text: this.analysis.goalSuggestions.length > 0 ? 'Draft goals from analysis' : 'Generate draft goals',
        cls: 'btn-secondary'
      });
      goalBtn.onclick = () => {
        void this.runButtonAction(
          goalBtn,
          () => (this.analysis.goalSuggestions.length > 0 ? 'Draft goals from analysis' : 'Generate draft goals'),
          'Generating...',
          async () => this.openGoalDrafts(goalBtn)
        );
      };
    }
    const closeBtn = btnRow.createEl('button', { text: 'Close', cls: 'btn-primary' });
    closeBtn.onclick = () => this.close();
  }

  async runButtonAction(button: HTMLButtonElement, idleText: string | (() => string), busyText: string, action: () => Promise<void>) {
    if (button.disabled) return;
    button.disabled = true;
    button.addClass('is-busy');
    button.setText(busyText);
    try {
      await action();
    } finally {
      button.removeClass('is-busy');
      button.disabled = false;
      button.setText(typeof idleText === 'function' ? idleText() : idleText);
    }
  }

  renderPerspectiveSong(parent: HTMLElement, song: InspirationalSong) {
    const section = parent.createDiv({ cls: 'perspective-song' });
    section.createEl('h5', { text: 'Song from this perspective' });
    section.createEl('h4', { text: song.title });
    section.createEl('p', { text: song.rationale, cls: 'perspective-song-style' });
    section.createEl('p', {
      text: `Mood: ${song.mood} | Tempo: ${song.tempoBpm} BPM | Key: ${song.keyCenter} ${song.scaleMode}`,
      cls: 'analysis-source'
    });
    section.createEl('p', { text: `Hook: ${song.hookLine}`, cls: 'perspective-song-hook' });
    section.createEl('pre', { text: song.lyrics });
    if (song.audioFilePath) {
      section.createEl('p', { text: `Audio file: ${this.plugin.getFileDisplayName(song.audioFilePath)}`, cls: 'analysis-source' });
    }
  }

  async createSongForPerspective(perspectiveKey: string, interpretation: string) {
    if (!this.plugin.hasAIProviderConfigured()) {
      new Notice(this.plugin.getAIProviderSetupNotice());
      return;
    }
    const perspectiveTitle = PERSPECTIVES[perspectiveKey]?.title || perspectiveKey;
    try {
      new Notice(`Writing an original song through ${perspectiveTitle}...`);
      const song = await this.plugin.getPerspectiveSong(this.originalContent, perspectiveKey, interpretation);
      if (this.sourceFile) await this.plugin.ensurePerspectiveSongFile(this.sourceFile, perspectiveKey, song);
      this.analysis.perspectiveSongs = this.analysis.perspectiveSongs || {};
      this.analysis.perspectiveSongs[perspectiveKey] = song;
      if (this.sourceFile) await this.plugin.appendAnalysisToFile(this.sourceFile, this.analysis);
      new Notice(`Song created through ${perspectiveTitle} and saved with the analysis.`);
      this.contentEl.empty();
      this.onOpen();
    } catch (error) {
      new Notice(this.plugin.getAIErrorMessage(error, `Could not create the ${perspectiveTitle} song`));
      this.plugin.logError(`Could not create song through ${perspectiveTitle}`, error);
    }
  }

  async openChatWithPerspective(perspectiveKey: string, initialAnalysis: string) {
    if (this.sourceFile) {
      await this.plugin.appendAnalysisToFile(this.sourceFile, this.analysis);
    }
    this.close();
    this.plugin.pendingChatContext = {
      chatKind: 'perspective',
      perspective: perspectiveKey,
      journalContent: this.originalContent,
      initialAnalysis,
      sourceFilePath: this.sourceFile?.path || '',
      sourceTitle: PERSPECTIVES[perspectiveKey]?.title || perspectiveKey,
      sourceDescription: PERSPECTIVES[perspectiveKey]?.description || ''
    };
    await this.plugin.activateAIChatView();
    new Notice(`Opening chat with ${PERSPECTIVES[perspectiveKey]?.title || perspectiveKey} perspective`);
  }

  async openChatWithGroupSynthesis(groupKey: string, initialAnalysis: string) {
    if (this.sourceFile) {
      await this.plugin.appendAnalysisToFile(this.sourceFile, this.analysis);
    }
    this.close();
    const group = PERSPECTIVE_GROUPS[groupKey];
    this.plugin.pendingChatContext = {
      chatKind: 'group_synthesis',
      perspective: this.plugin.getDefaultPerspectiveForGroup(groupKey),
      journalContent: this.originalContent,
      initialAnalysis,
      sourceFilePath: this.sourceFile?.path || '',
      sourceGroupKey: groupKey,
      sourceTitle: `${group?.title || groupKey} synthesis`,
      sourceDescription: `${group?.description || ''}. This chat begins from the synthesis across the perspectives in this group.`
    };
    await this.plugin.activateAIChatView();
    new Notice(`Opening chat with ${group?.title || groupKey} synthesis`);
  }

  async appendAnalysisToNote() {
    if (!this.sourceFile) return;
    await this.plugin.appendAnalysisToFile(this.sourceFile, this.analysis);
    new Notice('Analysis appended to note!');
  }

  async openGoalDrafts(button?: HTMLButtonElement) {
    if (this.analysis.goalSuggestions.length === 0) {
      if (!this.sourceFile) {
        new Notice('Goal drafts can only be generated from a saved analysis note.');
        return;
      }
      this.analysis.goalSuggestions = await this.plugin.generateGoalSuggestionsFromAnalysis(
        this.originalContent,
        this.analysis,
        this.sourceFile.path
      );
      if (this.analysis.goalSuggestions.length === 0) {
        new Notice('No goal drafts could be generated from this analysis.');
        return;
      }
      await this.plugin.appendAnalysisToFile(this.sourceFile, this.analysis);
      if (button) {
        button.setText('Draft goals from analysis');
      }
      new Notice('Draft goals generated from this analysis.');
    }
    new GoalDraftsModal(this.app, this.plugin, this.analysis.goalSuggestions, this.sourceFile?.path || '').open();
  }

  onClose() { this.contentEl.empty(); }
}

// Settings Tab
class DeleometerSettingTab extends PluginSettingTab {
  plugin: DeleometerPlugin;

  constructor(app: App, plugin: DeleometerPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  getSettingDefinitions(): [] {
    // Obsidian 1.13+ checks this method for settings search. Returning an
    // empty definition list keeps the existing rich, conditional settings UI
    // while retaining display() support for older Obsidian versions.
    return [];
  }

  display(): void {
    this.renderSettings();
  }

  private refreshSettings(): void {
    const modernTab = this as unknown as { update?: () => void };
    if (typeof modernTab.update === 'function') {
      modernTab.update();
      return;
    }
    this.renderSettings();
  }

  private renderSettings(): void {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl('p', {
      text: 'Configure journal analysis, goals, and calendar sync.',
      cls: 'setting-item-description'
    });
    new Setting(containerEl)
      .setName('Safety and interpretation')
      .setDesc(SAFETY_DISCLAIMER)
      .setHeading();

    new Setting(containerEl)
      .setName('Security and privacy')
      .setDesc(PRIVACY_SECURITY_NOTICE)
      .setHeading();

    new Setting(containerEl)
      .setName('AI provider')
      .setDesc(this.plugin.getAIProviderPrivacyNotice())
      .addDropdown((dropdown) => dropdown
        .addOption('openai', 'Cloud service')
        .addOption('ollama', 'Local runtime')
        .setValue(this.plugin.settings.aiProvider)
        .onChange((value) => {
          void (async () => {
            this.plugin.settings.aiProvider = value as AIProvider;
            this.plugin.initializeAIProvider();
            await this.plugin.saveSettings();
            this.refreshSettings();
          })();
        }));

    new Setting(containerEl)
      .setName('Estimated AI cost')
      .setDesc(this.plugin.getAIProviderCostEstimateText());

    if (this.plugin.settings.aiProvider === 'openai') {
      new Setting(containerEl)
        .setName('Cloud model')
        .setDesc('Model used for cloud analysis, chat, goals, songs, and prompts.')
        .addText((text) => text
          .setPlaceholder(DEFAULT_SETTINGS.openaiModel)
          .setValue(this.plugin.settings.openaiModel)
          .onChange(async (value) => {
            this.plugin.settings.openaiModel = normalizeOpenAIModel(value);
            await this.plugin.saveSettings();
          }));
    }

    if (this.plugin.settings.aiProvider === 'openai') {
      new Setting(containerEl)
        .setName('API key')
        .setDesc(this.plugin.settings.openaiApiKey
          ? 'Your API key is hidden on screen, but it is still stored locally in Obsidian plugin data and may be included in vault backups or sync.'
          : 'Your API key for AI analysis. It will be hidden on screen after you paste it, but stored locally in Obsidian plugin data.')
        .addText((text) => {
          text.inputEl.type = 'password';
          text.inputEl.autocomplete = 'off';
          text.inputEl.spellcheck = false;
          text
            .setPlaceholder('Paste your API key')
            .setValue(this.plugin.settings.openaiApiKey)
            .onChange(async (value) => {
              this.plugin.settings.openaiApiKey = value;
              await this.plugin.saveSettings();
              if (value) this.plugin.initializeAIProvider();
            });
        })
        .addButton((button) => button
          .setButtonText('Clear key')
          .onClick(async () => {
            this.plugin.settings.openaiApiKey = '';
            await this.plugin.saveSettings();
            this.refreshSettings();
          }));
    }

    if (this.plugin.settings.aiProvider === 'ollama' && !this.plugin.isOllamaAvailableOnCurrentDevice()) {
      new Setting(containerEl)
        .setName('Local runtime on mobile')
        .setDesc('Local runtime mode is unavailable on mobile because it depends on a user-controlled computer endpoint. Use cloud mode on mobile instead.');
    }

    if (this.plugin.settings.aiProvider === 'ollama' && this.plugin.isOllamaAvailableOnCurrentDevice()) {
      const ollamaLinkFragment = createFragment();
      ollamaLinkFragment.appendText('Install the local runtime first if this computer does not have it. ');
      const ollamaLink = ollamaLinkFragment.createEl('a', {
        text: 'Download local runtime',
        href: OLLAMA_DOWNLOAD_URL
      });
      ollamaLink.setAttr('target', '_blank');
      ollamaLink.setAttr('rel', 'noopener');
      ollamaLinkFragment.appendText(' then return here and use Find installed models or Download model into the local runtime.');
      new Setting(containerEl)
        .setName('Install local runtime')
        .setDesc(ollamaLinkFragment);

      new Setting(containerEl)
        .setName('Local runtime endpoint')
        .setDesc(`${this.plugin.getLocalModelSetupHelp()} Local AI mode sends journal and chat context to this endpoint only. The plugin will not fall back to OpenAI.`)
        .addText((text) => text
          .setPlaceholder(DEFAULT_SETTINGS.localEndpoint)
          .setValue(this.plugin.settings.localEndpoint)
          .onChange(async (value) => {
            this.plugin.settings.localEndpoint = value.trim() || DEFAULT_SETTINGS.localEndpoint;
            await this.plugin.saveSettings();
          }));

      const installedLocalModels = this.plugin.settings.lastLocalModelNames;
      if (installedLocalModels.length > 0) {
        new Setting(containerEl)
          .setName('Installed local model')
          .setDesc('Choose from models currently detected in the local model library.')
          .addDropdown((dropdown) => {
            installedLocalModels.forEach((modelName) => {
              dropdown.addOption(modelName, modelName);
            });
            dropdown
              .setValue(installedLocalModels.includes(this.plugin.settings.localModel)
                ? this.plugin.settings.localModel
                : installedLocalModels[0])
              .onChange((value) => {
                void (async () => {
                  this.plugin.settings.localModel = value;
                  await this.plugin.saveSettings();
                })();
              });
          });
      }

      new Setting(containerEl)
        .setName('Manual local model name')
        .setDesc(installedLocalModels.length > 0
          ? 'Advanced: type a model name manually if it is not shown in the installed model list.'
          : 'No installed models have been detected yet. Install the local runtime, download a model, then refresh. Example model names: llama3.1, qwen2.5, mistral, gemma2.')
        .addText((text) => text
          .setPlaceholder(DEFAULT_SETTINGS.localModel)
          .setValue(this.plugin.settings.localModel)
          .onChange(async (value) => {
            this.plugin.settings.localModel = value.trim() || DEFAULT_SETTINGS.localModel;
            await this.plugin.saveSettings();
          }))
        .addButton((button) => button
          .setButtonText('Find installed models')
          .onClick(async () => {
            await this.plugin.checkLocalModelLibrary(true);
            this.refreshSettings();
          }));

      new Setting(containerEl)
        .setName('Download model into local runtime')
        .setDesc('Choose a recommended model or type any local model name. This downloads the model to this computer through the local runtime, then selects it for future analysis.')
        .addDropdown((dropdown) => {
          Object.entries(RECOMMENDED_LOCAL_MODELS).forEach(([modelName, description]) => {
            dropdown.addOption(modelName, `${modelName} - ${description}`);
          });
          if (!RECOMMENDED_LOCAL_MODELS[this.plugin.settings.localModelToInstall]) {
            dropdown.addOption(this.plugin.settings.localModelToInstall, this.plugin.settings.localModelToInstall);
          }
          dropdown
            .setValue(this.plugin.settings.localModelToInstall)
            .onChange(async (value) => {
              this.plugin.settings.localModelToInstall = value;
              await this.plugin.saveSettings();
              this.refreshSettings();
            });
        })
        .addText((text) => text
          .setPlaceholder('Any local model name')
          .setValue(this.plugin.settings.localModelToInstall)
          .onChange(async (value) => {
            this.plugin.settings.localModelToInstall = value.trim() || DEFAULT_SETTINGS.localModelToInstall;
            await this.plugin.saveSettings();
          }))
        .addButton((button) => button
          .setButtonText('Download')
          .onClick(async () => {
            const modelName = this.plugin.settings.localModelToInstall.trim();
            button.setDisabled(true);
            button.setButtonText('Downloading...');
            try {
              await this.plugin.pullOllamaModel(modelName);
              new Notice(`Downloaded and selected local model "${modelName}".`, 12000);
              this.refreshSettings();
            } catch (error) {
              new Notice(this.plugin.getAIErrorMessage(error, `Could not download "${modelName}" into Ollama`), 12000);
              this.plugin.logError(`Could not download "${modelName}" into Ollama`, error);
            } finally {
              button.setDisabled(false);
              button.setButtonText('Download');
            }
          }));

      const checkedAt = this.plugin.settings.lastLocalModelLibraryCheckedAt
        ? new Date(this.plugin.settings.lastLocalModelLibraryCheckedAt).toLocaleString()
        : 'Not checked yet';
      new Setting(containerEl)
        .setName('Local model updates')
        .setDesc(`Last checked: ${checkedAt}. The Deleometer stores the selected model digest and shows a notice when your local Ollama model library changes.`);
    }

    new Setting(containerEl)
      .setName('Redact common sensitive details before AI calls')
      .setDesc('Redacts email addresses, web links, phone numbers, and simple street addresses before text leaves Obsidian. This is a helper, not perfect anonymization.')
      .addToggle((toggle) => toggle
        .setValue(this.plugin.settings.redactSensitiveDataBeforeAI)
        .onChange(async (value) => {
          this.plugin.settings.redactSensitiveDataBeforeAI = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName('Author memory')
      .setDesc('Keep a continuing local author memory summary. Turn this off if you do not want ongoing memory stored in plugin data.')
      .addToggle((toggle) => toggle
        .setValue(this.plugin.settings.enableAuthorMemory)
        .onChange(async (value) => {
          this.plugin.settings.enableAuthorMemory = value;
          await this.plugin.saveSettings();
          this.refreshSettings();
        }))
      .addButton((button) => button
        .setButtonText('Clear memory')
        .onClick(async () => {
          this.plugin.settings.authorMemorySummary = '';
          await this.plugin.saveSettings();
          new Notice('Author memory cleared');
        }));

    new Setting(containerEl)
      .setName('Share author memory with AI')
      .setDesc('When enabled, the local author memory summary is included in AI prompts. Disable this to keep memory local only.')
      .addToggle((toggle) => toggle
        .setValue(this.plugin.settings.includeAuthorMemoryInAI)
        .onChange(async (value) => {
          this.plugin.settings.includeAuthorMemoryInAI = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName('Share personality profile with AI')
      .setDesc('When enabled, saved reflective assessment profiles can be included in AI prompts. Disable this to keep them local only.')
      .addToggle((toggle) => toggle
        .setValue(this.plugin.settings.includePersonalityProfileInAI)
        .onChange(async (value) => {
          this.plugin.settings.includePersonalityProfileInAI = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName('Send full journal entry into perspective chat')
      .setDesc('Off by default. If disabled, perspective chat receives excerpts plus the selected analysis, not the entire journal entry.')
      .addToggle((toggle) => toggle
        .setValue(this.plugin.settings.sendFullJournalToChat)
        .onChange(async (value) => {
          this.plugin.settings.sendFullJournalToChat = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName('Generate inspirational song')
      .setDesc('After philosophy re-accumulation, write an original song grounded in the journal and its readings. Choose below between the small instrumental preview and a complete locally generated vocal track. Individual perspective cards also offer their own song buttons.')
      .addToggle((toggle) => toggle
        .setValue(this.plugin.settings.generateInspirationalSong)
        .onChange(async (value) => {
          this.plugin.settings.generateInspirationalSong = value;
          await this.plugin.saveSettings();
          this.refreshSettings();
        }));

    if (this.plugin.settings.generateInspirationalSong) {
      new Setting(containerEl)
        .setName('Song audio engine')
        .setDesc('The built-in preview is quick and instrumental. ACE-Step 1.5 is a separate, free local music model that can sing the full lyrics and produce a complete arrangement on a desktop Mac or PC.')
        .addDropdown((dropdown) => dropdown
          .addOption('instrumental_preview', 'Built-in instrumental preview')
          .addOption('ace_step', 'ACE-Step local vocals (free)')
          .setValue(this.plugin.settings.songAudioEngine)
          .onChange(async (value) => {
            this.plugin.settings.songAudioEngine = value as SongAudioEngine;
            await this.plugin.saveSettings();
            this.refreshSettings();
          }));

      if (this.plugin.settings.songAudioEngine === 'ace_step') {
        const aceStepLinkFragment = createFragment();
        aceStepLinkFragment.appendText('ACE-Step runs on your own computer with no per-song fee. It is a large, separate download (the core models use about 10 GB). ');
        const aceStepLink = aceStepLinkFragment.createEl('a', {
          text: 'Open the official installer and instructions',
          href: ACE_STEP_DOWNLOAD_URL
        });
        aceStepLink.setAttr('target', '_blank');
        aceStepLink.setAttr('rel', 'noopener');
        aceStepLinkFragment.appendText('. Start its API server before asking The Deleometer to render a vocal track.');
        new Setting(containerEl)
          .setName('Install the free vocal engine')
          .setDesc(aceStepLinkFragment);

        new Setting(containerEl)
          .setName('ACE-Step endpoint')
          .setDesc('The default loopback address keeps the song brief and lyrics on this computer. Only change it if you deliberately run ACE-Step elsewhere.')
          .addText((text) => text
            .setPlaceholder(DEFAULT_SETTINGS.aceStepEndpoint)
            .setValue(this.plugin.settings.aceStepEndpoint)
            .onChange(async (value) => {
              this.plugin.settings.aceStepEndpoint = value.trim() || DEFAULT_SETTINGS.aceStepEndpoint;
              await this.plugin.saveSettings();
            }))
          .addButton((button) => button
            .setButtonText('Check connection')
            .onClick(async () => {
              button.setDisabled(true);
              button.setButtonText('Checking...');
              try {
                const service = await this.plugin.checkAceStepConnection();
                new Notice(`${service} is ready for local vocal songs.`);
              } catch (error) {
                new Notice(this.plugin.getAIErrorMessage(error, 'Could not connect to ACE-Step'), 12000);
              } finally {
                button.setDisabled(false);
                button.setButtonText('Check connection');
              }
            }));

        new Setting(containerEl)
          .setName('Lead vocal')
          .setDesc('Choose the lead singing voice direction. This is a generic vocal characteristic, not an imitation or clone of a particular singer.')
          .addDropdown((dropdown) => dropdown
            .addOption('female', 'Female vocal')
            .addOption('male', 'Male vocal')
            .addOption('non_specific', 'Let the composer choose')
            .setValue(this.plugin.settings.aceStepVocalType)
            .onChange(async (value) => {
              this.plugin.settings.aceStepVocalType = value as AceStepVocalType;
              await this.plugin.saveSettings();
            }));

        new Setting(containerEl)
          .setName('Vocal and production direction')
          .setDesc('Describe the voice, genre, instrumentation, intensity, and production. Keep it generic: do not name or imitate a living singer or an existing song.')
          .addTextArea((text) => {
            text.inputEl.rows = 5;
            text
              .setPlaceholder(DEFAULT_SETTINGS.aceStepVocalStyle)
              .setValue(this.plugin.settings.aceStepVocalStyle)
              .onChange(async (value) => {
                this.plugin.settings.aceStepVocalStyle = value.trim() || DEFAULT_SETTINGS.aceStepVocalStyle;
                await this.plugin.saveSettings();
              });
          });

        new Setting(containerEl)
          .setName('Full song length')
          .setDesc('Target duration in seconds, from 60 to 300. Three minutes is a useful starting point for a complete song.')
          .addText((text) => {
            text.inputEl.type = 'number';
            text.inputEl.min = '60';
            text.inputEl.max = '300';
            text.inputEl.step = '5';
            text
              .setValue(String(this.plugin.settings.aceStepDurationSeconds))
              .onChange(async (value) => {
                const parsed = Number(value);
                if (!Number.isFinite(parsed)) return;
                this.plugin.settings.aceStepDurationSeconds = Math.round(Math.max(60, Math.min(300, parsed)));
                await this.plugin.saveSettings();
              });
          });

        new Setting(containerEl)
          .setName('Originality and release check')
          .setDesc('Local generation removes a subscription fee, not copyright responsibility. Before distribution, listen for accidental similarity, avoid artist imitation prompts, keep a record of your prompt and lyrics, disclose AI involvement where required, and master and loudness-check the exported WAV.');
      }
    }

    new Setting(containerEl)
      .setName('Journal folder')
      .setDesc('Folder for journal entries')
      .addText(text => text
        .setValue(this.plugin.settings.journalFolder)
        .onChange(async (value) => {
          this.plugin.settings.journalFolder = this.plugin.normalizeFolderSetting(value, DEFAULT_SETTINGS.journalFolder);
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName('Goals folder')
      .setDesc('Folder for goals')
      .addText(text => text
        .setValue(this.plugin.settings.goalsFolder)
        .onChange(async (value) => {
          this.plugin.settings.goalsFolder = this.plugin.normalizeFolderSetting(value, DEFAULT_SETTINGS.goalsFolder);
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName('Milestones folder')
      .setDesc('Folder for generated milestone notes. These notes can be reviewed and consolidated separately from goals.')
      .addText(text => text
        .setValue(this.plugin.settings.milestonesFolder)
        .onChange(async (value) => {
          this.plugin.settings.milestonesFolder = this.plugin.normalizeFolderSetting(value, DEFAULT_SETTINGS.milestonesFolder);
          await this.plugin.saveSettings();
        }))
      .addButton((button) => button
        .setButtonText('Sync now')
        .onClick(async () => {
          await this.plugin.syncAllGoalMilestonesToFolder(true);
        }))
      .addButton((button) => button
        .setButtonText('Consolidate')
        .onClick(async () => {
          await this.plugin.openMilestoneConsolidationModal();
        }));

    new Setting(containerEl)
      .setName('Songs folder')
      .setDesc('Folder for generated inspirational song audio files.')
      .addText(text => text
        .setValue(this.plugin.settings.songsFolder)
        .onChange(async (value) => {
          this.plugin.settings.songsFolder = this.plugin.normalizeFolderSetting(value, DEFAULT_SETTINGS.songsFolder);
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl).setName('Calendar integration').setHeading();

    new Setting(containerEl)
      .setName('Calendar folder')
      .setDesc('Vault-relative folder watched by your calendar plugin local calendar source, such as deleometer/calendar. Do not use an absolute macOS path or the top-level deleometer folder.')
      .addText(text => text
        .setValue(this.plugin.settings.fullCalendarFolder)
        .onChange(async (value) => {
          if (this.plugin.isAbsoluteFolderSetting(value)) {
            new Notice('Use a folder inside this vault, such as deleometer/calendar, not an absolute file path.');
            this.plugin.settings.fullCalendarFolder = DEFAULT_SETTINGS.fullCalendarFolder;
            await this.plugin.saveSettings();
            this.refreshSettings();
            return;
          }
          const nextFolder = this.plugin.normalizeFullCalendarFolderSetting(value);
          if (nextFolder !== this.plugin.normalizeFolderSetting(value, DEFAULT_SETTINGS.fullCalendarFolder)) {
            new Notice('Calendar events now go in deleometer/calendar so they do not sit beside goals and milestones.');
          }
          this.plugin.settings.fullCalendarFolder = nextFolder;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName('Auto-sync goals to calendar')
      .setDesc('Create or update calendar event notes whenever a goal is created or saved from analysis.')
      .addToggle(toggle => toggle
        .setValue(this.plugin.settings.autoSyncGoalsToFullCalendar)
        .onChange(async (value) => {
          this.plugin.settings.autoSyncGoalsToFullCalendar = value;
          await this.plugin.saveSettings();
        }))
      .addButton((button) => button
        .setButtonText('Sync now')
        .onClick(async () => {
          await this.plugin.syncAllGoalsToFullCalendar(true);
        }));

    new Setting(containerEl)
      .setName('Analysis reader level')
      .setDesc('Sets the zone of proximal development for analysis explanations, so key terms are taught at the right level.')
      .addDropdown((dropdown) => {
        for (const [key, level] of Object.entries(ZPD_LEVELS)) {
          dropdown.addOption(key, level.label);
        }
        dropdown
          .setValue(this.plugin.settings.zpdLevel)
          .onChange(async (value) => {
            this.plugin.settings.zpdLevel = ZPD_LEVELS[value] ? value : 'tertiary_year_2';
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName('Analysis output language')
      .setDesc('Sets the language for generated analyses, syntheses, goals, chat replies, and journaling prompts.')
      .addDropdown((dropdown) => {
        for (const [key, language] of Object.entries(OUTPUT_LANGUAGES)) {
          dropdown.addOption(key, language.label);
        }
        dropdown
          .setValue(this.plugin.settings.outputLanguage)
          .onChange(async (value) => {
            this.plugin.settings.outputLanguage = OUTPUT_LANGUAGES[value] ? value : 'english';
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName('Dictionary mode')
      .setDesc('Choose whether dictionary-informed lenses should interpret through a living lexicon or lean into dictionary-like phrasing more directly.')
      .addDropdown((dropdown) => {
        for (const [key, mode] of Object.entries(DICTIONARY_MODES)) {
          dropdown.addOption(key, mode.label);
        }
        dropdown
          .setValue(this.plugin.settings.dictionaryMode)
          .onChange(async (value) => {
            this.plugin.settings.dictionaryMode = DICTIONARY_MODES[value] ? value : 'engage';
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl).setName('Analysis perspectives').setHeading();
    containerEl.createEl('p', {
      text: 'Select which perspectives to use for journal analysis. The catalogue follows one temporal sequence across every discipline and tradition. Family labels describe relationships; they never move a perspective away from its historical period.',
      cls: 'setting-item-description'
    });

    new Setting(containerEl)
      .setName('Enable all perspectives')
      .setDesc('Turn on every available analysis type.')
      .addButton((button) => button
        .setButtonText('Enable all')
        .onClick(async () => {
          this.plugin.settings.selectedPerspectives = getChronologicalPerspectiveKeys();
          await this.plugin.saveSettings();
          this.refreshSettings();
        }));

    new Setting(containerEl).setName('Family shortcuts').setHeading();
    containerEl.createEl('p', {
      text: 'These controls are selection shortcuts only. They do not regroup or reorder the chronological catalogue below.',
      cls: 'setting-item-description'
    });

    for (const groupKey of getChronologicalGroupKeys()) {
      const group = PERSPECTIVE_GROUPS[groupKey];
      new Setting(containerEl)
        .setName(group.title)
        .setDesc(group.description)
        .addButton((button) => button
          .setButtonText('Enable group')
          .onClick(async () => {
            const groupPerspectiveKeys = Object.entries(PERSPECTIVES)
              .filter(([, perspective]) => perspective.group === groupKey)
              .map(([key]) => key);
            this.plugin.settings.selectedPerspectives = Array.from(new Set([
              ...this.plugin.settings.selectedPerspectives,
              ...groupPerspectiveKeys
            ]));
            await this.plugin.saveSettings();
            this.refreshSettings();
          }))
        .addButton((button) => button
          .setButtonText('Disable group')
          .onClick(async () => {
            const groupPerspectiveKeys = new Set(Object.entries(PERSPECTIVES)
              .filter(([, perspective]) => perspective.group === groupKey)
              .map(([key]) => key));
            this.plugin.settings.selectedPerspectives = this.plugin.settings.selectedPerspectives
              .filter((key) => !groupPerspectiveKeys.has(key));
            await this.plugin.saveSettings();
            this.refreshSettings();
          }));
    }

    new Setting(containerEl).setName('Chronological catalogue').setHeading();
    containerEl.createEl('p', {
      text: 'Ordered by the earliest recognisable formation or influential formulation of each perspective. Ancient and living traditions retain their ongoing status in the period label.',
      cls: 'setting-item-description'
    });

    for (const key of getChronologicalPerspectiveKeys()) {
      const persp = PERSPECTIVES[key];
      if (!persp) continue;
      const setting = new Setting(containerEl)
        .setName(persp.title)
        .setDesc(persp.description)
        .addToggle(toggle => toggle
          .setValue(this.plugin.settings.selectedPerspectives.includes(key))
          .onChange(async (value) => {
            if (value) {
              if (!this.plugin.settings.selectedPerspectives.includes(key)) {
                this.plugin.settings.selectedPerspectives.push(key);
              }
            } else {
              this.plugin.settings.selectedPerspectives = this.plugin.settings.selectedPerspectives.filter(p => p !== key);
            }
            await this.plugin.saveSettings();
          }));

      const situationLabel = buildPerspectiveSituationLabel(key, persp);
      if (situationLabel) {
        setting.descEl.createDiv({ text: situationLabel, cls: 'setting-item-description' });
      }
    }
  }
}
