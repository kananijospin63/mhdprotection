// Pied de page public : identité, plan du site, contact, newsletter et barre fixe.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import logo from '../../assets/images/logo-mhdp-blue.png';
import { useI18n } from '../../i18n/LanguageContext.jsx';
import { subscribeToNewsletter } from '../../services/newsletterService.js';
import { FOOTER_LINKS, ORGANIZATION } from '../../utils/constants.js';
import SocialLinks from './SocialLinks.jsx';

export default function PublicFooter() {
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (event) => {
    event.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    setStatus(null);
    try {
      await subscribeToNewsletter(email.trim());
      setStatus('success');
      setEmail('');
    } catch {
      setStatus('error');
    } finally {
      setSubmitting(false);
    }
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <footer className="mhdp-footer pt-5">
        <div className="container">
          <div className="row g-4 pb-4">
            <div className="col-12 col-lg-4">
              <div className="d-flex align-items-center gap-3 mb-3">
                <span className="mhdp-brand-mark mhdp-brand-mark-lg" aria-hidden="true">
                  <img src={logo} alt="Logo MHDP" className="mhdp-brand-logo" />
                </span>
                <div>
                  <h5 className="mb-0">{ORGANIZATION.name}</h5>
                  <small className="text-mhdp-gold">{ORGANIZATION.fullName}</small>
                </div>
              </div>
              <p className="mb-3" style={{ maxWidth: '38ch' }}>
                {t('footer.claim')}. {t('footer.tagline')}
              </p>
              <SocialLinks />
              <Link to="/admin/connexion" className="small d-inline-flex align-items-center mt-3">
                <i className="bi bi-shield-lock me-2" aria-hidden="true" />
                {t('footer.admin')}
              </Link>
            </div>

            <div className="col-6 col-lg-2">
              <h6 className="text-uppercase small fw-bold mb-3">{t('footer.organization')}</h6>
              <ul className="list-unstyled d-grid gap-2 mb-0">
                {FOOTER_LINKS.organization.map((item) => (
                  <li key={item.to}>
                    <Link to={item.to}>{t(`nav.${item.key}`)}</Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="col-6 col-lg-2">
              <h6 className="text-uppercase small fw-bold mb-3">{t('footer.network')}</h6>
              <ul className="list-unstyled d-grid gap-2 mb-0">
                {FOOTER_LINKS.people.map((item) => (
                  <li key={item.to}>
                    <Link to={item.to}>{t(`nav.${item.key}`)}</Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="col-12 col-lg-4">
              <h6 className="text-uppercase small fw-bold mb-3">{t('footer.contact')}</h6>
              <ul className="list-unstyled d-grid gap-2 mb-0">
                {ORGANIZATION.seats.map((seat) => (
                  <li key={seat.id}>
                    <i className="bi bi-geo-alt me-2 text-mhdp-gold" aria-hidden="true" />
                    <span>
                      <strong>{seat.city} :</strong> {seat.address}
                    </span>
                  </li>
                ))}
                <li>
                  <i className="bi bi-envelope me-2 text-mhdp-gold" aria-hidden="true" />
                  <a href={`mailto:${ORGANIZATION.email}`}>{ORGANIZATION.email}</a>
                </li>
                <li>
                  <i className="bi bi-telephone me-2 text-mhdp-gold" aria-hidden="true" />
                  <a href={`tel:${ORGANIZATION.phone.replace(/\s/g, '')}`}>{ORGANIZATION.phone}</a>
                </li>
              </ul>

              <form className="mhdp-newsletter mt-3" onSubmit={handleSubscribe}>
                <h6 className="text-uppercase small fw-bold mb-1">{t('footer.newsletterTitle')}</h6>
                <p className="small text-mhdp-muted mb-2">{t('footer.newsletterText')}</p>
                <div className="d-flex gap-2">
                  <input
                    type="email"
                    className="form-control form-control-sm"
                    aria-label={t('footer.newsletterPlaceholder')}
                    placeholder={t('footer.newsletterPlaceholder')}
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setStatus(null);
                    }}
                    maxLength={190}
                    required
                  />
                  <button
                    type="submit"
                    className="btn btn-mhdp-primary btn-sm flex-shrink-0"
                    disabled={submitting}
                  >
                    <i className="bi bi-envelope-paper" aria-hidden="true" />
                    <span className="visually-hidden">{t('footer.newsletterButton')}</span>
                  </button>
                </div>
                {status && (
                  <p className={`small mt-2 mb-0 ${status === 'success' ? 'text-success' : 'text-danger'}`} role="status">
                    {t(status === 'success' ? 'footer.newsletterSuccess' : 'footer.newsletterError')}
                  </p>
                )}
              </form>
            </div>
          </div>
        </div>
      </footer>

      {/* Barre visible en permanence en bas de l'écran pendant le défilement. */}
      <div className="mhdp-sticky-bar">
        <Link to="/" className="mhdp-sticky-brand">
          <img src={logo} alt="" className="mhdp-sticky-logo" />
          <span>{ORGANIZATION.name}</span>
        </Link>

        <div className="mhdp-sticky-bar-links">
          <a href={`mailto:${ORGANIZATION.email}`}>
            <i className="bi bi-envelope" aria-hidden="true" />
            <span className="hide-xs">{t('footer.contactShort')}</span>
          </a>
          <button
            type="button"
            className="top-link"
            onClick={scrollToTop}
            aria-label="Revenir en haut de la page"
          >
            <i className="bi bi-arrow-up" aria-hidden="true" />
            <span className="hide-xs">{t('footer.top')}</span>
          </button>
        </div>
      </div>
    </>
  );
}
