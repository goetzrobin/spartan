import { convertNxGenerator } from '@nx/devkit';
import { migrateResizableSizesGenerator } from './generator';

export default convertNxGenerator(migrateResizableSizesGenerator);
