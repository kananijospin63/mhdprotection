// Page « Faire un don » : comment soutenir MHDP.
//
// Aucun paiement n'est encaissé par le site : les dons sont organisés
// directement avec l'équipe, ce qui garantit la traçabilité des fonds et évite
// d'exposer des coordonnées bancaires dans le code du site.
import { Link } from 'react-router-dom';
import PageHeader from '../../components/public/PageHeader.jsx';
import { useI18n } from '../../i18n/LanguageContext.jsx';
import { ORGANIZATION } from '../../utils/constants.js';

export default function DonationPage() {
  const { t } = useI18n();

  const steps = ['don.howItem1', 'don.howItem2', 'don.howItem3'];

  return (
    <>
      <PageHeader
        eyebrow={t('don.eyebrow')}
        title={t('don.title')}
        lead={t('don.lead')}
        image="/hero-2.webp"
      />

      <section className="section">
        <div className="container">
          <div className="row g-4 g-lg-5 align-items-start">
            <div className="col-lg-6">
              <span className="section-eyebrow">{t('don.whyTitle')}</span>
              <h2 className="section-title">{t('don.whyTitle')}</h2>
              <p className="section-lead">{t('don.whyLead')}</p>

              <div className="card-mhdp p-4 mt-4">
                <h3 className="h6 mb-2">
                  <i className="bi bi-shield-check me-2 text-mhdp-gold" aria-hidden="true" />
                  {t('don.transparencyTitle')}
                </h3>
                <p className="small text-mhdp-muted mb-0">{t('don.transparencyText')}</p>
              </div>
            </div>

            <div className="col-lg-6">
              <span className="section-eyebrow">{t('don.howTitle')}</span>
              <h2 className="section-title">{t('don.howTitle')}</h2>
              <p className="section-lead">{t('don.howLead')}</p>

              {/* Les trois etapes se succedent dans un meme emplacement :
                  01 s'affiche en premier, sort vers le coin superieur droit,
                  puis 02 et enfin 03. L'animation est en CSS (voir
                  `.donation-steps`) ; les trois textes restent dans le DOM
                  pour les lecteurs d'ecran. */}
              <ol className="donation-steps" aria-label={t('don.howTitle')}>
                {steps.map((key, position) => (
                  <li
                    className="donation-step"
                    key={key}
                    style={{ '--step-index': position }}
                  >
                    <span className="numbered-index" aria-hidden="true">
                      {String(position + 1).padStart(2, '0')}
                    </span>
                    <div>
                      <p className="mb-0">{t(key)}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      <section className="section section-light">
        <div className="container">
          <div className="card-mhdp p-4 p-lg-5 d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-4">
            <div>
              <h2 className="h4 mb-2">{t('don.ctaTitle')}</h2>
              <p className="text-mhdp-muted mb-0">{t('don.ctaText')}</p>
              <p className="small text-mhdp-muted mb-0 mt-2">
                <i className="bi bi-envelope me-2" aria-hidden="true" />
                <a href={`mailto:${ORGANIZATION.email}`}>{ORGANIZATION.email}</a>
                <span className="mx-2">·</span>
                <i className="bi bi-telephone me-2" aria-hidden="true" />
                <a href={`tel:${ORGANIZATION.phone.replace(/\s/g, '')}`}>
                  {ORGANIZATION.phone}
                </a>
              </p>
            </div>
            <div className="d-flex flex-wrap gap-2">
              <Link to="/contact" className="btn btn-mhdp-primary">
                <i className="bi bi-send me-2" aria-hidden="true" />
                {t('don.ctaButton')}
              </Link>
              {/* Le libelle est « Nos domaines » : il doit ouvrir la page des
                  domaines, pas la presentation de l'organisation. */}
              <Link to="/domaines" className="btn btn-mhdp-ghost">
                {t('about.ctaDomains')}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
