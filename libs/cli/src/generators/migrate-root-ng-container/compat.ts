import { convertNxGenerator } from '@nx/devkit';
import { migrateRootNgContainerGenerator } from './generator';

export default convertNxGenerator(migrateRootNgContainerGenerator);
