import {
	DESCRIPTION_MAX_LENGTH,
	NAME_MAX_LENGTH,
	PASSWORD_MIN_LENGTH,
	RESET_PASSWORD_TOKEN_TTL_S,
	USER_NAME_MAX_LENGTH,
	VERIFY_EMAIL_TOKEN_TTL_S
} from '../constants.ts';
import type { Currency } from '../money.ts';

/** The product name, written once; titles and sentences interpolate it. */
const appName = 'Gastar';
/** A browser tab title: "Movimientos · Gastar". */
const docTitle = (t: string) => `${t} · ${appName}`;

/** The word for n (es-AR: singular only for 1). */
export const plural = (n: number, one: string, other: string): string => (n === 1 ? one : other);

/** "3 cuentas". */
const countOf = (n: number, one: string, other: string): string => `${n} ${plural(n, one, other)}`;

/** Amounts arrive formatted (formatMoney); the catalogue never formats. */
type FormattedAmount = string;

const common = {
	tooManyAttempts: (when: 'minuto' | 'rato') =>
		`Demasiados intentos. Probá de nuevo en un ${when}.`,
	fields: {
		/** "La descripción puede tener hasta 60 caracteres." style message. */
		tooLong: (subject: string, max: number) => `${subject} puede tener hasta ${max} caracteres.`,
		/** An account's or category's name. */
		nameLong: `El nombre puede tener hasta ${NAME_MAX_LENGTH} caracteres.`,
		passwordMin: `Mínimo ${PASSWORD_MIN_LENGTH} caracteres`,
		invalidEmail: 'Email inválido.',
		nameMissing: 'Falta el nombre.',
		nameTooLong: `Usá un nombre de hasta ${USER_NAME_MAX_LENGTH} caracteres.`,
		enterName: 'Ingresá un nombre.',
		pickColor: 'Elegí un color.',
		pickIcon: 'Elegí un ícono.',
		pickCurrency: 'Elegí una moneda.',
		invalidCurrency: 'Moneda inválida.',
		pickAccount: 'Elegí la cuenta.',
		pickType: 'Elegí un tipo.',
		pickActiveAccount: 'Elegí una cuenta activa.',
		pickActiveCategory: 'Elegí una categoría activa.',
		pickValidCategory: 'Elegí una categoría válida.'
	},
	/** Spanish plural name used in running copy ("en pesos", "en dólares"). */
	currencyName: { ARS: 'pesos', USD: 'dólares' },
	/** Capitalised name used as a label (pickers, tabs, group headings, detail rows). */
	currencyLabel: { ARS: 'Pesos', USD: 'Dólares' },
	amount: {
		arsWhole: 'Los montos en pesos van sin decimales.',
		example: '(ej.: 1.234 en pesos o 1.234,56 en dólares)'
	}
} as const;

/** A link lifetime in whole hours: "1 hora", "24 horas". */
const linkLifetime = (seconds: number): string => {
	const hours = Math.round(seconds / 3600);
	return `${hours} ${plural(hours, 'hora', 'horas')}`;
};

const auth = {
	titles: {
		login: docTitle('Ingresar'),
		signup: docTitle('Crear cuenta'),
		forgot: docTitle('Recuperar contraseña'),
		reset: docTitle('Nueva contraseña'),
		expired: docTitle('Enlace vencido')
	},
	tabs: { label: 'Acceso', login: 'Ingresar', signup: 'Crear cuenta' },
	fields: { email: 'Email', password: 'Contraseña', name: 'Nombre' },
	login: {
		badCredentials: 'Email o contraseña incorrectos.',
		submit: 'Ingresar',
		forgot: 'Olvidé mi contraseña',
		resetDone: 'Contraseña actualizada.'
	},
	google: {
		continue: 'Continuar con Google',
		or: 'o',
		notLinked:
			'Ya hay una cuenta con ese email sin verificar. Entrá con tu contraseña y verificá el email.',
		denied: 'Cancelaste el ingreso con Google.',
		failed: 'No pudimos entrar con Google. Probá de nuevo.'
	},
	signup: {
		submit: 'Crear cuenta',
		closed: 'Por ahora no estamos abriendo cuentas nuevas. Si ya tenés una, ingresá.'
	},
	forgot: {
		title: 'Recuperar contraseña',
		body: 'Te mandamos un enlace por email.',
		submit: 'Enviar enlace'
	},
	reset: { title: 'Nueva contraseña', submit: 'Guardar contraseña' },
	/** `before` + the email (rendered in bold) + `after`. */
	checkEmail: {
		title: 'Revisá tu email',
		verify: {
			before: 'Te mandamos un enlace a ',
			after: `. Vence en ${linkLifetime(VERIFY_EMAIL_TOKEN_TTL_S)}.`
		},
		reset: {
			before: 'Si hay una cuenta con ',
			after: `, te mandamos un enlace. Vence en ${linkLifetime(RESET_PASSWORD_TOKEN_TTL_S)}.`
		},
		toLogin: 'Ir a Ingresar',
		resend: 'Reenviar',
		resendIn: (clock: string) => `Reenviar en ${clock}`,
		resent: 'Enviamos otro enlace.'
	},
	expired: {
		title: 'Enlace vencido',
		reset: 'Pedí uno nuevo.',
		verify: 'Pedí uno nuevo.',
		again: 'Pedir otro',
		toLogin: 'Ir a Ingresar'
	}
} as const;

const movements = {
	title: 'Movimientos',
	search: 'Buscar',
	all: 'Todas',
	clearFilters: 'Limpiar filtros',
	pagerLabel: 'Paginación',
	/** Screen-reader label of a day's net total. */
	dayNet: 'Total del día',
	upcoming: 'Próximos',
	upcomingNet: 'Total de los próximos',
	/** Filter segments. */
	typeLabels: { all: 'Todos', income: 'Ingresos', outcome: 'Gastos', transfer: 'Transf.' },
	/** The form's type switch. */
	types: { outcome: 'Gasto', income: 'Ingreso', transfer: 'Transf.' },
	empty: {
		noMore: 'Sin más movimientos.',
		firstPage: 'Ir a la primera página',
		none: 'Sin movimientos.',
		noResults: 'Sin resultados.'
	},
	pager: { newer: 'Más recientes', older: 'Más antiguos' },
	count: ['movimiento', 'movimientos'] as const,
	delete: {
		title: '¿Eliminar este movimiento?'
	},
	toasts: {
		saved: 'Guardado.',
		/** A new movement saved from the + drawer. */
		created: 'Movimiento guardado.',
		saveFailed: 'No se pudo guardar el movimiento.'
	},
	description: 'Descripción',
	date: 'Fecha',
	repeat: 'Repetir todos los meses',
	none: 'Ninguno',
	from: 'Desde',
	to: 'Hacia',
	detailTitle: 'Movimiento',
	choose: 'Elegir',
	needOtherAccount: 'Necesitás otra cuenta para transferir.',
	rate: 'Cotización',
	ratePrefix: 'US$1 = $',
	atDestination: 'En destino',
	errors: {
		type: 'Elegí un tipo de movimiento.',
		date: 'Ingresá una fecha válida.',
		descEmpty: 'Ingresá una descripción.',
		descLong: `La descripción puede tener hasta ${DESCRIPTION_MAX_LENGTH} caracteres.`,
		amount: `Ingresá un monto mayor a cero ${common.amount.example}.`,
		account: 'Elegí una cuenta.',
		archivedAccount: 'Esa cuenta está archivada. Elegí otra.',
		destination: 'Elegí la cuenta de destino.',
		sameAccount: 'Elegí una cuenta distinta de la de origen.',
		rate: 'Ingresá la cotización (US$1 = $X) en pesos enteros y mayor a cero.',
		zero: 'El monto convertido da 0. Revisá el monto o la cotización.',
		overflow: 'El monto convertido es demasiado grande.',
		category: 'Elegí una categoría.',
		archivedCategory: 'Esa categoría está archivada. Elegí otra.',
		kindMismatch: {
			income: 'Esa categoría es de ingresos. Elegí otra.',
			outcome: 'Esa categoría es de gastos. Elegí otra.'
		},
		notFound: 'Movimiento no encontrado.',
		unavailable: 'La cuenta o la categoría ya no está disponible.',
		recurringInvalid: 'Elegí un pago fijo válido.',
		recurringTaken: 'Ese pago fijo no está disponible o ya tiene un movimiento ese mes.'
	}
} as const;

const accounts = {
	title: 'Cuentas',
	new: 'Nueva cuenta',
	create: 'Crear cuenta',
	search: 'Buscar cuenta',
	balance: 'Saldo',
	initialBalance: 'Saldo inicial',
	currency: { ARS: 'Pesos', USD: 'Dólares' } satisfies Record<Currency, string>,
	archived: 'Archivada',
	bothCurrencies: 'Ambas',
	noun: ['cuenta', 'cuentas'] as const,
	empty: 'Todavía no tenés cuentas. Creá la primera para empezar a registrar tus movimientos.',
	noMatch: 'No hay cuentas que coincidan con los filtros.',
	noAccounts: 'Necesitás al menos una cuenta para registrar movimientos.',
	archiveTitle: '¿Archivar esta cuenta?',
	deleteTitle: '¿Eliminar esta cuenta?',
	archivedNote: 'No aparece al registrar movimientos.',
	/** Card purchases the bank has not debited yet, in the account's detail. */
	card: {
		pending: 'Tarjeta sin debitar',
		bank: 'En el banco deberías ver',
		statement: (network: string) => `Resumen de ${network}`,
		due: (day: string) => `Vence el ${day}`,
		pay: 'Ya lo pagué',
		payHint: (network: string, day: string) => `${network}, vence el ${day}`,
		paid: 'Pagado',
		undoPaid: (network: string) => `Deshacer el pago del resumen de ${network}`,
		upload: 'Subí el último resumen',
		uploadHint: (networks: string[]) => `De ${networks.join(' y ')}`,
		notFound: 'Resumen no encontrado.',
		failed: 'No se pudo guardar. Probá de nuevo.'
	},
	/** The balance adjustment drawer, inside the account's detail. */
	adjust: {
		title: 'Ajustar saldo',
		amount: '¿Cuánto hay?',
		outcome: (amount: FormattedAmount) => `Se registra un gasto de ${amount}.`,
		income: (amount: FormattedAmount) => `Se registra un ingreso de ${amount}.`,
		same: 'El saldo ya coincide.',
		archived: 'Esta cuenta está archivada.',
		cardNote: 'Los consumos de tarjeta ya están descontados, aunque el banco no los haya debitado.',
		cardPendingNote: (amount: FormattedAmount) =>
			`Hay ${amount} de tarjeta sin debitar, ya descontados del saldo. Restalos de lo que ves en el banco.`,
		/** The description of the movement it creates. */
		description: 'Ajuste de saldo'
	},
	errors: {
		notFound: 'Cuenta no encontrada.',
		deleteReferenced: 'Esta cuenta tiene movimientos. Podés archivarla.',
		initialBalance: `Ingresá un monto válido ${common.amount.example}.`
	}
} as const;

const categories = {
	title: 'Categorías',
	new: 'Nueva categoría',
	/** Field label and accessible name of the list's search ("Buscar" is the visible default). */
	search: 'Buscar categoría',
	all: 'Todas',
	bothCurrencies: 'Ambas',
	noun: ['categoría', 'categorías'] as const,
	create: 'Crear categoría',
	empty: 'Todavía no tenés categorías. Creá la primera para clasificar tus movimientos.',
	noMatch: 'No hay categorías que coincidan con la búsqueda.',
	/** The detail's hero. */
	hero: { label: 'Resumen del mes', empty: 'Sin movimientos en este mes.' },
	/** Sentence case: SectionLabel uppercases. */
	groups: { outcome: 'Gastos', income: 'Ingresos', both: 'Ambos' },
	kind: {
		title: 'Se usa para',
		both: 'Ambos'
	},
	errors: {
		notFound: 'Categoría no encontrada.',
		duplicateName: 'Ya tenés una categoría con ese nombre.',
		deleteReferenced: 'Esta categoría tiene movimientos. Podés archivarla.',
		kindLocked: 'Tiene movimientos, solo se puede cambiar a Ambos.'
	}
} as const;

const plan = {
	title: 'Plan',
	saved: 'Plan guardado.',
	noAccounts: 'No tenés cuentas.',
	createAccount: 'Crear cuenta',
	available: 'Disponible',
	/** The month's income: the fixed incomes, or what came in when it is more. */
	income: 'Ingresos',
	/** The Ingresos tile's caption when more came in than planned; the amount arrives formatted. */
	plannedIncome: (amount: FormattedAmount) => `Fijos ${amount}`,
	/** All active fixed payments of the month (the wizard's summary). */
	bills: 'Pagos fijos',
	/** The /plan tile: fixed payments not paid yet this month (Inicio's tile shows paid of total). */
	pendingBills: 'Por pagar',
	spent: 'Gastado',
	/** The dollar tile: the rate of the last ARS↔USD operation, and its day (shortDay). */
	dollar: 'Dólar',
	/** The day never breaks across lines. */
	dollarFrom: (day: string) => `Última operación · ${day.replaceAll(' ', '\u00a0')}`,
	/** The note when USD items exist but there is no rate to convert them. */
	missingRate: 'Sin cotización: lo que está en dólares no se suma a los totales.',
	noPlan: {
		ended: (monthName: string) => `Tu plan de ${monthName} terminó.`,
		title: 'Sin plan',
		create: 'Crear plan'
	},
	delete: {
		action: 'Eliminar plan',
		title: '¿Eliminar este plan?',
		body: 'Se borran el plan y sus límites. Tus ingresos y pagos fijos se mantienen.'
	},
	errors: {
		notFound: 'Plan no encontrado.',
		limitNotFound: 'Límite no encontrado.',
		recurringNotFound: 'Movimiento fijo no encontrado.',
		limit: 'Ingresá un límite válido.',
		savingsPercent: 'Ingresá un porcentaje entre 0 y 100.',
		savingsAmount: 'Ingresá un monto de ahorro válido.',
		savingsAmountWhole: `Revisá “Monto a ahorrar”: ${common.amount.arsWhole}`
	},
	/** The /plan status pill. */
	status: {
		ok: 'Vas bien',
		over: 'Te pasaste',
		limitsOver: (n: number) => countOf(n, 'límite pasado', 'límites pasados')
	},
	savings: {
		title: 'Ahorro',
		drawerTitle: (monthName: string) => `Ahorro de ${monthName}`,
		/** The drawer's unit switch. */
		amount: 'Monto',
		percent: '% del ingreso',
		/** The wizard's Ahorro list. */
		none: 'Nada',
		preset: (n: number) => `${n} %`,
		other: 'Otro',
		unit: 'Unidad'
	},
	/** The plan wizard (/plan/setup). */
	setup: {
		title: 'Crear plan',
		/** Each step's question, in step order (the last one titles the summary). */
		questions: [
			'¿Cuánto cobrás por mes?',
			'¿Qué pagos fijos tenés?',
			'¿Cuánto querés ahorrar?',
			'¿Dónde querés cuidar el gasto?',
			'Tu plan'
		],
		steps: 'Pasos',
		progress: (step: number, total: number) => `Plan · paso ${step} de ${total}`,
		prev: 'Atrás',
		next: 'Siguiente',
		total: 'Total',
		suggestionsTitle: 'Detectamos que se repiten',
		suggestionsHint: 'Tocá uno para agregarlo como pago fijo.',
		useSuggested: 'Usar sugeridos',
		/** "Tu plan para noviembre". */
		summaryTitle: (title: string, monthName: string) => `${title} para ${monthName}`,
		limitOf: (name: string) => `Límite · ${name}`,
		noLimits: 'Sin límites',
		forSpending: 'Para gastar',
		overBudget: 'Tus pagos y ahorro superan tus ingresos.',
		repeat: 'Usar este plan todos los meses',
		repeatOn: 'El plan se repite cada mes con tus ingresos y pagos fijos.',
		repeatOff: (monthName: string) => `El plan vale solo para ${monthName}.`
	},
	limits: {
		title: 'Límites',
		new: 'Nuevo límite',
		meterLabel: (name: string) => `Límite de ${name}`,
		meterValue: (spent: string, limit: string) => `${spent} de ${limit}`,
		empty: 'Sin límites.',
		/** The detail's "de {limit}" line; the amount arrives formatted. */
		of: (limit: FormattedAmount) => `de ${limit}`,
		/** The Usar promedio row's label; its amount is the trailing value. */
		average: 'Usar promedio',
		pick: 'Elegir',
		allUsed: 'Todas tus categorías de gasto ya tienen un límite.',
		delete: {
			title: '¿Eliminar este límite?'
		}
	},
	recurring: {
		noRate: 'Sin cotización',
		meta: (day: number, detail: string) => `Día ${day} · ${detail}`,
		/** An installment payment's last month, e.g. "mar 2027". */
		until: (month: string) => `hasta ${month}`,
		incomeTitle: 'Ingresos fijos',
		outcomeTitle: 'Pagos fijos',
		inactiveTitle: 'Inactivos',
		noIncomes: 'Sin ingresos fijos.',
		noOutcomes: 'Sin pagos fijos.',
		newIncome: 'Nuevo ingreso fijo',
		newOutcome: 'Nuevo pago fijo',
		/** A rule's state this month, with its due day. */
		due: {
			income: (day: number) => `Cobrado · día ${day}`,
			outcome: (day: number) => `Pagado · día ${day}`,
			pending: (day: number) => `Pendiente · día ${day}`
		},
		/** The form's type switch. */
		typeOutcome: 'Pago',
		typeIncome: 'Ingreso',
		noAccounts: 'Todavía no tenés cuentas.',
		previous: (amount: FormattedAmount) => `Antes ${amount}`,
		lastInstallment: 'Última cuota',
		/** Why a rule is inactive. */
		deactivated: 'Desactivado',
		accountArchived: 'Cuenta archivada',
		categoryArchived: 'Categoría archivada',
		ended: 'Terminado'
	},
	/** The months after the current one; each row's amount is what is left free. */
	upcoming: {
		title: 'Próximos meses',
		note: 'A montos de hoy',
		bills: (amount: FormattedAmount) => `Pagos ${amount}`,
		installments: (amount: FormattedAmount) => `Cuotas ${amount}`
	}
} as const;

const notifications = {
	title: 'Avisos',
	empty: 'Todo en orden',
	/** Amount arrives formatted. */
	limit: (amount: FormattedAmount) => `Límite ${amount}`,
	planAvailable: 'Gastos sobre lo disponible',
	planIncome: 'Ahorro y pagos fijos sobre tus ingresos',
	planFast: 'Gastando rápido'
} as const;

const imports = {
	/** The name of each import source (keys match SOURCE in src/lib/imports.ts). */
	sourceLabels: {
		mercadoPago: 'Mercado Pago',
		galiciaVisa: 'Galicia Visa',
		galiciaMastercard: 'Galicia Mastercard',
		visaDebit: 'Visa Débito'
	},
	/** The title of an imported movement by kind (Mercado Pago). */
	kindTitles: {
		received: 'Transferencia recibida',
		payment: 'Pago',
		refund: 'Devolución',
		yield: 'Rendimientos',
		payout: 'Transferencia o retiro',
		merchantPayout: 'Pago en comercio',
		accountFund: 'Ingreso de dinero'
	},
	/** Pendientes (/imports). */
	inbox: {
		title: 'Pendientes',
		sync: 'Sincronizar',
		reconnect: 'Reconectar',
		syncing: 'Sincronizando…',
		neverSynced: 'Todavía no se sincronizó',
		reconnectMp: 'Hay que volver a vincular Mercado Pago.',
		syncFailed: (error: string) => `No se pudo sincronizar (${error})`,
		gmailSyncFailed: (error: string) => `No se pudo sincronizar Gmail (${error})`,
		done: (newLabel: string, autoLabel: string | null) =>
			`Listo. ${newLabel}${autoLabel ? `, ${autoLabel}` : ''}.`,
		newLabel: (n: number) =>
			n === 0 ? 'Sin movimientos nuevos' : countOf(n, 'movimiento nuevo', 'movimientos nuevos'),
		/** Toast and status sentences: "aprobados automáticamente". */
		autoLabel: (n: number) => countOf(n, 'aprobado automáticamente', 'aprobados automáticamente'),
		uploadMessage: (newLabel: string, autoLabel: string | null) =>
			`${newLabel}${autoLabel ? `, ${autoLabel}` : ''}.`,
		approved: 'Movimiento aprobado.',
		rejected: 'Movimiento descartado.',
		kept: 'Listo.',
		bulkApproved: (n: number) =>
			n === 1 ? 'Se aprobó 1 movimiento.' : `Se aprobaron ${n} movimientos.`,
		bulkSkipped: (n: number) => (n === 1 ? '1 quedó pendiente.' : `${n} quedaron pendientes.`),
		cardsLabel: 'Tarjetas por definir',
		/** "Visa ••4821". */
		cardTitle: (network: string, last4: string) => `${network} ••${last4}`,
		pickCard: 'Elegir',
		unmatched: 'No está en el resumen',
		discard: 'Descartar',
		keep: 'Dejar',
		/** "Descartar" or "Dejar" of an alert missing from its statement failed. */
		unmatchedFailed: { discard: 'No se pudo descartar.', keep: 'No se pudo guardar.' },
		alreadyReviewed: 'Ese movimiento ya fue revisado.',
		approve: 'Aprobar',
		cuotas: (n: number, amount: FormattedAmount) => `${n} cuotas de ${amount}`,
		approveSuggested: (n: number) => `Aprobar ${countOf(n, 'sugerido', 'sugeridos')}`,
		approveSuggestedTitle: (n: number) =>
			`¿Aprobar ${countOf(n, 'movimiento sugerido', 'movimientos sugeridos')}?`,
		approveSuggestedBody:
			'Se crean con la categoría o cuenta sugerida. Los que no tienen sugerencia quedan para revisar.',
		empty: 'No hay movimientos para revisar.',
		/** Relative time of the last sync. */
		ago: {
			now: 'Recién',
			min: (n: number) => `Hace ${n} min`,
			hour: (n: number) => `Hace ${n} h`,
			day: (n: number) => `Hace ${n} d`
		}
	},
	/** Pendientes' "Aprobados solos" section. */
	auto: {
		title: 'Aprobados solos',
		undone: 'Aprobación deshecha. Quedó para revisar.',
		undo: (title: string) => `Deshacer ${title}`,
		/** "Categoría · fecha". */
		meta: (target: string, date: string) => `${target} · ${date}`
	},
	/** The review drawer (/imports/[id]). */
	review: {
		title: 'Revisar movimiento',
		regionLabel: 'Movimiento a revisar',
		/** "Hoy · TRANSF J PEREZ". */
		original: (dateLabel: string, raw: string) => `${dateLabel} · ${raw}`,
		type: 'Tipo',
		income: 'Ingreso',
		outcome: 'Gasto',
		transfer: 'Transf.',
		description: 'Descripción',
		add: 'Agregar',
		pick: 'Elegir',
		origin: 'Origen',
		destination: 'Destino',
		pickOrigin: 'Elegí la cuenta de origen',
		pickDestination: 'Elegí la cuenta de destino',
		needAccount: 'Necesitás otra cuenta en pesos.',
		none: 'Ninguno',
		remember: (label: string) => `Recordar para ${label}`,
		approve: 'Aprobar',
		approveFailed: 'No se pudo aprobar.',
		discardFailed: 'No se pudo descartar.',
		discard: 'Descartar',
		discardTitle: '¿Descartar movimiento?',
		discardBody: 'No se importa a tus movimientos y no vuelve a aparecer.'
	},
	errors: {
		undoFailed: 'No se pudo deshacer.',
		undoChanged: 'No se pudo deshacer: el movimiento ya cambió.',
		approveFailed: 'No se pudo aprobar.',
		review: 'Revisá este movimiento.',
		discardChanged: 'No se pudo descartar: el movimiento ya cambió.',
		/** The review's transfer counter-account is missing, archived or in another currency. */
		counterAccount: (currencyName: string) =>
			`Elegí una cuenta en ${currencyName} que no esté archivada.`
	},
	sync: {
		busy: 'Ya hay una sincronización en curso. Probá en unos minutos.',
		badDate: 'Elegí una fecha válida.',
		maxBackfill: (months: number) =>
			`Podés traer hasta ${months} ${plural(months, 'mes', 'meses')} para atrás.`,
		reconnectMp: 'Reconectá Mercado Pago primero.',
		reconnectGmail: 'Reconectá Gmail primero.'
	},
	/** The error of an account picker that needs an active account in that currency. */
	accountIn: (currencyName: string) => `Elegí una cuenta en ${currencyName}.`,
	/** What the inbox says after "No se pudo sincronizar Gmail" for each stored code. */
	gmailSyncError: {
		reconnect: 'hay que volver a vincular Gmail',
		network: 'sin conexión con Gmail',
		api: 'Gmail respondió con un error',
		parse: 'algún mail de alertas de tarjeta no se pudo leer'
	},
	/** What the inbox says after "No se pudo sincronizar" for each stored code. */
	mpSyncError: {
		auth: 'token inválido o vencido',
		report_timeout: 'Mercado Pago todavía no terminó el reporte de retiros y rendimientos',
		network: 'sin conexión con Mercado Pago',
		parse: 'reporte con formato inesperado',
		config: 'revisá la cuenta configurada',
		reconnect: 'hay que volver a vincular Mercado Pago'
	},
	/** MP's HTTP errors (`mp_<status>`) name their status. */
	mpHttpError: (status: string) => `error ${status} de Mercado Pago`
} as const;

const profile = {
	title: 'Perfil',
	sections: { data: 'Datos', account: 'Cuenta', appearance: 'Apariencia' },
	theme: { light: 'Claro', dark: 'Oscuro', system: 'Sistema' },
	logout: 'Cerrar sesión',
	password: {
		row: 'Contraseña',
		createRow: 'Crear contraseña',
		title: 'Contraseña',
		createTitle: 'Crear contraseña',
		current: 'Actual',
		next: 'Nueva',
		changed: 'Contraseña cambiada. Cerramos tus otras sesiones.',
		created: 'Contraseña creada.',
		googleConfirm: 'Por seguridad, confirmá que sos vos entrando de nuevo con Google.'
	},
	reauth: { confirm: 'Confirmar con Google' },
	errors: {
		invalidTheme: 'Tema inválido.',
		currentRequired: 'Ingresá tu contraseña actual.',
		currentWrong: 'La contraseña actual no es correcta.',
		createFailed: 'No pudimos crear la contraseña. Probá de nuevo.',
		changeFailed: 'No pudimos cambiar la contraseña. Probá de nuevo.',
		passwordRequired: 'Ingresá tu contraseña.',
		passwordWrong: 'La contraseña no es correcta.',
		createStale: 'Por seguridad, confirmá con Google antes de crear la contraseña.',
		deleteStale: 'Pasaron más de 5 minutos. Confirmá con Google de nuevo.',
		cardNotFound: 'Tarjeta no encontrada.'
	},
	delete: {
		action: 'Darme de baja',
		title: '¿Darte de baja?',
		body: 'Se borra absolutamente todo y no se puede deshacer.',
		password: 'Contraseña',
		account: (email: string) => `Cuenta: ${email}`,
		google: 'Para confirmar, volvé a entrar con Google.',
		failed: 'No se pudo darte de baja.'
	},
	sources: { mp: 'Mercado Pago', gmail: 'Gmail', galicia: 'Banco Galicia' },
	links: {
		title: 'Vinculaciones',
		importFrom: 'Importar desde',
		running: 'Hay una sincronización en curso. Podés cambiar la fecha cuando termine.',
		status: {
			linked: 'Conectado',
			reconnect: 'Reconectar',
			unlinked: 'Vincular',
			ready: 'Configurado',
			setup: 'Configurar'
		}
	},
	/** The provider-independent `?error=` notices of an OAuth link page. */
	link: {
		denied: 'Cancelaste la vinculación.',
		state: 'La vinculación venció. Probá de nuevo.'
	},
	/** Kept apart from `link`: the server spreads `link` into its flash-code map (strings only). */
	linkAction: {
		connect: 'Vincular',
		reconnect: 'Reconectar',
		disconnect: 'Desvincular',
		disconnectTitle: (name: string) => `¿Desvincular ${name}?`
	},
	pick: 'Elegir',
	optional: 'Opcional',
	needArs: 'Necesitás una cuenta en pesos.',
	noUsd: 'No tenés cuentas en dólares.',
	gmail: {
		tagline: 'Alertas de compras con tarjeta',
		disconnectNote:
			'Dejamos de leer tus mails. Lo que ya importaste queda como está. También podés revocar el acceso desde tu cuenta de Google.',
		cardKind: { credit: 'Crédito', debit: 'Débito' },
		cardKindErrors: {
			creditOnly: 'Esta tarjeta solo puede ser de crédito.',
			pick: 'Elegí crédito o débito.'
		},
		card: {
			docTitle: (network: string, last4: string) => `Tarjeta ${network} ••${last4}`,
			type: 'Tipo de tarjeta',
			arsTitle: 'Cuenta de las compras en pesos',
			usdTitle: 'Cuenta de las compras en dólares'
		},
		flashes: {
			scope: `Para vincular Gmail tenés que permitir que ${appName} lea tus mails.`,
			exchange: 'Google no respondió. Probá de nuevo.'
		}
	},
	mercadoPago: {
		tagline: 'Pagos, cobros y rendimientos',
		accountLegend: 'Entra en',
		accountTitle: 'Cuenta que recibe los movimientos',
		disconnectNote:
			'Dejamos de importar tus pagos. Lo que ya importaste queda como está. También podés revocar el acceso desde tu cuenta de Mercado Pago.',
		flashes: { exchange: 'Mercado Pago no respondió. Probá de nuevo.' }
	},
	galicia: {
		tagline: 'Resumen de Visa o Mastercard',
		arsTitle: 'Cuenta de los consumos en pesos',
		usdTitle: 'Cuenta de los consumos en dólares',
		choosePdf: 'Elegir PDF',
		upload: 'Subir resumen',
		uploading: 'Importando…',
		/** What the upload says for each way a statement can fail. */
		statement: {
			unreadable: 'No pudimos leer el PDF. Subí el resumen tal como lo descargaste de Galicia.',
			too_many_pages: 'El PDF tiene demasiadas páginas para ser un resumen.',
			not_galicia: 'Ese PDF no es un resumen de tarjeta de Banco Galicia.',
			unbalanced: 'El resumen no cuadra con el total; no se importó nada.'
		},
		/** Shown when the statement has items in a currency whose Banco Galicia account is not chosen. */
		missingAccount: {
			ARS: 'Elegí la cuenta en pesos antes de subir el resumen.',
			USD: 'El resumen tiene consumos en dólares: elegí una cuenta en dólares.'
		} satisfies Record<Currency, string>,
		noFile: 'Elegí el PDF del resumen.',
		tooBig: (mb: number) => `El archivo supera los ${mb} MB.`,
		rateLimited: 'Subiste muchos resúmenes seguidos. Probá en unos minutos.',
		importFailed: 'No se pudo importar el resumen. Probá de nuevo.'
	}
} as const;

/** A detail screen's bottom group (Movimientos, Archivar, Eliminar). */
const lifecycle = {
	movements: 'Movimientos',
	archive: 'Archivar',
	unarchive: 'Desarchivar',
	archiveBody: 'Deja de aparecer al registrar movimientos. Podés desarchivarla cuando quieras.',
	error: 'No se pudo guardar el cambio.',
	deleteError: 'No se pudo eliminar.',
	category: {
		archiveTitle: '¿Archivar esta categoría?',
		deleteTitle: '¿Eliminar esta categoría?'
	},
	/** A recurring rule: `noun` is "ingreso" or "pago". */
	rule: {
		noun: { income: 'ingreso', outcome: 'pago' },
		pickType: 'Elegí si es un ingreso o un pago.',
		pickDay: (max: number) => `Elegí un día entre 1 y ${max}.`,
		archive: 'Desactivar',
		unarchive: 'Activar',
		archiveTitle: (noun: string) => `¿Desactivar este ${noun} fijo?`,
		archiveBody: 'Podés activarlo de nuevo cuando quieras.',
		deleteTitle: (noun: string) => `¿Eliminar este ${noun} fijo?`,
		deleteBody: 'Los movimientos ya registrados se mantienen.',
		cannotRegisterAccount: 'No cuenta en el plan mientras la cuenta esté archivada.',
		cannotRegisterCategory: 'No cuenta en el plan mientras la categoría esté archivada.'
	}
} as const;

/** Shared UI chrome (bases, headers, sheets). */
const ui = {
	close: 'Cerrar',
	back: 'Volver',
	appName,
	/** Toast when a drawer could not be opened. */
	openFailed: 'No se pudo abrir.',
	search: 'Buscar',
	filters: 'Filtros',
	filter: 'Filtrar',
	applyFilters: 'Aplicar filtros',
	apply: 'Aplicar',
	clear: 'Limpiar',
	/** The filter sheet's primary button: "Ver 3 movimientos" (count null: no count yet). */
	showResults: (count: number | null, noun: readonly [string, string]) =>
		count === null ? `Ver ${noun[1]}` : `Ver ${count} ${count === 1 ? noun[0] : noun[1]}`,
	month: 'Mes',
	prevMonth: 'Mes anterior',
	nextMonth: 'Mes siguiente',
	alerts: 'Avisos',
	alertsCount: (n: number) => `Avisos: ${n}`,
	profile: 'Perfil',
	mainNav: 'Navegación principal',
	/** The side menu's second group (desktop): screens phones reach from inside another one. */
	moreNav: 'Más',
	tabs: { home: 'Inicio', movements: 'Movimientos', plan: 'Plan', reports: 'Reportes' },
	newMovement: 'Nuevo movimiento',
	showPassword: 'Mostrar contraseña',
	hidePassword: 'Ocultar contraseña',
	currency: 'Moneda',
	unknownCategory: '?',
	iconColor: { title: 'Ícono y color', icon: 'Ícono', color: 'Color' },
	cancel: 'Cancelar',
	save: 'Guardar',
	saveFailed: 'No se pudo guardar.',
	/** Closing a form drawer with unsaved changes. */
	discard: {
		title: '¿Descartar los cambios?',
		body: 'Se pierde lo que no guardaste.',
		keep: 'Seguir',
		confirm: 'Descartar'
	},
	notifications: 'Avisos',
	amount: 'Monto',
	done: 'Listo',
	name: 'Nombre',
	type: 'Tipo',
	showArchived: 'Mostrar archivadas',
	account: 'Cuenta',
	category: 'Categoría',
	/** Picker sheets shared by the forms. */
	pickCategory: 'Elegí la categoría',
	noCategories: 'Todavía no tenés categorías.',
	noOptions: 'Todavía no hay opciones.',
	/** A picker's search with no match. */
	noResults: 'Sin resultados.',
	fixed: { outcome: 'Pago fijo', income: 'Ingreso fijo' },
	saved: 'Guardado.',
	delete: 'Eliminar',
	cannotUndo: 'Esta acción no se puede deshacer.',
	accountsPlural: 'cuentas',
	categoriesPlural: 'categorías',
	movementNoun: ['movimiento', 'movimientos'] as const,
	docTitle,
	/** The undo toast's action and its failure. */
	undo: 'Deshacer',
	undoFailed: 'No se pudo deshacer.',
	/** The navigation progress bar's accessible name. */
	loading: 'Cargando',
	/** Pull-to-refresh's status line and its failure. */
	refreshing: 'Actualizando…',
	refreshed: 'Actualizado',
	refreshFailed: 'No se pudo actualizar.',
	/** The toast region's accessible name. */
	toasts: 'Notificaciones',
	year: 'Año',
	calendar: 'Calendario',
	/** The app's error page. */
	error: {
		notFound: 'No encontrado',
		failed: 'Algo salió mal',
		notFoundText: 'No encontramos lo que buscabas.',
		failedText: 'Ocurrió un error. Probá de nuevo.',
		home: 'Volver a Inicio'
	},
	/** The date picker's button and shortcuts; today and yesterday also label those days (shortDay). */
	date: { pick: 'Elegir fecha', today: 'Hoy', yesterday: 'Ayer', other: 'Otra fecha' },
	/** The day-of-month and date-range pickers. */
	dayOfMonth: {
		label: 'Día del mes',
		pick: 'Elegir'
	},
	dateRange: {
		label: 'Fechas',
		all: 'Todas',
		thisMonth: 'Este mes',
		lastMonth: 'Mes pasado',
		last30: 'Últimos 30 días',
		custom: 'Personalizado',
		back: 'Volver',
		clear: 'Quitar fechas',
		from: 'Desde',
		to: 'Hasta',
		/** Dates arrive formatted (shortDay). */
		since: (day: string) => `Desde ${day}`,
		until: (day: string) => `Hasta ${day}`,
		range: (from: string, to: string) => `${from} – ${to}`
	}
} as const;

const emails = {
	greeting: (name: string) => `Hola, ${name}.`,
	verify: {
		subject: 'Confirmá tu email',
		intro: `Confirmá tu email para empezar a usar ${appName}`,
		expires: `El enlace vence en ${linkLifetime(VERIFY_EMAIL_TOKEN_TTL_S)}.`,
		ignore: 'Si no creaste una cuenta, ignorá este mensaje.',
		button: 'Confirmar email'
	},
	reset: {
		subject: 'Restablecé tu contraseña',
		intro: `Restablecé tu contraseña de ${appName}`,
		expires: `El enlace vence en ${linkLifetime(RESET_PASSWORD_TOKEN_TTL_S)}.`,
		ignore: 'Si no lo pediste, ignorá este mensaje.',
		button: 'Restablecer contraseña'
	},
	existing: {
		subject: `Ya tenés una cuenta en ${appName}`,
		body: 'Alguien intentó crear una cuenta con este email, pero ya tenés una.',
		loginPrompt: 'Iniciá sesión',
		forgotPrompt: 'Si olvidaste tu contraseña',
		loginButton: 'Iniciar sesión',
		forgotButton: 'Olvidé mi contraseña'
	}
} as const;

export const es = {
	common,
	ui,
	/** Icon and swatch names (src/lib/appearance.ts); category glyphs are everyday spending and income, swatch names generic. */
	appearance: {
		accountIcons: {
			bank: 'Banco',
			wallet: 'Billetera',
			cash: 'Efectivo',
			card: 'Tarjeta',
			'piggy-bank': 'Alcancía',
			dollar: 'Dólar',
			coins: 'Monedas',
			safe: 'Caja fuerte',
			briefcase: 'Maletín',
			phone: 'Celular'
		},
		categoryIcons: {
			tag: 'Etiqueta',
			cart: 'Supermercado',
			food: 'Comida',
			transport: 'Transporte',
			car: 'Auto',
			home: 'Hogar',
			health: 'Salud',
			education: 'Educación',
			entertainment: 'Entretenimiento',
			gift: 'Regalos',
			travel: 'Viajes',
			services: 'Servicios',
			clothing: 'Ropa',
			pets: 'Mascotas',
			salary: 'Sueldo'
		},
		swatches: {
			green: 'Verde',
			teal: 'Turquesa',
			sky: 'Celeste',
			blue: 'Azul',
			indigo: 'Índigo',
			violet: 'Violeta',
			plum: 'Ciruela',
			pink: 'Rosa',
			red: 'Rojo',
			orange: 'Naranja',
			amber: 'Ámbar',
			ochre: 'Ocre',
			olive: 'Oliva',
			brown: 'Marrón',
			slate: 'Pizarra',
			gray: 'Gris'
		}
	},
	auth,
	home: {
		docTitle: appName,
		greeting: (name: string) => `Hola, ${name}`,
		pending: (n: number) => countOf(n, 'movimiento pendiente', 'movimientos pendientes'),
		available: 'Disponible',
		availableInPesos: 'Disponible en pesos',
		noPlan: 'Sin plan este mes',
		balance: 'Saldo total',
		result: 'Resultado',
		/** Paid of total, unlike Plan's tile (what is still unpaid). */
		bills: 'Pagos fijos pagados',
		/** Both amounts arrive formatted: "$1.500 de $12.500". */
		billsValue: (paid: FormattedAmount, total: FormattedAmount) => `${paid} de ${total}`,
		spending: (monthName: string) => `Gastos de ${monthName}`,
		reports: 'Reportes',
		recent: 'Últimos movimientos',
		seeAll: 'Ver todos',
		empty: 'Todavía no hay información',
		noCurrencyAccounts: (currencyWord: string) => `Sin cuentas en ${currencyWord}`,
		/** Screen-reader sentence of the pace chart; amounts arrive formatted. */
		paceSummary: (
			spent: FormattedAmount,
			budget: FormattedAmount,
			day: number,
			days: number,
			ideal: FormattedAmount
		) =>
			`Gastaste ${spent} de ${budget} al día ${day} de ${days}; el ritmo ideal a hoy es ${ideal}.`
	},
	movements,
	accounts,
	categories,
	plan,
	reports: {
		title: 'Reportes',
		totals: 'Totales del mes',
		result: 'Resultado',
		income: 'Ingresos',
		outcome: 'Gastos',
		last6: 'Últimos 6 meses',
		byCategory: 'Por categoría',
		/** Under Gastos: the `sign` and amount of the difference with `previous` (below). */
		comparison: (sign: number, amount: FormattedAmount, previous: string) =>
			`Sin pagos fijos, ${sign === 0 ? 'igual' : `${amount} ${sign > 0 ? 'más' : 'menos'}`} que ${previous}`,
		/** "al 14 de nov", or "en octubre" when whole months are compared (`day` null). */
		previous: (day: number | null, month: string) =>
			day === null ? `en ${month}` : `al ${day} de ${month}`,
		noExpenses: 'No hay gastos.',
		noAccounts: (currencyName: string) => `No tenés cuentas en ${currencyName}.`,
		noMovements: (currencyName: string) => `Sin movimientos en ${currencyName}.`,
		/** A bar's accessible name; amounts arrive formatted. */
		barLabel: (label: string, income: FormattedAmount, outcome: FormattedAmount) =>
			`${label}: ingresos ${income}, gastos ${outcome}`
	},
	notifications,
	imports,
	profile,
	lifecycle,
	emails
} as const;
