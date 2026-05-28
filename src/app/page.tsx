'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';
import { StatusDisplayNames } from '@/lib/quote-status-machine';
import {
  FileText,
  ClipboardList,
  FileCheck,
  DollarSign,
  TrendingUp,
  Clock,
  CheckCircle,
  XCircle,
  ArrowRight,
  CheckSquare,
} from 'lucide-react';

interface Stats {
  quotes: {
    total: number;
    byStatus: {
      draft: number;
      pending_approval: number;
      approved: number;
      rejected: number;
      contracted: number;
    };
    totalAmount: number;
  };
  contracts: {
    total: number;
    totalAmount: number;
  };
}

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (user) {
      fetchStats();
    }
  }, [user]);

  async function fetchStats() {
    try {
      const response = await fetch('/api/stats');
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    } finally {
      setStatsLoading(false);
    }
  }

  function formatCurrency(amount: number) {
    return amount.toLocaleString('zh-CN', {
      style: 'currency',
      currency: 'CNY',
      minimumFractionDigits: 0,
    });
  }

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500">加载中...</div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">欢迎回来，{user.name}</h1>
        <p className="text-gray-600 mt-1">
          {user.role === 'SELLER' ? '销售' : '主管'}工作台
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Link href="/quotes/new" className="card hover:shadow-md transition-shadow">
          <div className="card-content flex items-center space-x-4">
            <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center">
              <FileText className="w-6 h-6 text-primary-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">新建报价</p>
              <p className="text-xl font-bold text-gray-900">创建报价单</p>
            </div>
          </div>
        </Link>

        <div className="card">
          <div className="card-content flex items-center space-x-4">
            <div className="w-12 h-12 rounded-xl bg-warning-100 flex items-center justify-center">
              <Clock className="w-6 h-6 text-warning-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">待处理</p>
              <p className="text-xl font-bold text-gray-900">
                {statsLoading ? '...' : (stats?.quotes.byStatus.draft || 0) + (stats?.quotes.byStatus.pending_approval || 0)}
              </p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-content flex items-center space-x-4">
            <div className="w-12 h-12 rounded-xl bg-success-100 flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-success-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">已审批</p>
              <p className="text-xl font-bold text-gray-900">
                {statsLoading ? '...' : stats?.quotes.byStatus.approved || 0}
              </p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-content flex items-center space-x-4">
            <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-primary-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">合同总额</p>
              <p className="text-lg font-bold text-gray-900">
                {statsLoading ? '...' : formatCurrency(stats?.contracts.totalAmount || 0)}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <div className="card-header flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">报价状态概览</h2>
            <Link
              href="/quotes"
              className="text-sm text-primary-600 hover:text-primary-700 flex items-center"
            >
              查看全部 <ArrowRight className="w-4 h-4 ml-1" />
            </Link>
          </div>
          <div className="card-content">
            {statsLoading ? (
              <div className="text-center py-8 text-gray-500">加载中...</div>
            ) : (
              <div className="space-y-4">
                {stats &&
                  Object.entries(stats.quotes.byStatus).map(([status, count]) => (
                    <div key={status} className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        {status === 'draft' && <FileText className="w-5 h-5 text-gray-500" />}
                        {status === 'pending_approval' && <Clock className="w-5 h-5 text-warning-600" />}
                        {status === 'approved' && <CheckCircle className="w-5 h-5 text-success-600" />}
                        {status === 'rejected' && <XCircle className="w-5 h-5 text-danger-600" />}
                        {status === 'contracted' && <FileCheck className="w-5 h-5 text-primary-600" />}
                        <span className="text-gray-700">
                          {StatusDisplayNames[status as keyof typeof StatusDisplayNames] || status}
                        </span>
                      </div>
                      <span className="font-semibold text-gray-900">{count as number}</span>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="text-lg font-semibold text-gray-900">快捷操作</h2>
          </div>
          <div className="card-content space-y-3">
            <Link
              href="/quotes/new"
              className="flex items-center space-x-3 p-4 rounded-lg bg-primary-50 hover:bg-primary-100 transition-colors"
            >
              <div className="w-10 h-10 rounded-lg bg-primary-600 flex items-center justify-center">
                <FileText className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="font-medium text-gray-900">创建新报价</p>
                <p className="text-sm text-gray-600">选择产品、配置折扣、生成报价单</p>
              </div>
            </Link>

            <Link
              href="/quotes?status=pending_approval"
              className="flex items-center space-x-3 p-4 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors"
            >
              <div className="w-10 h-10 rounded-lg bg-warning-500 flex items-center justify-center">
                <Clock className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="font-medium text-gray-900">查看待审批报价</p>
                <p className="text-sm text-gray-600">查看和处理待审批的报价单</p>
              </div>
            </Link>

            {user.role === 'MANAGER' && (
              <Link
                href="/approvals"
                className="flex items-center space-x-3 p-4 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-success-500 flex items-center justify-center">
                  <CheckSquare className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">审批管理</p>
                  <p className="text-sm text-gray-600">审批或驳回待处理的报价</p>
                </div>
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
