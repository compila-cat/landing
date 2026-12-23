export type Dibuix =
  | "revisio"
  | "mvp"
  | "arquitectura"
  | "integracions"
  | "automatitzacions"
  | "internes"
  | "web"
  | "manteniment"
  | "opinio";

export interface Servei {
  slug: string;
  dibuix: Dibuix;
  /** Com se'n diu a tot arreu: menú, llistes i títol de la fitxa. */
  curt: string;
  /** Què fem, en una línia. */
  que: string;
  /** El sobrenom. Només surt a la fitxa, sempre al costat del nom clar. */
  nom: string;
  descriptor: string;
  /** Com ho diria qui té el problema. */
  situacio: string;
  titol: string;
  descripcio: string;
  entrada: string;
  /** Primer pas concret, amb el que cal enviar-nos. */
  pas: string;
  demana: string[];
  relacionats: string[];
}

export const serveis: Servei[] = [
  {
    slug: "revisio-apps-ia",
    dibuix: "revisio",
    curt: "Revisió d’apps fetes amb IA",
    que: "Trobem què cal arreglar abans que hi entrin clients.",
    nom: "Assaig general",
    descriptor: "Revisió d’aplicacions creades amb IA",
    situacio: "Tinc una app feta amb IA i no sé si la puc obrir.",
    titol: "Revisió d’apps creades amb IA abans d’obrir-les | Compila",
    descripcio:
      "Provem la teva app feta amb IA com ho faran els clients i et diem què cal arreglar abans d’obrir-la, en quin ordre i què ja està bé.",
    entrada:
      "Has fet una app amb IA i a tu et funciona. Abans que hi entrin clients, la provem com la faran servir ells i et diem què cal arreglar, en quin ordre i què ja està bé.",
    pas: "Ensenya’ns l’app.",
    demana: [
      "Enllaç de l’app",
      "Amb quina eina està feta",
      "Qui la farà servir i quines dades hi posarà",
      "Quan la vols obrir",
    ],
    relacionats: ["zero-to-mvp", "consultoria-arquitectura", "manteniment"],
  },
  {
    slug: "zero-to-mvp",
    dibuix: "mvp",
    curt: "Zero to MVP",
    que: "De la idea a una primera versió en marxa.",
    nom: "Zero to MVP",
    descriptor: "De la idea a una primera versió en marxa",
    situacio: "Tinc una idea i vull que algú la faci servir aviat.",
    titol: "Zero to MVP: de la idea a la primera versió | Compila",
    descripcio:
      "T’ajudem a triar la versió més petita que algú pot fer servir de debò, la construïm i la posem en marxa amb els primers usuaris.",
    entrada:
      "Un MVP és la versió més petita que algú pot fer servir de debò. T’ajudem a triar-la, la construïm i la posem en marxa amb els primers usuaris.",
    pas: "Explica’ns la idea en tres línies.",
    demana: [
      "Què vols que la gent pugui fer",
      "Qui serien els primers usuaris",
      "Què tens fet fins ara",
      "Si hi ha una data important",
    ],
    relacionats: ["revisio-apps-ia", "consultoria-arquitectura", "manteniment"],
  },
  {
    slug: "consultoria-arquitectura",
    dibuix: "arquitectura",
    curt: "Arquitectura de programari",
    que: "Decidim com es construeix abans de començar.",
    nom: "El plànol",
    descriptor: "Consultoria d’arquitectura de programari",
    situacio: "Hem de decidir com ho construïm abans de començar.",
    titol: "Consultoria d’arquitectura de programari | Compila",
    descripcio:
      "Dibuixem com han d’encaixar les peces del teu programari: dades, serveis, fallades i costos. Amb decisions escrites i un pla per etapes.",
    entrada:
      "Abans de construir o d’ampliar, dibuixem com han d’encaixar les peces: on viuen les dades, què parla amb què, què passa si una part cau i què costarà mantenir-ho.",
    pas: "Explica’ns què heu de decidir.",
    demana: [
      "Què fa el sistema, o què ha de fer",
      "Quantes persones hi treballen",
      "Quina decisió teniu pendent",
      "Què us fa patir més",
    ],
    relacionats: ["consultoria-tecnologica", "integracions", "zero-to-mvp"],
  },
  {
    slug: "integracions",
    dibuix: "integracions",
    curt: "Integracions",
    que: "Els teus programes comparteixen les dades.",
    nom: "Fil directe",
    descriptor: "Integracions entre programes i API",
    situacio: "Els programes que fem servir no es parlen.",
    titol: "Integracions entre programes i API a mida | Compila",
    descripcio:
      "Connectem botiga, facturació, magatzem o CRM perquè cada dada s’escrigui un sol cop. I preparem què passa quan un dels programes no respon.",
    entrada:
      "Connectem la botiga, la facturació, el magatzem o el CRM perquè cada dada s’escrigui un sol cop i arribi on ha d’arribar.",
    pas: "Digue’ns què vols connectar.",
    demana: [
      "Quins programes feu servir",
      "Quina dada copieu a mà",
      "Cada quan ho feu",
      "Què passa quan algú s’equivoca",
    ],
    relacionats: ["automatitzacions", "aplicacions-internes", "consultoria-arquitectura"],
  },
  {
    slug: "automatitzacions",
    dibuix: "automatitzacions",
    curt: "Automatitzacions",
    que: "Les tasques repetides es fan soles, amb agents d’IA quan convé.",
    nom: "Es fa sol",
    descriptor: "Automatització de tasques repetitives",
    situacio: "Cada setmana repetim la mateixa feina a mà.",
    titol: "Automatització de tasques repetitives | Compila",
    descripcio:
      "Automatitzem resums, avisos i tràmits que el teu equip repeteix cada setmana. Calcula quantes hores hi dediqueu i què val la pena automatitzar.",
    entrada:
      "Resums, avisos, documents, recordatoris. Si una feina sempre segueix els mateixos passos, la podem deixar feta sense que ningú hi hagi de pensar.",
    pas: "Descriu-nos la feina, pas a pas.",
    demana: [
      "Quina feina repetiu",
      "Quins passos té",
      "Quins programes hi intervenen",
      "Quant de temps us pren",
    ],
    relacionats: ["integracions", "aplicacions-internes", "consultoria-tecnologica"],
  },
  {
    slug: "aplicacions-internes",
    dibuix: "internes",
    curt: "Aplicacions internes",
    que: "Una eina a la mida del teu equip, en lloc del full de càlcul.",
    nom: "Adeu, full de càlcul",
    descriptor: "Aplicacions internes a mida",
    situacio: "Ho portem tot en un full de càlcul i ja no dona més de si.",
    titol: "Aplicacions internes a mida per a empreses | Compila",
    descripcio:
      "Una aplicació feta a la mida de com treballa el teu equip: comandes, torns, pressupostos o expedients. Un sol lloc on mirar, amb permisos i historial.",
    entrada:
      "Comandes, torns, pressupostos, expedients. Fem una aplicació a la mida de com treballa el teu equip, amb el que el full ja feia bé i sense el que us fa patir.",
    pas: "Ensenya’ns com ho porteu ara.",
    demana: [
      "Què porteu al full de càlcul",
      "Quantes persones hi entren",
      "Què s’hi perd o s’hi trenca",
      "Què voldríeu veure d’un cop d’ull",
    ],
    relacionats: ["integracions", "automatitzacions", "manteniment"],
  },
  {
    slug: "pagines-web",
    dibuix: "web",
    curt: "Pàgines web",
    que: "Ràpides, clares i fàcils d’actualitzar.",
    nom: "Porta oberta",
    descriptor: "Pàgines web ràpides i fàcils d’actualitzar",
    situacio: "Ens cal un web que puguem actualitzar nosaltres.",
    titol: "Pàgines web ràpides i fàcils de mantenir | Compila",
    descripcio:
      "Webs que expliquen què fas, es carreguen de pressa i el teu equip pot actualitzar. Accessibles, amb el domini i els accessos controlats per tu.",
    entrada:
      "Webs que expliquen què fas, es carreguen de pressa i que el teu equip pot actualitzar sense por de trencar res.",
    pas: "Explica’ns quin web necessites.",
    demana: [
      "Web actual, si n’hi ha",
      "Què hi ha de poder fer la gent",
      "Què hi voleu canviar sovint",
      "Quan us cal",
    ],
    relacionats: ["integracions", "manteniment", "zero-to-mvp"],
  },
  {
    slug: "manteniment",
    dibuix: "manteniment",
    curt: "Manteniment",
    que: "Cuidem programes que ja funcionen, fets per nosaltres o no.",
    nom: "Seguim aquí",
    descriptor: "Manteniment i evolució de programari",
    situacio: "Tenim un programa i ningú que se n’ocupi.",
    titol: "Manteniment i evolució de programari existent | Compila",
    descripcio:
      "Ens ocupem de programari que ja funciona, encara que no l’hàgim fet nosaltres: accessos, còpies, actualitzacions, correccions i millores.",
    entrada:
      "Ens ocupem de programes que ja funcionen, els hàgim fet nosaltres o no. Actualitzacions, correccions i millores, amb la feina feta sempre a la vista.",
    pas: "Explica’ns què tens en marxa.",
    demana: [
      "Què fa el programa i qui el fa servir",
      "Qui el va fer, i quan",
      "Si teniu el codi i els accessos",
      "Què us preocupa ara mateix",
    ],
    relacionats: ["revisio-apps-ia", "consultoria-arquitectura", "aplicacions-internes"],
  },
  {
    slug: "consultoria-tecnologica",
    dibuix: "opinio",
    curt: "Consultoria tecnològica",
    que: "T’ajudem a triar eines i proveïdors.",
    nom: "Segona opinió",
    descriptor: "Consultoria per triar eines i proveïdors",
    situacio: "Ens han fet una proposta i no sabem si ens convé.",
    titol: "Consultoria tecnològica: triar eines i proveïdors | Compila",
    descripcio:
      "Abans de signar un pressupost o triar una eina, t’ajudem a entendre què compres, de què dependràs i quines alternatives tens.",
    entrada:
      "Abans de signar un pressupost, triar una eina o canviar de proveïdor, t’ajudem a entendre què compres, de què dependràs i quines alternatives tens.",
    pas: "Explica’ns què t’han proposat.",
    demana: [
      "Quina decisió has de prendre",
      "Quines opcions tens sobre la taula",
      "Quan has de respondre",
      "Què et fa dubtar",
    ],
    relacionats: ["consultoria-arquitectura", "aplicacions-internes", "automatitzacions"],
  },
];

const enllac = (slug: string) => ({ href: `/serveis/${slug}/`, text: servei(slug).curt });

/** Les nou fitxes, agrupades per necessitat. És l'ordre de la portada i de /serveis/. */
export const necessitats = [
  {
    titol: "Treballar millor",
    enllacos: ["automatitzacions", "integracions", "aplicacions-internes"].map(enllac),
  },
  {
    titol: "Llançar un projecte",
    enllacos: ["zero-to-mvp", "revisio-apps-ia", "pagines-web"].map(enllac),
  },
  {
    titol: "Decidir i cuidar",
    enllacos: ["consultoria-tecnologica", "consultoria-arquitectura", "manteniment"].map(enllac),
  },
];

export const slugDe = (href: string) => href.split("/")[2];

export function servei(slug: string): Servei {
  const trobat = serveis.find((s) => s.slug === slug);
  if (!trobat) throw new Error(`No hi ha cap servei amb l'slug "${slug}"`);
  return trobat;
}
