import type { SchemaTypeDefinition } from 'sanity';
import { atAGlance } from './atAGlance';
import {
  caseStudyFigure,
  caseStudyFigurePair,
  caseStudyNote,
  caseStudyProblem,
} from './caseStudyBlocks';
import { project } from './project';
import { richImage } from './richImage';

export const schemaTypes: SchemaTypeDefinition[] = [
  project,
  richImage,
  atAGlance,
  caseStudyProblem,
  caseStudyFigure,
  caseStudyFigurePair,
  caseStudyNote,
];
