(globalThis as any).$localize = (parts: string[], ...values: string[]) =>
	parts.map((p, i) => (i ? values[i - 1] : '') + p.replace(/^:[^:]*:/, '')).join('');
