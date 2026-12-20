import type { BrnDecision, BrnSequenceMove } from '@spartan-ng/brain/core';

export type BrnQuestionnaireItemStatus = 'unanswered' | 'answered' | 'skipped';
export type BrnQuestionnaireShortcutMode = 'letters' | 'numbers';
export type BrnQuestionnaireFocusTarget = 'item' | 'invalid';
export type BrnQuestionnaireStep = Extract<BrnSequenceMove, 'next' | 'previous'>;
export type BrnQuestionnaireValue = string | readonly string[];
export type BrnQuestionnaireInputType =
	| 'date'
	| 'datetime-local'
	| 'email'
	| 'month'
	| 'number'
	| 'password'
	| 'search'
	| 'tel'
	| 'text'
	| 'time'
	| 'url'
	| 'week';

export interface BrnQuestionnaireChoiceDefinition {
	readonly disabled?: boolean;
	readonly value: string;
}

export interface BrnQuestionnaireItemDefinition {
	readonly choices?: readonly BrnQuestionnaireChoiceDefinition[];
	readonly disabled?: boolean;
	readonly name: string;
	readonly required?: boolean;
}

export interface BrnQuestionnaireContext {
	readonly definitions: readonly BrnQuestionnaireItemDefinition[] | null;
	readonly defaultItem: string | null;
	readonly shortcuts: BrnQuestionnaireShortcutMode | null;
	readonly nativeValidation: boolean;
	readonly initialNavigation: boolean;
	readonly shortcutsWithoutChoices: boolean;
}

export interface BrnQuestionnaireItemFacts {
	readonly name: string;
	readonly required: boolean;
	readonly disabled: boolean;
	readonly multiple: boolean;
	readonly externallyInvalid: boolean;
}

export type BrnQuestionnaireWritten =
	{ readonly kind: 'none' } | { readonly kind: 'value'; readonly value: BrnQuestionnaireValue };

export interface BrnQuestionnaireItemEntry<Item, Answer, Change, Touch> {
	readonly item: Item;
	readonly facts: BrnQuestionnaireItemFacts;
	readonly formDisabled: boolean;
	readonly selected: readonly Answer[];
	readonly defaults: readonly Answer[];
	readonly skipped: boolean;
	readonly attempted: boolean;
	readonly written: BrnQuestionnaireWritten;
	readonly change: Change | null;
	readonly touch: Touch | null;
	readonly reported: BrnQuestionnaireItemStatus;
}

export type BrnQuestionnaireAnswerFacts =
	| {
			readonly kind: 'choice';
			readonly value: string;
			readonly ownDisabled: boolean;
			readonly defaultChecked: boolean;
			readonly controlled: boolean | null;
	  }
	| {
			readonly kind: 'input';
			readonly ownDisabled: boolean;
			readonly navigable: boolean;
			readonly defaultValue: string | null;
			readonly controlled: string | null;
	  };

export interface BrnQuestionnaireAnswerEntry<Item, Answer> {
	readonly answer: Answer;
	readonly item: Item;
	readonly facts: BrnQuestionnaireAnswerFacts;
	readonly text: string;
	readonly nativeValid: boolean;
	readonly control: Answer | null;
}

export type BrnQuestionnaireInputs = { readonly kind: 'pending' } | { readonly kind: 'seen' };
export type BrnQuestionnaireItemInput =
	{ readonly kind: 'unchanged' } | { readonly kind: 'set'; readonly name: string | null };

export interface BrnQuestionnairePendingFocus {
	readonly name: string;
	readonly target: BrnQuestionnaireFocusTarget;
}

export type BrnQuestionnaireRender<Answer> =
	| { readonly kind: 'idle' }
	| { readonly kind: 'awaiting'; readonly check: boolean; readonly restore: readonly Answer[] };

export interface BrnQuestionnaireData<Item, Answer, Change, Touch> {
	readonly inputs: BrnQuestionnaireInputs;
	readonly active: string | null;
	readonly focus: BrnQuestionnairePendingFocus | null;
	readonly items: readonly BrnQuestionnaireItemEntry<Item, Answer, Change, Touch>[];
	readonly answers: readonly BrnQuestionnaireAnswerEntry<Item, Answer>[];
	readonly warned: readonly string[];
	readonly render: BrnQuestionnaireRender<Answer>;
}

export type BrnQuestionnaireState<Item, Answer, Change, Touch> =
	| ({ readonly kind: 'mounting' } & BrnQuestionnaireData<Item, Answer, Change, Touch>)
	| ({ readonly kind: 'ready' } & BrnQuestionnaireData<Item, Answer, Change, Touch>)
	| { readonly kind: 'destroyed' };

export type BrnQuestionnaireKeyTarget<Item, Answer> =
	| { readonly kind: 'answer'; readonly answer: Answer; readonly textEntry: boolean; readonly radio: boolean }
	| { readonly kind: 'item'; readonly item: Item }
	| { readonly kind: 'other'; readonly textEntry: boolean; readonly radio: boolean };

export type BrnQuestionnaireEvent<Item, Answer, Change, Touch> =
	| { readonly type: 'rendered' }
	| { readonly type: 'render-awaited' }
	| { readonly type: 'inputs-changed'; readonly item: BrnQuestionnaireItemInput }
	| {
			readonly type: 'item-added';
			readonly item: Item;
			readonly index: number;
			readonly facts: BrnQuestionnaireItemFacts;
	  }
	| { readonly type: 'item-placed'; readonly item: Item; readonly index: number }
	| { readonly type: 'item-removed'; readonly item: Item }
	| { readonly type: 'item-facts-changed'; readonly item: Item; readonly facts: BrnQuestionnaireItemFacts }
	| { readonly type: 'item-focus-left'; readonly item: Item }
	| {
			readonly type: 'answer-added';
			readonly answer: Answer;
			readonly item: Item;
			readonly index: number;
			readonly facts: BrnQuestionnaireAnswerFacts;
			readonly text: string;
	  }
	| { readonly type: 'answer-removed'; readonly answer: Answer }
	| { readonly type: 'control-attached'; readonly answer: Answer; readonly control: Answer }
	| { readonly type: 'control-detached'; readonly answer: Answer }
	| { readonly type: 'answer-facts-changed'; readonly answer: Answer; readonly facts: BrnQuestionnaireAnswerFacts }
	| { readonly type: 'choice-toggled'; readonly answer: Answer; readonly checked: boolean }
	| { readonly type: 'input-typed'; readonly answer: Answer; readonly text: string; readonly nativeValid: boolean }
	| { readonly type: 'input-validity-read'; readonly answer: Answer; readonly nativeValid: boolean }
	| { readonly type: 'value-written'; readonly item: Item; readonly value: BrnQuestionnaireValue | null }
	| { readonly type: 'change-registered'; readonly item: Item; readonly change: Change }
	| { readonly type: 'touch-registered'; readonly item: Item; readonly touch: Touch }
	| { readonly type: 'form-disabled-set'; readonly item: Item; readonly disabled: boolean }
	| { readonly type: 'previous-pressed' }
	| { readonly type: 'next-pressed' }
	| { readonly type: 'skip-pressed' }
	| { readonly type: 'submitted' }
	| { readonly type: 'reset' }
	| { readonly type: 'confirm-key-pressed'; readonly repeat: boolean }
	| {
			readonly type: 'vertical-arrow-pressed';
			readonly step: BrnQuestionnaireStep;
			readonly target: BrnQuestionnaireKeyTarget<Item, Answer>;
	  }
	| {
			readonly type: 'horizontal-arrow-pressed';
			readonly step: BrnQuestionnaireStep;
			readonly repeat: boolean;
			readonly target: BrnQuestionnaireKeyTarget<Item, Answer>;
	  }
	| {
			readonly type: 'enter-pressed';
			readonly repeat: boolean;
			readonly target: BrnQuestionnaireKeyTarget<Item, Answer>;
	  }
	| {
			readonly type: 'shortcut-pressed';
			readonly shortcut: string;
			readonly repeat: boolean;
			readonly target: BrnQuestionnaireKeyTarget<Item, Answer>;
	  }
	| { readonly type: 'destroyed' };

export type BrnQuestionnaireOutsideEvent = never;

export type BrnQuestionnaireCommand<Item, Answer, Change, Touch> =
	| { readonly type: 'report-item'; readonly name: string }
	| { readonly type: 'focus-item'; readonly item: Item }
	| { readonly type: 'focus-answer'; readonly answer: Answer }
	| { readonly type: 'focus-answer-now'; readonly answer: Answer }
	| { readonly type: 'click-answer'; readonly answer: Answer }
	| { readonly type: 'report-validity'; readonly answer: Answer }
	| { readonly type: 'write-input'; readonly answer: Answer; readonly text: string }
	| { readonly type: 'sync-answers'; readonly answers: readonly Answer[] }
	| { readonly type: 'submit-form' }
	| { readonly type: 'await-render' }
	| { readonly type: 'emit-value'; readonly change: Change; readonly value: BrnQuestionnaireValue }
	| { readonly type: 'emit-touched'; readonly touch: Touch }
	| { readonly type: 'emit-status'; readonly item: Item; readonly status: BrnQuestionnaireItemStatus }
	| { readonly type: 'warn'; readonly message: string };

export interface BrnQuestionnaireResult {
	readonly decision: BrnDecision;
	readonly prevent: boolean;
}

export interface BrnQuestionnaireUpdate<Item, Answer, Change, Touch> {
	readonly state: BrnQuestionnaireState<Item, Answer, Change, Touch>;
	readonly commands: readonly BrnQuestionnaireCommand<Item, Answer, Change, Touch>[];
	readonly result: BrnQuestionnaireResult;
}

export function brnInitialQuestionnaireState<Item, Answer, Change, Touch>(
	active: string | null,
): BrnQuestionnaireState<Item, Answer, Change, Touch> {
	return {
		kind: 'mounting',
		inputs: { kind: 'pending' },
		active,
		focus: null,
		items: [],
		answers: [],
		warned: [],
		render: { kind: 'awaiting', check: true, restore: [] },
	};
}
