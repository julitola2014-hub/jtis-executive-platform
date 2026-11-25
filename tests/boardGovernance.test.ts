import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Point the store at a throwaway file BEFORE it is imported.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'jtis-board-'));
process.env.JTIS_BOARD_MEETINGS_FILE = path.join(tmp, 'meetings.json');

const store = await import('../server/boardGovernanceStore');
const { createBoardMeeting, updateBoardMeeting, updateMemberAttendance, ratifyBoardMeeting, evaluateQuorum, BoardGovernanceError } = store;

const chair = { name: 'Mr. Ajayi J. Bamidele', role: 'Chairman' };
const ed = { name: 'Executive Director', role: 'Executive Director' };
const att = (id: string, status: string, voting = true) => ({ memberId: id, memberName: id, title: 't', isVotingMember: voting, status: status as any });

function meetingWithPresent(n: number, extra: Record<string, any> = {}) {
  return createBoardMeeting({
    title: 'Test Session',
    quorumRequired: 4,
    attendance: [
      ...Array.from({ length: n }, (_, i) => att(`m${i}`, 'present_in_person')),
      att('absent1', 'absent_unexcused'),
      att('observer', 'present_virtual', false), // present but NOT a voting member
    ],
    ...extra,
  });
}

beforeEach(() => fs.writeFileSync(process.env.JTIS_BOARD_MEETINGS_FILE!, '[]'));

const code = (fn: () => any) => {
  try { fn(); } catch (e: any) { return e instanceof BoardGovernanceError ? e.code : `OTHER:${e.message}`; }
  return 'NO_ERROR';
};

test('quorum counts only voting members recorded present (in person or virtual)', () => {
  assert.deepEqual(evaluateQuorum(meetingWithPresent(3)), { present: 3, required: 4, met: false });
  assert.equal(evaluateQuorum(meetingWithPresent(4)).met, true);
});

test('ratification is refused without quorum, and nothing is written', () => {
  const m = meetingWithPresent(3);
  assert.equal(code(() => ratifyBoardMeeting(m.id, chair)), 'QUORUM_NOT_MET');
  const fresh = JSON.parse(fs.readFileSync(process.env.JTIS_BOARD_MEETINGS_FILE!, 'utf8'))[0];
  assert.equal(fresh.ratification.isRatified, false);
  assert.notEqual(fresh.status, 'Minutes Ratified');
});

test('ratification is refused for every role except the Chairman and the Executive Director', () => {
  const m = meetingWithPresent(5);
  for (const role of ['Teacher', 'Staff', 'Proprietress', 'Admin Officer', 'Head of School', '']) {
    assert.equal(code(() => ratifyBoardMeeting(m.id, { name: 'x', role })), 'ROLE_NOT_AUTHORIZED', role || '(empty)');
  }
});

test('with quorum and the Chairman: sealed, with a GOV-CERT reference; ratifiedBy comes from the session', () => {
  const m = meetingWithPresent(4);
  const r = ratifyBoardMeeting(m.id, chair);
  assert.equal(r.status, 'Minutes Ratified');
  assert.equal(r.ratification.isRatified, true);
  assert.match(r.ratification.certificateRef!, /^GOV-CERT-\d{4}-\d{4}$/);
  assert.match(r.ratification.digitalSealHash!, /^SEAL-SHA256-[0-9a-f]{32}$/);
  assert.equal(r.ratification.ratifiedBy, 'Mr. Ajayi J. Bamidele (Chairman)');
});

test('the Executive Director can ratify too, but still needs quorum', () => {
  assert.equal(code(() => ratifyBoardMeeting(meetingWithPresent(2).id, ed)), 'QUORUM_NOT_MET');
  const r = ratifyBoardMeeting(meetingWithPresent(4).id, { name: 'Oluwaseun Bamidele', role: 'Executive Director' });
  assert.equal(r.status, 'Minutes Ratified');
  assert.equal(r.ratification.ratifiedBy, 'Oluwaseun Bamidele (Executive Director)');
});

test('cannot ratify twice, and an unknown meeting is NOT_FOUND', () => {
  const m = meetingWithPresent(4);
  ratifyBoardMeeting(m.id, chair);
  assert.equal(code(() => ratifyBoardMeeting(m.id, chair)), 'ALREADY_RATIFIED');
  assert.equal(code(() => ratifyBoardMeeting('nope', chair)), 'NOT_FOUND');
});

test('BYPASS CLOSED: the generic update route cannot ratify, forge a seal, or change ids', () => {
  const m = meetingWithPresent(1); // no quorum
  const u = updateBoardMeeting(m.id, {
    status: 'Minutes Ratified',
    ratification: { isRatified: true, ratifiedBy: 'me', digitalSealHash: 'SEAL-FAKE', certificateRef: 'GOV-CERT-2026-0000' },
    id: 'hijack', code: 'BM-HACK',
  } as any)!;
  assert.notEqual(u.status, 'Minutes Ratified');
  assert.equal(u.ratification.isRatified, false);
  assert.equal(u.id, m.id);
  assert.equal(u.code, m.code);
});

test('BYPASS CLOSED: create cannot start life already ratified', () => {
  const m = createBoardMeeting({ status: 'Minutes Ratified', ratification: { isRatified: true } } as any);
  assert.equal(m.ratification.isRatified, false);
  assert.notEqual(m.status, 'Minutes Ratified');
});

test('ratified minutes are sealed: content and attendance are locked, action items and archiving still work', () => {
  const m = meetingWithPresent(4);
  ratifyBoardMeeting(m.id, chair);
  assert.equal(code(() => updateBoardMeeting(m.id, { minutesBody: 'rewritten history' })), 'MEETING_LOCKED');
  assert.equal(code(() => updateBoardMeeting(m.id, { status: 'Scheduled' })), 'MEETING_LOCKED');
  assert.equal(code(() => updateMemberAttendance(m.id, 'm0', 'absent_unexcused')), 'MEETING_LOCKED');
  assert.equal(code(() => updateBoardMeeting(m.id, { actionItems: [] })), 'NO_ERROR');
  assert.equal(updateBoardMeeting(m.id, { status: 'Archived' })!.status, 'Archived');
});
