import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ANIMATION_DURATION_MS,
  generateHexRow,
  generateTerminalLine,
  getProgressPercent,
  getTimelineStage,
} from './timeline.ts';

test('ANIMATION_DURATION_MS is exactly 60 seconds (60000ms)', () => {
  assert.equal(ANIMATION_DURATION_MS, 60_000);
});

test('getTimelineStage maps all 5 timeline windows accurately across 0-60s', () => {
  assert.equal(getTimelineStage(0).label, 'UID Validation...');
  assert.equal(getTimelineStage(14_999).label, 'UID Validation...');

  assert.equal(getTimelineStage(15_000).label, 'Account Information Processing...');
  assert.equal(getTimelineStage(29_999).label, 'Account Information Processing...');

  assert.equal(getTimelineStage(30_000).label, 'Security Verification...');
  assert.equal(getTimelineStage(44_999).label, 'Security Verification...');

  assert.equal(getTimelineStage(45_000).label, 'Final Processing...');
  assert.equal(getTimelineStage(54_999).label, 'Final Processing...');

  assert.equal(getTimelineStage(55_000).label, 'Completing Request...');
  assert.equal(getTimelineStage(60_000).label, 'Completing Request...');
});

test('getProgressPercent progresses smoothly from 0% to 100% over 60 seconds', () => {
  assert.equal(getProgressPercent(0), 0);
  assert.equal(getProgressPercent(15_000), 25);
  assert.equal(getProgressPercent(30_000), 50);
  assert.equal(getProgressPercent(45_000), 75);
  assert.equal(getProgressPercent(59_900), 99);
  assert.equal(getProgressPercent(60_000), 100);
  assert.equal(getProgressPercent(65_000), 100);
});

test('generateHexRow and generateTerminalLine produce deterministic formatted simulation output', () => {
  const hex = generateHexRow(12);
  assert.match(hex, /^0x[0-9A-F]{6}\s+([0-9A-F]{2}\s+){7}[0-9A-F]{2}$/);

  const line = generateTerminalLine('2849103745', 4, 1);
  assert.ok(line.prefix.startsWith('[INF:'));
  assert.ok(line.content.includes('#3745'));
  assert.equal(line.content.toLowerCase().includes('garena'), false);
});
