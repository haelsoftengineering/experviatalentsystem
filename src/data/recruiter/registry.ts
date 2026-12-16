/**
 * Organisations registered in this browser (preview only). The Recruiter store keeps this in step with its
 * state so plain lookups such as orgById() can find them. In production organisations come from rc_organisation.
 */
import type { Organisation } from '@/domain/recruiter/types';

let registered: Organisation[] = [];
export const setRegisteredOrganisations = (orgs: Organisation[]) => { registered = orgs; };
export const registeredOrganisations = () => registered;
