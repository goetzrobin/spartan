import { convertNxGenerator } from '@nx/devkit';
import { migrateAccordionArrowKeysGenerator } from './generator';

export default convertNxGenerator(migrateAccordionArrowKeysGenerator);
