import { NextRequest } from 'next/server';
import { authenticateUser } from '@/lib/auth';
import { createSession, setSessionCookie } from '@/lib/session';
import { apiResponse, apiError, parseJsonBody } from '@/app/api/utils';

export async function POST(request: NextRequest) {
  const { body, error } = await parseJsonBody(request);
  if (error) return error;

  const { username, password } = body;

  if (!username || !password) {
    return apiError('用户名和密码不能为空', 400);
  }

  const user = await authenticateUser(username, password);

  if (!user) {
    return apiError('用户名或密码错误', 401);
  }

  const sessionId = createSession(user.id, user.username, user.name, user.role);
  setSessionCookie(sessionId);

  return apiResponse({
    user: {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
    },
  });
}

export async function GET() {
  const { getSession } = await import('@/lib/session');
  const session = getSession();

  if (!session) {
    return apiError('未登录', 401);
  }

  return apiResponse({
    user: {
      id: session.userId,
      username: session.username,
      name: session.name,
      role: session.role,
    },
  });
}
