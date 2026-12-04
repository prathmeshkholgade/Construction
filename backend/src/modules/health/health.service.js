import { ExpressError } from '../../utils/ExpressError.js';
import * as healthRepository from './health.repository.js';

export async function getHealth() {
  try {
    await healthRepository.pingDatabase();
  } catch (cause) {
    throw new ExpressError('SERVICE_UNAVAILABLE', { cause });
  }
  return { status: 'ok', database: 'up' };
}
