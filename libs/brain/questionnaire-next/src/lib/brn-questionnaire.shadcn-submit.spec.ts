import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { render } from '@testing-library/angular';
import { BrnQuestionnaireImports } from '../index';
import { byTestId, choiceInput, choose, click, renderQuestionnaire, settle } from './brn-questionnaire-testing.test';

const item = (name: string) => byTestId<HTMLFieldSetElement>(name);

async function submit(): Promise<void> {
	byTestId('root').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
	await settle();
}

@Component({
	imports: [BrnQuestionnaireImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnQuestionnaire data-testid="root" [formGroup]="group" (ngSubmit)="submits.push('ngSubmit')">
			<fieldset brnQuestionnaireItem name="scope" required data-testid="scope">
				<label brnQuestionnaireChoice value="a"><input brnQuestionnaireChoiceInput /></label>
			</fieldset>
		</form>
	`,
})
class ReactiveHost {
	public readonly group = new FormGroup({});
	public readonly submits: string[] = [];
}

describe('BrnQuestionnaire (shadcn item names and submission)', () => {
	it('reports item names without navigation details [qst-22]', async () => {
		const changes: string[] = [];
		await renderQuestionnaire(undefined, { itemChanged: (name) => changes.push(name) });
		await choose('scope-delegation');

		expect(item('scope').hasAttribute('name')).toBe(false);
		expect(choiceInput('scope-delegation').name).toBe('scope');

		await click(byTestId('next'));
		await click(byTestId('previous'));
		expect(changes).toEqual(['detail', 'scope']);
	});

	it('validates unanswered items on native form submission [qst-35]', async () => {
		const prevented: boolean[] = [];
		await renderQuestionnaire(undefined, { submitted: (event) => prevented.push(event.defaultPrevented) });
		expect(item('scope')).toHaveAttribute('aria-describedby', 'scope-description');

		await submit();

		expect(prevented).toEqual([true]);
		expect(item('scope')).toHaveAttribute('aria-invalid', 'true');
		expect(item('scope')).toHaveAttribute('aria-describedby', 'scope-description scope-error-message');
		expect(byTestId('scope-error').hidden).toBe(false);
		expect(document.activeElement).toBe(choiceInput('scope-delegation'));
	});

	it('leaves the submission of a reactive form to Angular when an item is unanswered', async () => {
		const view = await render(ReactiveHost);
		await settle();

		await submit();

		expect(item('scope')).toHaveAttribute('aria-invalid', 'true');
		expect(view.fixture.componentInstance.submits).toEqual(['ngSubmit']);
	});
});
