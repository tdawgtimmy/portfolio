import type { SchemaTypeDefinition } from 'sanity';
import { project } from './project';
import { richImage } from './richImage';

export const schemaTypes: SchemaTypeDefinition[] = [project, richImage];
