import { useTranslation } from 'react-i18next'
import { useLocation } from 'wouter'

import { Button } from './Button'
import { Card } from './Card'
import { ChevronRightIcon } from './Icons'
import { NAV_ICONS } from './Sidebar'
import styles from './guide.module.css'
import { useSession } from '@/hooks'
import { canOpen, navItemsFor, type NavGroup, type NavItem } from '@/lib/nav'
import { readStored, writeStored } from '@/lib/storage'

/**
 * A fixed path through the console for someone opening it for the first time:
 * check the instance, make sure it has identities, look a link up, find it
 * again, then follow an author. Steps the role cannot open are left out.
 */
export const GUIDE_STEPS = [
  { id: 'diagnose', path: '/diagnose' },
  { id: 'identities', path: '/identities' },
  { id: 'parse', path: '/downloads' },
  { id: 'library', path: '/library' },
  { id: 'watchlist', path: '/watchlist' },
] as const

/** What most people come for, in the order they reach for it. */
const MAIN_GROUPS: readonly NavGroup[] = ['content', 'pool', 'operations']
/** For developers and administrators; folded away by default. */
const ADVANCED_GROUPS: readonly NavGroup[] = ['developer', 'access']

/** How many "how to" steps a page's copy may carry (`s1` .. `s4`). */
const MAX_HOW_TO_STEPS = 4

const SEEN_KEY = 'guide.seen'

/** Whether this browser has already dismissed the guide once. */
export function hasSeenGuide(): boolean {
  return readStored(SEEN_KEY) === '1'
}

/** Remember that the guide was read, so Overview opens on the dashboard. */
export function markGuideSeen(): void {
  writeStored(SEEN_KEY, '1')
}

/** `nav.identities` -> `identities`: the key a page's guide copy lives under. */
export function guideFeatureKey(labelKey: string): string {
  return labelKey.replace(/^nav\./, '')
}

export interface OverviewGuideProps {
  /** "Got it": remember the guide was read and go to the dashboard. */
  onDismiss: () => void
}

/**
 * Overview > Guide, written for someone who is not technical.
 *
 * Static on purpose: no queries. The catalogue is the sidebar's own list,
 * filtered the same way, so it never offers a page the sidebar hides, and a
 * page added to the navigation shows up here by itself (check-i18n refuses a
 * page without guide copy).
 */
export function OverviewGuide({ onDismiss }: OverviewGuideProps) {
  const { t } = useTranslation(['console', 'common'])
  const [, navigate] = useLocation()
  const session = useSession()
  const role = session.data?.role ?? null

  const steps = GUIDE_STEPS.filter((step) => canOpen(role, step.path))
  const items = navItemsFor(role).filter((item) => item.path !== '/')

  const groupCards = (groups: readonly NavGroup[]) =>
    groups.map((group) => {
      const inGroup = items.filter((item) => item.group === group)
      if (inGroup.length === 0) return null
      return (
        <Card key={group} title={t(`nav.group.${group}`)}>
          <div className="u-grid">
            {inGroup.map((item) => (
              <FeatureTile
                key={item.path}
                item={item}
                onOpen={() => {
                  navigate(item.path)
                }}
              />
            ))}
          </div>
        </Card>
      )
    })

  return (
    <div className="u-stack-lg">
      <section className={styles.hero} aria-labelledby="guide-hero-title">
        <div className={styles.heroText}>
          <h2 id="guide-hero-title" className={styles.heroTitle}>
            {t('guide.hero.title')}
          </h2>
          <p className={styles.heroBody}>{t('guide.hero.body')}</p>
          <p className={styles.heroBody}>{t('guide.hero.next')}</p>
        </div>
        <Button variant="primary" onClick={onDismiss}>
          {t('guide.hero.dismiss')}
        </Button>
      </section>

      {steps.length > 0 ? (
        <Card title={t('guide.quickstart.title')} description={t('guide.quickstart.description')}>
          <ol className={styles.steps}>
            {steps.map((step, index) => (
              <li key={step.id} className={styles.step}>
                <span className={styles.stepNumber} aria-hidden="true">
                  {index + 1}
                </span>
                <div className={styles.stepText}>
                  <p className={styles.stepTitle}>{t(`guide.step.${step.id}.title`)}</p>
                  <p className={styles.stepBody}>{t(`guide.step.${step.id}.body`)}</p>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  iconAfter={<ChevronRightIcon size={12} />}
                  onClick={() => {
                    navigate(step.path)
                  }}
                >
                  {t('guide.open')}
                </Button>
              </li>
            ))}
          </ol>
        </Card>
      ) : null}

      <div className="u-stack-sm">
        <h2 className="u-lg" style={{ margin: 0 }}>
          {t('guide.main.title')}
        </h2>
        <p className="u-muted" style={{ margin: 0 }}>
          {t('guide.main.description')}
        </p>
      </div>
      {groupCards(MAIN_GROUPS)}

      {ADVANCED_GROUPS.some((group) => items.some((item) => item.group === group)) ? (
        <details className={styles.advanced}>
          <summary className={styles.advancedSummary}>
            <span className="u-lg">{t('guide.advanced.title')}</span>
            <span className="u-muted">{t('guide.advanced.description')}</span>
          </summary>
          <div className="u-stack-lg" style={{ marginTop: 'var(--space-4)' }}>
            {groupCards(ADVANCED_GROUPS)}
          </div>
        </details>
      ) : null}
    </div>
  )
}

function FeatureTile({ item, onOpen }: { item: NavItem; onOpen: () => void }) {
  const { t, i18n } = useTranslation(['console', 'common'])
  const Icon = NAV_ICONS[item.icon]
  const label = t(item.labelKey)
  const base = `guide.feature.${guideFeatureKey(item.labelKey)}`
  const howTo = Array.from({ length: MAX_HOW_TO_STEPS }, (_, index) => `${base}.s${index + 1}`).filter(
    (key) => i18n.exists(key, { ns: 'console' }),
  )

  return (
    <div className={styles.tile}>
      <div className={styles.tileHead}>
        <span className={styles.tileIcon} aria-hidden="true">
          <Icon size={16} />
        </span>
        <span>{label}</span>
      </div>
      <p className={styles.tileBody}>{t(`${base}.when`)}</p>
      {howTo.length > 0 ? (
        <details className={styles.howTo}>
          <summary className={styles.howToSummary}>{t('guide.howTo')}</summary>
          <ol className={styles.howToList}>
            {howTo.map((key) => (
              <li key={key}>{t(key)}</li>
            ))}
          </ol>
        </details>
      ) : null}
      <Button
        className={styles.tileAction}
        size="sm"
        variant="secondary"
        iconAfter={<ChevronRightIcon size={12} />}
        aria-label={t('guide.openPage', { page: label })}
        onClick={onOpen}
      >
        {t('guide.open')}
      </Button>
    </div>
  )
}
