/* VOLET 41 — test unitaire du CIBLAGE STRICT (src/lib/scraping/ciblage.ts)
 * exécuté avec bun (TypeScript natif). */
import {
  filtrerCiblageStrict,
  filtrerCiblagePreuve,
  paysCorrespond,
  paysDifferent,
  nicheCorrespond,
} from "../src/lib/scraping/ciblage";
import { drapeau as drapeauD, indicatif as indicatifD } from "../src/lib/scraping/drapeaux";

const entreprise = (over: Record<string, unknown>) =>
  ({ siteWebPresent: true, ...over }) as never;

let echecs = 0;
const verifie = (libelle: string, attendu: boolean, obtenu: boolean) => {
  const ok = attendu === obtenu;
  if (!ok) echecs += 1;
  console.log(`${ok ? "OK  " : "ÉCHEC"} ${libelle} (attendu ${attendu}, obtenu ${obtenu})`);
};

/* --- Correspondance pays (strict) --- */
verifie(
  "FR : fiche pays=France → gardée",
  true,
  paysCorrespond(entreprise({ nom: "Bistro", pays: "France" }), "France"),
);
verifie(
  "FR : fiche adresse se terminant par France → gardée",
  true,
  paysCorrespond(
    entreprise({ nom: "Bistro", pays: undefined, adresse: "12 rue de la Paix, Paris, France" }),
    "France",
  ),
);
verifie(
  "FR : fiche Gabon → ÉCARTÉE",
  false,
  paysCorrespond(entreprise({ nom: "Librairie", pays: "Gabon" }), "France"),
);
verifie(
  "FR : fiche Chine → ÉCARTÉE",
  false,
  paysCorrespond(entreprise({ nom: "Usine", pays: "Chine" }), "France"),
);
verifie(
  "FR : République française ↔ France",
  true,
  paysCorrespond(entreprise({ nom: "X", pays: "République française" }), "France"),
);
verifie(
  "Bénin : fiche Bénin → gardée",
  true,
  paysCorrespond(entreprise({ nom: "Échoppe", pays: "Bénin" }), "Bénin"),
);

/* --- Preuve d'autre pays (Instagram / LinkedIn) --- */
verifie(
  "preuve : fiche Gabon (cible France) → différent",
  true,
  paysDifferent(entreprise({ nom: "A", pays: "Gabon" }), "France"),
);
verifie(
  "preuve : localisation « Libreville, Gabon » (cible France) → différent",
  true,
  paysDifferent(entreprise({ nom: "A", localisation: "Libreville, Gabon", pays: undefined }), "France"),
);
verifie(
  "preuve : fiche Paris, France → pas différent",
  false,
  paysDifferent(entreprise({ nom: "A", localisation: "Paris, France", pays: "France" }), "France"),
);
verifie(
  "preuve : fiche sans pays (recherche déjà ciblée) → pas différent",
  false,
  paysDifferent(entreprise({ nom: "A", localisation: "Lyon" }), "France"),
);
verifie(
  "preuve : bio « machine à café » (cible Chine) → PAS « Chine » (frontières de mots)",
  false,
  paysDifferent(entreprise({ nom: "Torréfaction", bio: "machine à café de qualité" }), "Chine"),
);

/* --- Niche --- */
verifie(
  "niche : « salon de coiffure » vs catégorie « Salon de coiffure » → gardé",
  true,
  nicheCorrespond(entreprise({ nom: "Coiff'_style", niche: "Salon de coiffure" }), "salon de coiffure"),
);
verifie(
  "niche : « clinique dentaire » vs « Dentiste » → gardé",
  true,
  nicheCorrespond(entreprise({ nom: "Cabinet", niche: "Dentiste" }), "clinique dentaire"),
);
verifie(
  "niche : « restaurant » vs « Pharmacie » → ÉCARTÉ",
  false,
  nicheCorrespond(entreprise({ nom: "Pharma", niche: "Pharmacie" }), "restaurant"),
);

/* --- Filtre complet (strict) --- */
const melange = [
  entreprise({ nom: "Restaurant Lyon", pays: "France", niche: "Restaurant", localisation: "Lyon" }),
  entreprise({ nom: "Restaurant Libreville", pays: "Gabon", niche: "Restaurant", localisation: "Libreville" }),
  entreprise({ nom: "Restaurant Pékin", pays: "Chine", niche: "Restaurant", localisation: "Pékin" }),
  entreprise({ nom: "Pharmacie Paris", pays: "France", niche: "Pharmacie", localisation: "Paris" }),
];
const resultat = filtrerCiblageStrict(melange as never, { pays: "France", motsCles: "restaurant" });
verifie("filtre strict : 1 gardée sur 4 (France + restaurant)", 1, resultat.gardees.length);
verifie("filtre strict : 2 écartées lieu (Gabon, Chine)", 2, resultat.ecarteesLieu);
verifie("filtre strict : 1 écartée niche (Pharmacie)", 1, resultat.ecarteesNiche);
verifie(
  "filtre strict : la gardée est bien le restaurant de Lyon",
  true,
  resultat.gardees[0]?.nom === "Restaurant Lyon",
);

/* --- Filtre par preuve (Instagram / LinkedIn) --- */
const preuve = filtrerCiblagePreuve(melange as never, { pays: "France" });
verifie("filtre preuve : 3 gardées (Gabon et Chine écartés)", 2, preuve.gardees.length);
verifie("filtre preuve : 2 écartées lieu", 2, preuve.ecarteesLieu);

/* --- Drapeaux et indicatifs --- */
verifie("drapeau FR = 🇫🇷", true, drapeauD("FR") === "🇫🇷");
verifie("drapeau BJ = 🇧🇯", true, drapeauD("BJ") === "🇧🇯");
verifie("indicatif FR = +33", true, indicatifD("FR") === "+33");
verifie("indicatif BJ = +229", true, indicatifD("BJ") === "+229");
verifie("indicatif GA = +241", true, indicatifD("GA") === "+241");
verifie("indicatif CN = +86", true, indicatifD("CN") === "+86");

console.log(echecs === 0 ? "\nTOUT OK — ciblage strict vérifié." : `\n${echecs} ÉCHEC(S) — voir ci-dessus.`);
process.exit(echecs === 0 ? 0 : 1);
