import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateMasterPerformanceIndex,
  validateAndScoreAdministrativeLog,
} from '../shared/kpiSchema';

// Master Performance Index = 40% daily KPI + 40% observation rubrics (5-pt scores are normalized to 100) + 20% compliance timeline.
test('MPI: perfect inputs score 100 / Exemplary, with the 40/40/20 split', () => {
  const r = calculateMasterPerformanceIndex(100, 5, 100);
  assert.equal(r.mpiScore, 100);
  assert.equal(r.ratingBand, 'EXEMPLARY_COMPLIANCE');
  assert.deepEqual(
    [r.dailyKpiWeightedScore, r.observationRubricsWeightedScore, r.complianceTimelineWeightedScore],
    [40, 40, 20]
  );
});

test('MPI: band boundaries are 90 / 80 / 70', () => {
  const band = (n: number) => calculateMasterPerformanceIndex(n, n, n).ratingBand;
  assert.equal(band(90), 'EXEMPLARY_COMPLIANCE');
  assert.equal(band(80), 'COMMENDABLE_PROFICIENCY');
  assert.equal(band(70), 'SATISFACTORY_PROGRESS');
  assert.equal(band(69), 'EXECUTIVE_INTERVENTION_REQUIRED');
});

test('MPI: observation score <= 5 is treated as a 5-point rubric and normalized', () => {
  // 4 / 5 -> 80
  assert.equal(calculateMasterPerformanceIndex(0, 4, 0).observationRubricsWeightedScore, 32);
});

test('MPI: inputs are clamped to 0..100', () => {
  const r = calculateMasterPerformanceIndex(150, 9, -5);
  assert.equal(r.dailyKpiWeightedScore, 40);
  assert.equal(r.complianceTimelineWeightedScore, 0);
});

test('Admin Officer log: fully compliant log grades EXEMPLARY with multiplier 1', () => {
  const r = validateAndScoreAdministrativeLog({
    documentAccuracyScore: 1,
    communicationEfficiencyScore: 0.5,
    communicationReviewOnTimeRate: 1,
  });
  assert.equal(r.complianceGrade, 'EXEMPLARY');
  assert.equal(r.absoluteComplianceMultiplier, 1);
  assert.equal(r.criticalBreachesCount, 0);
});

test('Admin Officer log: communication efficiency below the 20% floor is a critical breach and is discounted', () => {
  const r = validateAndScoreAdministrativeLog({
    documentAccuracyScore: 0.5,
    communicationEfficiencyScore: 0.1,
    communicationReviewOnTimeRate: 0.5,
  });
  assert.equal(r.complianceGrade, 'NON_COMPLIANT');
  assert.equal(r.criticalBreachesCount, 1);
  assert.ok(r.absoluteComplianceMultiplier < r.weightedComplianceScore, 'gate discount must reduce the score');
  assert.ok(r.remedialDirectives.length > 0);
});

test('Admin Officer log: out-of-range input is rejected by the schema', () => {
  assert.throws(() =>
    validateAndScoreAdministrativeLog({
      documentAccuracyScore: 2,
      communicationEfficiencyScore: 0.5,
      communicationReviewOnTimeRate: 1,
    })
  );
});
