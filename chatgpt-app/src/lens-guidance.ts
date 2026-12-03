import {
  type LensGroupKey,
  type PerspectiveKey,
} from "./deleometer-catalogue.js";

export interface LensPerspectiveDefinition {
  title: string;
  description: string;
  group: string;
}

export type GuidanceBasis =
  | "catalogue_protocol"
  | "source_backed_protocol"
  | "limited_construct";

export interface LensAnalysisGuidance {
  basis: GuidanceBasis;
  method: string;
  evidenceToNotice: string[];
  requiredMoves: string[];
  guardrails: string[];
  sourceNote?: string;
}

interface GroupProtocol {
  method: string;
  evidenceToNotice: string[];
  guardrails: string[];
}

const groupProtocols: Record<LensGroupKey, GroupProtocol> = {
  philosophy_first_discipline: {
    method:
      "Reconstruct the entry's assumptions about reality, knowledge, value, agency, selfhood, or relation, then reason through this lens's distinctive concepts rather than offering general life advice.",
    evidenceToNotice: [
      "explicit and implicit claims",
      "value conflicts and reasons",
      "assumptions about self, others, causation, freedom, and responsibility",
    ],
    guardrails: [
      "Do not turn a philosophical frame into generic psychology.",
      "Distinguish what the entry states from what the lens infers.",
    ],
  },
  religious_mythic_interpretation: {
    method:
      "Read the entry through the tradition's public symbols, narratives, practices, ethical tensions, and forms of sacred relation, while keeping the interpretation comparative and provisional.",
    evidenceToNotice: [
      "ritual language and repeated practices",
      "images of obligation, transgression, loss, renewal, place, and community",
      "the relation between ordinary action and sacred or mythic meaning",
    ],
    guardrails: [
      "Do not proselytise or pronounce divine judgment.",
      "Do not invent restricted, secret, or historically unsupported practices.",
    ],
  },
  social_spatial_research: {
    method:
      "Locate the entry within social structures, institutions, places, scales, and researchable relations; identify what evidence would test or complicate the interpretation.",
    evidenceToNotice: [
      "institutions, roles, groups, norms, and unequal resources",
      "place, mobility, boundaries, scale, and spatial omission",
      "claims that could be investigated through observation, interview, documents, or comparison",
    ],
    guardrails: [
      "Do not treat one journal entry as representative social data.",
      "Name positionality and missing evidence where relevant.",
    ],
  },
  narrative_media_frame: {
    method:
      "Close-read the entry's language, images, rhythm, form, framing, medium, and sensory organisation before making claims about the author.",
    evidenceToNotice: [
      "diction, syntax, repetition, silence, metaphor, rhythm, and voice",
      "frames, genres, media forms, audiences, circulation, and omission",
      "visual, sonic, tactile, kinetic, and narrative patterning",
    ],
    guardrails: [
      "Do not substitute an ordinary psychological summary for formal analysis.",
      "Explain how the text or medium produces the effect being claimed.",
    ],
  },
  psychoanalytic_clinical: {
    method:
      "Separate observable wording and behaviour from the frame's hypotheses about mind, affect, development, attachment, conflict, or subject formation.",
    evidenceToNotice: [
      "recurring conflicts, defences, desires, affects, memories, and relational patterns",
      "contradictions, omissions, changes of register, and repeated images",
      "material context, development, support, and present functioning",
    ],
    guardrails: [
      "Do not diagnose, prescribe treatment, or imply clinical certainty from a journal entry.",
      "Keep psychiatry, psychology, psychoanalysis, and therapeutic methods distinct.",
    ],
  },
  family_care_guidance: {
    method:
      "Translate the lens into concrete relations among care, learning, development, environment, autonomy, obligation, discipline, kinship, and support.",
    evidenceToNotice: [
      "who guides, cares, depends, teaches, or sets limits",
      "material routines, environments, resources, expectations, and developmental needs",
      "tensions between autonomy, belonging, obligation, and protection",
    ],
    guardrails: [
      "Do not stereotype a family, nation, continent, or culture.",
      "Treat cultural claims as situated possibilities, not inherited traits.",
    ],
  },
  archeo_genealogical_deconstruction: {
    method:
      "Historicise the entry's categories and trace how discourse, institutions, ideology, difference, and power make some positions thinkable while excluding others.",
    evidenceToNotice: [
      "repeated categories, norms, oppositions, and claims to truth",
      "institutional authority, subject positions, exclusions, and contradictions",
      "unstable terms, supplements, residues, fantasies, and lines of transformation",
    ],
    guardrails: [
      "Do not use 'power' as an unexplained universal answer.",
      "Show the mechanism by which a category or discourse acts in this entry.",
    ],
  },
  gender_sexuality_queer: {
    method:
      "Examine how norms, embodiment, recognition, desire, identity, institutions, and social location organise what becomes livable or intelligible in the entry.",
    evidenceToNotice: [
      "gendered or sexual norms, scripts, permissions, and sanctions",
      "embodiment, desire, naming, recognition, vulnerability, and resistance",
      "intersections with race, class, disability, coloniality, and place",
    ],
    guardrails: [
      "Do not infer identity, anatomy, or desire that the author has not supplied.",
      "Do not treat any group as homogeneous.",
    ],
  },
  race_coloniality_embodiment: {
    method:
      "Read embodiment within racialisation, colonial history, dispossession, disability, madness, normativity, and situated relations of power without reducing the author to a category.",
    evidenceToNotice: [
      "institutional and spatial conditions of inclusion, exclusion, and surveillance",
      "embodied visibility, vulnerability, stigma, access, and resistance",
      "colonial inheritances, voice, translation, land, and epistemic authority",
    ],
    guardrails: [
      "Do not universalise experience or speak for a marginalised group.",
      "Do not invent racial, cultural, medical, or disability identities.",
    ],
  },
  systems_ecology_food: {
    method:
      "Map actors, relations, feedback, flows, scales, dependencies, nonhuman participation, thresholds, and possible system effects.",
    evidenceToNotice: [
      "resources, energy, information, food, care, and material flows",
      "feedback loops, delays, thresholds, resilience, lock-in, and unintended effects",
      "organisms, infrastructures, environments, and more-than-human actors",
    ],
    guardrails: [
      "Distinguish scientific claims from metaphorical use of scientific concepts.",
      "Do not imply system completeness when the entry supplies only a partial view.",
    ],
  },
  strategy_method_organisation: {
    method:
      "Turn the entry into an explicit problem situation with aims, actors, constraints, resources, procedures, trade-offs, failure modes, and reversible next actions.",
    evidenceToNotice: [
      "stated and unstated objectives, stakeholders, roles, and incentives",
      "constraints, dependencies, resources, risks, and implementation conditions",
      "what could be tried, observed, revised, or stopped",
    ],
    guardrails: [
      "Do not force a managerial solution onto a problem of meaning, care, or justice.",
      "Keep proposals proportionate, revisable, and under the author's control.",
    ],
  },
};

const limitedConstructNotes: Partial<Record<PerspectiveKey, string>> = {
  asian_japanese_parental_guidance:
    "This is a broad comparative catalogue construct, not one unified Asian or Japanese theory. A more precise version needs a named community, period, author, or source tradition.",
  african_zimbabwean_parental_guidance:
    "This is a broad comparative catalogue construct, not one unified African or Zimbabwean theory. A more precise version needs a named community, period, author, or source tradition.",
  western_parental_guidance:
    "This combines several distinct Euro-American developmental and parenting traditions. A more precise version should name the theory or researcher being applied.",
};

const sourceBackedNotes: Partial<Record<PerspectiveKey, string>> = {
  tessa_laird_cinemal:
    "Protocol grounded in Tessa Laird's 2025 book Cinemal: The Becoming-Animal of Experimental Film and public descriptions of its colour, movement, tactility, sound, perception, and animacy chapters.",
  tacktical_methodological_analysis:
    "Protocol grounded in Louisa Bufardeci's published tacktical methodology: tacking obliquely, string figuring with others, privilege critique, and relation-centred practice.",
  andre_baier_tins_d_analysis:
    "Protocol grounded in TU Berlin's TINS_D formulation connecting Technology, Individuals, Nature, Society, and Democracy through sustainability and democratic action.",
  diane_ding_dyason_practical_ethics:
    "Protocol corrected to the documented work of Diana 'Ding' Dyason in history and philosophy of science and medicine, public health, interdisciplinary teaching, and original-source inquiry.",
};

const bespokeGuidance: Partial<Record<PerspectiveKey, Partial<LensAnalysisGuidance>>> = {
  tessa_laird_cinemal: {
    method:
      "Treat the entry as a sensory, kinetic, material event analogous to experimental film becoming-animal. Ask how colour, movement, texture, sound, perception, and animacy make the text itself behave cinemally—not merely what animals symbolise.",
    evidenceToNotice: [
      "colour-as-animal, iridescence, flashes, pattern, and chromatic intensity",
      "speed, repetition, pacing, stillness, captivity, movement-malady, and restless return",
      "scratch-and-sniff tactility: surfaces, skin, hair, marks, abrasion, touch, and material residue",
      "cries, barks, howls, echolocation, polyphony, silence, territory, and more-than-human voice",
      "camera or mechanical-eye perception, animacy, animation, animism, shimmering, ecological unease, and nonhuman co-authorship",
    ],
    requiredMoves: [
      "Name at least three Cinemal concepts that the entry materially supports.",
      "Tie every concept to a concrete word, colour, image, rhythm, texture, movement, silence, or sound in the entry.",
      "Explain how the entry itself becomes sensory or animal-like rather than using an animal as a decorative metaphor.",
      "State where the Cinemal reading becomes speculative or where the entry supplies too little sensory or cinematic evidence.",
    ],
    guardrails: [
      "Do not reduce Cinemal to generic ecology, animal symbolism, or Deleuzian becoming.",
      "Attribute concepts to Laird and do not appropriate or generalise First Peoples' cosmologies when discussing shimmering or animacy.",
    ],
  },
  tacktical_methodological_analysis: {
    method:
      "Identify the prevailing wind of power or habit, then ask what oblique change of procedure would put relation at the centre. Treat collaboration as a string figure: each participant changes and is changed by the shared pattern.",
    requiredMoves: [
      "Name the prevailing force, the proposed tack, the relation being reconfigured, and who shares control.",
      "Ask how privilege and inherited procedure shape the situation before recommending action.",
    ],
  },
  andre_baier_tins_d_analysis: {
    method:
      "Map reciprocal effects among Technology, Individuals, Nature, Society, and Democracy, then identify how learning and collective action could make the socio-technical arrangement more sustainable and democratic.",
    requiredMoves: [
      "Address every TINS_D element that is materially present and name any element for which evidence is missing.",
      "Distinguish individual responsibility from institutional and collective capacity.",
    ],
  },
  diane_ding_dyason_practical_ethics: {
    method:
      "Place the claim historically: examine original evidence, the institutions that made it credible, its public-health or medical context where relevant, and how science and humanities questions illuminate one another.",
    requiredMoves: [
      "Ask what the original source or observation is, what later interpretation was added, and what institutional history shaped both.",
      "Prefer interdisciplinary inquiry over attributing a personal moral doctrine to Dyason.",
    ],
    guardrails: [
      "Do not describe 'Dyason practical ethics' as an established named philosophical system.",
    ],
  },
};

function conceptTerms(description: string): string[] {
  return description
    .replace(/[.;:]/g, ",")
    .split(/,|\band\b/iu)
    .map((part) => part.trim())
    .filter((part) => part.length >= 3)
    .slice(0, 7);
}

export function buildLensAnalysisGuidance(
  key: string,
  perspective: LensPerspectiveDefinition
): LensAnalysisGuidance {
  const perspectiveKey = key as PerspectiveKey;
  const groupKey = perspective.group as LensGroupKey;
  const group = groupProtocols[groupKey];
  const terms = conceptTerms(perspective.description);
  const sourceNote =
    sourceBackedNotes[perspectiveKey] ?? limitedConstructNotes[perspectiveKey];
  const basis: GuidanceBasis = sourceBackedNotes[perspectiveKey]
    ? "source_backed_protocol"
    : limitedConstructNotes[perspectiveKey]
      ? "limited_construct"
      : "catalogue_protocol";
  const bespoke = bespokeGuidance[perspectiveKey];

  const requiredMoves = [
    `Use the lens's own concepts explicitly${terms.length ? `, including ${terms.slice(0, 4).join(", ")}` : ""}.`,
    "Tie at least two interpretive claims to concrete details from the entry.",
    "End by naming one implication and one blind spot or serious alternative reading.",
    ...(bespoke?.requiredMoves ?? []),
  ];

  return {
    basis,
    method: bespoke?.method ?? group.method,
    evidenceToNotice: bespoke?.evidenceToNotice ?? group.evidenceToNotice,
    requiredMoves,
    guardrails: Array.from(
      new Set([
        ...group.guardrails,
        ...(bespoke?.guardrails ?? []),
        ...(limitedConstructNotes[perspectiveKey]
          ? ["State that this lens is a broad catalogue construct and avoid presenting it as a settled, unified doctrine."]
          : []),
      ])
    ),
    ...(sourceNote ? { sourceNote } : {}),
  };
}
