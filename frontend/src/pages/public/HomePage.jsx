// Page d'accueil publique.
//
// Structure calquée sur la page d'accueil de référence (wnhelp.org) :
//   1. héros plein écran (image + contenu en bas à gauche + pastilles/flèches)
//   2. bande d'engagements sous le héros
//   3. présentation en deux colonnes (photo + texte + mission/vision/valeurs)
//   4. valeurs numérotées sur fond institutionnel
//   5. approche en trois volets dans un même cadre
//   6. domaines d'intervention en trois colonnes de listes
//   7. présence et contact (coordonnées + carte)
//   8. actualités (une à la une + trois en liste)
//   9. double appel à l'action
//
// Les couleurs, les textes et les composants restent ceux de MHDP : seuls
// l'ordre et la mise en page des sections changent. Tous les libellés passent
// par le dictionnaire (`i18n`) pour suivre la langue choisie.
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import EngagementBand from '../../components/public/EngagementBand.jsx';
import LocationMap from '../../components/public/LocationMap.jsx';
import ProfilePanel from '../../components/public/ProfilePanel.jsx';
import { EmptyState, LoadingState } from '../../components/public/StateMessage.jsx';
import TypewriterText from '../../components/public/TypewriterText.jsx';
import useApiResource from '../../hooks/useApiResource.js';
import useScrollReveal from '../../hooks/useScrollReveal.js';
import { useI18n } from '../../i18n/LanguageContext.jsx';
import { resolveAssetUrl } from '../../services/api.js';
import { listPublications } from '../../services/publicationService.js';
import { formatDate, truncate } from '../../utils/format.js';
import {
  ABOUT_PARAGRAPHS,
  ABOUT_PARAGRAPHS_EN,
  APPROACH_STEPS,
  DOMAIN_DETAILS,
  VALUES,
} from '../../utils/content.js';
import { MISSION_PILLARS, ORGANIZATION, PROFILE_PANEL, localized } from '../../utils/constants.js';

// Les visuels du heros vivent dans `public/` : leur nom reste stable, ce qui
// permet de les precharger depuis index.html et de les mettre en cache
// durablement (au lieu d'un nom hache qui change a chaque build).
// `image01` et `image02` rejoignent la rotation : elles defilent exactement
// comme les deux premieres, avec le meme fondu et les memes commandes.
const HERO_IMAGES = ['/hero-1.webp', '/hero-2.webp', '/image01.png', '/image02.png'];

const SLIDE_DURATION = 6000;

// Fins de phrase animees du titre : meme intention dans les deux langues,
// tableau stable pour ne pas relancer l'animation a chaque rendu.
const HERO_EXPRESSIONS = {
  fr: ['chaque personne', 'chaque enfant', 'chaque famille', 'chaque communauté'],
  en: ['every person', 'every child', 'every family', 'every community'],
};

/**
 * Fond du heros : les images sont empilees, seule celle d'index courant est
 * opaque. Le fondu est donc assure par la transition CSS, sans minuterie de
 * transition a gerer cote composant.
 */
function HeroBackdrop({ index }) {
  return (
    <div className="mhdp-hero-slider" aria-hidden="true">
      {HERO_IMAGES.map((source, position) => (
        <img
          key={source}
          src={source}
          alt=""
          className={`mhdp-hero-slide${position === index ? ' is-current' : ''}`}
          // La premiere image est au-dessus de la ligne de flottaison : elle est
          // chargee en priorite. Attribut en minuscules : React 18 ne connait
          // pas `fetchPriority` et avertirait en console.
          fetchpriority={position === 0 ? 'high' : 'auto'}
          loading={position === 0 ? 'eager' : 'lazy'}
          decoding="async"
        />
      ))}
      <div className="mhdp-hero-overlay" />
    </div>
  );
}

/** Actualite mise en avant : grande image, categorie, titre, resume, date. */
function FeaturedPublication({ publication }) {
  const { t, lang } = useI18n();
  const { titre, slug, resume, categorie, datePublication, createdAt, imageCouverture } =
    publication;
  const imageUrl = resolveAssetUrl(imageCouverture);
  const date = formatDate(datePublication || createdAt, {}, lang);
  const [imageBroken, setImageBroken] = useState(false);

  return (
    <Link to={`/publications/${slug}`} className="news-featured">
      <span className="news-featured-media">
        {imageUrl && !imageBroken ? (
          <img src={imageUrl} alt="" loading="lazy" onError={() => setImageBroken(true)} />
        ) : (
          <i className="bi bi-journal-text" aria-hidden="true" />
        )}
      </span>
      <span className="d-flex align-items-center gap-2 mt-3 flex-wrap">
        <span className="badge-mhdp text-capitalize">{categorie || t('common.publication')}</span>
        {date && <time className="news-date">{date}</time>}
      </span>
      <h3>{titre}</h3>
      <p>{truncate(resume, 190)}</p>
    </Link>
  );
}

/** Ligne d'actualite : vignette, titre, date. */
function NewsRow({ publication }) {
  const { lang } = useI18n();
  const { titre, slug, datePublication, createdAt, imageCouverture } = publication;
  const imageUrl = resolveAssetUrl(imageCouverture);
  const date = formatDate(datePublication || createdAt, {}, lang);

  return (
    <li className="news-item">
      <Link to={`/publications/${slug}`}>
        <span className="news-thumb">
          {imageUrl ? (
            <img src={imageUrl} alt="" loading="lazy" />
          ) : (
            <i className="bi bi-journal-text" aria-hidden="true" />
          )}
        </span>
        <span>
          <h3>{titre}</h3>
          {date && <time className="news-date">{date}</time>}
        </span>
      </Link>
    </li>
  );
}

export default function HomePage() {
  const { t, lang } = useI18n();
  const [slide, setSlide] = useState(0);
  // Revelation sequentielle : les listes s'animent l'une apres l'autre
  // quand elles entrent dans la fenetre de defilement.
  const revealRef = useScrollReveal();
  const { data, loading, error } = useApiResource(
    () => listPublications({ limit: 4 }),
    []
  );

  const goTo = useCallback((position) => {
    setSlide((position + HERO_IMAGES.length) % HERO_IMAGES.length);
  }, []);

  // Defilement automatique ; `slide` en dependance relance le compte a rebours
  // des qu'une pastille ou une fleche est utilisee.
  useEffect(() => {
    const timer = setInterval(() => {
      setSlide((current) => (current + 1) % HERO_IMAGES.length);
    }, SLIDE_DURATION);
    return () => clearInterval(timer);
  }, [slide]);

  const publications = data?.items ?? [];
  const [featured, ...others] = publications;
  const paragraphs = lang === 'en' ? ABOUT_PARAGRAPHS_EN : ABOUT_PARAGRAPHS;

  return (
    <div ref={revealRef}>
      <ProfilePanel {...PROFILE_PANEL} />

      {/* 1 — Héros plein écran */}
      <section className="mhdp-hero mhdp-hero--full">
        <HeroBackdrop index={slide} />
        <div className="container">
          <div className="hero-content">
            <span className="mhdp-hero-badge mb-3">
              <i className="bi bi-globe2" aria-hidden="true" />
              <span>{t('home.heroBadge')}</span>
            </span>
            <h1 className="mb-3">
              {t('home.heroTitleBefore')}{' '}
              <TypewriterText expressions={HERO_EXPRESSIONS[lang] || HERO_EXPRESSIONS.fr} />
            </h1>
            <p className="mb-4">{t('home.heroLead')}</p>
            <div className="hero-actions">
              <Link to="/a-propos" className="btn btn-mhdp-primary">
                {t('home.heroPrimary')}
                <i className="bi bi-arrow-right ms-2" aria-hidden="true" />
              </Link>
              <Link to="/contact" className="btn btn-mhdp-outline">
                {t('home.heroSecondary')}
              </Link>
            </div>

            <div className="hero-controls">
              <div className="hero-dots" role="group" aria-label={t('home.heroDotsLabel')}>
                {HERO_IMAGES.map((source, position) => (
                  <button
                    key={source}
                    type="button"
                    className={`hero-dot${position === slide ? ' is-active' : ''}`}
                    aria-label={`${position + 1} / ${HERO_IMAGES.length}`}
                    aria-current={position === slide}
                    onClick={() => goTo(position)}
                  />
                ))}
              </div>
              <div className="hero-arrows">
                <button
                  type="button"
                  className="hero-arrow"
                  aria-label={t('home.heroPrev')}
                  onClick={() => goTo(slide - 1)}
                >
                  <i className="bi bi-chevron-left" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="hero-arrow"
                  aria-label={t('home.heroNext')}
                  onClick={() => goTo(slide + 1)}
                >
                  <i className="bi bi-chevron-right" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2 — Bande d'engagements (defilement continu) */}
      <EngagementBand />

      {/* 3 — Présentation */}
      <section className="section">
        <div className="container">
          <div className="row g-4 g-lg-5 align-items-start">
            <div className="col-lg-5">
              <figure className="about-split-media about-split-media--graphic">
                <img
                  src="/afrique_rdc_v2-1.png"
                  alt="Carte de la RDC localisant Goma et Bukavu sur un portrait d’enfants"
                  loading="lazy"
                  decoding="async"
                />
              </figure>
            </div>
            <div className="col-lg-7">
              <span className="section-eyebrow">{t('home.aboutEyebrow')}</span>
              <h2 className="section-title">{t('home.aboutTitle')}</h2>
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

              <Link to="/a-propos" className="link-arrow">
                {t('home.aboutLink')}
                <i className="bi bi-arrow-right" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4 — Valeurs numérotées */}
      <section className="section section-dark">
        <div className="container">
          {/* `g-4` sur mobile : la gouttière `g-5` (3 rem) déborde de la marge
              négative du `.row` et provoque un défilement horizontal. */}
          <div className="row g-4 g-lg-5">
            <div className="col-lg-4">
              <span className="section-eyebrow">{t('home.valuesEyebrow')}</span>
              <h2 className="section-title">{t('home.valuesTitle')}</h2>
              <p className="section-lead mb-0">{t('home.valuesLead')}</p>
            </div>
            <div className="col-lg-8">
              <ol className="numbered-list" data-reveal-group="valeurs">
                {VALUES.map((value, position) => (
                  <li key={value.title} data-reveal>
                    <span className="numbered-index" aria-hidden="true">
                      {String(position + 1).padStart(2, '0')}
                    </span>
                    <div>
                      <h3>{localized(value, 'title', lang)}</h3>
                      <p>{localized(value, 'text', lang)}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* 5 — Approche : visuel a gauche, texte et trois volets a droite */}
      <section className="section section-light">
        <div className="container">
          <div className="row g-4 g-lg-5 align-items-center">
            <div className="col-lg-5">
              <figure className="approach-media">
                <img
                  src="/mg1.jpeg"
                  alt="Accompagnement des personnes par l’equipe MHDP"
                  loading="lazy"
                  decoding="async"
                />
              </figure>
            </div>

            <div className="col-lg-7">
              <span className="section-eyebrow">{t('home.approachEyebrow')}</span>
              <h2 className="section-title">{t('home.approachTitle')}</h2>
              <p className="section-lead">{t('home.approachLead')}</p>
              <div className="split-cards">
                {APPROACH_STEPS.map((step) => (
                  <article className="split-card" key={step.title}>
                    <i className={`bi ${step.icon} split-card-icon`} aria-hidden="true" />
                    <div>
                      <h3>{localized(step, 'title', lang)}</h3>
                      <p>{localized(step, 'text', lang)}</p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6 — Domaines d'intervention */}
      <section className="section">
        <div className="container">
          <span className="section-eyebrow">{t('home.domainsEyebrow')}</span>
          <h2 className="section-title">{t('home.domainsTitle')}</h2>
          <p className="section-lead">{t('home.domainsLead')}</p>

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

          <div className="mt-4">
            {/* « Tous nos domaines » mene directement au bloc qui porte ce
                titre sur la page Domaines, pas au debut de la page. */}
            <Link to="/domaines#tous-nos-domaines" className="btn btn-mhdp-ghost btn-sm">
              {t('home.domainsCta')}
              <i className="bi bi-arrow-right ms-2" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* 7 — Présence et contact */}
      <section className="section section-light">
        <div className="container">
          <span className="section-eyebrow">{t('home.presenceEyebrow')}</span>
          <h2 className="section-title">{t('home.presenceTitle')}</h2>
          <p className="section-lead">{t('home.presenceLead')}</p>

          <div className="row g-4 g-lg-5 align-items-start mt-2">
            <div className="col-lg-6">
              <ul className="presence-list">
                {ORGANIZATION.seats.map((seat) => (
                  <li key={seat.id}>
                    <span className="presence-icon">
                      <i className="bi bi-geo-alt" aria-hidden="true" />
                    </span>
                    <span>
                      <strong>
                        {t('home.presenceSeat')} — {seat.city}
                      </strong>
                      <span>{seat.address}</span>
                    </span>
                  </li>
                ))}
                <li>
                  <span className="presence-icon">
                    <i className="bi bi-envelope" aria-hidden="true" />
                  </span>
                  <span>
                    <strong>{t('home.presenceEmail')}</strong>
                    <a href={`mailto:${ORGANIZATION.email}`}>{ORGANIZATION.email}</a>
                  </span>
                </li>
                <li>
                  <span className="presence-icon">
                    <i className="bi bi-telephone" aria-hidden="true" />
                  </span>
                  <span>
                    <strong>{t('home.presencePhone')}</strong>
                    <a href={`tel:${ORGANIZATION.phone.replace(/\s/g, '')}`}>
                      {ORGANIZATION.phone}
                    </a>
                  </span>
                </li>
              </ul>
              <Link to="/contact" className="btn btn-mhdp-primary mt-4">
                <i className="bi bi-send me-2" aria-hidden="true" />
                {t('home.presenceCta')}
              </Link>
            </div>
            <div className="col-lg-6">
              <LocationMap />
            </div>
          </div>
        </div>
      </section>

      {/* 8 — Actualités */}
      <section className="section">
        <div className="container">
          <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
            <div>
              <span className="section-eyebrow">{t('home.newsEyebrow')}</span>
              <h2 className="section-title mb-0">{t('home.newsTitle')}</h2>
            </div>
            <Link to="/publications" className="btn btn-mhdp-ghost btn-sm">
              {t('home.newsCta')}
              <i className="bi bi-arrow-right ms-2" aria-hidden="true" />
            </Link>
          </div>

          {loading && <LoadingState label={t('home.newsLoading')} />}

          {!loading && error && (
            <EmptyState
              icon="bi-wifi-off"
              title={t('home.newsErrorTitle')}
              text={t('home.newsErrorText')}
            />
          )}

          {!loading && !error && publications.length === 0 && (
            <EmptyState
              icon="bi-journal-text"
              title={t('home.newsEmptyTitle')}
              text={t('home.newsEmptyText')}
            />
          )}

          {!loading && !error && publications.length > 0 && (
            <div className="news-split">
              <FeaturedPublication publication={featured} />
              {others.length > 0 && (
                <ul className="news-list">
                  {others.map((publication) => (
                    <NewsRow key={publication.id} publication={publication} />
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </section>

      {/* 9 — Double appel à l'action */}
      <section className="section cta-duo-section">
        <div className="container">
          <div className="cta-duo">
            <div className="cta-duo-panel">
              <h2>{t('home.ctaLeftTitle')}</h2>
              <p>{t('home.ctaLeftText')}</p>
              <Link to="/contact" className="btn btn-mhdp-gold">
                <i className="bi bi-envelope me-2" aria-hidden="true" />
                {t('home.ctaLeftButton')}
              </Link>
            </div>
            <div className="cta-duo-panel">
              <h2>{t('home.ctaRightTitle')}</h2>
              <p>{t('home.ctaRightText')}</p>
              <Link to="/contact" className="link-arrow">
                {t('home.ctaRightLink')}
                <i className="bi bi-arrow-right" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
