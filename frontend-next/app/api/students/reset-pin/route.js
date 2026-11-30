import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { ensureDB } from '@/lib/dbInit';
import { clearFailures } from '@/lib/attempts';
import { hashPin } from '@/lib/pin.mjs';
import { requireTeacher } from '@/lib/viewer';

export async function POST(request) {
  const gate = await requireTeacher(request);
  if (gate.response) return gate.response;

  const body = await request.json().catch(() => null);
  const studentId = body?.student_id;
  if (!Number.isSafeInteger(studentId) || studentId <= 0) {
    return NextResponse.json({ error: '학생 ID가 필요합니다.' }, { status: 400 });
  }

  const pin = randomBytes(9).toString('base64url');
  const storedPin = hashPin(pin);
  const db = await ensureDB();
  let student;

  if (db) {
    const result = await db.execute({
      sql: 'UPDATE students SET pin = ?, session_version = session_version + 1 WHERE id = ? RETURNING name, student_number',
      args: [storedPin, studentId],
    });
    student = result.rows[0];
  } else {
    const { demoStudents } = await import('@/lib/demoData');
    student = demoStudents.find((row) => row.id === studentId);
    if (student) {
      student.pin = storedPin;
      student.session_version = (student.session_version ?? 0) + 1;
    }
  }

  if (!student) {
    return NextResponse.json({ error: '학생을 찾을 수 없습니다.' }, { status: 404 });
  }

  await clearFailures(db, `pin:${student.student_number}`, true).catch(() => {
    console.warn('학생 인증 시도 횟수를 초기화할 수 없었습니다.');
  });
  return NextResponse.json(
    { success: true, name: student.name, pin },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
