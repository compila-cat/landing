/** Per a les dades estructurades i per a qui navega sense JavaScript. No s'enllaça enlloc. */
export const adreca = "info@compila.cat";
export const raoSocial = "Compila, Solucions Tecnològiques SL";
export const github = "https://github.com/compila-cat";
export const linkedin = "https://www.linkedin.com/company/compila-cat/";

/** El formulari de contacte, amb el servei o el producte de què es parla. */
export const contactePer = (slug: string) => `/contacte/?servei=${encodeURIComponent(slug)}`;
