import { render } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { HlmQuestionnaireImports } from '../index';

function element<T extends HTMLElement = HTMLElement>(selector: string): T {
	const found = document.querySelector<T>(selector);
	if (found === null) throw new Error(`Missing test element: ${selector}`);
	return found;
}

const part = <T extends HTMLElement = HTMLElement>(choice: string, slot: string) =>
	element<T>(`[data-testid="${choice}"] [data-slot="questionnaire-choice-${slot}"]`);

async function settle(): Promise<void> {
	await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
}

async function press(keys: string): Promise<void> {
	await userEvent.keyboard(keys);
	await settle();
}

async function renderQuestionnaire(template: string, componentProperties: Record<string, unknown> = {}) {
	const view = await render(template, { imports: [...HlmQuestionnaireImports], componentProperties });
	view.detectChanges();
	await view.fixture.whenStable();
	await settle();
	return view;
}

describe('HlmQuestionnaire (shadcn composed choice)', () => {
	it('composes fixed choice inputs, labels, and assigned shortcuts [qst-50]', async () => {
		await renderQuestionnaire(`
			<form hlmQuestionnaire data-testid="root" defaultItem="answer" shortcuts="letters">
				<fieldset hlmQuestionnaireItem data-testid="answer" name="answer">
					<legend hlmQuestionnaireTitle>Answer</legend>
					<label hlmQuestionnaireChoice data-testid="fixed" value="fixed">Fixed</label>
				</fieldset>
			</form>
		`);
		const input = part<HTMLInputElement>('fixed', 'input');
		const label = part('fixed', 'label');
		const shortcut = part('fixed', 'shortcut');

		expect(element('[data-testid="fixed"]').tagName).toBe('LABEL');
		expect(input.type).toBe('radio');
		expect(input.name).toBe('answer');
		expect(input.value).toBe('fixed');
		expect(label.tagName).toBe('SPAN');
		expect(label.textContent).toBe('Fixed');
		expect(shortcut.textContent?.trim()).toBe('A');
		expect(shortcut.dataset['shortcut']).toBe('A');
		expect(shortcut.getAttribute('aria-hidden')).toBe('true');
		expect(shortcut.hidden).toBe(false);
	});

	it('selects answers with scoped shortcuts and confirms with Enter [qst-62]', async () => {
		const submitted: (FormDataEntryValue | null)[] = [];
		await renderQuestionnaire(
			`
			<form hlmQuestionnaire data-testid="root" defaultItem="single" shortcuts="letters" (submit)="submitted($event)">
				<fieldset hlmQuestionnaireItem name="single" required>
					<legend hlmQuestionnaireTitle>Choose one</legend>
					<label hlmQuestionnaireChoice data-testid="alpha" value="alpha">Alpha</label>
					<label hlmQuestionnaireChoice data-testid="beta" value="beta">Beta</label>
				</fieldset>
				<fieldset hlmQuestionnaireItem name="detail" required>
					<legend hlmQuestionnaireTitle>Add detail</legend>
					<label hlmQuestionnaireChoice data-testid="brief" value="brief">Keep it brief</label>
					<input hlmQuestionnaireInput data-testid="detail-input" aria-label="Other detail" />
				</fieldset>
				<button hlmQuestionnaireNext>Next</button>
				<button hlmQuestionnaireSubmit>Submit</button>
			</form>
		`,
			{
				submitted: (event: Event) => {
					event.preventDefault();
					submitted.push(new FormData(element<HTMLFormElement>('[data-testid="root"]')).get('detail'));
				},
			},
		);
		const alpha = part<HTMLInputElement>('alpha', 'input');
		const beta = part<HTMLInputElement>('beta', 'input');
		const betaShortcut = element('[data-testid="beta"] span[data-shortcut="B"]');

		expect(betaShortcut.textContent?.trim()).toBe('B');
		expect(betaShortcut.getAttribute('aria-hidden')).toBe('true');

		alpha.focus();
		await press('b');

		expect(beta.checked).toBe(true);
		expect(document.activeElement).toBe(beta);

		await press('{Enter}');
		const detailInput = element<HTMLInputElement>('[data-testid="detail-input"]');

		expect(detailInput.hasAttribute('data-shortcut')).toBe(false);

		await press('{ArrowDown}{ArrowDown}');

		expect(document.activeElement).toBe(detailInput);
		expect(detailInput.value).toBe('');

		await userEvent.type(detailInput, 'Custom detail');
		await press('{Enter}');

		expect(submitted).toEqual(['Custom detail']);
	});
});
