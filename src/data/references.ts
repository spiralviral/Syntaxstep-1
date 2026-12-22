import { StudyReference } from '../types';
import { STUDY_REFERENCES_PART_1 } from './referencesPart1';
import { STUDY_REFERENCES_PART_2 } from './referencesPart2';

/**
 * Top 50 verified GitHub repositories & synthesis studies applied inside SYNTAXSTEP.
 */
export const STUDY_REFERENCES: StudyReference[] = [
  ...STUDY_REFERENCES_PART_1,
  ...STUDY_REFERENCES_PART_2,
];
