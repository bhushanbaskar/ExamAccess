import type { Exam } from './types';

export const DEFAULT_PROTECTED_TERMS: string[] = [
  'photosynthesis',
  'denominator',
  'amendment',
  'cellular respiration',
  'mitochondria',
  'chloroplast',
  'osmosis',
  'enzyme',
  'activation energy',
  'semipermeable membrane',
  'ATP',
  'NADPH',
  'Calvin cycle',
  'allele',
  'phenotype',
  'genotype',
  'heterozygous',
  'organelle',
];

/**
 * Real 5-question biology quiz adapted from OpenStax Biology 2e (CC BY 4.0).
 * Rice University / OpenStax: https://openstax.org/details/books/biology-2e
 */
export const SAMPLE_OPENSTAX_BIOLOGY_EXAM: Exam = {
  id: 'openstax-bio2e-quiz-1',
  title: 'Cell Energetics, Membranes, and Mendelian Inheritance — Quiz 1',
  durationMinutes: 30,
  instructions:
    'It is necessary that you read every question carefully prior to selecting a response, and you must utilize only the reference formula sheet provided at your desk. In order to determine the most accurate choice, check whether a prompt asks for what is NOT true or what occurs ONLY in a specific organelle, because misreading qualifying words changes the meaning of the item. Subsequent to answering all 5 questions, review your responses so you can demonstrate understanding of photosynthesis, cellular respiration, osmosis, and enzyme catalysis before submitting.',
  questions: [
    {
      id: 'q-bio-0',
      number: 0,
      isInstruction: true,
      prompt:
        'Given a 30-minute standard window, and given that Questions 1 through 5 carry equal weight of 2 points each, determine the total points possible and allocate at least 4 minutes to verify ratio calculations on Question 5.',
      protectedTerms: ['allele', 'phenotype'],
    },
    {
      id: 'q-bio-1',
      number: 1,
      prompt:
        'Which organelle is primarily responsible for producing ATP through aerobic cellular respiration in eukaryotic cells?',
      options: ['Ribosome', 'Mitochondria', 'Golgi apparatus', 'Lysosome'],
      answer: 'Mitochondria',
      protectedTerms: ['organelle', 'ATP', 'cellular respiration', 'Mitochondria', 'Ribosome'],
    },
    {
      id: 'q-bio-2',
      number: 2,
      prompt:
        'During osmosis across a semipermeable membrane, in which net direction do water molecules move?',
      options: [
        'From a region of higher solute concentration to a region of lower solute concentration',
        'From a region of lower solute concentration to a region of higher solute concentration',
        'Only toward the side containing membrane-bound enzymes, regardless of solute levels',
        'Equally in both directions only when ATP is hydrolyzed by transport proteins',
      ],
      answer: 'From a region of lower solute concentration to a region of higher solute concentration',
      protectedTerms: ['osmosis', 'semipermeable membrane', 'ATP', 'enzyme'],
    },
    {
      id: 'q-bio-3',
      number: 3,
      prompt:
        'Which of the following statements is NOT true regarding the function of an enzyme in a biochemical reaction?',
      options: [
        'An enzyme lowers the activation energy required for the reaction to proceed',
        'An enzyme binds substrates at a specific region called the active site',
        'An enzyme is permanently consumed after catalyzing a single reaction cycle',
        'An enzyme rate can be affected by changes in temperature and pH',
      ],
      answer: 'An enzyme is permanently consumed after catalyzing a single reaction cycle',
      protectedTerms: ['enzyme', 'activation energy'],
    },
    {
      id: 'q-bio-4',
      number: 4,
      prompt:
        'In the overall equation for oxygenic photosynthesis (6 CO2 + 6 H2O + light energy -> C6H12O6 + 6 O2), where do the light-dependent reactions that generate ATP and NADPH take place?',
      options: [
        'In the stroma of the chloroplast',
        'Across the thylakoid membranes of the chloroplast',
        'Inside the mitochondrial matrix',
        'Along the cytosolic surface of the rough endoplasmic reticulum',
      ],
      answer: 'Across the thylakoid membranes of the chloroplast',
      protectedTerms: ['photosynthesis', 'ATP', 'NADPH', 'chloroplast'],
    },
    {
      id: 'q-bio-5',
      number: 5,
      prompt:
        'In a Mendelian monohybrid cross between two heterozygous pea plants (Aa x Aa) where purple flowers (A) are completely dominant over white flowers (a), what fraction of the F2 offspring is expected to show the purple-flower phenotype?',
      options: ['1/4 (25%)', '1/2 (50%)', '3/4 (75%)', '4/4 (100%)'],
      answer: '3/4 (75%)',
      protectedTerms: ['heterozygous', 'phenotype', 'allele'],
    },
  ],
};

export const SAMPLE_OPENSTAX_ATTRIBUTION =
  'Sample Biology Quiz adapted from OpenStax Biology 2e (Rice University), licensed under CC BY 4.0.';
