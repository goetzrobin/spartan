import type { BrnMs } from '@spartan-ng/brain/core/pure';
import type { BrnPopoverCommand } from './brn-popover-command';

/** The timer an area owner waits on before a release outside may close it. */
export function brnAreaReleaseTimer(releaseDelay: BrnMs): BrnPopoverCommand {
	return { type: 'start-timer', timer: 'area-release', ms: releaseDelay, trigger: null };
}
