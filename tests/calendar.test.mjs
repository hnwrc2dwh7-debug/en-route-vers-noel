import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calendarState } from '../worker/calendar.mjs';
import { createWorker } from '../worker/index.mjs';
import puzzles from '../data/puzzles.mjs';

test('release happens at midnight in Paris, including the first and final day', () => {
  const cases = [
    ['2026-11-30T22:59:59.999Z', 0, null],
    ['2026-11-30T23:00:00.000Z', 1, 1],
    ['2026-12-01T22:59:59.999Z', 1, 1],
    ['2026-12-01T23:00:00.000Z', 2, 2],
    ['2026-12-23T22:59:59.999Z', 23, 23],
    ['2026-12-23T23:00:00.000Z', 24, 24],
    ['2026-12-24T23:00:00.000Z', 24, null],
    ['2027-01-01T00:00:00.000Z', 24, null],
  ];
  for (const [date, count, today] of cases) {
    const state = calendarState(new Date(date));
    assert.equal(state.unlockedDays, count, date);
    assert.equal(state.today, today, date);
    assert.equal(state.nextUnlockAt === null, count === 24);
  }
});

test('all 24 puzzle pairs are complete', () => {
  assert.equal(puzzles.length, 24);
  for (const p of puzzles) {
    for (const key of ['title','rebus','sounds','rebusHint','question','hint','answer','fact']) assert.ok(p[key]);
    assert.ok(p.symbols.length >= 2);
  }
});

test('server refuses future days and never sends their titles or answers', async () => {
  const worker = createWorker(puzzles, {}, () => new Date('2026-12-06T09:00:00Z'));
  const calendar = await worker.fetch(new Request('https://example.com/api/calendar'));
  assert.equal(calendar.headers.get('Cache-Control'), 'no-store');
  const state = await calendar.json();
  assert.equal(state.unlockedDays, 6);
  assert.deepEqual(state.titles, puzzles.slice(0,6).map(p => p.title));
  assert.equal(JSON.stringify(state).includes(puzzles[23].question), false);
  for (let day = 1; day <= 24; day++) {
    const response = await worker.fetch(new Request(`https://example.com/api/days/${day}?date=2026-12-25`));
    assert.equal(response.status, day <= 6 ? 200 : 403);
    const body = await response.json();
    assert.equal(response.headers.get('Cache-Control'), 'no-store');
    if (day <= 6) assert.deepEqual(body.puzzle, puzzles[day-1]);
    else assert.equal(body.puzzle, undefined);
  }
});

test('future cases unlock without rebuilding and past cases stay available', async () => {
  let date = new Date('2026-11-30T22:59:59.999Z');
  const worker = createWorker(puzzles, {}, () => date);
  const request = () => worker.fetch(new Request('https://example.com/api/days/1'));
  assert.equal((await request()).status,403);
  date = new Date('2026-11-30T23:00:00.000Z');
  assert.equal((await request()).status,200);
  date = new Date('2027-01-02T00:00:00.000Z');
  assert.equal((await request()).status,200);
});

test('raw puzzle files are never served; invalid routes and methods are rejected', async () => {
  const worker = createWorker(puzzles, {'/':{body:'<!doctype html>',type:'text/html'}}, () => new Date('2026-11-30'));
  for (const route of ['/puzzles.js','/data/puzzles.mjs','/worker/index.mjs','/api/days/0','/api/days/25','/api/days/not-a-day']) {
    assert.equal((await worker.fetch(new Request(`https://example.com${route}`))).status,404,route);
  }
  assert.equal((await worker.fetch(new Request('https://example.com/api/days/1',{method:'POST'}))).status,405);
  assert.equal((await worker.fetch(new Request('https://example.com/'))).status,200);
});
