import type { BrnMs } from '@spartan-ng/brain/core';
import type { BrnMenuCommand, BrnMenuGrace } from './brn-menu-model';
import { type BrnBox, type BrnPoint, brnPointInPolygon, brnSafePolygon, brnSideOf } from './brn-menu-safe-polygon';

export interface BrnMenuGraceStep<Item> {
	readonly grace: BrnMenuGrace<Item>;
	readonly commands: readonly BrnMenuCommand<Item>[];
	readonly blocked: boolean;
}

export interface BrnMenuRest<Item> {
	readonly grace: BrnMenuGrace<Item>;
	readonly commands: readonly BrnMenuCommand<Item>[];
}

export function brnMenuGraceStopped<Item>(grace: BrnMenuGrace<Item>): readonly BrnMenuCommand<Item>[] {
	switch (grace.kind) {
		case 'none':
		case 'armed': {
			return [];
		}
		case 'resting': {
			return [{ type: 'cancel-timer', timer: 'grace-rest' }];
		}
	}
}

export function brnMenuGraceStarted<Item>(
	grace: BrnMenuGrace<Item>,
	exit: BrnPoint,
	from: BrnBox,
	to: BrnBox | null,
): BrnMenuGraceStep<Item> {
	const commands = brnMenuGraceStopped(grace);
	if (to === null) return { grace: { kind: 'none' }, commands, blocked: false };
	return { grace: { kind: 'armed', polygon: brnSafePolygon(exit, to, brnSideOf(from, to)) }, commands, blocked: false };
}

export function brnMenuGraceEnded<Item>(grace: BrnMenuGrace<Item>): BrnMenuGraceStep<Item> {
	return { grace: { kind: 'none' }, commands: brnMenuGraceStopped(grace), blocked: false };
}

function resting<Item>(
	polygon: readonly BrnPoint[],
	point: BrnPoint,
	item: Item | null,
	restMs: BrnMs,
	before: readonly BrnMenuCommand<Item>[],
): BrnMenuGraceStep<Item> {
	if (!brnPointInPolygon(point, polygon)) return { grace: { kind: 'none' }, commands: before, blocked: false };
	return {
		grace: { kind: 'resting', polygon, item },
		commands: [...before, { type: 'start-timer', timer: 'grace-rest', ms: restMs, item }],
		blocked: true,
	};
}

export function brnMenuGracePointer<Item>(
	grace: BrnMenuGrace<Item>,
	point: BrnPoint,
	item: Item | null,
	restMs: BrnMs,
): BrnMenuGraceStep<Item> {
	switch (grace.kind) {
		case 'none': {
			return { grace, commands: [], blocked: false };
		}
		case 'armed': {
			return resting(grace.polygon, point, item, restMs, []);
		}
		case 'resting': {
			return resting(grace.polygon, point, item, restMs, brnMenuGraceStopped(grace));
		}
	}
}

export function brnMenuGraceRested<Item>(
	grace: BrnMenuGrace<Item>,
	item: Item | null,
	hovered: boolean,
): BrnMenuRest<Item> | null {
	switch (grace.kind) {
		case 'none':
		case 'armed': {
			return null;
		}
		case 'resting': {
			if (grace.item !== item) return null;
			if (!hovered || item === null) return { grace: { kind: 'none' }, commands: [] };
			return {
				grace: { kind: 'none' },
				commands: [
					{ type: 'focus-item', item, scroll: 'none' },
					{ type: 'item-rested', item },
				],
			};
		}
	}
}
