import { es } from '#lib/copy/es.ts';
import { PRIMARY_HEX } from '#lib/theme.ts';

type Template = { subject: string; text: string; html: string };

// Inline styles: email clients ignore <style> blocks and CSS variables.
const CONTAINER_STYLE = 'font-family:system-ui,sans-serif;max-width:480px';
/* eslint-disable gastar/no-raw-color -- email clients ignore CSS variables */
const BUTTON_STYLE = `display:inline-block;padding:10px 18px;background:${PRIMARY_HEX};color:#fff;border-radius:8px;text-decoration:none`;
/* eslint-enable gastar/no-raw-color */

function esc(s: string): string {
	return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function layout(
	name: string,
	body: string,
	links: [label: string, url: string][]
): Template['html'] {
	const buttons = links
		.map(([label, url]) => `<p><a href="${esc(url)}" style="${BUTTON_STYLE}">${esc(label)}</a></p>`)
		.join('');
	return `<div style="${CONTAINER_STYLE}"><p>${esc(es.emails.greeting(name))}</p><p>${body}</p>${buttons}</div>`;
}

export function verifyEmail(name: string, link: string): Template {
	const c = es.emails.verify;
	return {
		subject: c.subject,
		text: `${es.emails.greeting(name)}\n\n${c.intro}:\n${link}\n\n${c.expires} ${c.ignore}`,
		html: layout(name, `${c.intro}. ${c.expires} ${c.ignore}`, [[c.button, link]])
	};
}

export function resetPassword(name: string, link: string): Template {
	const c = es.emails.reset;
	return {
		subject: c.subject,
		text: `${es.emails.greeting(name)}\n\n${c.intro}:\n${link}\n\n${c.expires} ${c.ignore}`,
		html: layout(name, `${c.intro}. ${c.expires} ${c.ignore}`, [[c.button, link]])
	};
}

export function existingAccount(name: string, loginLink: string, forgotLink: string): Template {
	const c = es.emails.existing;
	return {
		subject: c.subject,
		text: `${es.emails.greeting(name)}\n\n${c.body}\n${c.loginPrompt}: ${loginLink}\n${c.forgotPrompt}: ${forgotLink}`,
		html: layout(name, c.body, [
			[c.loginButton, loginLink],
			[c.forgotButton, forgotLink]
		])
	};
}
