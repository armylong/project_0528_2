import { destroySession, deleteSessionCookie } from '@/lib/session';
import { apiResponse } from '@/app/api/utils';

export async function POST() {
  destroySession();
  deleteSessionCookie();
  return apiResponse({ message: '已退出登录' });
}
