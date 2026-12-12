// Service d'envoi d'e-mails.
//
// Le projet n'avait jusqu'ici aucun transport e-mail : la diffusion de
// messages repose donc sur un serveur SMTP configure par variables
// d'environnement (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM).
//
// Si aucune configuration SMTP n'est presente, le service fonctionne en mode
// « journalisation » : le message est ecrit dans la table `broadcast_recipients`
// avec le statut correspondant, et l'appelant est informe que l'envoi reel
// n'a pas eu lieu. Aucun destinataire n'est invente ni declare envoye a tort.
import { env } from '../config/env.js';

const SMTP = {
  host: (process.env.SMTP_HOST || '').trim(),
  port: Number.parseInt(process.env.SMTP_PORT || '587', 10),
  secure: String(process.env.SMTP_SECURE || '').toLowerCase() === 'true',
  user: (process.env.SMTP_USER || '').trim(),
  pass: process.env.SMTP_PASS || '',
  from: (process.env.SMTP_FROM || process.env.SMTP_USER || '').trim(),
};

/** Le transport est-il configure ? */
export function isMailConfigured() {
  return Boolean(SMTP.host && SMTP.from);
}

/** Configuration utilisable pour l'ecran d'administration (sans secret). */
export function getMailStatus() {
  return {
    configure: isMailConfigured(),
    hote: SMTP.host || null,
    port: SMTP.port,
    securise: SMTP.secure,
    expediteur: SMTP.from || null,
    // Mode journalisation : les messages sont consignes, pas distribues.
    mode: isMailConfigured() ? 'smtp' : 'journalisation',
  };
}

async function buildTransport() {
  // `nodemailer` est charge a la demande : le backend continue de demarrer si
  // la dependance optionnelle n'est pas installee. Import dynamique obligatoire
  // ici car le projet est en ES Modules (`"type": "module"`).
  let nodemailer;
  try {
    nodemailer = (await import('nodemailer')).default;
  } catch (error) {
    throw new Error(
      'Dependance e-mail absente : installez nodemailer (npm install nodemailer).'
    );
  }
  return nodemailer.createTransport({
    host: SMTP.host,
    port: SMTP.port,
    secure: SMTP.secure,
    // Les panneaux type DirectAdmin utilisent souvent un certificat auto-signe :
    // on accepte STARTTLS sans verifier le certificat (connexion locale au serveur).
    tls: { rejectUnauthorized: false },
    auth: SMTP.user ? { user: SMTP.user, pass: SMTP.pass } : undefined,
  });
}

/**
 * Envoie un e-mail a un destinataire unique.
 * @returns {Promise<{ok: boolean, skipped?: boolean, error?: string}>}
 */
export async function sendMail({ to, subject, text, html }) {
  if (!to) {
    return { ok: false, skipped: true, error: 'Adresse email absente.' };
  }
  if (!isMailConfigured()) {
    return { ok: false, skipped: true, error: 'Aucun serveur SMTP configuré.' };
  }

  try {
    const transport = await buildTransport();
    await transport.sendMail({
      from: SMTP.from,
      to,
      subject,
      text,
      html,
    });
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error?.message || 'Envoi impossible.' };
  }
}

export default { isMailConfigured, getMailStatus, sendMail };
