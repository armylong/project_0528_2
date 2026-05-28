'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/auth-context';
import { formatCurrency } from '@/lib/quote-calculator';
import { FileCheck, ArrowLeft, Eye, FileText } from 'lucide-react';

interface Contract {
  id: string;
  contractNumber: string;
  status: string;
  customerName: string;
  totalAmount: number;
  discountPercent: number;
  finalAmount: number;
  previewText: string | null;
  createdAt: string;
  createdBy: {
    id: string;
    name: string;
    username: string;
  };
  quote: {
    id: string;
    quoteNumber: string;
  } | null;
}

export default function ContractsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const quoteId = searchParams.get('quoteId');
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user) {
      fetchContracts();
    }
  }, [user]);

  async function fetchContracts() {
    setLoading(true);
    try {
      const response = await fetch('/api/stats');
      if (response.ok) {
        const data = await response.json();
      }
    } catch (error) {
      console.error('Failed to fetch contracts:', error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (quoteId && user) {
      generateContract();
    }
  }, [quoteId, user]);

  async function generateContract() {
    if (!quoteId) return;

    setGenerating(true);
    try {
      const response = await fetch('/api/contracts/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quoteId }),
      });

      if (response.ok) {
        const data = await response.json();
        router.push(`/contracts/${data.contract.id}`);
      } else {
        const errorData = await response.json();
        alert(errorData.error || '生成合同失败');
      }
    } catch (error) {
      console.error('Failed to generate contract:', error);
      alert('生成合同时发生错误');
    } finally {
      setGenerating(false);
    }
  }

  function formatDate(dateString: string) {
    return new Date(dateString).toLocaleDateString('zh-CN');
  }

  if (authLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500">加载中...</div>
      </div>
    );
  }

  if (quoteId) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <FileCheck className="w-12 h-12 mx-auto mb-4 text-primary-600 animate-pulse" />
          <p className="text-gray-600">
            {generating ? '正在生成合同...' : '处理中...'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <button
          onClick={() => router.back()}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-2"
        >
          <ArrowLeft className="w-4 h-4 mr-1" />
          返回
        </button>
        <h1 className="text-2xl font-bold text-gray-900">合同管理</h1>
        <p className="text-gray-600 mt-1">查看和管理所有合同</p>
      </div>

      <div className="card">
        <div className="card-content text-center py-12">
          <FileCheck className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p className="text-gray-500 mb-4">合同列表功能开发中</p>
          <p className="text-sm text-gray-400">
            您可以通过报价详情页面生成并查看合同
          </p>
        </div>
      </div>
    </div>
  );
}
