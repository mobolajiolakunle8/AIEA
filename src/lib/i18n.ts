export type SupportedLang = "en" | "fr" | "pt" | "sw";
export type SupportedCurrency = "USD" | "GBP" | "EUR" | "NGN" | "KES" | "ZAR";

export const CURRENCIES: Record<
  SupportedCurrency,
  { symbol: string; rateFromUsd: number; label: string }
> = {
  USD: { symbol: "$", rateFromUsd: 1, label: "USD ($)" },
  GBP: { symbol: "£", rateFromUsd: 0.79, label: "GBP (£)" },
  EUR: { symbol: "€", rateFromUsd: 0.92, label: "EUR (€)" },
  NGN: { symbol: "₦", rateFromUsd: 1550, label: "NGN (₦)" },
  KES: { symbol: "KSh ", rateFromUsd: 129, label: "KES (KSh)" },
  ZAR: { symbol: "R", rateFromUsd: 18.2, label: "ZAR (R)" },
};

export const LANGUAGES: Record<SupportedLang, { name: string; native: string }> = {
  en: { name: "English", native: "EN" },
  fr: { name: "Français", native: "FR" },
  pt: { name: "Português", native: "PT" },
  sw: { name: "Kiswahili", native: "SW" },
};

export function formatProgrammePrice(
  priceUsd: number,
  isFree: boolean,
  currency: SupportedCurrency = "USD"
): string {
  if (isFree || priceUsd === 0) return "Free Open Access";
  const cfg = CURRENCIES[currency] || CURRENCIES.USD;
  const converted = Math.round(priceUsd * cfg.rateFromUsd);
  return `${cfg.symbol}${converted.toLocaleString("en-US")}`;
}

export interface TranslationBundle {
  tagline: string;
  heroHeadline: string;
  heroSubhead: string;
  exploreProgrammes: string;
  applyAdmissions: string;
  startFreeCourse: string;
  navAbout: string;
  navFaculties: string;
  navProgrammes: string;
  navAdmissions: string;
  navResources: string;
  navCorporate: string;
  navPartnerships: string;
  navContact: string;
  navVerify: string;
  navFaq: string;
  navInstitution: string;
  navCommunities: string;
  navTutors: string;
  signIn: string;
  applyNow: string;
  studentPortal: string;
  freeBadge: string;
  selfPaced: string;
  instructorLed: string;
  tuitionLabel: string;
  weeksLabel: string;
  exploreLabel: string;
  featuredTitle: string;
  featuredSubtitle: string;
  viewAllProgrammes: string;
  facultiesTitle: string;
  exploreFaculties: string;
  pillar1Title: string;
  pillar1Body: string;
  pillar2Title: string;
  pillar2Body: string;
  pillar3Title: string;
  pillar3Body: string;
  lmsBannerHeadline: string;
  lmsBannerBody: string;
  enterpriseHeadline: string;
  enterpriseBody: string;
  footerTagline: string;
  footerDisclosure: string;
}

export const TRANSLATIONS: Record<SupportedLang, TranslationBundle> = {
  en: {
    tagline: "LEARN. MASTER. EXCEL.",
    heroHeadline: "Global AI Education Built for Lasting Career Excellence.",
    heroSubhead:
      "Artificial Intelligence Excellence Academy (AIEA) delivers rigorous, online-first applied AI engineering, executive strategy, and governance programmes designed for ambitious professionals and institutions worldwide.",
    exploreProgrammes: "Explore Programmes",
    applyAdmissions: "Apply for Admissions",
    startFreeCourse: "Start Free Intro Course",
    navAbout: "About",
    navFaculties: "Faculties",
    navProgrammes: "Programmes",
    navAdmissions: "Admissions",
    navResources: "Resources",
    navCorporate: "Corporate Training",
    navPartnerships: "Partnerships",
    navContact: "Contact",
    navVerify: "Verify Certificate",
    navFaq: "FAQ",
    navInstitution: "Institution",
    navCommunities: "Communities",
    navTutors: "Tutors & Faculty",
    signIn: "Sign In",
    applyNow: "Apply Now",
    studentPortal: "Learning Portal",
    freeBadge: "Free Open Access",
    selfPaced: "Self-Paced",
    instructorLed: "Instructor-Led",
    tuitionLabel: "Tuition",
    weeksLabel: "Weeks",
    exploreLabel: "Explore",
    featuredTitle: "Featured Programmes & Open Pathways",
    featuredSubtitle:
      "Start free with foundational AI literacy or advance through applied engineering, MLOps, executive strategy, and regulatory governance cohorts.",
    viewAllProgrammes: "View All Programmes",
    facultiesTitle: "Four Specialized Faculties",
    exploreFaculties: "Explore All Faculties",
    pillar1Title: "Self-Paced & Instructor-Led Learning",
    pillar1Body:
      "Begin immediately with free open-access modules or join live faculty-led cohorts featuring studio seminars, graded capstones, and personalized review.",
    pillar2Title: "Dedicated Course Communities",
    pillar2Body:
      "Submitting an application immediately unlocks your private programme community for faculty announcements, technical questions, and peer learning.",
    pillar3Title: "Verifiable Completion Credentials",
    pillar3Body:
      "Graduates earn downloadable PDF Certificates with unique public verification IDs and QR codes—paired with transparent accreditation review disclosure.",
    lmsBannerHeadline:
      "An Integrated Learning Management System Designed for Serious Practitioners.",
    lmsBannerBody:
      "Every AIEA programme combines studio-grade video instruction, structured analytical guides, downloadable field checklists, auto-graded knowledge checks, live faculty clinics, and direct instructor feedback.",
    enterpriseHeadline: "Upskill Your Organization or Partner with AIEA.",
    enterpriseBody:
      "From private 30-seat banking and telecom cohorts to university faculty collaborations, AIEA designs structured technical and governance training tailored to institutional outcomes.",
    footerTagline:
      "Artificial Intelligence Excellence Academy is a global, online-first institution delivering accessible applied AI education, executive leadership tracks, and verifiable career credentials.",
    footerDisclosure:
      "AIEA issues verifiable Certificates of Completion with unique public IDs and QR codes. Formal institutional accreditation pathways remain under active evaluation.",
  },
  fr: {
    tagline: "APPRENDRE. MAÎTRISER. EXCELLER.",
    heroHeadline: "L'éducation mondiale en IA conçue pour l'excellence professionnelle.",
    heroSubhead:
      "Artificial Intelligence Excellence Academy (AIEA) propose des programmes rigoureux en ligne d'ingénierie IA appliquée, de stratégie exécutive et de gouvernance pour les professionnels et institutions du monde entier.",
    exploreProgrammes: "Explorer les programmes",
    applyAdmissions: "Déposer une candidature",
    startFreeCourse: "Commencer le cours gratuit",
    navAbout: "À propos",
    navFaculties: "Facultés",
    navProgrammes: "Programmes",
    navAdmissions: "Admissions",
    navResources: "Ressources",
    navCorporate: "Formation Entreprise",
    navPartnerships: "Partenariats",
    navContact: "Contact",
    navVerify: "Vérifier un certificat",
    navFaq: "FAQ",
    navInstitution: "Institution",
    navCommunities: "Communautés",
    navTutors: "Tuteurs et corps professoral",
    signIn: "Connexion",
    applyNow: "Postuler",
    studentPortal: "Portail d'apprentissage",
    freeBadge: "Accès Libre Gratuit",
    selfPaced: "À votre rythme",
    instructorLed: "Dirigé par un instructeur",
    tuitionLabel: "Frais de scolarité",
    weeksLabel: "Semaines",
    exploreLabel: "Découvrir",
    featuredTitle: "Programmes phares et parcours ouverts",
    featuredSubtitle:
      "Commencez gratuitement avec les bases de l'IA ou progressez via nos cohortes d'ingénierie appliquée, MLOps, stratégie exécutive et gouvernance.",
    viewAllProgrammes: "Voir tous les programmes",
    facultiesTitle: "Quatre facultés spécialisées",
    exploreFaculties: "Explorer toutes les facultés",
    pillar1Title: "Apprentissage autonome et encadré",
    pillar1Body:
      "Démarrez immédiatement avec des modules gratuits ou rejoignez des cohortes dirigées par des professeurs avec séminaires en direct.",
    pillar2Title: "Communautés de cours dédiées",
    pillar2Body:
      "Votre candidature débloque immédiatement la communauté privée du programme pour les annonces, questions techniques et échanges entre pairs.",
    pillar3Title: "Certificats PDF vérifiables",
    pillar3Body:
      "Les diplômés reçoivent un certificat PDF officiel avec identifiant public et code QR, tout en respectant une transparence totale sur l'accréditation.",
    lmsBannerHeadline:
      "Un système de gestion de l'apprentissage conçu pour les praticiens exigeants.",
    lmsBannerBody:
      "Chaque programme AIEA combine séminaires vidéo, guides analytiques, fiches téléchargeables, quiz notés, sessions en direct et retours d'instructeurs.",
    enterpriseHeadline: "Formez vos équipes ou collaborez avec AIEA.",
    enterpriseBody:
      "Des cohortes d'entreprise sur mesure aux partenariats universitaires, AIEA conçoit des formations techniques et de gouvernance adaptées à vos objectifs.",
    footerTagline:
      "Artificial Intelligence Excellence Academy est une institution mondiale en ligne dédiée à l'éducation en IA appliquée, au leadership exécutif et aux certifications vérifiables.",
    footerDisclosure:
      "AIEA délivre des certificats de réussite vérifiables par identifiant unique et QR code. Les démarches d'accréditation formelle sont en cours d'évaluation.",
  },
  pt: {
    tagline: "APRENDER. DOMINAR. SUPERAR.",
    heroHeadline: "Educação Global em IA Construída para Excelência Profissional.",
    heroSubhead:
      "A Artificial Intelligence Excellence Academy (AIEA) oferece programas rigorosos e online de engenharia de IA aplicada, estratégia executiva e governança para profissionais e instituições em todo o mundo.",
    exploreProgrammes: "Explorar Programas",
    applyAdmissions: "Candidatar-se",
    startFreeCourse: "Iniciar Curso Gratuito",
    navAbout: "Sobre",
    navFaculties: "Faculdades",
    navProgrammes: "Programas",
    navAdmissions: "Admissões",
    navResources: "Recursos",
    navCorporate: "Treinamento Corporativo",
    navPartnerships: "Parcerias",
    navContact: "Contato",
    navVerify: "Verificar Certificado",
    navFaq: "Perguntas",
    navInstitution: "Instituição",
    navCommunities: "Comunidades",
    navTutors: "Tutores e Corpo Docente",
    signIn: "Entrar",
    applyNow: "Candidatar",
    studentPortal: "Portal de Ensino",
    freeBadge: "Acesso Aberto Gratuito",
    selfPaced: "Ritmo Próprio",
    instructorLed: "Com Instrutor",
    tuitionLabel: "Investimento",
    weeksLabel: "Semanas",
    exploreLabel: "Explorar",
    featuredTitle: "Programas em Destaque e Trilhas Abertas",
    featuredSubtitle:
      "Comece gratuitamente com fundamentos de IA ou avance em engenharia aplicada, MLOps, estratégia executiva e governança.",
    viewAllProgrammes: "Ver Todos os Programas",
    facultiesTitle: "Quatro Faculdades Especializadas",
    exploreFaculties: "Explorar Todas as Faculdades",
    pillar1Title: "Ensino Autônomo e com Instrutores",
    pillar1Body:
      "Comece imediatamente com módulos gratuitos ou participe de turmas ao vivo com seminários e avaliação docente.",
    pillar2Title: "Comunidades Dedicadas por Curso",
    pillar2Body:
      "Ao enviar sua candidatura, você desbloqueia automaticamente a comunidade privada do programa para debates e avisos.",
    pillar3Title: "Certificados PDF Verificáveis",
    pillar3Body:
      "Os concluintes recebem certificados em PDF com ID público único e QR code, com transparência total sobre o processo de acreditação.",
    lmsBannerHeadline:
      "Um Sistema de Gestão de Aprendizagem Projetado para Profissionais Sérios.",
    lmsBannerBody:
      "Cada programa AIEA combina aulas em vídeo, guias analíticos, materiais para download, avaliações automáticas e feedback direto de instrutores.",
    enterpriseHeadline: "Capacite sua Organização ou Seja Parceiro da AIEA.",
    enterpriseBody:
      "De turmas corporativas personalizadas a alianças universitárias, a AIEA entrega capacitação técnica e estratégica sob medida.",
    footerTagline:
      "A Artificial Intelligence Excellence Academy é uma instituição global online dedicada à educação acessível em IA aplicada, liderança e credenciais verificáveis.",
    footerDisclosure:
      "A AIEA emite Certificados de Conclusão verificáveis com ID único e código QR. Os processos formais de acreditação seguem em avaliação.",
  },
  sw: {
    tagline: "JIFUNZE. MILIKI. BORA ZAIDI.",
    heroHeadline: "Elimu ya Kimataifa ya AI Iliyojengwa kwa Ubora wa Kazi.",
    heroSubhead:
      "Artificial Intelligence Excellence Academy (AIEA) inatoa programu thabiti za mtandaoni za uhandisi wa AI, mikakati ya uongozi, na utawala kwa wataalamu na taasisi kote duniani.",
    exploreProgrammes: "Chunguza Programu",
    applyAdmissions: "Omba Kujiunga",
    startFreeCourse: "Anza Kozi ya Bure",
    navAbout: "Kuhusu",
    navFaculties: "Vitivo",
    navProgrammes: "Programu",
    navAdmissions: "Udahili",
    navResources: "Rasilimali",
    navCorporate: "Mafunzo ya Makampuni",
    navPartnerships: "Ushirikiano",
    navContact: "Mawasiliano",
    navVerify: "Thibitisha Cheti",
    navFaq: "Maswali",
    navInstitution: "Taasisi",
    navCommunities: "Jumuiya",
    navTutors: "Walimu na Vitivo",
    signIn: "Ingia",
    applyNow: "Omba Sasa",
    studentPortal: "Mlango wa Masomo",
    freeBadge: "Ufikiaji Bure",
    selfPaced: "Kwa Kasi Yako",
    instructorLed: "Na Mwalimu",
    tuitionLabel: "Ada",
    weeksLabel: "Wiki",
    exploreLabel: "Fungua",
    featuredTitle: "Programu Kuu na Njia Wazi",
    featuredSubtitle:
      "Anza bure na misingi ya AI au endelea na uhandisi wa ML, MLOps, mikakati ya uongozi, na utawala wa kimaadili.",
    viewAllProgrammes: "Tazama Programu Zote",
    facultiesTitle: "Vitivo Vinne Maalum",
    exploreFaculties: "Chunguza Vitivo Vyote",
    pillar1Title: "Masomo ya Kujisomea na ya Walimu",
    pillar1Body:
      "Anza mara moja na moduli za bure au jiunge na madarasa ya moja kwa moja yanayoongozwa na wataalamu.",
    pillar2Title: "Jumuiya Maalum za Kozi",
    pillar2Body:
      "Kutuma maombi kunafungua moja kwa moja jumuiya binafsi ya kozi kwa majadiliano, matangazo, na maswali.",
    pillar3Title: "Vyeti vya PDF Vinavyothibitishwa",
    pillar3Body:
      "Wahitimu hupokea vyeti vya PDF vyenye namba ya uthibitishaji na msimbo wa QR pamoja na uwazi kuhusu tathmini ya ithibati.",
    lmsBannerHeadline:
      "Mfumo Jumuishi wa Masomo Ulioundwa kwa Wataalamu Wanaozingatia Ubora.",
    lmsBannerBody:
      "Kila programu ya AIEA ina mihadhara ya video, miongozo ya uchambuzi, nyenzo za kupakua, majaribio, na maoni ya walimu.",
    enterpriseHeadline: "Kuza Uwezo wa Shirika Lako au Shirikiana na AIEA.",
    enterpriseBody:
      "Kuanzia mafunzo ya makampuni hadi ushirikiano wa vyuo vikuu, AIEA huandaa programu za kiufundi na utawala zenye matokeo halisi.",
    footerTagline:
      "Artificial Intelligence Excellence Academy ni taasisi ya kimataifa ya mtandaoni inayotoa elimu bora ya AI na vyeti vinavyothibitishwa.",
    footerDisclosure:
      "AIEA hutoa Vyeti vya Kukamilisha vinavyothibitishwa kwa ID ya kipekee na QR code. Michakato rasmi ya ithibati inaendelea kutathminiwa.",
  },
};

const PROGRAMME_LOCALIZATION: Record<
  string,
  Partial<Record<SupportedLang, { title: string; subtitle: string }>>
> = {
  "AIEA-101": {
    fr: {
      title: "Fondements de l'Intelligence Artificielle et Flux de Travail Modernes",
      subtitle:
        "Un parcours introductif gratuit et rigoureux expliquant comment le machine learning et les modèles de fondation créent une valeur réelle.",
    },
    pt: {
      title: "Fundamentos de Inteligência Artificial e Fluxos Modernos",
      subtitle:
        "Uma trilha introdutória gratuita e rigorosa sobre como machine learning e modelos modernos geram valor real.",
    },
    sw: {
      title: "Misingi ya Akili Bandia na Mifumo ya Kisasa ya Kazi",
      subtitle:
        "Kozi ya bure ya utangulizi inayoelezea kwa kina jinsi ujifunzaji wa mashine na mifumo ya AI inavyofanya kazi.",
    },
  },
  "AIEA-104": {
    fr: {
      title: "Introduction à l'IA Responsable et à l'Éthique Organisationnelle",
      subtitle:
        "Cours d'introduction gratuit sur la responsabilité algorithmique, la confidentialité des données et la gouvernance des risques.",
    },
    pt: {
      title: "Introdução à IA Responsável e Ética Organizacional",
      subtitle:
        "Curso introdutório gratuito sobre responsabilidade algorítmica, privacidade e gestão de riscos de IA.",
    },
    sw: {
      title: "Utangulizi wa AI yenye Uwajibikaji na Maadili ya Taasisi",
      subtitle:
        "Kozi ya bure kuhusu haki ya algoriti, ulinzi wa faragha, na udhibiti wa hatari za AI.",
    },
  },
  "AIEA-301": {
    fr: {
      title: "Diplôme d'Ingénierie Machine Learning Appliqué & LLM",
      subtitle:
        "Programme intensif en cohorte couvrant la modélisation prédictive, le RAG vectoriel et les systèmes IA en production.",
    },
    pt: {
      title: "Diploma em Engenharia de Machine Learning Aplicado e LLMs",
      subtitle:
        "Programa intensivo em turma sobre modelagem preditiva, recuperação vetorial RAG e sistemas de IA em produção.",
    },
    sw: {
      title: "Stashahada ya Uhandisi wa Machine Learning na Mifumo ya LLM",
      subtitle:
        "Programu ya kina inayofundisha ujenzi wa mifumo ya RAG, tathmini, na uwekaji wa AI katika uzalishaji.",
    },
  },
  "AIEA-402": {
    fr: {
      title: "Certificat Exécutif en Stratégie IA & Transformation",
      subtitle:
        "Parcours de niveau direction pour décideurs et fondateurs pilotant la performance organisationnelle par l'IA.",
    },
    pt: {
      title: "Certificado Executivo em Estratégia de IA e Transformação",
      subtitle:
        "Programa executivo para diretores e fundadores liderarem a transformação organizacional com ROI mensurável.",
    },
    sw: {
      title: "Cheti cha Uongozi wa Mikakati ya AI na Mabadiliko ya Biashara",
      subtitle:
        "Programu ya viongozi waandamizi na wakurugenzi wanaoongoza mageuzi ya AI na uwekezaji wenye tija.",
    },
  },
};

export interface PortalBundle {
  profileSettings: string;
  redeemVoucher: string;
  sponsorPortal: string;
  fullName: string;
  country: string;
  currentRole: string;
  bio: string;
  saveChanges: string;
  changePassword: string;
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
  account: string;
  welcomeBack: string;
  voucherHeading: string;
  voucherHint: string;
  redeemButton: string;
  sponsorHeading: string;
}

export const PORTAL_TRANSLATIONS: Record<SupportedLang, PortalBundle> = {
  en: {
    profileSettings: "Profile & Security",
    redeemVoucher: "Redeem a sponsor voucher",
    sponsorPortal: "Sponsor portal",
    fullName: "Full name",
    country: "Country",
    currentRole: "Current role",
    bio: "Professional bio",
    saveChanges: "Save changes",
    changePassword: "Change password",
    currentPassword: "Current password",
    newPassword: "New password (min. 8 characters)",
    confirmPassword: "Confirm new password",
    account: "Account",
    welcomeBack: "Welcome back",
    voucherHeading: "Have a sponsor voucher?",
    voucherHint: "Enter the code from your sponsor's invitation to enrol at no cost.",
    redeemButton: "Redeem voucher",
    sponsorHeading: "Sponsor & team enrolment",
  },
  fr: {
    profileSettings: "Profil et sécurité",
    redeemVoucher: "Utiliser un bon sponsorisé",
    sponsorPortal: "Espace sponsor",
    fullName: "Nom complet",
    country: "Pays",
    currentRole: "Poste actuel",
    bio: "Biographie professionnelle",
    saveChanges: "Enregistrer",
    changePassword: "Changer le mot de passe",
    currentPassword: "Mot de passe actuel",
    newPassword: "Nouveau mot de passe (8 caractères min.)",
    confirmPassword: "Confirmer le nouveau mot de passe",
    account: "Compte",
    welcomeBack: "Bon retour",
    voucherHeading: "Vous avez un bon sponsorisé ?",
    voucherHint: "Saisissez le code de votre invitation pour vous inscrire sans frais.",
    redeemButton: "Utiliser le bon",
    sponsorHeading: "Inscriptions sponsorisées et équipes",
  },
  pt: {
    profileSettings: "Perfil e segurança",
    redeemVoucher: "Resgatar voucher de patrocínio",
    sponsorPortal: "Portal do patrocinador",
    fullName: "Nome completo",
    country: "País",
    currentRole: "Cargo atual",
    bio: "Biografia profissional",
    saveChanges: "Salvar alterações",
    changePassword: "Alterar senha",
    currentPassword: "Senha atual",
    newPassword: "Nova senha (mín. 8 caracteres)",
    confirmPassword: "Confirmar nova senha",
    account: "Conta",
    welcomeBack: "Bem-vindo de volta",
    voucherHeading: "Tem um voucher de patrocínio?",
    voucherHint: "Digite o código do convite do seu patrocinador para se matricular sem custo.",
    redeemButton: "Resgatar voucher",
    sponsorHeading: "Matrículas patrocinadas e equipes",
  },
  sw: {
    profileSettings: "Wasifu na Usalama",
    redeemVoucher: "Tumia vocha ya mfadhili",
    sponsorPortal: "Mlango wa wafadhili",
    fullName: "Jina kamili",
    country: "Nchi",
    currentRole: "Nafasi ya sasa",
    bio: "Wasifu wa kitaaluma",
    saveChanges: "Hifadhi mabadiliko",
    changePassword: "Badilisha nenosiri",
    currentPassword: "Nenosiri la sasa",
    newPassword: "Nenosiri jipya (angalau herufi 8)",
    confirmPassword: "Thibitisha nenosiri jipya",
    account: "Akaunti",
    welcomeBack: "Karibu tena",
    voucherHeading: "Una vocha ya mfadhili?",
    voucherHint: "Weka msimbo kutoka kwa mwaliko wa mfadhili wako ili ujiunge bila malipo.",
    redeemButton: "Tumia vocha",
    sponsorHeading: "Udahili wa wafadhiliwa na timu",
  },
};

export function getTranslations(lang: SupportedLang) {
  return { ...TRANSLATIONS[lang], portal: PORTAL_TRANSLATIONS[lang] };
}

export function localizeProgramme<T extends { code: string; title: string; subtitle: string }>(
  prog: T,
  lang: SupportedLang
): T {
  if (lang === "en") return prog;
  const match = PROGRAMME_LOCALIZATION[prog.code]?.[lang];
  if (!match) return prog;
  return { ...prog, title: match.title, subtitle: match.subtitle };
}
