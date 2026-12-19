import type { Locale } from './routing'

/** Exact legacy-copy replacements only. New editorial copy is left untouched.
 * Applied to CMS reads so existing records and future seeds behave alike,
 * without overwriting editors' data or requiring a production data migration. */
const english: Record<string, string> = {
  'All Businesses Types': 'Businesses We Serve',
  'Our Industry Expertises': 'Our Industry Expertise',
  'Startups Business': 'Startups',
  'Small Business': 'Small Businesses',
  'Enterprise Business': 'Enterprises',
  'Agency Business': 'Agencies',
  'Top Talents': 'Top Talent',
  'Contact us': 'Contact Us',
  'Our locations': 'Our Locations',
}

const contact = {
  en: ['Contact Us', "Let's Talk Business!"],
  ar: ['تواصل معنا', 'لنتحدث عن مشروعك!'],
  de: ['Kontaktieren Sie uns', 'Sprechen wir über Ihr Projekt!'],
  fr: ['Contactez-nous', 'Parlons de votre projet !'],
  es: ['Contáctanos', '¡Hablemos de tu proyecto!'],
} satisfies Record<Locale, [string, string]>

export const certificationHeading: Record<Locale, string> = {
  en: 'Partnerships & Certifications', ar: 'الشراكات والشهادات',
  de: 'Partnerschaften & Zertifizierungen', fr: 'Partenariats et certifications',
  es: 'Alianzas y certificaciones',
}

export const talentStatement = {
  de: { before: 'Mehr als 50 Unternehmen setzen auf', highlight: 'die besten 3 % der Tech-Talente', after: 'zur Erweiterung ihrer Entwicklungsteams.' },
  fr: { before: 'Plus de 50 entreprises font appel aux', highlight: '3 % des meilleurs talents', after: 'pour développer leurs équipes techniques.' },
  es: { before: 'Más de 50 empresas confían en', highlight: 'el 3 % del mejor talento tecnológico', after: 'para ampliar sus equipos de desarrollo.' },
}

export function correctQaCopy(text: string, locale: Locale): string {
  if (/^let[’']s talk business!$/i.test(text)) return contact[locale][1]
  if (/^contact us$/i.test(text)) return contact[locale][0]
  if (locale === 'de' && text === 'Meet Fika AI') return 'Fika AI kennenlernen'
  return locale === 'en' ? english[text] ?? text : text
}

export function correctQaDocument<T>(value: T, locale: Locale): T {
  if (typeof value === 'string') return correctQaCopy(value, locale) as T
  if (Array.isArray(value)) return value.map((item) => correctQaDocument(item, locale)) as T
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, correctQaDocument(item, locale)])) as T
  }
  return value
}

// The home <title> and snippet Google shows — kept out of the CMS so a "Home"
// meta title can never ship again.
export const homeTitle: Record<Locale, string> = {
  en: 'Fekra Technologies | Software Outsourcing & Dedicated Teams',
  ar: 'فكرة تكنولوجيز | تعهيد البرمجيات والفرق المخصصة',
  de: 'Fekra Technologies | Software-Outsourcing & dedizierte Teams',
  fr: 'Fekra Technologies | Externalisation logicielle & équipes dédiées',
  es: 'Fekra Technologies | Outsourcing de software y equipos dedicados',
}

export const homeDescription: Record<Locale, string> = {
  en: 'Build your team with Fekra Technologies. We provide software outsourcing and dedicated developers to help businesses scale and deliver quality digital products.',
  ar: 'ابنِ فريقك مع فكرة تكنولوجيز. نقدّم خدمات تعهيد البرمجيات ومطوّرين مخصّصين لمساعدة الشركات على التوسع وتقديم منتجات رقمية عالية الجودة.',
  de: 'Bauen Sie Ihr Team mit Fekra Technologies auf. Wir bieten Software-Outsourcing und dedizierte Entwickler, damit Unternehmen wachsen und hochwertige digitale Produkte liefern.',
  fr: 'Constituez votre équipe avec Fekra Technologies. Nous proposons l’externalisation logicielle et des développeurs dédiés pour aider les entreprises à croître et à livrer des produits numériques de qualité.',
  es: 'Forma tu equipo con Fekra Technologies. Ofrecemos outsourcing de software y desarrolladores dedicados para ayudar a las empresas a crecer y entregar productos digitales de calidad.',
}

/** Title + meta description of the pages we want as Google sitelinks. */
type Sitelink = 'services' | 'about' | 'blog' | 'contact' | 'careers'
export const sitelinkCopy: Record<Locale, Record<Sitelink, { title: string; description: string }>> = {
  en: {
    services: { title: 'Services', description: 'Hire dedicated developers, QA, DevOps and AI engineers through Fekra Technologies: staff augmentation, dedicated teams and software outsourcing.' },
    about: { title: 'About Us', description: 'Meet Fekra Technologies, the Egypt-based software outsourcing partner. Learn who we are, how we vet engineers and how we build dedicated teams.' },
    blog: { title: 'Blog', description: 'Practical guides on staff augmentation, dedicated teams, outsourcing contracts and hiring remote developers, from the Fekra Technologies team.' },
    contact: { title: 'Contact Us', description: 'Talk to Fekra Technologies about your team or project. Send a message, book a call or reach our offices by phone or email.' },
    careers: { title: 'Careers', description: 'Join Fekra Technologies. See open engineering roles, internships and future opportunities, and apply online with your CV.' },
  },
  ar: {
    services: { title: 'الخدمات', description: 'وظّف مطورين مخصّصين ومهندسي جودة وDevOps وذكاء اصطناعي مع فكرة تكنولوجيز: توسيع الفريق والفرق المخصّصة وتعهيد البرمجيات.' },
    about: { title: 'من نحن', description: 'تعرّف على فكرة تكنولوجيز، شريك تعهيد البرمجيات من مصر: من نحن، وكيف نختار المهندسين، وكيف نبني الفرق المخصّصة.' },
    blog: { title: 'المدونة', description: 'أدلة عملية عن توسيع الفريق والفرق المخصّصة وعقود التعهيد وتوظيف المطورين عن بُعد، من فريق فكرة تكنولوجيز.' },
    contact: { title: 'تواصل معنا', description: 'تواصل مع فكرة تكنولوجيز بشأن فريقك أو مشروعك: أرسل رسالة، أو احجز مكالمة، أو اتصل بمكاتبنا هاتفيًا أو عبر البريد.' },
    careers: { title: 'الوظائف', description: 'انضم إلى فكرة تكنولوجيز. اطّلع على الوظائف الهندسية المتاحة والتدريب والفرص المستقبلية، وقدّم سيرتك الذاتية عبر الإنترنت.' },
  },
  de: {
    services: { title: 'Leistungen', description: 'Dedizierte Entwickler, QA-, DevOps- und KI-Engineers mit Fekra Technologies: Staff Augmentation, dedizierte Teams und Software-Outsourcing.' },
    about: { title: 'Über uns', description: 'Lernen Sie Fekra Technologies kennen, Ihren Software-Outsourcing-Partner aus Ägypten: wer wir sind, wie wir Engineers prüfen und Teams aufbauen.' },
    blog: { title: 'Blog', description: 'Praxisleitfäden zu Staff Augmentation, dedizierten Teams, Outsourcing-Verträgen und der Einstellung von Remote-Entwicklern.' },
    contact: { title: 'Kontakt', description: 'Sprechen Sie mit Fekra Technologies über Ihr Team oder Projekt: Nachricht senden, Termin buchen oder unsere Büros per Telefon oder E-Mail erreichen.' },
    careers: { title: 'Karriere', description: 'Werden Sie Teil von Fekra Technologies: offene Engineering-Stellen, Praktika und künftige Chancen. Bewerben Sie sich online mit Ihrem Lebenslauf.' },
  },
  fr: {
    services: { title: 'Services', description: 'Recrutez des développeurs dédiés et des ingénieurs QA, DevOps et IA avec Fekra Technologies : renfort d’équipe, équipes dédiées et externalisation.' },
    about: { title: 'À propos', description: 'Découvrez Fekra Technologies, partenaire d’externalisation logicielle basé en Égypte : qui nous sommes, comment nous sélectionnons nos ingénieurs.' },
    blog: { title: 'Blog', description: 'Guides pratiques sur le renfort d’équipe, les équipes dédiées, les contrats d’externalisation et le recrutement de développeurs à distance.' },
    contact: { title: 'Contact', description: 'Parlez à Fekra Technologies de votre équipe ou de votre projet : envoyez un message, réservez un appel ou contactez nos bureaux.' },
    careers: { title: 'Carrières', description: 'Rejoignez Fekra Technologies : postes d’ingénierie ouverts, stages et opportunités futures. Postulez en ligne avec votre CV.' },
  },
  es: {
    services: { title: 'Servicios', description: 'Contrata desarrolladores dedicados e ingenieros de QA, DevOps e IA con Fekra Technologies: ampliación de equipos, equipos dedicados y outsourcing.' },
    about: { title: 'Sobre nosotros', description: 'Conoce Fekra Technologies, socio de outsourcing de software con sede en Egipto: quiénes somos y cómo seleccionamos a nuestros ingenieros.' },
    blog: { title: 'Blog', description: 'Guías prácticas sobre ampliación de equipos, equipos dedicados, contratos de outsourcing y contratación de desarrolladores remotos.' },
    contact: { title: 'Contacto', description: 'Habla con Fekra Technologies sobre tu equipo o proyecto: envía un mensaje, reserva una llamada o contacta con nuestras oficinas.' },
    careers: { title: 'Empleo', description: 'Únete a Fekra Technologies: puestos de ingeniería abiertos, prácticas y oportunidades futuras. Postula en línea con tu CV.' },
  },
}
