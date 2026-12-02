-- Phase 9b: re-run the 0035 icon/colour backfill right before 0037 adds NOT NULL (#507).
-- The release before 0035 could still insert a null icon during its start-first deploy window.
-- Same rules as 0035, widened: a value is replaced when it is blank (null/empty/whitespace) OR not a key
-- the app knows (src/lib/appearance.ts: CATEGORY_ICONS, ACCOUNT_ICONS, SWATCHES), so every stored value
-- is one the forms accept. Valid values and updated_at are untouched. Data only, no DDL. Idempotent.
-- Categories: name (lowercased, trimmed, accents stripped) looked up in the 0035 catalogue for icon/colour;
--   no match: icon 'tag', colour deterministic from the id (md5 into the 16 SWATCHES).
-- Accounts: icon 'dollar' for USD, else 'wallet'; colour deterministic from the id.
WITH catalogue(name, icon, color) AS (
	VALUES
		('supermercado', 'cart', 'orange'), ('super', 'cart', 'orange'), ('almacen', 'cart', 'orange'), ('verduleria', 'cart', 'orange'),
		('comida', 'food', 'amber'), ('comidas', 'food', 'amber'), ('restaurante', 'food', 'amber'), ('restaurantes', 'food', 'amber'), ('delivery', 'food', 'amber'),
		('transporte', 'transport', 'ochre'), ('colectivo', 'transport', 'ochre'), ('subte', 'transport', 'ochre'), ('taxi', 'transport', 'ochre'), ('uber', 'transport', 'ochre'),
		('auto', 'car', 'slate'), ('nafta', 'car', 'slate'), ('combustible', 'car', 'slate'), ('estacionamiento', 'car', 'slate'), ('peaje', 'car', 'slate'),
		('alquiler', 'home', 'violet'), ('hogar', 'home', 'violet'), ('casa', 'home', 'violet'), ('expensas', 'home', 'violet'),
		('salud', 'health', 'green'), ('farmacia', 'health', 'green'), ('medicamentos', 'health', 'green'), ('prepaga', 'health', 'green'), ('obra social', 'health', 'green'),
		('educacion', 'education', 'indigo'), ('colegio', 'education', 'indigo'), ('cursos', 'education', 'indigo'), ('universidad', 'education', 'indigo'),
		('salidas', 'entertainment', 'plum'), ('entretenimiento', 'entertainment', 'plum'), ('ocio', 'entertainment', 'plum'), ('streaming', 'entertainment', 'plum'), ('suscripciones', 'entertainment', 'plum'),
		('regalos', 'gift', 'red'),
		('viajes', 'travel', 'sky'), ('vacaciones', 'travel', 'sky'),
		('servicios', 'services', 'blue'), ('luz', 'services', 'blue'), ('gas', 'services', 'blue'), ('agua', 'services', 'blue'), ('internet', 'services', 'blue'), ('telefono', 'services', 'blue'), ('celular', 'services', 'blue'),
		('ropa', 'clothing', 'pink'), ('indumentaria', 'clothing', 'pink'),
		('mascotas', 'pets', 'brown'), ('veterinaria', 'pets', 'brown'),
		('sueldo', 'salary', 'teal'), ('salario', 'salary', 'teal'), ('ingresos', 'salary', 'teal'),
		('freelance', 'salary', 'blue'), ('honorarios', 'salary', 'blue')
),
bad AS (
	SELECT
		id,
		name,
		coalesce(icon NOT IN ('tag','cart','food','transport','car','home','health','education','entertainment','gift','travel','services','clothing','pets','salary'), true) AS bad_icon,
		coalesce(color NOT IN ('green','teal','sky','blue','indigo','violet','plum','pink','red','orange','amber','ochre','olive','brown','slate','gray'), true) AS bad_color
	FROM categories
)
UPDATE categories c
SET
	icon = CASE WHEN b.bad_icon THEN coalesce(k.icon, 'tag') ELSE c.icon END,
	color = CASE WHEN b.bad_color THEN coalesce(k.color, (ARRAY['green','teal','sky','blue','indigo','violet','plum','pink','red','orange','amber','ochre','olive','brown','slate','gray'])[1 + (('x' || substr(md5(c.id::text), 1, 7))::bit(28)::int % 16)]) ELSE c.color END
FROM bad b
LEFT JOIN catalogue k ON k.name = translate(lower(trim(b.name)), 'áéíóúüñ', 'aeiouun')
WHERE b.id = c.id AND (b.bad_icon OR b.bad_color);
--> statement-breakpoint
UPDATE financial_accounts
SET
	icon = CASE WHEN coalesce(icon NOT IN ('bank','wallet','cash','card','piggy-bank','dollar','coins','safe','briefcase','phone'), true) THEN CASE currency WHEN 'USD' THEN 'dollar' ELSE 'wallet' END ELSE icon END,
	color = CASE WHEN coalesce(color NOT IN ('green','teal','sky','blue','indigo','violet','plum','pink','red','orange','amber','ochre','olive','brown','slate','gray'), true) THEN (ARRAY['green','teal','sky','blue','indigo','violet','plum','pink','red','orange','amber','ochre','olive','brown','slate','gray'])[1 + (('x' || substr(md5(id::text), 1, 7))::bit(28)::int % 16)] ELSE color END
WHERE coalesce(icon NOT IN ('bank','wallet','cash','card','piggy-bank','dollar','coins','safe','briefcase','phone'), true)
	OR coalesce(color NOT IN ('green','teal','sky','blue','indigo','violet','plum','pink','red','orange','amber','ochre','olive','brown','slate','gray'), true);
