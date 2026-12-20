import type { BrnPointerType } from '@spartan-ng/brain/core';
import type { BrnScrollAreaScrollSource } from './brn-scroll-area-model';

export function brnScrollAreaSourceRested(source: BrnScrollAreaScrollSource): BrnScrollAreaScrollSource {
	switch (source.kind) {
		case 'programmatic':
		case 'touch': {
			return source;
		}
		case 'user': {
			return { kind: 'programmatic' };
		}
		case 'touch-user': {
			return { kind: 'touch' };
		}
	}
}

export function brnScrollAreaSourceInteracted(source: BrnScrollAreaScrollSource): BrnScrollAreaScrollSource {
	switch (source.kind) {
		case 'user':
		case 'touch-user': {
			return source;
		}
		case 'programmatic': {
			return { kind: 'user' };
		}
		case 'touch': {
			return { kind: 'touch-user' };
		}
	}
}

export function brnScrollAreaSourcePointed(
	source: BrnScrollAreaScrollSource,
	pointerType: BrnPointerType,
): BrnScrollAreaScrollSource {
	const touch = pointerType === 'touch';
	switch (source.kind) {
		case 'programmatic': {
			return touch ? { kind: 'touch' } : source;
		}
		case 'user': {
			return touch ? { kind: 'touch-user' } : source;
		}
		case 'touch': {
			return touch ? source : { kind: 'programmatic' };
		}
		case 'touch-user': {
			return touch ? source : { kind: 'user' };
		}
	}
}

export function brnScrollAreaUserScrolling(source: BrnScrollAreaScrollSource): boolean {
	return source.kind !== 'programmatic';
}
