import { AppError } from '../../utils/AppError.js';
import * as healthRepository from './health.repository.js';

export async function getHealth() {
  try {
    await healthRepository.pingDatabase();
  } catch (cause) {
    throw new AppError('SERVICE_UNAVAILABLE', { cause });
  }
  return { status: 'ok', database: 'up' };
}
