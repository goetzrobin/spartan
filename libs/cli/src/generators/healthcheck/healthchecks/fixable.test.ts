import { type Healthcheck, isHealthcheckFixable } from '../healthchecks';

/** `healthcheck`, narrowed to one with a `fix`. Throws when it has none. */
export function fixable(healthcheck: Healthcheck): Extract<Healthcheck, { fix: unknown }> {
	if (!isHealthcheckFixable(healthcheck)) {
		throw new Error(
			`The healthcheck \`${healthcheck.name}\` has no \`fix\`. The spec calls its fix. ` +
				`Fix: add a \`fix\` (and \`prompt\`) to \`${healthcheck.name}\`, or drop the fix step from the spec.`,
		);
	}
	return healthcheck;
}
