// Page « À propos » : présentation de l'organisation.
//
// Structure reprise de la page équivalente du site de référence : bandeau,
// repères, « qui sommes-nous », histoire, ce que nous faisons, valeurs,
// domaines, puis appel à l'action. Les textes et les couleurs restent ceux de
// MHDP ; seules la mise en page et l'ordre des blocs changent.
import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import EngagementBand from '../../components/public/EngagementBand.jsx';
import PageHeader from '../../components/public/PageHeader.jsx';
import useScrollReveal from '../../hooks/useScrollReveal.js';
import { useI18n } from '../../i18n/LanguageContext.jsx';
import {
  ABOUT_PARAGRAPHS,
  ABOUT_PARAGRAPHS_EN,
  DOMAIN_DETAILS,
  VALUES,
} from '../../utils/content.js';
import {
  INTERVENTION_AREAS,
  MISSION_PILLARS,
  ORGANIZATION,
  localized,
} from '../../utils/constants.js';

export default function AboutPage() {
  // Revelation sequentielle des listes au defilement.
  const revealRef = useScrollReveal();
  const { t, lang } = useI18n();
  const paragraphs = lang === 'en' ? ABOUT_PARAGRAPHS_EN : ABOUT_PARAGRAPHS;

  return (
    <div ref={revealRef}>
      <PageHeader
        eyebrow={t('about.eyebrow')}
        title={t('about.title')}
        lead={t('about.lead')}
        image="/hero-1.webp"
      />

      {/* Repères (bande a defilement continu) */}
      <EngagementBand />

      {/* Qui sommes-nous */}
      <section className="section">
        <div className="container">
          <div className="row g-4 g-lg-5 align-items-start">
            <div className="col-lg-5">
              <figure className="about-split-media">
                <img src="/hero-2.webp" alt="" loading="lazy" decoding="async" />
              </figure>
            </div>
            <div className="col-lg-7">
              <span className="section-eyebrow">{t('about.introEyebrow')}</span>
              <h2 className="section-title">{t('about.introTitle')}</h2>
              {paragraphs.map((paragraph) => (
                <p className="section-lead" key={paragraph.slice(0, 40)}>
                  {paragraph}
                </p>
              ))}

              <dl className="about-deflist">
                {MISSION_PILLARS.map((pillar) => (
                  <div className="about-deflist-row" key={pillar.title}>
                    <dt>{localized(pillar, 'title', lang)}</dt>
                    <dd>{localized(pillar, 'text', lang)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* Notre histoire + fiche d'identité */}
      <section className="section section-light">
        <div className="container">
          <div className="row g-4 g-lg-5 align-items-start">
            <div className="col-lg-7">
              <span className="section-eyebrow">{t('about.historyEyebrow')}</span>
              <h2 className="section-title">{t('about.historyTitle')}</h2>
              <p className="section-lead">{t('about.historyLead')}</p>
              <p className="section-lead mb-0">{t('about.identityLead')}</p>
            </div>

            <div className="col-lg-5">
              <div className="card-mhdp p-4">
                <h3 className="h6 mb-3">{t('about.briefTitle')}</h3>
                <dl className="row small mb-0">
                  <dt className="col-5 text-mhdp-muted fw-normal">{t('about.briefName')}</dt>
                  <dd className="col-7 mb-2">{ORGANIZATION.fullName}</dd>

                  {ORGANIZATION.seats.map((seat) => (
                    <Fragment key={seat.id}>
                      <dt className="col-5 text-mhdp-muted fw-normal">
                        {t('about.briefSeat')} — {seat.city}
                      </dt>
                      <dd className="col-7 mb-2">{seat.address}</dd>
                    </Fragment>
                  ))}

                  <dt className="col-5 text-mhdp-muted fw-normal">{t('about.briefEmail')}</dt>
                  <dd className="col-7 mb-2">
                    <a href={`mailto:${ORGANIZATION.email}`}>{ORGANIZATION.email}</a>
                  </dd>

                  <dt className="col-5 text-mhdp-muted fw-normal">{t('about.briefPhone')}</dt>
                  <dd className="col-7 mb-0">
                    <a href={`tel:${ORGANIZATION.phone.replace(/\s/g, '')}`}>
                      {ORGANIZATION.phone}
                    </a>
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Ce que nous faisons */}
      <section className="section">
        <div className="container">
          <span className="section-eyebrow">{t('about.whatEyebrow')}</span>
          <h2 className="section-title">{t('about.whatTitle')}</h2>
          <p className="section-lead">{t('about.whatLead')}</p>

          <ol
            className="numbered-list numbered-list--light mt-4"
            data-reveal-group="interventions"
          >
            {INTERVENTION_AREAS.map((area, position) => (
              <li key={area.title} data-reveal>
                <span className="numbered-index" aria-hidden="true">
                  {String(position + 1).padStart(2, '0')}
                </span>
                <div>
                  <h3>{localized(area, 'title', lang)}</h3>
                  <p>{localized(area, 'text', lang)}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Valeurs */}
      <section className="section section-light">
        <div className="container">
          <div className="row g-4 g-lg-5">
            <div className="col-lg-4">
              <span className="section-eyebrow">{t('about.valuesEyebrow')}</span>
              <h2 className="section-title">{t('about.valuesTitle')}</h2>
              <p className="section-lead">{t('about.valuesLead')}</p>
            </div>
            <div className="col-lg-8">
              <div className="row g-3">
                {VALUES.map((value) => (
                  <div className="col-sm-6" key={value.title} data-reveal>
                    <div className="value-tile">
                      <span className="card-mhdp-icon gold flex-shrink-0" aria-hidden="true">
                        <i className={`bi ${value.icon}`} />
                      </span>
                      <div>
                        <h3 className="h6 mb-1">{localized(value, 'title', lang)}</h3>
                        <p className="small text-mhdp-muted mb-0">
                          {localized(value, 'text', lang)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Domaines d'intervention */}
      <section className="section">
        <div className="container">
          <span className="section-eyebrow">{t('about.domainsEyebrow')}</span>
          <h2 className="section-title">{t('about.domainsTitle')}</h2>
          <p className="section-lead">{t('about.domainsLead')}</p>

          <div className="domain-columns">
            {DOMAIN_DETAILS.map((domain) => {
              const points =
                lang === 'en' && domain.en?.points ? domain.en.points : domain.points;
              return (
                <div className="domain-column" key={domain.title}>
                  <h3>{localized(domain, 'title', lang)}</h3>
                  <ul>
                    {points.map((point) => (
                      <li key={point}>
                        <Link to="/domaines">
                          <span>{point}</span>
                          <i className="bi bi-arrow-right" aria-hidden="true" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Appel à l'action */}
      <section className="section section-light">
        <div className="container">
          <div className="card-mhdp p-4 p-lg-5 d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-4">
            <div>
              <h2 className="h4 mb-2">{t('about.ctaTitle')}</h2>
              <p className="text-mhdp-muted mb-0">{t('about.ctaText')}</p>
            </div>
            <div className="d-flex flex-wrap gap-2">
              <Link to="/domaines" className="btn btn-mhdp-primary">
                {t('about.ctaDomains')}
              </Link>
              <Link to="/contact" className="btn btn-mhdp-ghost">
                {t('about.ctaContact')}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
