// Page de contact : coordonnées, formulaire, réseaux sociaux et localisation.
import ContactForm from '../../components/public/ContactForm.jsx';
import PageHeader from '../../components/public/PageHeader.jsx';
import SocialLinks from '../../components/public/SocialLinks.jsx';
import LocationMap from '../../components/public/LocationMap.jsx';
import { useI18n } from '../../i18n/LanguageContext.jsx';
import { pageIntro } from '../../utils/content.js';
import { ORGANIZATION } from '../../utils/constants.js';

export default function ContactPage() {
  const { t, lang } = useI18n();

  // Les libellés de canal sont traduits ici : la valeur (adresse, courriel,
  // téléphone) reste identique dans les deux langues.
  // Deux sièges : chaque adresse est listée séparément pour rester lisible.
  const channels = [
    {
      icon: 'bi-envelope',
      label: t('contact.email'),
      value: ORGANIZATION.email,
      href: `mailto:${ORGANIZATION.email}`,
    },
    {
      icon: 'bi-telephone',
      label: t('contact.phone'),
      value: ORGANIZATION.phone,
      href: `tel:${ORGANIZATION.phone.replace(/\s/g, '')}`,
    },
    ...ORGANIZATION.seats.map((seat) => ({
      icon: 'bi-geo-alt',
      label: `${t('contact.seatLabel')} — ${seat.city}`,
      value: seat.address,
    })),
  ];

  return (
    <>
      <PageHeader {...pageIntro('contact', lang)} />

      <section className="section">
        <div className="container">
          <div className="row g-4 g-lg-5">
            <div className="col-lg-5">
              <h2 className="h5 mb-3">{t('contact.detailsTitle')}</h2>
              <ul className="list-unstyled d-grid gap-3 mb-0">
                {channels.map((channel) => (
                  <li key={channel.label} className="d-flex gap-3">
                    <span className="card-mhdp-icon flex-shrink-0" aria-hidden="true">
                      <i className={`bi ${channel.icon}`} />
                    </span>
                    <span>
                      <strong className="d-block small">{channel.label}</strong>
                      {channel.href ? (
                        <a href={channel.href} className="text-mhdp-muted">
                          {channel.value}
                        </a>
                      ) : (
                        <span className="text-mhdp-muted">{channel.value}</span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>

              {/* Note de presence : precise que les deux sieges travaillent
                  avec les acteurs engages dans la protection. */}
              <div className="contact-seats-note mt-4">
                <h2 className="h6 mb-2">{t('contact.presenceTitle')}</h2>
                <p className="small text-mhdp-muted mb-0">{t('contact.presenceText')}</p>
              </div>

              {/* La carte est placee juste sous le bloc des coordonnees :
                  elle reste immediatement visible sous l'adresse. */}
              <div className="contact-map-zone mt-4">
                <h2 className="h6 mb-3">{t('contact.findUs')}</h2>
                <LocationMap />
              </div>
            </div>

            <div className="col-lg-7">
              <ContactForm />

              {/* Reseaux sociaux remontes juste sous le formulaire. */}
              <div className="contact-social-zone mt-4">
                <h2 className="h6 mb-3">{t('contact.followUs')}</h2>
                <SocialLinks variant="contact" />
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
