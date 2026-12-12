// Test d'envoi e-mail en production.
// Usage : node scripts/test-mail.mjs [adresse-de-destination]
import { isMailConfigured, getMailStatus, sendMail } from '../src/services/mail.service.js';

const to = process.argv[2] || 'info@mhdprotection.org';

console.log('Configuration SMTP :', JSON.stringify(getMailStatus(), null, 2));

if (!isMailConfigured()) {
  console.error('SMTP non configure : verifiez les variables dans le .env.');
  process.exit(1);
}

const result = await sendMail({
  to,
  subject: 'Test SMTP - MHDP',
  text: 'Ceci est un e-mail de test envoye depuis le serveur de production MHDP.',
  html: '<p>Ceci est un <strong>e-mail de test</strong> envoye depuis le serveur de production MHDP.</p>',
});

console.log('Resultat :', JSON.stringify(result, null, 2));
process.exit(result.ok ? 0 : 1);
