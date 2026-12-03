# Deleometer Lens Quality Audit

Date: 4 December 2026

## What changed

Every one of the 262 catalogue lenses now receives an explicit analysis protocol at runtime. The protocol combines:

- a method appropriate to the lens family;
- concrete evidence to notice in the journal entry;
- lens-specific concepts drawn from the catalogue definition;
- required moves that force the output to connect claims to entry details; and
- guardrails that name uncertainty, blind spots, and common category errors.

The ChatGPT app tells the host model to produce a clearly titled section for every selected lens and not collapse the lenses into generic psychology or self-help. The widget exposes each protocol under **How this lens should analyse** so a user can inspect what the output was meant to do.

These protocols improve prompt specificity across the whole catalogue. They do not amount to a source-by-source scholarly validation of all 262 lens definitions.

## Weak-description repair

A second audit identified 20 lenses whose catalogue definitions were too short to distinguish them reliably. Their descriptions now name the frame's characteristic concepts and operations:

- Buddhist Psychology
- Stoic Philosophy
- Nietzschean Philosophy
- Phenomenology
- Hermeneutics
- Existential Analysis
- Narrative Psychology
- Jungian Analysis
- Lacanian Psychoanalysis
- Psychiatric Assessment
- Attachment Theory
- Gestalt Therapy
- Transpersonal Psychology
- Cognitive Behavioral
- Positive Psychology
- Critical Theory
- Deleuzian Schizoanalysis
- Posthumanism
- Feminist Psychology
- Queer Theory

The revisions distinguish neighbouring approaches—for example, psychiatric assessment from psychoanalytic interpretation; Jungian complexes, symbols, compensation, and individuation from Lacanian signifiers, lack, desire, and the divided subject; and generic self-help from CBT's testable situation–thought–emotion–behaviour cycles.

## Source-backed revisions

### Tessa Laird's Cinemal

Status: substantially improved.

The former description contained the right general field but did not give the model enough of Laird's method to make a response recognisably *Cinemal*. The new protocol requires the model to work with at least three materially supported concepts, including:

- colour-as-animal, iridescence, flashes, and pattern;
- speed, repetition, pacing, captivity, and movement-malady;
- scratch-and-sniff tactility, film skin, hair, abrasion, and material residue;
- cries, barks, howls, echolocation, polyphony, and territory;
- camera or mechanical-eye perception; and
- animacy, animation, animism, shimmering, ecological unease, and nonhuman co-authorship.

It also forbids reducing Cinemal to generic ecology, an animal metaphor, or a generic Deleuzian becoming. Each concept must be tied to a concrete word, image, rhythm, texture, movement, colour, silence, or sound from the entry.

Sources:

- Tessa Laird, *Cinemal: The Becoming-Animal of Experimental Film*, University of Minnesota Press, 2025: https://www.upress.umn.edu/9781517915711/cinemal/
- Tessa Laird, “Scratching and Sniffing in the more-than-cinematic Umwelt of the Cinema,” conference abstract: https://tuhat.helsinki.fi/ws/portalfiles/portal/298143756/book_of_abstracts.pdf
- Botagoz Koilybayeva, review of *Cinemal*, *Alphaville* 31: https://doi.org/10.33178/alpha.31.17

### Louisa Bufardeci's Tacktical Methodology

Status: corrected and substantially improved.

The former description called this a tactical method and omitted its defining relational structure. The new protocol uses Bufardeci's own idea of tacking obliquely to prevailing winds, relation-centred practice, collaborative string figuring, privilege critique, situated unknowing, and First Nations and feminist philosophies of relationality.

Sources:

- VCA Art 2022, Louisa Bufardeci PhD profile: https://art2022.finearts-music.unimelb.edu.au/programs/phd/louisa-bufardeci
- Louisa Bufardeci, writing and publications: https://www.louisabufardeci.net/services/

### André Baier's TINS_D Analysis

Status: improved, with an institutional-method caveat.

The revised definition names the five interacting domains—Technology, Individuals, Nature, Society, and Democracy—and asks how sustainability learning and individual and collective action could democratise a socio-technical arrangement. TINS_D is treated as an applied educational framework, not a universal standalone theory.

Source:

- Technische Universität Berlin, Sustainability Certificate/TINS_D: https://www.tu.berlin/en/km/n-zertifikat/sustainability-certificate

### Diana “Ding” Dyason

Status: factual correction and reframing.

The catalogue formerly called this “Diane ‘Ding’ Dyason's Practical Ethics.” Public sources do not establish a named Dyason system of practical ethics. The entry is now **Diana “Ding” Dyason's History and Philosophy of Science** and focuses on her documented work in history and philosophy of science and medicine, public health, interdisciplinary teaching, institutional formation, and close use of original sources. The internal key remains unchanged for compatibility.

Sources:

- University of Melbourne biographical entry: https://austehc.unimelb.edu.au/umfs/biogs/UMFS100b.htm
- Australasian Association for the History, Philosophy and Social Studies of Science, Dyason Lectures: https://aahpsss.net.au/conference/the-dyason-lectures/

## Lenses that remain limited

Three catalogue entries cannot yet be made comparably precise because each combines a very broad cultural field into what appears to be one lens:

1. **Asian / Japanese Parental Guidance Practices**
2. **African / Zimbabwean Parental Guidance Practices**
3. **Western Parental Guidance Theories**

The problem is not simply a shortage of web pages. These are not singular theories: they combine different communities, periods, classes, religions, family structures, and research traditions. Adding more keywords would risk creating a more confident stereotype rather than a more accurate method.

For now the app marks them `limited_construct`, requires culturally situated language, and prohibits treating their claims as inherited traits or settled doctrine.

The best repair is to replace each broad lens with named, sourceable frameworks. For example, a future catalogue revision could separate a specific Japanese concept or researcher, a specific Zimbabwean community or scholar, and particular Euro-American parenting traditions such as attachment theory or Baumrind's parenting styles. That choice requires the catalogue author's scholarly and ethical judgment rather than automatic web expansion.

## What this audit does not claim

- It does not certify every lens as an academically accepted theory.
- It does not make a journal entry sufficient evidence for a clinical, cultural, scientific, or social conclusion.
- It does not guarantee that every model response will obey every protocol; regression tests verify that the protocols are present and supplied to the host model.
- It does not replace review by the named theorist, relevant community, or subject specialist.
