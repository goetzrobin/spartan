import { convertNxGenerator } from '@nx/devkit';
import { migrateTabsActivationGenerator } from './generator';

export default convertNxGenerator(migrateTabsActivationGenerator);
