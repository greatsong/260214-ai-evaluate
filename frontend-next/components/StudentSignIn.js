'use client';

import { useId, useState } from 'react';

export default function StudentSignIn({ onSignIn }) {
  const id = useId();
  const [studentNumber, setStudentNumber] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function signIn() {
    if (pending || !studentNumber.trim() || !pin) return;
    setPending(true);
    setError('');
    try {
      const response = await fetch('/api/students/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ number: studentNumber.trim(), pin }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error?.message || data.error || '로그인에 실패했습니다.');
        return;
      }
      setPin('');
      await onSignIn(data);
    } catch {
      setError('로그인 또는 기록 조회 중 오류가 발생했습니다. 다시 시도해 주세요.');
    } finally {
      setPending(false);
    }
  }

  function handleEnter(event) {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
    event.preventDefault();
    signIn();
  }

  return (
    <div className="text-left space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <label htmlFor={`${id}-number`} className="text-sm text-slate-700">
          학번
          <input id={`${id}-number`} value={studentNumber} maxLength={64} autoComplete="username"
            onChange={(event) => setStudentNumber(event.target.value)} onKeyDown={handleEnter}
            className="mt-1 w-full rounded-lg border px-3 py-2" />
        </label>
        <label htmlFor={`${id}-pin`} className="text-sm text-slate-700">
          비밀번호
          <input id={`${id}-pin`} type="password" value={pin} maxLength={128} autoComplete="current-password"
            onChange={(event) => setPin(event.target.value)} onKeyDown={handleEnter}
            className="mt-1 w-full rounded-lg border px-3 py-2" />
        </label>
      </div>
      <p className="text-xs text-slate-500">처음 이용한다면 선생님에게 비밀번호를 받으세요.</p>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <button type="button" onClick={signIn} disabled={pending || !studentNumber.trim() || !pin}
        className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:bg-slate-300">
        {pending ? '확인 중…' : '학생 로그인'}
      </button>
    </div>
  );
}
