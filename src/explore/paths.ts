const uca = "https://www.uca.ma/fr/formations/formation-initiale/";
export const paths = [
  {
    id: "licence",
    degree: "Licence",
    title: "Sciences informatiques",
    city: "Marrakech",
    school: "Faculté des sciences Semlalia",
    steps: ["Tronc commun MIP", "Sciences informatiques", "Licence"],
    focus: "Explorer les liens entre mathématiques et informatique.",
    next: "Consulter le programme MIP et les modalités d’inscription à la faculté.",
    source: uca + "mip-sciences-informatiques",
  },
  {
    id: "ingenieur",
    degree: "Ingénieur d’État",
    title: "Génie informatique",
    city: "Marrakech",
    school: "ENSA Marrakech",
    steps: ["Cycle préparatoire", "Orientation en filière", "Cycle ingénieur"],
    focus: "Concevoir des logiciels et des systèmes informatiques.",
    next: "Vérifier l’accès au cycle préparatoire puis les modalités d’affectation en génie informatique.",
    source: uca + "genie-informatique",
  },
  {
    id: "dut",
    degree: "DUT",
    title: "Génie informatique",
    city: "Essaouira",
    school: "EST Essaouira",
    steps: ["Candidature en EST", "Génie informatique", "DUT"],
    focus: "Développer des compétences pratiques en logiciel et réseaux.",
    next: "Consulter l’avis de candidature de l’EST et les séries de bac acceptées.",
    source:
      "https://www.uca.ma/este/fr/departement/est-essaouira/diplome-universitaire-de-technologie-genie-informatique",
  },
];
export type Path = (typeof paths)[number];
