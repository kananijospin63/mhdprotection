// Page des domaines d'intervention.
import { Link } from 'react-router-dom';
import PageHeader from '../../components/public/PageHeader.jsx';
import { useI18n } from '../../i18n/LanguageContext.jsx';
import {
  APPROACH_STEPS,
  DOMAIN_DETAILS,
  OTHER_DOMAINS,
  pageIntro,
} from '../../utils/content.js';
import { localized } from '../../utils/constants.js';

export default function DomainesPage() {
  const { t, lang } = useI18n();

  return (
    <>
      <PageHeader {...pageIntro('domaines', lang)} />

      <section className="section">
        <div className="container">
          <div className="row g-4">
            {DOMAIN_DETAILS.map((domain) => {
              const points = (lang === 'en' && domain.en?.points) || domain.points;
              return (
                <div className="col-lg-4" key={domain.title}>
                  <article className="card-mhdp p-4 h-100">
                    <div className="card-mhdp-icon gold mb-3">
                      <i className={`bi ${domain.icon}`} aria-hidden="true" />
                    </div>
                    <h2 className="h6 mb-2">{localized(domain, 'title', lang)}</h2>
                    <p className="small text-mhdp-muted">{localized(domain, 'text', lang)}</p>
                    <ul className="list-unstyled small text-mhdp-muted d-grid gap-2 mb-0">
                      {points.map((point) => (
                        <li key={point} className="d-flex gap-2">
                          <i className="bi bi-check2 text-primary" aria-hidden="true" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </article>
                </div>
              );
            })}
          </div>

          {/* Domaines complementaires : presentes comme une liste de themes
              plutot que comme des axes de programme. */}
          <div className="all-domains mt-5" id="tous-nos-domaines">
            <div className="all-domains-head">
              <span className="section-eyebrow">{t('domains.allEyebrow')}</span>
              <h2 className="section-title">{t('domains.allTitle')}</h2>
              <p className="section-lead mb-0">{t('domains.allLead')}</p>
            </div>
            <ul className="domain-chips">
              {OTHER_DOMAINS.map((domain) => (
                <li key={domain.title}>
                  <i className="bi bi-check2" aria-hidden="true" />
                  <span>{localized(domain, 'title', lang)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="section section-light">
        <div className="container">
          <div className="text-center mb-5">
            <span className="section-eyebrow">{t('domains.approachEyebrow')}</span>
            <h2 className="section-title">{t('domains.approachTitle')}</h2>
            <p className="section-lead mx-auto">{t('domains.approachLead')}</p>
          </div>
          <div className="row g-4">
            {APPROACH_STEPS.map((step, index) => (
              <div className="col-md-4" key={step.title}>
                <article className="card-mhdp p-4 h-100">
                  <div className="d-flex align-items-center gap-3 mb-3">
                    <span className="step-number" aria-hidden="true">
                      {index + 1}
                    </span>
                    <span className="card-mhdp-icon" aria-hidden="true">
                      <i className={`bi ${step.icon}`} />
                    </span>
                  </div>
                  <h3 className="h6 mb-2">{localized(step, 'title', lang)}</h3>
                  <p className="small text-mhdp-muted mb-0">{localized(step, 'text', lang)}</p>
                </article>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="card-mhdp p-4 p-lg-5 d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-4">
            <div>
              <h2 className="h4 mb-2">{t('domains.ctaTitle')}</h2>
              <p className="text-mhdp-muted mb-0">{t('domains.ctaText')}</p>
            </div>
            <Link to="/contact" className="btn btn-mhdp-primary">
              {t('domains.ctaButton')}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
