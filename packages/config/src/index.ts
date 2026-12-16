export const siteConfig = {
  name: 'Edinnoverse',
  description: 'STEM Learning Platform',
  goLive: '2026-10-31',
};

export { getApiBaseUrl, getUserApiUrl, getApiGatewayUrl, normalizeApiBaseUrl, withUserApiPath, getModelsCdnBaseUrl, getAuthDomain, getAuthLoginUrl, getAuthSignInUrl, getAuthUrl, getPostLoginRedirectUrl, type AppUserType } from './urls';
export {
  DEFAULT_DOMAIN_ID,
  LEARNING_DOMAINS,
  getDomainLabel,
  isDomainId,
  type DomainId,
  type DomainOption,
} from './domains';
