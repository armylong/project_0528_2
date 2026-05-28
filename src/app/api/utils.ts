import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';

export function apiResponse(data: any, status: number = 200) {
  return NextResponse.json(data, { status });
}

export function apiError(message: string, status: number = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function requireAuth() {
  const session = getSession();
  if (!session) {
    return { session: null, error: apiError('未登录', 401) };
  }
  return { session, error: null };
}

export async function requireRole(allowedRoles: string[]) {
  const { session, error } = await requireAuth();
  if (error) return { session: null, error };
  
  if (!session || !allowedRoles.includes(session.role)) {
    return { session: null, error: apiError('权限不足', 403) };
  }
  
  return { session, error: null };
}

export async function parseJsonBody(request: Request) {
  try {
    const body = await request.json();
    return { body, error: null };
  } catch (e) {
    return { body: null, error: apiError('无效的 JSON 格式', 400) };
  }
}
