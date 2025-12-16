// api/src/knowledge_static.ts
export type KBItem = {
  id: string;
  title: string;
  keywords: string[]; // disparadores
  text: string;       // respuesta corta y accionable
};

// ───────────────── helpers de normalización y scoring ─────────────────
function normalize(s: string) {
  return (s || "")
    .toLowerCase()
    .normalize("NFD").replace(/\p{Diacritic}/gu, "") // quita acentos
    .replace(/[^\p{L}\p{N}\s]/gu, " ")               // quita signos raros
    .replace(/\s+/g, " ")
    .trim();
}

const STOP = new Set([
  "de","la","el","los","las","y","o","u","a","en","para","por","con","del","al",
  "que","un","una","unos","unas","se","es","son","me","mi","su","sus","quiero",
  "como","cual","cuales","donde","cuando","cuanto","cuantos","cuesta","hay"
]);

function tokenize(s: string) {
  const t = normalize(s).split(" ").filter(w => w && !STOP.has(w));
  return t;
}

function scoreItem(qTokens: string[], qStr: string, item: KBItem) {
  // base: keywords
  let s = 0;
  for (const k of item.keywords) {
    const nk = normalize(k);
    if (qStr.includes(nk)) s += 2;
  }
  // bonus por título
  if (qStr.includes(normalize(item.title))) s += 1;

  // bonus por coincidencias en el texto (palabras distintas)
  const uniq = new Set<string>();
  for (const t of qTokens) {
    if (t.length < 3) continue;
    if (normalize(item.text).includes(t)) uniq.add(t);
  }
  s += Math.min(uniq.size, 4) * 0.5; // hasta +2 por texto

  return s;
}

// ───────────────── Base de conocimiento ─────────────────

export const KB: KBItem[] = [
  {
    id: "servicios",
    title: "Servicios que ofrecemos",
    keywords: ["servicio","servicios","que hacen","que ofrecen","portafolio","catalogo servicios"],
    text:
`Ofrecemos:
• Señalización de seguridad y rotulación industrial
• Inspección y mantenimiento de extintores
• Apoyo en sistemas de alarma contra incendio
Cobertura: Gran Área Metropolitana (Costa Rica).
Para cotizar: servicio, cantidad, medidas, ubicación y urgencia.`
  },
  {
    id: "horario",
    title: "Horario de atención",
    keywords: ["horario","hora","abren","cierran","cuando atienden","atencion"],
    text: "Atendemos de lunes a viernes, 8:00 a.m. a 5:00 p.m."
  },
  {
    id: "contacto",
    title: "Contacto",
    keywords: ["contacto","telefono","whatsapp","ws","cel","correo","mail","email","llamar","numero","número"],
    text: "Contacto directo: contacto@firesystems.cr • +506 8888-8888."
  },
  {
    id: "cobertura",
    title: "Cobertura",
    keywords: ["cobertura","zona","ubicacion","ubicación","donde estan","donde se ubican","atienden en","trabajan en","gira","san jose","alajuela","heredia","cartago","gam"],
    text: "Trabajamos en la Gran Área Metropolitana (Costa Rica). Salidas fuera de GAM según disponibilidad y agenda."
  },
  {
    id: "requisitos_cotizacion",
    title: "Requisitos para cotizar",
    keywords: ["cotiza","cotizacion","cotización","presupuesto","proforma","precio","cuanto cuesta","costo","ayudame para cotizar","ayuda para cotizar"],
    text:
`Para cotizar preciso necesito:
• Servicio (señalización/rotulación, extintores, alarma, inspección)
• Cantidad
• Medidas o especificación técnica
• Ubicación (cantón/distrito) y si requiere instalación
• Urgencia/fecha objetivo`
  },
  {
    id: "politicas_precios",
    title: "Política de precios",
    keywords: ["precio","precios","tarifa","lista de precios","catalogo precios","costo"],
    text: "No entregamos precios sin datos (cantidad/medidas/ubicación). Evitamos estimaciones genéricas para garantizar precisión."
  },
  {
    id: "normativa",
    title: "Normativa y cumplimiento",
    keywords: ["norma","normativa","instruccion","instrucción","reglamento","codigo","código","cumplimiento"],
    text: "Trabajamos conforme a normativa local aplicable y buenas prácticas de seguridad. Indica el tipo de señal o instalación para validar requisitos específicos."
  },
  {
    id: "tiempos",
    title: "Tiempos de entrega",
    keywords: ["tiempo","entrega","plazo","cuando","demora","lead time","fecha"],
    text: "Tiempos típicos: 2–5 días hábiles según cantidad y si incluye instalación. Se confirma al recibir los detalles."
  },
  {
    id: "garantia",
    title: "Garantía",
    keywords: ["garantia","garantía","defecto","reclamo","soporte"],
    text: "Garantía por defectos de fabricación y rotulación. Si notas un problema, comparte fotos y número de pedido para coordinar corrección."
  },
  {
    id: "pagos",
    title: "Formas de pago",
    keywords: ["pago","pagos","transferencia","sinpe","factura","credito","contado","deposito"],
    text: "Pagos por transferencia/SINPE. Facturación electrónica. Crédito empresarial sujeto a evaluación."
  },
  {
    id: "visita_tecnica",
    title: "Visita técnica",
    keywords: ["visita","site","onsite","levantamiento","medicion","medición","inspeccion en sitio","cotizar en sitio"],
    text: "Podemos realizar visita técnica para medición/levantamiento si aplica. Indica dirección y disponibilidad para agendar."
  },
  {
    id: "urgencias",
    title: "Urgencias",
    keywords: ["urgente","hoy","mañana","manana","emergencia","express","rapido","rápido"],
    text: "Manejamos casos urgentes según agenda y stock. Indica cantidad, medidas y ubicación para priorizar."
  },
  {
    id: "senales_tamanos",
    title: "Tamaños típicos de señales",
    keywords: ["tamaño","tamano","medidas","dimension","dimensiones","senal","señal","rotulo","rótulo"],
    text: "Medidas comunes: 20×30 cm, 30×45 cm, 45×60 cm. Material y tamaño se definen por normativa y distancia de lectura."
  },
  {
    id: "extintores_periodicidad",
    title: "Periodicidad de mantenimiento de extintores",
    keywords: ["extintor","extintores","mantenimiento extintores","recarga","revision","revisión","certificado"],
    text: "Revisión periódica recomendada y mantenimiento según normativa/local. Indica cantidad, tipo y ubicación para programar."
  }
];

// ───────────────── Búsqueda ─────────────────

export function kbSearch(query: string, topK = 1): { items: KBItem[]; scores: number[] } {
  const qStr = normalize(query);
  const qTokens = tokenize(query);
  if (!qStr) return { items: [], scores: [] };

  const scored = KB.map(it => ({ it, s: scoreItem(qTokens, qStr, it) }))
    .filter(x => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, Math.max(1, topK));

  return {
    items: scored.map(x => x.it),
    scores: scored.map(x => x.s)
  };
}
