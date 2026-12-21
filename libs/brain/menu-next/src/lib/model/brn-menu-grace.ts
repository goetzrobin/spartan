import type { BrnMs, BrnPx } from '@spartan-ng/brain/core';
import type { BrnMenuCorridor, BrnMenuGrace, BrnMenuStepCommand } from './brn-menu-model';
import {
	type BrnBox,
	type BrnPoint,
	brnPointInPolygon,
	brnPointNearBox,
	brnSafePolygon,
	brnSideOf,
} from './brn-menu-safe-polygon';

export interface BrnMenuGraceStep<Item> {
	readonly grace: BrnMenuGrace<Item>;
	readonly commands: readonly BrnMenuStepCommand<Item>[];
	readonly blocked: boolean;
}

export interface BrnMenuRest<Item> {
	readonly grace: BrnMenuGrace<Item>;
	readonly commands: readonly BrnMenuStepCommand<Item>[];
	/** The item the rest focuses, without scrolling, or null. */
	readonly focus: Item | null;
}

export interface BrnMenuGraceExit<Item> {
	readonly item: Item;
	readonly toSubmenu: boolean;
	readonly exit: BrnPoint;
	readonly from: BrnBox;
	readonly to: BrnBox | null;
}

export interface BrnMenuGraceSurface {
	readonly idleMs: BrnMs;
	readonly rowReach: BrnPx;
}

export function brnMenuGraceStopped<Item>(grace: BrnMenuGrace<Item>): readonly BrnMenuStepCommand<Item>[] {
	switch (grace.kind) {
		case 'none':
		case 'armed': {
			return [];
		}
		case 'idling': {
			return [{ type: 'cancel-timer', timer: 'grace-idle' }];
		}
		case 'resting': {
			return [{ type: 'cancel-timer', timer: 'grace-rest' }];
		}
	}
}

function ended<Item>(grace: BrnMenuGrace<Item>): BrnMenuGraceStep<Item> {
	return { grace: { kind: 'none' }, commands: brnMenuGraceStopped(grace), blocked: false };
}

function idling<Item>(
	before: BrnMenuGrace<Item>,
	polygon: readonly BrnPoint[],
	trigger: Item,
	idleMs: BrnMs,
): BrnMenuGraceStep<Item> {
	return {
		grace: { kind: 'idling', polygon, trigger },
		commands: [...brnMenuGraceStopped(before), { type: 'start-timer', timer: 'grace-idle', ms: idleMs, item: trigger }],
		blocked: false,
	};
}

export function brnMenuGraceStarted<Item>(
	grace: BrnMenuGrace<Item>,
	left: BrnMenuGraceExit<Item>,
	idleMs: BrnMs,
): BrnMenuGraceStep<Item> {
	if (left.to === null || left.toSubmenu) return ended(grace);
	return idling(grace, brnSafePolygon(left.exit, left.to, brnSideOf(left.from, left.to)), left.item, idleMs);
}

export function brnMenuGraceEnded<Item>(grace: BrnMenuGrace<Item>): BrnMenuGraceStep<Item> {
	return ended(grace);
}

export function brnMenuGraceSubmenuEntered<Item>(grace: BrnMenuGrace<Item>, item: Item | null): BrnMenuGraceStep<Item> {
	if (item === null) return { grace, commands: [], blocked: false };
	switch (grace.kind) {
		case 'none': {
			return { grace, commands: [], blocked: false };
		}
		case 'armed':
		case 'idling':
		case 'resting': {
			return grace.trigger === item ? ended(grace) : { grace, commands: [], blocked: false };
		}
	}
}

export function brnMenuGraceLeftItem<Item>(grace: BrnMenuGrace<Item>, item: Item): BrnMenuGraceStep<Item> {
	switch (grace.kind) {
		case 'none':
		case 'armed':
		case 'idling': {
			return { grace, commands: [], blocked: false };
		}
		case 'resting': {
			if (grace.item !== item) return { grace, commands: [], blocked: false };
			return {
				grace: { kind: 'armed', polygon: grace.polygon, trigger: grace.trigger },
				commands: brnMenuGraceStopped(grace),
				blocked: false,
			};
		}
	}
}

export function brnMenuGraceLeftPopup<Item>(grace: BrnMenuGrace<Item>, idleMs: BrnMs): BrnMenuGraceStep<Item> {
	switch (grace.kind) {
		case 'none': {
			return { grace, commands: [], blocked: false };
		}
		case 'armed':
		case 'idling':
		case 'resting': {
			return idling(grace, grace.polygon, grace.trigger, idleMs);
		}
	}
}

function overItem<Item>(
	grace: BrnMenuCorridor<Item>,
	point: BrnPoint,
	item: Item | null,
	restMs: BrnMs,
): BrnMenuGraceStep<Item> {
	if (!brnPointInPolygon(point, grace.polygon)) return ended(grace);
	return {
		grace: { kind: 'resting', polygon: grace.polygon, trigger: grace.trigger, item },
		commands: [...brnMenuGraceStopped(grace), { type: 'start-timer', timer: 'grace-rest', ms: restMs, item }],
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
		case 'armed':
		case 'idling':
		case 'resting': {
			return overItem(grace, point, item, restMs);
		}
	}
}

function offItems<Item>(
	grace: BrnMenuCorridor<Item>,
	point: BrnPoint,
	rows: readonly BrnBox[],
	surface: BrnMenuGraceSurface,
): BrnMenuGraceStep<Item> {
	if (rows.some((row) => brnPointNearBox(point, row, surface.rowReach))) {
		return {
			grace: { kind: 'armed', polygon: grace.polygon, trigger: grace.trigger },
			commands: brnMenuGraceStopped(grace),
			blocked: false,
		};
	}
	if (brnPointInPolygon(point, grace.polygon)) return idling(grace, grace.polygon, grace.trigger, surface.idleMs);
	return {
		grace: { kind: 'none' },
		commands: [...brnMenuGraceStopped(grace), { type: 'item-abandoned', item: grace.trigger }],
		blocked: false,
	};
}

export function brnMenuGraceSurfaceMoved<Item>(
	grace: BrnMenuGrace<Item>,
	point: BrnPoint,
	rows: readonly BrnBox[],
	surface: BrnMenuGraceSurface,
): BrnMenuGraceStep<Item> {
	switch (grace.kind) {
		case 'none': {
			return { grace, commands: [], blocked: false };
		}
		case 'armed':
		case 'idling':
		case 'resting': {
			return offItems(grace, point, rows, surface);
		}
	}
}

export function brnMenuGraceRested<Item>(grace: BrnMenuGrace<Item>, item: Item | null): BrnMenuRest<Item> | null {
	switch (grace.kind) {
		case 'none':
		case 'armed':
		case 'idling': {
			return null;
		}
		case 'resting': {
			if (grace.item !== item) return null;
			if (item === null) return { grace: { kind: 'none' }, commands: [], focus: null };
			return { grace: { kind: 'none' }, commands: [{ type: 'item-rested', item }], focus: item };
		}
	}
}

export function brnMenuGraceIdled<Item>(grace: BrnMenuGrace<Item>): BrnMenuRest<Item> | null {
	switch (grace.kind) {
		case 'none':
		case 'armed':
		case 'resting': {
			return null;
		}
		case 'idling': {
			return { grace: { kind: 'none' }, commands: [{ type: 'item-abandoned', item: grace.trigger }], focus: null };
		}
	}
}
