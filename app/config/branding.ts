export const BRANDING = {
  name: 'Elite Coach CRM',
  shortName: 'Elite Coach',
  description: 'Gestão de alta performance e criador de treinos inteligente.',
  appUrl: 'https://elitecoach-crm.vercel.app',
  defaultAdminName: 'Diretor Técnico',
  defaultAdminEmail: 'admin@elitecoach.com',
  version: '2.2.2',
};

export function getCanonicalAppUrl(): string {
  if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
    return window.location.origin;
  }
  return BRANDING.appUrl;
}
