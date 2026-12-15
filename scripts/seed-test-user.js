// One year of synthetic data for the dev test user, with cases the owner's synced copy lacks.
// Usage: node scripts/seed-test-user.js [email]   (default prueba@gastar.local)
// The user must already exist (create it with scripts/create-user.js, which sets its password) and its
// email must end in @gastar.local, so this never touches a real account. Each run replaces that user's
// financial data in one transaction; login, sessions and connections are left alone.
// Data: ~580 movements over 7 accounts (ARS and USD, an archived one emptied by a transfer, one unused), 18 categories
// (one archived, two with no kind, a long name), ~3 % monthly inflation, quarterly rent increases ("Antes"), aguinaldo
// in June and December, a running and a finished installment rule, a paused rule, a bill skipped one month, ARS<->USD
// transfers at a rising rate, a dollar sale, USD travel spending, reimbursements, one-peso and 60-character edge
// cases, and an ARS plan with 15 % savings and a USD limit.
import { randomUUID } from 'node:crypto';
import postgres from 'postgres';
import { APP_TZ, LOCAL_EMAIL_DOMAIN } from '../src/lib/shared/runtime.js';

const email = (process.argv[2] || `prueba${LOCAL_EMAIL_DOMAIN}`).trim().toLowerCase();
if (!email.endsWith(LOCAL_EMAIL_DOMAIN)) {
	console.error(`Refusing: the test user's email must end in ${LOCAL_EMAIL_DOMAIN}`);
	process.exit(1);
}
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
	console.error('DATABASE_URL is not set');
	process.exit(1);
}

// Deterministic: every run builds the same year relative to today.
let seed = 20251201;
function rand() {
	seed = (seed + 0x6d2b79f5) | 0;
	let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
	t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
	return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const between = (min, max) => min + Math.floor(rand() * (max - min + 1));
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

// --- Calendar (Buenos Aires) ---
const now = new Date();
const [nowY, nowM, nowD] = new Intl.DateTimeFormat('en-CA', { timeZone: APP_TZ })
	.format(now)
	.split('-')
	.map(Number);
const MONTHS = 12; // 12 full past months plus the current one
/** Calendar year/month (1-12) of `monthsAgo`. */
function ym(monthsAgo) {
	const d = new Date(Date.UTC(nowY, nowM - 1 - monthsAgo, 1));
	return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1 };
}
const monthKey = (monthsAgo) => {
	const { y, m } = ym(monthsAgo);
	return `${y}-${String(m).padStart(2, '0')}`;
};
const daysIn = (monthsAgo) => {
	const { y, m } = ym(monthsAgo);
	return new Date(Date.UTC(y, m, 0)).getUTCDate();
};
/** Buenos Aires midnight of day `day` of `monthsAgo` (movements are date-only); null if in the future. */
function dateOf(monthsAgo, day) {
	const { y, m } = ym(monthsAgo);
	const d = Math.min(day, daysIn(monthsAgo));
	if (monthsAgo === 0 && d > nowD) return null;
	// Argentina has no DST: UTC-3 all year.
	return new Date(
		`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}T00:00:00-03:00`
	);
}
const randomDay = (monthsAgo) => between(1, monthsAgo === 0 ? nowD : daysIn(monthsAgo));

// --- Money helpers (cents). ARS amounts are whole pesos, rates whole pesos x 100. ---
const pesos = (n) => Math.round(n) * 100;
/** ~3 % monthly inflation: a price of `base` pesos 12 months ago, at `monthsAgo`. */
const inflated = (base, monthsAgo) => Math.round(base * 1.03 ** (MONTHS - monthsAgo));
/** ARS per USD x 100 at `monthsAgo`, rising from ~1100 to ~1450. */
const rateAt = (monthsAgo) =>
	(1100 + Math.round((350 * (MONTHS - monthsAgo)) / MONTHS)) * 100 + between(0, 20) * 100;
const arsToUsd = (ars, rate) => Math.floor((ars * 200 + rate) / (2 * rate));
const usdToArs = (usd, rate) => Math.floor((usd * rate * 2 + 100 * 100) / (2 * 100 * 100)) * 100;

// --- Accounts and categories (keys from src/lib/appearance.ts) ---
const accountDefs = {
	bank: {
		name: 'Banco Nación',
		currency: 'ARS',
		initial: pesos(400_000),
		icon: 'bank',
		color: 'blue'
	},
	wallet: { name: 'Ualá', currency: 'ARS', initial: 0, icon: 'phone', color: 'indigo' },
	cash: { name: 'Efectivo', currency: 'ARS', initial: pesos(30_000), icon: 'cash', color: 'ochre' },
	usd: {
		name: 'Dólares ahorro',
		currency: 'USD',
		initial: 3_000_00,
		icon: 'dollar',
		color: 'green'
	},
	usdCash: { name: 'Dólares en mano', currency: 'USD', initial: 0, icon: 'safe', color: 'olive' },
	unused: {
		name: 'Caja de ahorro sin uso',
		currency: 'ARS',
		initial: 0,
		icon: 'piggy-bank',
		color: 'gray'
	},
	old: {
		name: 'Brubank (cerrada)',
		currency: 'ARS',
		initial: pesos(250_000),
		icon: 'card',
		color: 'violet'
	}
};
const categoryDefs = {
	super: { name: 'Supermercado', icon: 'cart', color: 'orange', kind: 'outcome' },
	rent: { name: 'Alquiler', icon: 'home', color: 'violet', kind: 'outcome' },
	hoa: { name: 'Expensas', icon: 'home', color: 'plum', kind: 'outcome' },
	bills: { name: 'Servicios', icon: 'services', color: 'sky', kind: 'outcome' },
	subs: {
		name: 'Suscripciones digitales y streaming',
		icon: 'entertainment',
		color: 'pink',
		kind: 'outcome'
	},
	transport: { name: 'Transporte', icon: 'transport', color: 'amber', kind: 'outcome' },
	car: { name: 'Auto y moto', icon: 'car', color: 'slate', kind: 'outcome' },
	out: { name: 'Salidas', icon: 'food', color: 'red', kind: 'outcome' },
	health: { name: 'Salud', icon: 'health', color: 'green', kind: null }, // outcomes and their reimbursements
	edu: { name: 'Educación', icon: 'education', color: 'teal', kind: 'outcome' },
	clothes: { name: 'Ropa', icon: 'clothing', color: 'brown', kind: 'outcome' },
	pets: { name: 'Mascotas', icon: 'pets', color: 'olive', kind: 'outcome' },
	travel: { name: 'Viajes', icon: 'travel', color: 'sky', kind: 'outcome' },
	gifts: { name: 'Regalos', icon: 'gift', color: 'pink', kind: null },
	salary: { name: 'Sueldo', icon: 'salary', color: 'teal', kind: 'income' },
	freelance: { name: 'Freelance', icon: 'briefcase', color: 'blue', kind: 'income' },
	interest: { name: 'Intereses', icon: 'tag', color: 'gray', kind: 'income' },
	gym: { name: 'Gimnasio (dejé)', icon: 'health', color: 'violet', kind: 'outcome', archived: true }
};
const acc = Object.fromEntries(
	Object.entries(accountDefs).map(([k, a]) => [k, { ...a, id: randomUUID() }])
);
const cat = Object.fromEntries(
	Object.entries(categoryDefs).map(([k, c]) => [k, { ...c, id: randomUUID() }])
);

// --- Recurring rules ---
const rules = [];
function rule(def) {
	const r = {
		id: randomUUID(),
		previous_amount: null,
		archived_at: null,
		ends_month: null,
		...def
	};
	rules.push(r);
	return r;
}

// --- Movements ---
const movements = [];
let userId;
function add(monthsAgo, day, row) {
	const occurredAt = dateOf(monthsAgo, day);
	if (!occurredAt) return null;
	const mv = {
		id: randomUUID(),
		type: 'outcome',
		occurred_at: occurredAt,
		category_id: null,
		destination_account_id: null,
		destination_amount: null,
		exchange_rate: null,
		recurring_id: null,
		...row
	};
	movements.push(mv);
	return mv;
}
const outcome = (m, day, description, a, c, amount, recurring = null) =>
	add(m, day, {
		type: 'outcome',
		description,
		account_id: acc[a].id,
		category_id: cat[c].id,
		amount,
		recurring_id: recurring?.id ?? null
	});
const income = (m, day, description, a, c, amount, recurring = null) =>
	add(m, day, {
		type: 'income',
		description,
		account_id: acc[a].id,
		category_id: cat[c].id,
		amount,
		recurring_id: recurring?.id ?? null
	});
function transfer(m, day, description, from, to, amount) {
	const cross = acc[from].currency !== acc[to].currency;
	const rate = cross ? rateAt(m) : null;
	const destination = !cross
		? amount
		: acc[from].currency === 'ARS'
			? arsToUsd(amount, rate)
			: usdToArs(amount, rate);
	return add(m, day, {
		type: 'transfer',
		description,
		account_id: acc[from].id,
		destination_account_id: acc[to].id,
		amount,
		destination_amount: destination,
		exchange_rate: rate
	});
}

// Rent: adjusted every 3 months (the rule follows the linked charge and keeps the previous amount).
const rentFor = (m) => pesos(450_000 * 1.12 ** Math.floor((MONTHS - m) / 3));
const rentRule = rule({
	type: 'outcome',
	description: 'Alquiler',
	account_id: acc.bank.id,
	category_id: cat.rent.id,
	day_of_month: 1
});
const hoaRule = rule({
	type: 'outcome',
	description: 'Expensas',
	account_id: acc.bank.id,
	category_id: cat.hoa.id,
	day_of_month: 10
});
const salaryRule = rule({
	type: 'income',
	description: 'Sueldo',
	account_id: acc.bank.id,
	category_id: cat.salary.id,
	day_of_month: 5
});
const netflixRule = rule({
	type: 'outcome',
	description: 'Netflix',
	account_id: acc.wallet.id,
	category_id: cat.subs.id,
	day_of_month: 15
});
const icloudRule = rule({
	type: 'outcome',
	description: 'iCloud',
	account_id: acc.usd.id,
	category_id: cat.subs.id,
	day_of_month: 20,
	amount: 2_99
});
const insuranceRule = rule({
	type: 'outcome',
	description: 'Seguro moto',
	account_id: acc.bank.id,
	category_id: cat.car.id,
	day_of_month: 28
});
// Installments: one still running, one already finished.
const fridgeStart = 7;
const fridgeRule = rule({
	type: 'outcome',
	description: 'Heladera 12 cuotas',
	account_id: acc.bank.id,
	category_id: cat.super.id,
	day_of_month: 12,
	amount: pesos(85_000),
	ends_month: monthKey(fridgeStart - 11)
});
const laptopRule = rule({
	type: 'outcome',
	description: 'Notebook 6 cuotas',
	account_id: acc.bank.id,
	category_id: cat.edu.id,
	day_of_month: 8,
	amount: pesos(120_000),
	ends_month: monthKey(3)
});
// Paused rule: the gym was dropped five months ago.
const gymRule = rule({
	type: 'outcome',
	description: 'Gimnasio',
	account_id: acc.cash.id,
	category_id: cat.gym.id,
	day_of_month: 3,
	amount: pesos(28_000)
});

const shops = [
	'Coto',
	'Carrefour',
	'Día',
	'Chino de la esquina',
	'Verdulería',
	'Carnicería',
	'Jumbo'
];
const outings = ['Cena con amigos', 'Café', 'Cine', 'Birra', 'Delivery', 'Heladería', 'Teatro'];

let oldBalance = acc.old.initial;
for (let m = MONTHS; m >= 0; m--) {
	const { m: month } = ym(m);
	const salary = pesos(1_800_000 * 1.03 ** (MONTHS - m));

	income(m, 5, 'Sueldo', 'bank', 'salary', salary, salaryRule);
	// Aguinaldo: half a salary in June and December.
	if (month === 6 || month === 12)
		income(m, month === 6 ? 30 : 18, 'Aguinaldo', 'bank', 'salary', Math.round(salary / 200) * 100);
	income(
		m,
		daysIn(m),
		'Intereses cuenta remunerada',
		'wallet',
		'interest',
		pesos(between(3_000, 9_000))
	);
	if (m % 2 === 0) income(m, 22, 'Cliente exterior', 'usd', 'freelance', between(300, 700) * 100);

	outcome(m, 1, 'Alquiler', 'bank', 'rent', rentFor(m), rentRule);
	outcome(m, 10, 'Expensas', 'bank', 'hoa', pesos(inflated(85_000, m)), hoaRule);
	outcome(m, 8, 'Luz', 'bank', 'bills', pesos(inflated(between(18_000, 40_000), m)));
	outcome(m, 9, 'Internet', 'bank', 'bills', pesos(inflated(25_000, m)));
	if (m !== 4) outcome(m, 11, 'Gas', 'wallet', 'bills', pesos(inflated(between(8_000, 30_000), m))); // one bill skipped
	outcome(m, 15, 'Netflix', 'wallet', 'subs', pesos(inflated(9_000, m)), netflixRule);
	outcome(m, 20, 'iCloud', 'usd', 'subs', 2_99, icloudRule);
	if (m < 9)
		outcome(m, 28, 'Seguro moto', 'bank', 'car', pesos(inflated(22_000, m)), insuranceRule);
	if (m <= fridgeStart && m > fridgeStart - 12)
		outcome(m, 12, 'Heladera cuota', 'bank', 'super', pesos(85_000), fridgeRule);
	if (m >= 3 && m <= 8) outcome(m, 8, 'Notebook cuota', 'bank', 'edu', pesos(120_000), laptopRule);
	if (m > 5) outcome(m, 3, 'Gimnasio', 'cash', 'gym', pesos(28_000), gymRule);
	outcome(m, 4, 'Cuota curso de inglés', 'bank', 'edu', pesos(inflated(45_000, m)));

	for (let i = between(8, 12); i > 0; i--)
		outcome(
			m,
			randomDay(m),
			pick(shops),
			pick(['bank', 'wallet', 'cash']),
			'super',
			pesos(inflated(between(5_000, 60_000), m))
		);
	for (let i = 10; i > 0; i--)
		outcome(
			m,
			randomDay(m),
			pick(['SUBE', 'Uber', 'Taxi', 'Nafta']),
			pick(['wallet', 'cash']),
			'transport',
			pesos(inflated(between(1_500, 12_000), m))
		);
	for (let i = between(4, 8); i > 0; i--)
		outcome(
			m,
			randomDay(m),
			pick(outings),
			pick(['wallet', 'cash', 'bank']),
			'out',
			pesos(inflated(between(6_000, 45_000), m))
		);
	outcome(m, randomDay(m), 'Alimento balanceado', 'wallet', 'pets', pesos(inflated(28_000, m)));
	if (m % 3 === 1)
		outcome(m, randomDay(m), 'Veterinaria', 'bank', 'pets', pesos(inflated(35_000, m)));
	if (m % 4 === 2)
		outcome(
			m,
			randomDay(m),
			pick(['Zapatillas', 'Campera', 'Jean']),
			'bank',
			'clothes',
			pesos(inflated(between(40_000, 150_000), m))
		);

	// Health with a later reimbursement in the same category (netted in the plan).
	if (m % 2 === 1) {
		const visit = pesos(inflated(60_000, m));
		outcome(m, 6, 'Consulta traumatólogo', 'bank', 'health', visit);
		income(m, 24, 'Reintegro prepaga', 'bank', 'health', Math.round((visit * 0.7) / 100) * 100);
	}

	// Transfers: same currency, ARS -> USD at the month's rate, cash withdrawals.
	transfer(m, 6, 'Carga Ualá', 'bank', 'wallet', pesos(inflated(350_000, m)));
	transfer(m, 7, 'Retiro cajero', 'bank', 'cash', pesos(inflated(between(220, 300) * 1_000, m)));
	transfer(m, 13, 'Compra dólar MEP', 'bank', 'usd', pesos(between(150, 300) * 1_000));

	// Old account: spent for three months, emptied into the bank, then archived.
	if (m > MONTHS - 3) {
		for (let i = 3; i > 0; i--) {
			const amount = pesos(between(5_000, 30_000));
			outcome(m, randomDay(m), pick(shops), 'old', 'super', amount);
			oldBalance -= amount;
		}
	} else if (m === MONTHS - 3) {
		transfer(m, 2, 'Cierre Brubank', 'old', 'bank', oldBalance);
	}
}

// One-off cases.
const vacation = ym(0).m - 1; // months ago of the last January (0 in January)
transfer(vacation + 1, 20, 'Dólares para el viaje', 'usd', 'usdCash', 1_500_00);
outcome(vacation, 8, 'Hotel Florianópolis', 'usdCash', 'travel', 640_00);
outcome(vacation, 9, 'Excursión en barco', 'usdCash', 'travel', 85_50);
outcome(vacation, 12, 'Cenas del viaje', 'usdCash', 'travel', 312_75);
outcome(vacation, 2, 'Pasajes Aerolíneas', 'bank', 'travel', pesos(980_000));
// Big purchase paid by selling dollars (USD -> ARS).
transfer(6, 14, 'Venta de dólares', 'usd', 'bank', 3_500_00);
outcome(6, 16, 'Moto usada', 'bank', 'car', pesos(4_500_000));
// Extremes and edge text.
outcome(2, 17, 'Chicle', 'cash', 'super', pesos(1));
outcome(
	5,
	21,
	'Compra con una descripción larga de justo sesenta caracteres',
	'bank',
	'super',
	pesos(12_345)
);
income(9, 14, 'Regalo 🎁 de cumpleaños de la abuela', 'cash', 'gifts', pesos(50_000));
outcome(9, 15, 'Regalo cumple mamá', 'bank', 'gifts', pesos(inflated(60_000, 9)));

// Rule amounts: rules that follow their charges carry the latest one, with the previous amount.
const linked = (r) =>
	movements.filter((x) => x.recurring_id === r.id).sort((a, b) => a.occurred_at - b.occurred_at);
for (const r of [rentRule, hoaRule, netflixRule, insuranceRule]) {
	const list = linked(r);
	const last = list.at(-1)?.amount;
	const prev = list.findLast((x) => x.amount !== last)?.amount ?? null;
	r.amount = last;
	r.previous_amount = prev;
}
salaryRule.amount = linked(salaryRule).at(-1).amount; // income rules never change from a link
gymRule.archived_at = dateOf(5, 1);
for (const r of rules) if (!r.amount) throw new Error(`rule without amount: ${r.description}`);

const sql = postgres(databaseUrl, { max: 1 });
try {
	await sql.begin(async (tx) => {
		const [found] = await tx`select id from "user" where email = ${email}`;
		if (!found) throw new Error(`no user ${email}: create it first with scripts/create-user.js`);
		userId = found.id;

		// Replace this user's financial data (FK-safe order); auth rows and connections stay.
		await tx`delete from movements where user_id = ${userId}`;
		await tx`delete from plan_category_limits where plan_id in (select id from spending_plans where user_id = ${userId})`;
		await tx`delete from spending_plans where user_id = ${userId}`;
		await tx`delete from recurring_movements where user_id = ${userId}`;
		await tx`delete from import_items where user_id = ${userId}`;
		await tx`delete from import_rules where user_id = ${userId}`;
		await tx`delete from mp_sync_state where account_id in (select id from financial_accounts where owner_id = ${userId})`;
		await tx`update mp_connections set account_id = null where user_id = ${userId}`;
		await tx`delete from galicia_connections where user_id = ${userId}`;
		await tx`delete from categories where user_id = ${userId}`;
		await tx`delete from financial_accounts where owner_id = ${userId}`;

		const created = dateOf(MONTHS, 1);
		await tx`insert into financial_accounts ${tx(
			Object.values(acc).map((a) => ({
				id: a.id,
				owner_id: userId,
				name: a.name,
				currency: a.currency,
				initial_balance: a.initial,
				icon: a.icon,
				color: a.color,
				archived_at: a === acc.old ? dateOf(MONTHS - 3, 3) : null,
				created_at: created
			}))
		)}`;
		await tx`insert into categories ${tx(
			Object.values(cat).map((c) => ({
				id: c.id,
				user_id: userId,
				name: c.name,
				color: c.color,
				icon: c.icon,
				kind: c.kind,
				archived_at: c.archived ? dateOf(5, 1) : null,
				created_at: created
			}))
		)}`;
		await tx`insert into recurring_movements ${tx(
			rules.map((r) => ({ ...r, user_id: userId })),
			'id',
			'user_id',
			'type',
			'description',
			'amount',
			'account_id',
			'category_id',
			'day_of_month',
			'previous_amount',
			'archived_at',
			'ends_month'
		)}`;
		const rows = movements.map((x) => ({ ...x, user_id: userId, created_at: x.occurred_at }));
		const cols = [
			'id',
			'user_id',
			'type',
			'occurred_at',
			'description',
			'amount',
			'account_id',
			'category_id',
			'destination_account_id',
			'destination_amount',
			'exchange_rate',
			'recurring_id',
			'created_at'
		];
		for (let i = 0; i < rows.length; i += 500)
			await tx`insert into movements ${tx(rows.slice(i, i + 500), ...cols)}`;

		// ARS plan for every month: 15 % savings; Salidas tight (usually over), a USD limit for travel.
		const planId = randomUUID();
		await tx`
			insert into spending_plans (id, user_id, currency, savings, savings_percent, month)
			values (${planId}, ${userId}, 'ARS', 0, 1500, null)
		`;
		await tx`
			insert into plan_category_limits (plan_id, category_id, amount, currency)
			values (${planId}, ${cat.super.id}, ${pesos(450_000)}, 'ARS'),
				(${planId}, ${cat.out.id}, ${pesos(60_000)}, 'ARS'),
				(${planId}, ${cat.transport.id}, ${pesos(90_000)}, 'ARS'),
				(${planId}, ${cat.travel.id}, ${1_000_00}, 'USD')
		`;

		// Sanity: no account but the archived one may end negative.
		const balances = await tx`
			select a.name, a.initial_balance
				+ coalesce((select sum(case when m.type = 'income' then m.amount when m.type = 'outcome' then -m.amount else -m.amount end)
					from movements m where m.account_id = a.id), 0)
				+ coalesce((select sum(m.destination_amount) from movements m where m.destination_account_id = a.id), 0) as balance
			from financial_accounts a where a.owner_id = ${userId}`;
		for (const b of balances)
			if (Number(b.balance) < 0) throw new Error(`negative balance in ${b.name}: ${b.balance}`);
	});
	const n = (t) => movements.filter((x) => x.type === t).length;
	console.log(
		`Seeded ${email}: ${Object.keys(acc).length} accounts, ${Object.keys(cat).length} categories, ${rules.length} rules, ` +
			`${movements.length} movements (${n('income')} income, ${n('outcome')} outcome, ${n('transfer')} transfer) ` +
			`from ${monthKey(MONTHS)} to ${monthKey(0)}.`
	);
} catch (err) {
	console.error('Failed to seed the test user:', err.message);
	process.exitCode = 1;
} finally {
	await sql.end();
}
