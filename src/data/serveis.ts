export type Service = {
  slug: string;
  name: string;
  /** Frase curta de les llistes. */
  text: string;
  /** Opció del formulari que queda triada. */
  need: string;
  /** Per als cercadors: fins a uns 60 i 155 caràcters. */
  title: string;
  description: string;
  heading: string;
  lead: string;
  tiles: string[];
  items: { name: string; text: string }[];
  questions: { q: string; a: string }[];
};

export const services: Service[] = [
  {
    slug: "pagines-web",
    name: "Webs",
    text: "Clares i ràpides, i les podeu canviar vosaltres sense trucar-nos per cada text.",
    need: "Una pàgina web",
    title: "Pàgines web a mida per a empreses | Compila",
    description:
      "Pàgines web a mida, ràpides i fàcils de canviar, pensades per sortir bé a Google. Parleu directament amb els enginyers que les fan.",
    heading: "Pàgines web a mida.",
    lead: "Clares, ràpides i fàcils de canviar. Dissenyades per a la vostra empresa i per a qui la busca.",
    tiles: ["Textos", "Idiomes", "Fotos", "Contacte", "Notícies", "Cercador"],
    items: [
      { name: "Disseny propi", text: "Fet per a la vostra marca i per al que hi venen a fer els vostres clients." },
      { name: "Rapidesa", text: "Pàgines lleugeres, que es carreguen bé també des del mòbil i amb poca cobertura." },
      { name: "Posicionament a Google", text: "Títols, estructura i velocitat treballats des del principi." },
      { name: "Textos a les vostres mans", text: "Canvieu textos, fotos i preus sense dependre de nosaltres." },
    ],
    questions: [
      {
        q: "Quant costa una pàgina web a mida?",
        a: "Depèn de les pàgines, dels idiomes i del que hagi de fer. Teniu el pressupost abans que comencem.",
      },
      {
        q: "Podrem canviar els textos nosaltres?",
        a: "Sí. Deixem preparat el que canvieu sovint i us ensenyem a fer-ho.",
      },
      {
        q: "Podem conservar el domini i el que ja surt a Google?",
        a: "El domini, sí. I redirigim les adreces antigues a les noves per conservar tant com es pugui el posicionament.",
      },
    ],
  },
  {
    slug: "aplicacions-internes",
    name: "Eines internes",
    text: "Només amb les funcions que feu servir: pressupostos, estocs, reserves o torns.",
    need: "Una aplicació interna",
    title: "Aplicacions internes a mida per a empreses | Compila",
    description:
      "Programari de gestió a mida per a pressupostos, comandes, estocs, reserves o torns. Només amb les funcions que l’equip fa servir.",
    heading: "Aplicacions internes a mida.",
    lead: "Només les funcions que us calen, amb els mateixos noms que ja feu servir a l’equip.",
    tiles: ["Comandes", "Estoc", "Torns", "Reserves", "Clients", "Factures"],
    items: [
      { name: "Pressupostos i comandes", text: "Del primer preu a l’encàrrec tancat, amb les vostres tarifes i condicions." },
      { name: "Estocs i magatzem", text: "Què hi ha, on és i quan cal tornar-ne a demanar." },
      { name: "Reserves i torns", text: "Qui ve, quan i amb qui, a la vista de tot l’equip." },
      { name: "Permisos per persona", text: "Cadascú veu i canvia el que li pertoca." },
    ],
    questions: [
      {
        q: "Per on es comença?",
        a: "Per una sola tasca, la que més us convingui. Quan ja la feu servir, hi afegim la següent.",
      },
      {
        q: "Funcionarà al mòbil?",
        a: "Sí, si l’equip hi treballa. S’obre des del navegador, sense instal·lar res.",
      },
      {
        q: "Podem passar-hi les dades que ja tenim?",
        a: "Normalment, sí. Mirem en quin format les teniu i ho incloem al pressupost.",
      },
      {
        q: "Quant costa una aplicació a mida?",
        a: "Depèn de les funcions. Per això comencem amb una primera versió petita, amb el preu tancat abans de construir-la.",
      },
    ],
  },
  {
    slug: "integracions",
    name: "Integracions",
    text: "Connectem els programes que ja teniu, encara que no vinguin preparats per entendre’s.",
    need: "Connectar programes",
    title: "Integració de programes i automatitzacions | Compila",
    description:
      "Connectem la botiga, la facturació, el correu i els fulls de càlcul que ja feu servir. Integracions i automatitzacions a mida per a empreses.",
    heading: "Integració de programes.",
    lead: "Connectem els programes que ja teniu, encara que no vinguin preparats per entendre’s.",
    tiles: ["Botiga", "Correu", "Factures", "Calendari", "Fulls", "Avisos"],
    items: [
      { name: "Botiga i facturació", text: "Cada venda arriba a la factura amb el client i els imports que toquen." },
      { name: "Correu i calendari", text: "Confirmacions, recordatoris i cites que surten soles quan cal." },
      { name: "Fulls de càlcul", text: "Continueu amb el full de sempre, connectat amb la resta." },
      { name: "Avisos si s’atura", text: "Si una connexió falla, queda registrat i algú en rep l’avís." },
    ],
    questions: [
      {
        q: "Haurem de canviar de programes?",
        a: "Treballem amb els que ja teniu. Només us proposarem un canvi si algun no es pot connectar.",
      },
      {
        q: "Quins programes es poden connectar?",
        a: "Els que tenen una API o deixen importar i exportar dades. Digueu-nos quins feu servir i ho comprovem.",
      },
      {
        q: "Què passa si un dels programes canvia?",
        a: "Que cal adaptar-hi la connexió. Ho podem incloure al manteniment.",
      },
    ],
  },
  {
    slug: "prototips-ia",
    name: "Prototips fets amb IA",
    text: "En busquem els errors i els corregim abans que els trobin els vostres clients.",
    need: "Revisar una aplicació",
    title: "Revisió d’aplicacions fetes amb IA | Compila",
    description:
      "Heu fet una aplicació amb IA? En revisem la seguretat, els errors i el codi, i la deixem a punt perquè la facin servir els vostres clients.",
    heading: "Del prototip amb IA a l’aplicació.",
    lead: "Heu fet una aplicació amb IA i funciona. Nosaltres la deixem a punt per obrir-la als clients.",
    tiles: ["Accessos", "Claus", "Proves", "Còpies", "Errors", "Servidor"],
    items: [
      { name: "Seguretat", text: "Qui hi pot entrar, què pot veure i on es guarden les claus." },
      { name: "Errors", text: "Busquem els casos que no surten a les proves i els corregim." },
      { name: "Codi que s’entén", text: "Endrecem el que calgui perquè s’hi puguin afegir coses amb tranquil·litat." },
      { name: "Posada en marxa", text: "Servidor, domini, còpies de seguretat i un entorn per provar els canvis." },
    ],
    questions: [
      {
        q: "Caldrà tornar a començar?",
        a: "Primer revisem el que teniu i us diem què es pot aprofitar. Refem només el que surti més a compte refer.",
      },
      {
        q: "Amb quina eina ha d’estar feta?",
        a: "Amb qualsevol que us deixi treure’n el codi. Si no ho sabeu, ho mirem junts.",
      },
      {
        q: "Podrem continuar fent-hi canvis amb IA?",
        a: "Sí. Us hi deixem proves automàtiques perquè els canvis no trenquin el que ja funciona.",
      },
    ],
  },
  {
    slug: "manteniment",
    name: "Manteniment",
    text: "Ens fem càrrec d’aplicacions en marxa, també de les que va fer un altre equip.",
    need: "Revisar una aplicació",
    title: "Manteniment d’aplicacions i pàgines web | Compila",
    description:
      "Manteniment d’aplicacions i webs en marxa, també fetes per un altre equip: actualitzacions, còpies de seguretat, avisos i millores.",
    heading: "Manteniment d’aplicacions i webs.",
    lead: "Ens fem càrrec d’aplicacions en marxa, també de les que va fer un altre equip.",
    tiles: ["Versions", "Còpies", "Avisos", "Errors", "Accessos", "Millores"],
    items: [
      { name: "Actualitzacions", text: "Versions i pedaços de seguretat al dia, provats abans de publicar-los." },
      { name: "Còpies de seguretat", text: "I la comprovació que es poden recuperar." },
      { name: "Vigilància", text: "Avisos si l’aplicació cau o va lenta." },
      { name: "Millores petites", text: "Canvis i correccions sense obrir un projecte nou cada vegada." },
    ],
    questions: [
      {
        q: "Agafeu aplicacions que va fer un altre equip?",
        a: "Sí. Comencem amb una revisió per saber en quin estat són i què cal.",
      },
      {
        q: "En quin horari ateneu?",
        a: "L’acordem amb vosaltres abans de començar, i també qui us atendrà.",
      },
      {
        q: "Què necessiteu per començar?",
        a: "Accés al codi i al servidor, i una estona amb qui millor conegui l’aplicació.",
      },
    ],
  },
];

export const serviceUrl = (service: Service) => `/serveis/${service.slug}/`;
