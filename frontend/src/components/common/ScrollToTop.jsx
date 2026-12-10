// Remise en haut de page a chaque navigation.
//
// Sans ce composant, React Router conserve la position de defilement de la page
// precedente : depuis le bas de l'accueil, un clic sur « Domaines » ouvrait bien
// /domaines mais restait au milieu de la page, le titre hors ecran. Le visiteur
// avait l'impression que le lien ne menait nulle part.
//
// Deux cas sont traites :
//   1. une ancre (`/domaines#tous-nos-domaines`) : on vise l'element ;
//   2. sinon : on revient en haut, instantanement (pas de defilement anime sur
//      un changement de page, qui donnerait l'impression de « glisser »).
//
// Les pages sont chargees a la demande (React.lazy) : au moment ou l'effet
// s'execute, la cible d'une ancre n'existe pas encore. On retente donc sur
// quelques images d'animation avant d'abandonner.
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/** Nombre d'images d'animation avant d'abandonner la recherche de l'ancre. */
const MAX_ATTEMPTS = 40;

export default function ScrollToTop() {
  const { pathname, hash, key } = useLocation();

  useEffect(() => {
    // `html { scroll-behavior: smooth }` est defini globalement : on le
    // desactive le temps du repositionnement pour eviter un long defilement.
    const root = document.documentElement;
    const previous = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';

    const restore = () => {
      root.style.scrollBehavior = previous;
    };

    if (!hash) {
      window.scrollTo(0, 0);
      restore();
      return undefined;
    }

    const id = decodeURIComponent(hash.slice(1));
    let attempts = 0;
    let frame = 0;

    const scrollToTarget = () => {
      const target = document.getElementById(id);
      if (target) {
        // `scroll-margin-top` (voir main.css) compense l'en-tete collant.
        target.scrollIntoView({ behavior: 'auto', block: 'start' });
        restore();
        return;
      }
      if (attempts < MAX_ATTEMPTS) {
        attempts += 1;
        frame = window.requestAnimationFrame(scrollToTarget);
        return;
      }
      // Ancre introuvable (contenu supprime, lien obsolete) : on ne laisse pas
      // le visiteur bloque au milieu de la page.
      window.scrollTo(0, 0);
      restore();
    };

    scrollToTarget();

    return () => {
      window.cancelAnimationFrame(frame);
      restore();
    };
  }, [pathname, hash, key]);

  return null;
}
