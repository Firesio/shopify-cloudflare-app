import type { Translator } from "@firesio/app/i18n";

/**
 * The words of the app's own pages as plain-string objects, built from the catalogue (`locales/<language>/app.json`) in a loader and handed to a component as
 * props, so a component never reads the catalogue and a test hands it any words. The package's pages do the same (`membersLabelsOf(t, ...)`, `plansLabelsOf(t, ...)`).
 */
type Words = Pick<Translator, "t">;

export interface NavLabels {
  readonly home: string;
  readonly support: string;
  readonly plan: string;
  readonly team: string;
  readonly settings: string;
  /** The staff phone app's own page (only while `PWA` is on). */
  readonly phones: string;
}

export function navLabelsOf({ t }: Words): NavLabels {
  return { home: t("nav.home"), support: t("nav.support"), plan: t("nav.plan"), team: t("nav.team"), settings: t("nav.settings"), phones: t("nav.phones") };
}

export interface PublicNavLabels {
  readonly support: string;
  readonly privacy: string;
  readonly terms: string;
  readonly language: string;
  readonly skip: string;
  readonly main: string;
}

/** The words around every public page (header, footer, the language switch), in the language of the address. */
export function publicNavLabelsOf({ t }: Words): PublicNavLabels {
  return { support: t("nav.support"), privacy: t("nav.privacy"), terms: t("nav.terms"), language: t("nav.language"), skip: t("nav.skip"), main: t("nav.main") };
}

export interface HomeLabels {
  readonly placeholderHeading: string;
  readonly placeholder: string;
  readonly storeHeading: string;
  readonly store: string;
  readonly plan: string;
  readonly access: string;
  readonly contactSupport: string;
}

/** The home page's words with the values of this request filled in (the shop, its plan's name, what the member holds). */
export function homeLabelsOf({ t }: Words, values: { readonly shop: string; readonly plan: string; readonly permissions: readonly string[] }): HomeLabels {
  return {
    placeholderHeading: t("home.placeholderHeading"),
    placeholder: t("home.placeholder"),
    storeHeading: t("home.storeHeading"),
    store: t("home.store", { shop: values.shop }),
    plan: t("home.plan", { plan: values.plan }),
    access: t("home.access", { permissions: values.permissions.join(", ") }),
    contactSupport: t("home.contactSupport"),
  };
}

export interface BlogLabels {
  readonly heading: string;
  readonly description: string;
  readonly more: string;
  readonly empty: string;
  readonly back: string;
}

/** The blog pages' words (`blog.*`): the list's heading, its description for search engines, the next-page link, the empty state, the way back. */
export function blogLabelsOf({ t }: Words, values: { readonly app: string }): BlogLabels {
  return { heading: t("blog.heading"), description: t("blog.description", { app: values.app }), more: t("blog.more"), empty: t("blog.empty"), back: t("blog.back") };
}

export interface AdminSkeletonLabels {
  readonly loading: string;
  readonly nav: NavLabels;
  readonly home: {
    readonly storeHeading: string;
    readonly storeLabel: string;
    readonly planLabel: string;
    readonly accessLabel: string;
    readonly contactSupport: string;
  };
  readonly support: {
    readonly newTicket: string;
    readonly subject: string;
    readonly category: string;
    readonly status: string;
    readonly updated: string;
    readonly details: string;
    readonly conversation: string;
    readonly reply: string;
    readonly messageHeading: string;
    readonly emailHeading: string;
  };
  readonly plans: {
    readonly yourPlan: string;
    readonly usage: string;
    readonly compare: string;
    readonly refresh: string;
    readonly manage: string;
  };
  readonly members: {
    readonly seats: string;
    readonly invite: string;
    readonly member: string;
    readonly role: string;
    readonly status: string;
    readonly lastSeen: string;
    readonly profile: string;
    readonly access: string;
    readonly permissions: string;
    readonly details: string;
  };
  readonly settings: {
    readonly heading: string;
    readonly intro: string;
    readonly signatureLabel: string;
    readonly weeklySummaryLabel: string;
    readonly history: string;
    readonly historyHeading: string;
    readonly when: string;
    readonly setting: string;
    readonly change: string;
    readonly by: string;
  };
  readonly phone: {
    readonly install: string;
    readonly link: string;
    readonly devices: string;
  };
}

function supportSkeletonLabels({ t }: Words): AdminSkeletonLabels["support"] {
  return {
    newTicket: t("skeleton.support.newTicket"),
    subject: t("skeleton.support.subject"),
    category: t("skeleton.support.category"),
    status: t("skeleton.support.status"),
    updated: t("skeleton.support.updated"),
    details: t("skeleton.support.details"),
    conversation: t("skeleton.support.conversation"),
    reply: t("skeleton.support.reply"),
    messageHeading: t("skeleton.support.messageHeading"),
    emailHeading: t("skeleton.support.emailHeading"),
  };
}

function membersSkeletonLabels({ t }: Words): AdminSkeletonLabels["members"] {
  return {
    seats: t("skeleton.members.seats"),
    invite: t("skeleton.members.invite"),
    member: t("skeleton.members.member"),
    role: t("skeleton.members.role"),
    status: t("skeleton.members.status"),
    lastSeen: t("skeleton.members.lastSeen"),
    profile: t("skeleton.members.profile"),
    access: t("skeleton.members.access"),
    permissions: t("skeleton.members.permissions"),
    details: t("skeleton.members.details"),
  };
}

function settingsSkeletonLabels({ t }: Words): AdminSkeletonLabels["settings"] {
  return {
    heading: t("settings.general.title"),
    intro: t("settings.general.intro"),
    signatureLabel: t("settings.general.signature.label"),
    weeklySummaryLabel: t("settings.general.weeklySummary.label"),
    history: t("skeleton.settings.history"),
    historyHeading: t("skeleton.settings.historyHeading"),
    when: t("skeleton.settings.when"),
    setting: t("skeleton.settings.setting"),
    change: t("skeleton.settings.change"),
    by: t("skeleton.settings.by"),
  };
}

/** Static labels for every admin route's 1-to-1 pending skeleton, built once in the `/app` layout loader in the request's language. */
export function adminSkeletonLabelsOf(words: Words, nav: NavLabels): AdminSkeletonLabels {
  const { t } = words;
  return {
    loading: t("skeleton.loading"),
    nav,
    home: {
      storeHeading: t("home.storeHeading"),
      storeLabel: t("skeleton.home.storeLabel"),
      planLabel: t("skeleton.home.planLabel"),
      accessLabel: t("skeleton.home.accessLabel"),
      contactSupport: t("home.contactSupport"),
    },
    support: supportSkeletonLabels(words),
    plans: {
      yourPlan: t("skeleton.plans.yourPlan"),
      usage: t("skeleton.plans.usage"),
      compare: t("skeleton.plans.compare"),
      refresh: t("skeleton.plans.refresh"),
      manage: t("skeleton.plans.manage"),
    },
    members: membersSkeletonLabels(words),
    settings: settingsSkeletonLabels(words),
    phone: {
      install: t("skeleton.phone.install"),
      link: t("skeleton.phone.link"),
      devices: t("skeleton.phone.devices"),
    },
  };
}
