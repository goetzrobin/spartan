import type { Provider } from '@angular/core';
import { render } from '@testing-library/angular';
import { BrnQuestionnaireImports } from '../index';

export const choiceTemplate = (testId: string, value: string, label: string, extra = '') => `
	<label brnQuestionnaireChoice data-testid="${testId}" value="${value}" ${extra}>
		<input brnQuestionnaireChoiceInput />
		<span brnQuestionnaireChoiceLabel>${label}</span>
		<span brnQuestionnaireChoiceShortcut></span>
	</label>
`;

export const itemTemplate = (name: string, attributes = '') => `
	<fieldset brnQuestionnaireItem data-testid="${name}" name="${name}" ${attributes}>
		<legend brnQuestionnaireTitle>${name}</legend>
		${choiceTemplate(`${name}-choice`, `${name}-answer`, 'Answer')}
		<p brnQuestionnaireError data-testid="${name}-error"></p>
	</fieldset>
`;

export const questionnaireTemplate = `
	<form brnQuestionnaire data-testid="root" defaultItem="scope" (submit)="submitted($event)" (itemChange)="itemChanged($event)">
		<div brnQuestionnaireProgress #progress="brnQuestionnaireProgress" data-testid="progress">{{ progress.label() }}</div>
		<fieldset brnQuestionnaireItem data-testid="scope" required name="scope">
			<legend brnQuestionnaireTitle>What should come next?</legend>
			<p brnQuestionnaireDescription id="scope-description">Choose one or write another answer.</p>
			<div brnQuestionnaireChoices>
				${choiceTemplate('scope-delegation', 'delegation', 'Delegation')}
				${choiceTemplate('scope-questions', 'questions', 'Question prompts')}
				<input brnQuestionnaireInput data-testid="scope-input" aria-label="Another answer" />
			</div>
			<p brnQuestionnaireError data-testid="scope-error" id="scope-error-message"></p>
		</fieldset>
		<fieldset brnQuestionnaireItem data-testid="detail" required name="detail">
			<legend brnQuestionnaireTitle>How much detail?</legend>
			<div brnQuestionnaireChoices>
				${choiceTemplate('detail-focused', 'focused', 'Focused')}
				${choiceTemplate('detail-complete', 'complete', 'Complete')}
			</div>
			<p brnQuestionnaireError data-testid="detail-error"></p>
		</fieldset>
		<button brnQuestionnairePrevious data-testid="previous">Previous</button>
		<button brnQuestionnaireSkip data-testid="skip">Skip</button>
		<button brnQuestionnaireNext data-testid="next">Next</button>
		<button brnQuestionnaireSubmit data-testid="submit">Submit</button>
	</form>
`;

export interface QuestionnaireHost {
	submitted: (event: Event) => void;
	itemChanged: (name: string) => void;
	[key: string]: unknown;
}

export async function renderQuestionnaire(
	template = questionnaireTemplate,
	properties: Partial<QuestionnaireHost> = {},
	providers: Provider[] = [],
) {
	const view = await render(template, {
		imports: [...BrnQuestionnaireImports],
		providers,
		componentProperties: {
			submitted: (event: Event) => event.preventDefault(),
			itemChanged: () => undefined,
			...properties,
		},
	});
	view.detectChanges();
	await view.fixture.whenStable();
	return view;
}

export function element<T extends HTMLElement>(selector: string): T {
	const found = document.querySelector<T>(selector);
	if (found === null) throw new Error(`Missing test element: ${selector}`);
	return found;
}

export const byTestId = <T extends HTMLElement = HTMLElement>(testId: string) =>
	element<T>(`[data-testid="${testId}"]`);

export function choiceInput(testId: string): HTMLInputElement {
	return element<HTMLInputElement>(`[data-testid="${testId}"] input`);
}

export async function settle(): Promise<void> {
	await new Promise<void>((resolve) => queueMicrotask(resolve));
	await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
}

export async function click(target: HTMLElement): Promise<void> {
	target.click();
	await settle();
}

export async function choose(testId: string): Promise<void> {
	await click(choiceInput(testId));
}

export async function type(target: HTMLInputElement, value: string): Promise<void> {
	target.focus();
	target.value = value;
	target.dispatchEvent(new Event('input', { bubbles: true }));
	await settle();
}

export async function keydown(
	target: HTMLElement,
	key: string,
	options: KeyboardEventInit = {},
): Promise<KeyboardEvent> {
	target.focus();
	const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key, ...options });
	target.dispatchEvent(event);
	await settle();
	return event;
}
