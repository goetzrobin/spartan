import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HlmQuestionnaireImports as HlmQuestionnaire1xImports } from '@spartan-ng/helm/questionnaire';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { HlmQuestionnaireImports } from '../index';

const items = [
	{ name: 'direction', required: true, choices: [{ value: 'a' }, { value: 'b' }] },
	{ name: 'signals', required: false, choices: [{ value: 'p' }, { value: 'd' }] },
];

const template = (id: string) => `
	<form hlmQuestionnaire data-testid="${id}" [items]="items" defaultItem="direction" shortcuts="letters" (submit)="$event.preventDefault()">
		<div hlmQuestionnaireProgress></div>
		<fieldset hlmQuestionnaireItem name="direction" required>
			<legend hlmQuestionnaireTitle>Direction</legend>
			<p hlmQuestionnaireDescription>Pick one.</p>
			<div hlmQuestionnaireChoices>
				<label hlmQuestionnaireChoice value="a">
					<span>Option A ${id}</span>
					<span hlmQuestionnaireChoiceDescription>About A</span>
				</label>
				<label hlmQuestionnaireChoice value="b">Option B ${id}</label>
				<input hlmQuestionnaireInput aria-label="Other ${id}" />
			</div>
			<p hlmQuestionnaireError></p>
		</fieldset>
		<fieldset hlmQuestionnaireItem name="signals" multiple>
			<legend hlmQuestionnaireTitle>Signals</legend>
			<div hlmQuestionnaireChoices>
				<label hlmQuestionnaireChoice value="p">Progress ${id}</label>
				<label hlmQuestionnaireChoice value="d">Decisions ${id}</label>
			</div>
		</fieldset>
		<div hlmQuestionnaireActions>
			<button hlmQuestionnairePrevious>Previous</button>
			<button hlmQuestionnaireSkip>Skip</button>
			<button hlmQuestionnaireNext>Next</button>
			<button hlmQuestionnaireSubmit>Submit</button>
		</div>
	</form>
`;

function slots(root: HTMLElement): Record<string, string[]> {
	const found: Record<string, string[]> = {};
	for (const element of [root, ...Array.from(root.querySelectorAll<HTMLElement>('[data-slot]'))]) {
		const slot = element.getAttribute('data-slot') ?? '';
		(found[slot] ??= []).push([...element.classList].sort().join(' '));
	}
	return found;
}

@Component({
	selector: 'hlm-test-questionnaire-old',
	imports: [HlmQuestionnaire1xImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: template('old'),
})
class OldQuestionnaire {
	public readonly items = items;
}

@Component({
	selector: 'hlm-test-questionnaire-next',
	imports: [HlmQuestionnaireImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: template('next'),
})
class NextQuestionnaire {
	public readonly items = items;
}

describe('HlmQuestionnaire (next) against 1.x', () => {
	it('renders the 1.x classes on every data-slot', async () => {
		const view = await render('<hlm-test-questionnaire-old /><hlm-test-questionnaire-next />', {
			imports: [OldQuestionnaire, NextQuestionnaire],
		});
		const oldForm = view.getByTestId('old');
		const nextForm = view.getByTestId('next');
		expect(Object.keys(slots(nextForm)).length).toBeGreaterThan(10);
		expect(slots(nextForm)).toEqual(slots(oldForm));

		const user = userEvent.setup();
		await user.click(screen.getByLabelText('Option A old', { exact: false }));
		await user.click(screen.getByLabelText('Option A next', { exact: false }));
		view.detectChanges();
		expect(slots(nextForm)).toEqual(slots(oldForm));
		expect(nextForm.querySelector('[data-slot="questionnaire-choice-indicator-dot"]')).not.toBeNull();
	});
});

describe('HlmQuestionnaire form id', () => {
	const form = (attributes: string) => `
		<form hlmQuestionnaire data-testid="root" ${attributes}>
			<fieldset hlmQuestionnaireItem name="direction" required>
				<legend hlmQuestionnaireTitle>Direction</legend>
				<div hlmQuestionnaireChoices>
					<label hlmQuestionnaireChoice value="a">Option A</label>
					<input hlmQuestionnaireInput aria-label="Other" />
				</div>
			</fieldset>
		</form>
	`;

	it('keeps the id the form is given [ng-qst-5]', async () => {
		const view = await render(form('id="profile-form"'), { imports: [...HlmQuestionnaireImports] });
		view.detectChanges();
		expect(screen.getByTestId('root').id).toBe('profile-form');
	});

	it('gives a form without an id a generated one [ng-qst-5]', async () => {
		const view = await render(form(''), { imports: [...HlmQuestionnaireImports] });
		view.detectChanges();
		expect(screen.getByTestId('root').id).toMatch(/^brn-questionnaire-/);
	});
});
