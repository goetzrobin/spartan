import { convertNxGenerator } from '@nx/devkit';
import { migrateSheetSideGenerator } from './generator';

export default convertNxGenerator(migrateSheetSideGenerator);
