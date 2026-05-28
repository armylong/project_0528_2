import { UserRole } from '@prisma/client';
import { cookies } from 'next/headers';
import { v4 as uuidv4 } from 'uuid';

const SESSION_COOKIE_NAME = 'quote_session';
const SESSION_TTL = 24 * 60 * 60 * 1000;

interface SessionData {
  userId: string;
  username: string;
  name: string;
  role: UserRole;
  expiresAt: number;
}

const sessionStore = new Map<string, SessionData>();

export function createSession(userId: string, username: string, name: string, role: UserRole): string {
  const sessionId = uuidv4();
  const expiresAt = Date.now() + SESSION_TTL;

  sessionStore.set(sessionId, {
    userId,
    username,
    name,
    role,
    expiresAt,
  });

  return sessionId;
}

export function getSession(): SessionData | null {
  const cookieStore = cookies();
  const sessionId = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!sessionId) {
    return null;
  }

  const session = sessionStore.get(sessionId);

  if (!session) {
    return null;
  }

  if (Date.now() > session.expiresAt) {
    sessionStore.delete(sessionId);
    return null;
  }

  return session;
}

export function destroySession(): void {
  const cookieStore = cookies();
  const sessionId = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (sessionId) {
    sessionStore.delete(sessionId);
  }
}

export function setSessionCookie(sessionId: string): void {
  const cookieStore = cookies();
  cookieStore.set({
    name: SESSION_COOKIE_NAME,
    value: sessionId,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: SESSION_TTL / 1000,
    path: '/',
  });
}

export function deleteSessionCookie(): void {
  const cookieStore = cookies();
  cookieStore.set({
    name: SESSION_COOKIE_NAME,
    value: '',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 0,
    path: '/',
  });
}
