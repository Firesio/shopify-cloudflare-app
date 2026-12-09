import type { ReactNode } from "react";
import { PageAction, PageActions, PagePrimaryAction, useSurface } from "@firesio/app/platforms/shopify/ui/surface";
import { identity } from "~/core/identity";
import type { AdminSkeletonRoute } from "~/core/nav-skeleton";
import type { AdminSkeletonLabels } from "~/i18n/labels";
import { SkeletonBadge, SkeletonBlock, SkeletonLines, SkeletonStatus, SkeletonText } from "~/components/admin/Skeleton";

interface FrameProps {
  readonly route: AdminSkeletonRoute;
  readonly heading: string;
  readonly inlineSize?: "small" | "base" | "large";
  readonly loading: string;
  readonly breadcrumb?: { readonly href: string; readonly label: string };
  readonly aside?: ReactNode;
  readonly primaryAction?: string;
  readonly secondaryAction?: string;
  readonly children: ReactNode;
}

/**
 * Shared Polaris 2.0 skeleton page frame: renders `slot="aside"` FIRST in DOM order on web admin (zero CLS) and drops it
 * after main content in reading flow on narrow POS/phone surfaces without ever hardcoding `slot="aside"`.
 */
function SkeletonPageFrame({ route, heading, inlineSize = "base", loading, breadcrumb, aside, primaryAction, secondaryAction, children }: FrameProps) {
  const asideSlot = useSurface() === "admin" ? "aside" : undefined;
  const asideNode = aside === undefined || inlineSize !== "base" ? null : <s-box slot={asideSlot}>{aside}</s-box>;
  return (
    <s-page heading={heading} inlineSize={inlineSize} data-admin-skeleton={route} aria-busy="true">
      <SkeletonStatus label={loading} />
      {breadcrumb === undefined ? null : (
        <s-link slot="breadcrumb-actions" href={breadcrumb.href}>
          {breadcrumb.label}
        </s-link>
      )}
      {asideSlot !== undefined ? asideNode : null}
      {children}
      {asideSlot === undefined ? asideNode : null}
      <PageActions>
        {secondaryAction === undefined ? null : <PageAction disabled>{secondaryAction}</PageAction>}
        {primaryAction === undefined ? null : <PagePrimaryAction disabled>{primaryAction}</PagePrimaryAction>}
      </PageActions>
    </s-page>
  );
}

/** One static label paired inline with a pulsing data value. */
function LabeledValue({ label, chars }: { readonly label: string; readonly chars: number }) {
  return (
    <s-stack direction="inline" gap="small-200" alignItems="center">
      <s-text>{label}:</s-text>
      <SkeletonText chars={chars} />
    </s-stack>
  );
}

function HomeSkeleton({ labels }: { readonly labels: AdminSkeletonLabels }) {
  return (
    <SkeletonPageFrame
      route="home"
      heading={identity.name}
      loading={labels.loading}
      primaryAction={labels.home.contactSupport}
    >
      <s-section heading={labels.home.storeHeading}>
        <s-stack gap="small">
          <LabeledValue label={labels.home.storeLabel} chars={22} />
          <LabeledValue label={labels.home.planLabel} chars={10} />
          <LabeledValue label={labels.home.accessLabel} chars={28} />
        </s-stack>
      </s-section>
    </SkeletonPageFrame>
  );
}

const SUPPORT_ROWS = [24, 18, 28, 20, 16] as const;

function SupportListSkeleton({ labels }: { readonly labels: AdminSkeletonLabels }) {
  return (
    <SkeletonPageFrame
      route="support-list"
      heading={labels.nav.support}
      loading={labels.loading}
      primaryAction={labels.support.newTicket}
    >
      <s-section padding="none" accessibilityLabel={labels.nav.support}>
        <s-table variant="auto">
          <s-table-header-row>
            <s-table-header listSlot="primary">{labels.support.subject}</s-table-header>
            <s-table-header listSlot="labeled">{labels.support.category}</s-table-header>
            <s-table-header listSlot="inline">{labels.support.status}</s-table-header>
            <s-table-header listSlot="secondary">{labels.support.updated}</s-table-header>
          </s-table-header-row>
          <s-table-body>
            {SUPPORT_ROWS.map((chars, index) => (
              <s-table-row key={index}>
                <s-table-cell><SkeletonText chars={chars} /></s-table-cell>
                <s-table-cell><SkeletonText chars={10} /></s-table-cell>
                <s-table-cell><SkeletonBadge chars={6} /></s-table-cell>
                <s-table-cell><SkeletonText chars={12} /></s-table-cell>
              </s-table-row>
            ))}
          </s-table-body>
        </s-table>
      </s-section>
    </SkeletonPageFrame>
  );
}

function SupportNewSkeleton({ labels }: { readonly labels: AdminSkeletonLabels }) {
  return (
    <SkeletonPageFrame
      route="support-new"
      heading={labels.support.newTicket}
      loading={labels.loading}
      breadcrumb={{ href: "/app/support", label: labels.nav.support }}
      primaryAction={labels.support.newTicket}
    >
      <s-section heading={labels.support.messageHeading}>
        <s-stack gap="base">
          <s-stack gap="small-200">
            <s-text>{labels.support.subject}</s-text>
            <SkeletonBlock height="32px" />
          </s-stack>
          <s-stack gap="small-200">
            <s-text>{labels.support.category}</s-text>
            <SkeletonBlock height="32px" />
          </s-stack>
          <SkeletonBlock height="96px" />
        </s-stack>
      </s-section>
      <s-section heading={labels.support.emailHeading}>
        <SkeletonBlock height="32px" />
      </s-section>
    </SkeletonPageFrame>
  );
}

function SupportThreadSkeleton({ labels }: { readonly labels: AdminSkeletonLabels }) {
  const aside = (
    <s-section heading={labels.support.details}>
      <s-stack gap="small">
        <LabeledValue label={labels.support.status} chars={8} />
        <LabeledValue label={labels.support.category} chars={10} />
        <LabeledValue label={labels.support.updated} chars={14} />
      </s-stack>
    </s-section>
  );
  return (
    <SkeletonPageFrame
      route="support-thread"
      heading={labels.nav.support}
      loading={labels.loading}
      breadcrumb={{ href: "/app/support", label: labels.nav.support }}
      aside={aside}
    >
      <s-section heading={labels.support.conversation}>
        <s-stack gap="base">
          <SkeletonLines lines={3} />
          <s-divider />
          <SkeletonLines lines={2} />
        </s-stack>
      </s-section>
      <s-section heading={labels.support.reply}>
        <SkeletonBlock height="88px" />
      </s-section>
    </SkeletonPageFrame>
  );
}

function PlanSummarySection({ labels }: { readonly labels: AdminSkeletonLabels["plans"] }) {
  return (
    <s-section accessibilityLabel={labels.yourPlan}>
      <s-stack gap="base">
        <s-stack gap="small-300">
          <s-text color="subdued">{labels.yourPlan}</s-text>
          <s-stack direction="inline" gap="small" alignItems="center">
            <SkeletonText heading chars={10} />
            <SkeletonBadge chars={6} />
          </s-stack>
          <SkeletonText chars={14} />
        </s-stack>
        <s-divider />
        <SkeletonLines lines={2} />
      </s-stack>
    </s-section>
  );
}

function PlansSkeleton({ labels }: { readonly labels: AdminSkeletonLabels }) {
  return (
    <SkeletonPageFrame
      route="plans"
      heading={labels.nav.plan}
      inlineSize="large"
      loading={labels.loading}
      secondaryAction={labels.plans.refresh}
      primaryAction={labels.plans.manage}
    >
      <PlanSummarySection labels={labels.plans} />
      <s-section heading={labels.plans.usage}>
        <s-stack gap="base">
          <SkeletonText chars={20} />
          <SkeletonBlock height="8px" />
        </s-stack>
      </s-section>
      <s-section heading={labels.plans.compare}>
        <s-grid gridTemplateColumns="repeat(auto-fit, minmax(220px, 1fr))" gap="base">
          {[0, 1, 2].map((col) => (
            <s-stack key={col} gap="small">
              <SkeletonText heading chars={10} />
              <SkeletonText chars={12} />
              <SkeletonLines lines={3} />
            </s-stack>
          ))}
        </s-grid>
      </s-section>
    </SkeletonPageFrame>
  );
}

const TEAM_ROWS = [18, 22, 16, 20] as const;

function MembersTeamSkeleton({ labels }: { readonly labels: AdminSkeletonLabels }) {
  return (
    <SkeletonPageFrame
      route="members-team"
      heading={labels.nav.team}
      loading={labels.loading}
      primaryAction={labels.members.invite}
    >
      <s-section heading={labels.members.seats}>
        <s-stack gap="small">
          <SkeletonText chars={24} />
          <SkeletonBlock height="8px" />
        </s-stack>
      </s-section>
      <s-section padding="none" accessibilityLabel={labels.nav.team}>
        <s-table variant="auto">
          <s-table-header-row>
            <s-table-header listSlot="primary">{labels.members.member}</s-table-header>
            <s-table-header listSlot="inline">{labels.members.role}</s-table-header>
            <s-table-header listSlot="inline">{labels.members.status}</s-table-header>
            <s-table-header listSlot="labeled">{labels.members.lastSeen}</s-table-header>
          </s-table-header-row>
          <s-table-body>
            {TEAM_ROWS.map((chars, index) => (
              <s-table-row key={index}>
                <s-table-cell><SkeletonText chars={chars} /></s-table-cell>
                <s-table-cell><SkeletonBadge chars={6} /></s-table-cell>
                <s-table-cell><SkeletonBadge chars={6} /></s-table-cell>
                <s-table-cell><SkeletonText chars={12} /></s-table-cell>
              </s-table-row>
            ))}
          </s-table-body>
        </s-table>
      </s-section>
    </SkeletonPageFrame>
  );
}

function MembersDetailSkeleton({ labels }: { readonly labels: AdminSkeletonLabels }) {
  const aside = (
    <s-section heading={labels.members.details}>
      <s-stack gap="small">
        <LabeledValue label={labels.members.status} chars={8} />
        <LabeledValue label={labels.members.lastSeen} chars={14} />
      </s-stack>
    </s-section>
  );
  return (
    <SkeletonPageFrame
      route="members-detail"
      heading={labels.nav.team}
      loading={labels.loading}
      breadcrumb={{ href: "/app/members", label: labels.nav.team }}
      aside={aside}
    >
      <s-section heading={labels.members.profile}>
        <SkeletonLines lines={2} />
      </s-section>
      <s-section heading={labels.members.access}>
        <SkeletonBlock height="32px" />
      </s-section>
      <s-section heading={labels.members.permissions}>
        <SkeletonLines lines={3} />
      </s-section>
    </SkeletonPageFrame>
  );
}

function SettingsSkeleton({ labels }: { readonly labels: AdminSkeletonLabels }) {
  const aside = (
    <s-section accessibilityLabel={labels.settings.historyHeading}>
      <s-link href="/app/settings/history">{labels.settings.history}</s-link>
    </s-section>
  );
  return (
    <SkeletonPageFrame route="settings" heading={labels.settings.heading} loading={labels.loading} aside={aside}>
      <s-section accessibilityLabel={labels.settings.heading}>
        <s-stack gap="base">
          <s-paragraph>{labels.settings.intro}</s-paragraph>
          <s-stack gap="small-200">
            <s-text>{labels.settings.signatureLabel}</s-text>
            <SkeletonBlock height="32px" />
          </s-stack>
          <s-stack direction="inline" gap="small" alignItems="center">
            <SkeletonBlock width="20px" height="20px" />
            <s-text>{labels.settings.weeklySummaryLabel}</s-text>
          </s-stack>
        </s-stack>
      </s-section>
    </SkeletonPageFrame>
  );
}

const HISTORY_ROWS = [14, 16, 12, 18] as const;

function SettingsHistorySkeleton({ labels }: { readonly labels: AdminSkeletonLabels }) {
  return (
    <SkeletonPageFrame
      route="settings-history"
      heading={labels.settings.historyHeading}
      loading={labels.loading}
      breadcrumb={{ href: "/app/settings", label: labels.nav.settings }}
    >
      <s-section accessibilityLabel={labels.settings.historyHeading}>
        <SkeletonLines lines={1} />
      </s-section>
      <s-section padding="none" accessibilityLabel={labels.settings.historyHeading}>
        <s-table variant="auto">
          <s-table-header-row>
            <s-table-header listSlot="primary">{labels.settings.when}</s-table-header>
            <s-table-header>{labels.settings.setting}</s-table-header>
            <s-table-header>{labels.settings.change}</s-table-header>
            <s-table-header>{labels.settings.by}</s-table-header>
          </s-table-header-row>
          <s-table-body>
            {HISTORY_ROWS.map((chars, index) => (
              <s-table-row key={index}>
                <s-table-cell><SkeletonText chars={chars} /></s-table-cell>
                <s-table-cell><SkeletonText chars={14} /></s-table-cell>
                <s-table-cell><SkeletonText chars={18} /></s-table-cell>
                <s-table-cell><SkeletonText chars={12} /></s-table-cell>
              </s-table-row>
            ))}
          </s-table-body>
        </s-table>
      </s-section>
    </SkeletonPageFrame>
  );
}

function PhoneSkeleton({ labels }: { readonly labels: AdminSkeletonLabels }) {
  return (
    <SkeletonPageFrame route="phone" heading={labels.nav.phones} loading={labels.loading}>
      <s-section heading={labels.phone.install}>
        <SkeletonLines lines={2} />
      </s-section>
      <s-section heading={labels.phone.link}>
        <SkeletonBlock height="32px" />
      </s-section>
      <s-section heading={labels.phone.devices}>
        <SkeletonLines lines={2} />
      </s-section>
    </SkeletonPageFrame>
  );
}

/** Renders the exact static-first 1-to-1 skeleton for a pending admin route. */
export function AdminPageSkeleton({ route, labels }: { readonly route: AdminSkeletonRoute; readonly labels: AdminSkeletonLabels }) {
  switch (route) {
    case "home":
      return <HomeSkeleton labels={labels} />;
    case "support-list":
      return <SupportListSkeleton labels={labels} />;
    case "support-new":
      return <SupportNewSkeleton labels={labels} />;
    case "support-thread":
      return <SupportThreadSkeleton labels={labels} />;
    case "plans":
      return <PlansSkeleton labels={labels} />;
    case "members-team":
      return <MembersTeamSkeleton labels={labels} />;
    case "members-detail":
      return <MembersDetailSkeleton labels={labels} />;
    case "settings":
      return <SettingsSkeleton labels={labels} />;
    case "settings-history":
      return <SettingsHistorySkeleton labels={labels} />;
    case "phone":
      return <PhoneSkeleton labels={labels} />;
  }
}
