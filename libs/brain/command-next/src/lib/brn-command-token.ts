import { inject, InjectionToken, type Signal, type ValueProvider } from '@angular/core';
import type { BrnPointerType } from '@spartan-ng/brain/core';
import type { BrnFilterNormalizeQuery, BrnFilterScore } from '@spartan-ng/brain/filter-next';
import type { BrnCommandSelectReason } from './model/brn-command-model';

export type BrnCommandFilter = (value: string, search: string, keywords: readonly string[]) => boolean;
export type BrnCommandScore = BrnFilterScore;

export interface BrnCommandConfig {
	readonly filter?: BrnCommandFilter | false;
	readonly score?: BrnCommandScore;
	readonly normalizeQuery?: BrnFilterNormalizeQuery;
	readonly loop?: boolean;
	readonly vimBindings?: boolean;
}

export interface BrnCommandItemEntry {
	readonly key: string;
	readonly text: string | null;
	readonly keywords: readonly string[];
	readonly group: string | null;
	readonly disabled: boolean;
	readonly retained: boolean;
}

export interface BrnCommandItemRef {
	readonly key: string;
	readonly element: HTMLElement;
	readonly domId: Signal<string>;
	reportSelected(value: string, reason: BrnCommandSelectReason): void;
}

export interface BrnCommandRef {
	readonly disabled: Signal<boolean>;
	readonly searching: Signal<boolean>;
	readonly empty: Signal<boolean>;
	readonly inputValue: Signal<string>;
	readonly listId: Signal<string | null>;
	readonly activeDescendant: Signal<string | null>;
	highlighted(key: string): boolean;
	visible(key: string): boolean;
	groupHidden(key: string): boolean;
	textOf(key: string): string | null;
	itemRegistered(entry: BrnCommandItemEntry): void;
	itemChanged(entry: BrnCommandItemEntry): void;
	itemRemoved(key: string): void;
	itemsRendered(): void;
	groupRegistered(key: string, parent: string | null, retained: boolean): void;
	groupRemoved(key: string): void;
	itemPressed(key: string): void;
	itemHovered(key: string, pointerType: BrnPointerType): void;
	inputEdited(value: string, composing: boolean): void;
	compositionEnded(value: string): void;
	inputKeyPressed(event: KeyboardEvent): void;
	inputBlurred(): void;
}

export interface BrnCommandGroupRef {
	readonly key: string;
}

export interface BrnCommandListRef {
	readonly id: Signal<string>;
}

export const BRN_COMMAND = new InjectionToken<BrnCommandRef>('BrnCommand');
export const BRN_COMMAND_GROUP = new InjectionToken<BrnCommandGroupRef>('BrnCommandGroup');
export const BRN_COMMAND_ITEM = new InjectionToken<BrnCommandItemRef>('BrnCommandItem');
export const BRN_COMMAND_LIST = new InjectionToken<BrnCommandListRef>('BrnCommandList');
export const BRN_COMMAND_CONFIG = new InjectionToken<BrnCommandConfig>('BrnCommandConfig');

const NO_CONFIG: BrnCommandConfig = {};

export function provideBrnCommandConfig(config: BrnCommandConfig): ValueProvider {
	return { provide: BRN_COMMAND_CONFIG, useValue: config };
}

export function injectBrnCommandConfig(): BrnCommandConfig {
	return inject(BRN_COMMAND_CONFIG, { optional: true }) ?? NO_CONFIG;
}

export function injectBrnCommand(part: string): BrnCommandRef {
	const command = inject(BRN_COMMAND, { optional: true });
	if (command === null) {
		throw new Error(
			`${part} is used outside a brnCommand. It reads the search, the items and the highlight from its command. ` +
				`Fix: place \`${part}\` inside an element with \`brnCommand\` (or \`hlm-command\`).`,
		);
	}
	return command;
}
