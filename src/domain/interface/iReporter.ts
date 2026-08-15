import { type specRunResultDto } from '../dto/specRunResultDto.js';

/**
 * Renders the outcome of a run somewhere a person or a machine can read it.
 *
 * A reporter only ever sees the DTO, whose headers are already masked, and it
 * decides nothing about success — it reports what happened.
 */
export interface IReporter {
  report(result: specRunResultDto): Promise<void>;
}
