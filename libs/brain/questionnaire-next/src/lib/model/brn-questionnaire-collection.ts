import { brnQuestionnaireShortcutKeys } from './brn-questionnaire-keys';
import type {
	BrnQuestionnaireAnswerEntry,
	BrnQuestionnaireContext,
	BrnQuestionnaireData,
	BrnQuestionnaireItemDefinition,
	BrnQuestionnaireShortcutMode,
} from './brn-questionnaire-model';

export interface BrnQuestionnaireRenderedChoice {
	readonly value: string;
	readonly disabled: boolean;
}

export function brnQuestionnaireInitialItem(
	definitions: readonly BrnQuestionnaireItemDefinition[] | null,
	defaultItem: string | null,
): string | null {
	if (definitions === null) return defaultItem;
	const preferred = definitions.find((definition) => definition.name === defaultItem);
	if (preferred !== undefined && preferred.disabled !== true) return preferred.name;
	return definitions.find((definition) => definition.disabled !== true)?.name ?? null;
}

export function brnQuestionnaireDefinitionShortcuts(
	definition: BrnQuestionnaireItemDefinition | undefined,
	mode: BrnQuestionnaireShortcutMode | null,
): readonly (readonly [string, string])[] {
	const keys = brnQuestionnaireShortcutKeys(mode);
	const enabled = (definition?.choices ?? []).filter((choice) => choice.disabled !== true);
	return enabled.slice(0, keys.length).map((choice, index) => [choice.value, keys[index] ?? ''] as const);
}

export function brnQuestionnaireRenderedChoices<Item, Answer>(
	answers: readonly BrnQuestionnaireAnswerEntry<Item, Answer>[],
	item: Item,
): readonly BrnQuestionnaireRenderedChoice[] {
	return answers.flatMap((entry) =>
		entry.item === item && entry.control !== null && entry.facts.kind === 'choice'
			? [{ value: entry.facts.value, disabled: entry.facts.ownDisabled }]
			: [],
	);
}

function duplicates(values: readonly string[]): readonly string[] {
	return values.filter((value, index) => values.indexOf(value) !== index);
}

export function brnQuestionnaireDefinitionWarnings(context: BrnQuestionnaireContext): readonly string[] {
	const definitions = context.definitions;
	if (definitions === null) return [];
	const warnings = [
		...duplicates(definitions.map((definition) => definition.name)).map(
			(name) => `Item name "${name}" is defined more than once.`,
		),
		...definitions.flatMap((definition) =>
			duplicates((definition.choices ?? []).map((choice) => choice.value)).map(
				(value) => `Choice value "${value}" is defined more than once in item "${definition.name}".`,
			),
		),
	];
	const preferred = definitions.find((definition) => definition.name === context.defaultItem);
	if (context.defaultItem !== null && (preferred === undefined || preferred.disabled === true)) {
		warnings.push(
			`defaultItem "${context.defaultItem}" does not identify an enabled item. The first enabled item will be used instead.`,
		);
	}
	return warnings;
}

function choiceWarnings(
	definition: BrnQuestionnaireItemDefinition,
	rendered: readonly BrnQuestionnaireRenderedChoice[],
	mode: BrnQuestionnaireShortcutMode | null,
): readonly string[] {
	const name = definition.name;
	const defined = definition.choices ?? [];
	const warnings = defined.flatMap((choice) => {
		const match = rendered.find((entry) => entry.value === choice.value);
		if (match === undefined) {
			return [`Choice "${choice.value}" is defined for item "${name}" but has no rendered Questionnaire.Choice.`];
		}
		return match.disabled === (choice.disabled === true)
			? []
			: [
					`Choice "${choice.value}" in item "${name}" has different disabled values in Root.items and Questionnaire.Choice.`,
				];
	});
	if (mode === null) return warnings;
	for (const choice of rendered) {
		if (!defined.some((entry) => entry.value === choice.value)) {
			warnings.push(
				`Rendered choice "${choice.value}" in item "${name}" is missing from Root.items and will not receive a shortcut.`,
			);
		}
	}
	const definedOrder = defined.filter((choice) => choice.disabled !== true).map((choice) => choice.value);
	const renderedOrder = rendered.filter((choice) => !choice.disabled).map((choice) => choice.value);
	const same =
		definedOrder.length > 0 &&
		definedOrder.length === renderedOrder.length &&
		definedOrder.every((value) => renderedOrder.includes(value));
	if (same && definedOrder.some((value, index) => value !== renderedOrder[index])) {
		warnings.push(
			`Choice order for item "${name}" differs between Root.items and the rendered Questionnaire.Choice elements.`,
		);
	}
	return warnings;
}

export function brnQuestionnaireRegistrationWarnings<Item, Answer, Change, Touch>(
	data: BrnQuestionnaireData<Item, Answer, Change, Touch>,
	context: BrnQuestionnaireContext,
): readonly string[] {
	const definitions = context.definitions;
	if (definitions === null) return [];
	const warnings = definitions.flatMap((definition) => {
		const entry = data.items.find((candidate) => candidate.facts.name === definition.name);
		if (entry === undefined) {
			return definition.disabled === true
				? []
				: [`Item "${definition.name}" is defined but has no rendered Questionnaire.Item.`];
		}
		const facts = entry.facts;
		return [
			...(facts.disabled === (definition.disabled === true)
				? []
				: [`Item "${definition.name}" has different disabled values in Root.items and Questionnaire.Item.`]),
			...(facts.required === (definition.required === true)
				? []
				: [`Item "${definition.name}" has different required values in Root.items and Questionnaire.Item.`]),
			...choiceWarnings(definition, brnQuestionnaireRenderedChoices(data.answers, entry.item), context.shortcuts),
		];
	});
	for (const entry of data.items) {
		if (!entry.facts.disabled && !definitions.some((definition) => definition.name === entry.facts.name)) {
			warnings.push(
				`Rendered item "${entry.facts.name}" is missing from Root.items and is excluded from the questionnaire collection.`,
			);
		}
	}
	return warnings;
}

export function brnQuestionnaireWarningsPossible<Item, Answer, Change, Touch>(
	data: BrnQuestionnaireData<Item, Answer, Change, Touch>,
	context: BrnQuestionnaireContext,
): boolean {
	return context.definitions !== null || data.warned.length > 0;
}
