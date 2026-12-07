import { useTranslation } from 'react-i18next'
import { useLocation } from 'wouter'

import { Button } from './Button'
import { Card } from './Card'
import { ChevronRightIcon } from './Icons'
import { NAV_ICONS } from './Sidebar'
import styles from './guide.module.css'
import { useSession } from '@/hooks'
import { NAV_GROUPS, canOpen, navItemsFor } from '@/lib/nav'

/**
 * A fixed path through the console for someone opening it for the first time:
 * check the instance, make sure it has identities, look a link up, find it
 * again, then try the rest of the API. Steps the role cannot open are left out.
 */
export const GUIDE_STEPS = [
  { id: 'diagnose', path: '/diagnose' },
  { id: 'identities', path: '/identities' },
  { id: 'parse', path: '/downloads' },
  { id: 'library', path: '/library' },
  { id: 'playground', path: '/playground' },
] as const

/** `nav.identities` -> `identities`: the key a page's guide copy lives under. */
export function guideFeatureKey(labelKey: string): string {
  return labelKey.replace(/^nav\./, '')
}

/**
 * Overview > Guide.
 *
 * Static on purpose: no queries and nothing stored. The catalogue is the
 * sidebar's own list, filtered the same way, so it can never offer a page the
 * sidebar hides and a page added to the navigation shows up here by itself
 * (check-i18n refuses a page without guide copy).
 */
export function OverviewGuide() {
  const { t } = useTranslation(['console', 'common'])
  const [, navigate] = useLocation()
  const session = useSession()
  const role = session.data?.role ?? null

  const steps = GUIDE_STEPS.filter((step) => canOpen(role, step.path))
  const items = navItemsFor(role).filter((item) => item.path !== '/')

  return (
    <div className="u-stack-lg">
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
          {t('guide.catalogue.title')}
        </h2>
        <p className="u-muted" style={{ margin: 0 }}>
          {t('guide.catalogue.description')}
        </p>
      </div>

      {NAV_GROUPS.map((group) => {
        const inGroup = items.filter((item) => item.group === group)
        if (inGroup.length === 0) return null
        return (
          <Card key={group} title={t(`nav.group.${group}`)}>
            <div className="u-grid">
              {inGroup.map((item) => {
                const Icon = NAV_ICONS[item.icon]
                const label = t(item.labelKey)
                return (
                  <div key={item.path} className={styles.tile}>
                    <div className={styles.tileHead}>
                      <span className={styles.tileIcon} aria-hidden="true">
                        <Icon size={16} />
                      </span>
                      <span>{label}</span>
                    </div>
                    <p className={styles.tileBody}>
                      {t(`guide.feature.${guideFeatureKey(item.labelKey)}`)}
                    </p>
                    <Button
                      className={styles.tileAction}
                      size="sm"
                      variant="ghost"
                      iconAfter={<ChevronRightIcon size={12} />}
                      aria-label={t('guide.openPage', { page: label })}
                      onClick={() => {
                        navigate(item.path)
                      }}
                    >
                      {t('guide.open')}
                    </Button>
                  </div>
                )
              })}
            </div>
          </Card>
        )
      })}
    </div>
  )
}
