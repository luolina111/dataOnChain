import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';

const SUBGRAPH_URL = import.meta.env.VITE_SUBGRAPH_URL || "https://api.studio.thegraph.com/query/your-id/data-logger-subgraph/version/latest";

// 基于你的实际 Schema 结构的查询
// 实体名: DataEntry, 字段: id, sender, data (只有这3个字段)
const GET_DATA_ENTRIES = `
  query GetDataEntries($first: Int!, $skip: Int!, $orderBy: String!, $orderDirection: String!) {
    dataEntries(
      first: $first, 
      skip: $skip, 
      orderBy: $orderBy, 
      orderDirection: $orderDirection
    ) {
      id
      sender
      data
    }
  }
`;

const SEARCH_DATA_ENTRIES = `
  query SearchDataEntries($searchTerm: String!, $first: Int!, $skip: Int!) {
    dataEntries(
      where: { 
        or: [
          { sender_contains: $searchTerm },
          { data_contains: $searchTerm },
          { id_contains: $searchTerm }
        ]
      }, 
      first: $first, 
      skip: $skip, 
      orderBy: id, 
      orderDirection: desc
    ) {
      id
      sender
      data
    }
  }
`;

const GET_SYNC_STATUS = `
  query {
    _meta {
      deployment
      hasIndexingErrors
      block {
        number
        hash
        timestamp
      }
    }
  }
`;

// 数据类型定义 - 基于你的 Schema
interface DataEntry {
  id: string;        // 交易哈希
  sender: string;    // 发送者地址
  data: string;      // 数据内容
}

interface GraphQLResponse<T> {
  data: T;
  errors?: Array<{
    message: string;
  }>;
}

interface DataEntriesResponse {
  dataEntries: DataEntry[];
}

interface MetaResponse {
  _meta: {
    deployment: string;
    hasIndexingErrors: boolean;
    block: {
      number: string;
      hash: string;
      timestamp: string;
    };
  };
}

type RecordsTableProps = {
  transferData?: any;
};

// GraphQL 查询函数
async function querySubgraph<T>(query: string, variables: Record<string, any> = {}): Promise<T> {
  try {
    const response = await fetch(SUBGRAPH_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query,
        variables
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result: GraphQLResponse<T> = await response.json();

    if (result.errors && result.errors.length > 0) {
      throw new Error(`GraphQL error: ${result.errors[0].message}`);
    }

    return result.data;
  } catch (error) {
    console.error('GraphQL query failed:', error);
    throw error;
  }
}

// 工具函数
const truncateAddress = (address: string): string => {
  if (!address || typeof address !== 'string') return '';
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
};

const truncateText = (text: string, maxLength: number = 50): string => {
  if (!text || typeof text !== 'string') return '';
  return text.length > maxLength ? `${text.slice(0, maxLength)}...` : text;
};

const truncateTxHash = (hash: string): string => {
  if (!hash || typeof hash !== 'string') return '';
  return `${hash.slice(0, 8)}...${hash.slice(-8)}`;
};

export function LogRecordsTable({ transferData }: RecordsTableProps) {
  const [records, setRecords] = useState<DataEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMoreData, setHasMoreData] = useState(true);
  const [syncStatus, setSyncStatus] = useState<'checking' | 'synced' | 'pending' | 'error'>('checking');
  const [metaData, setMetaData] = useState<any>(null);
  const [isSearchMode, setIsSearchMode] = useState(false);

  const RECORDS_PER_PAGE = 20;

  const { address, isConnected } = useAccount();

  // 检查同步状态
  const checkSyncStatus = async () => {
    try {
      const meta = await querySubgraph<MetaResponse>(GET_SYNC_STATUS);
      setMetaData(meta._meta);
      setSyncStatus('synced');
    } catch (err: any) {
      if (err.message.includes('not started syncing') || 
          err.message.includes('has not started syncing')) {
        setSyncStatus('pending');
      } else {
        setSyncStatus('error');
        setError(err.message);
      }
    }
  };

  // 获取数据的主要函数
  const fetchData = async (page: number = 1, search: string = '') => {
    if (syncStatus !== 'synced') {
      return;
    }

    setLoading(true);
    setError(null);
    
    try {
      const skip = (page - 1) * RECORDS_PER_PAGE;
      let query: string;
      let variables: Record<string, any>;

      if (search.trim()) {
        // 搜索模式
        query = SEARCH_DATA_ENTRIES;
        variables = {
          searchTerm: search.toLowerCase(),
          first: RECORDS_PER_PAGE,
          skip
        };
      } else {
        // 正常模式，按 id 排序（id 是交易哈希，基本按时间顺序）
        query = GET_DATA_ENTRIES;
        variables = {
          first: RECORDS_PER_PAGE,
          skip,
          orderBy: 'id',
          orderDirection: 'desc'
        };
      }

      const data = await querySubgraph<DataEntriesResponse>(query, variables);

      if (page === 1) {
        setRecords(data.dataEntries || []);
      } else {
        setRecords(prev => [...prev, ...(data.dataEntries || [])]);
      }

      setHasMoreData((data.dataEntries || []).length === RECORDS_PER_PAGE);
    } catch (err: any) {
      setError(err.message || '获取数据失败');
      console.error('Failed to fetch data:', err);
    } finally {
      setLoading(false);
    }
  };

  // 初始化
  useEffect(() => {
    checkSyncStatus();
    const interval = setInterval(checkSyncStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  // 同步状态变化时获取数据
  useEffect(() => {
    if (syncStatus === 'synced' && address && isConnected) {
      fetchData(1);
    }
  }, [syncStatus]);

  useEffect(() => {
    if (!isConnected) {
      setRecords([]);
    }
  }, [isConnected]);

  // 兼容原有的 transferData 变化监听
  useEffect(() => {
    if (transferData?.hash && syncStatus === 'synced') {
      // 等待一段时间让数据同步到 Subgraph
      setTimeout(() => {
        fetchData(1, searchTerm);
      }, 5000);
    }
  }, [transferData, syncStatus]);

  // 搜索处理
  const handleSearch = () => {
    if (syncStatus !== 'synced') return;
    
    setCurrentPage(1);
    setIsSearchMode(!!searchTerm.trim());
    fetchData(1, searchTerm);
  };

  // 清空搜索
  const handleClearSearch = () => {
    setSearchTerm('');
    setCurrentPage(1);
    setIsSearchMode(false);
    if (syncStatus === 'synced') {
      fetchData(1);
    }
  };

  // 加载更多
  const handleLoadMore = () => {
    if (loading || !hasMoreData || syncStatus !== 'synced') return;
    
    const nextPage = currentPage + 1;
    setCurrentPage(nextPage);
    fetchData(nextPage, searchTerm);
  };

  // 刷新数据
  const handleRefresh = () => {
    if (syncStatus !== 'synced') {
      checkSyncStatus();
      return;
    }
    
    setCurrentPage(1);
    fetchData(1, searchTerm);
  };

  // Enter 键搜索
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  // 同步状态渲染
  const renderSyncStatus = () => {
    if (syncStatus === 'checking') {
      return (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
          <div className="flex items-center">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-yellow-600 mr-3"></div>
            <div>
              <h4 className="text-yellow-800 font-medium">检查 Subgraph 状态中...</h4>
              <p className="text-yellow-600 text-sm">正在验证数据同步状态</p>
            </div>
          </div>
        </div>
      );
    }

    if (syncStatus === 'pending') {
      return (
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 mb-6">
          <div className="flex items-center">
            <div className="text-2xl mr-3">⏳</div>
            <div>
              <h4 className="text-orange-800 font-medium">Subgraph 正在同步中</h4>
              <p className="text-orange-600 text-sm">
                数据索引正在建立中，通常需要 5-15 分钟。请稍后刷新页面。
              </p>
            </div>
          </div>
        </div>
      );
    }

    if (syncStatus === 'error') {
      return (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <div className="flex items-center">
            <div className="text-2xl mr-3">❌</div>
            <div className="flex-1">
              <h4 className="text-red-800 font-medium">Subgraph 连接错误</h4>
              <p className="text-red-600 text-sm">{error}</p>
            </div>
          </div>
        </div>
      );
    }

    // 同步完成状态
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <div className="text-2xl mr-3">✅</div>
            <div>
              <h4 className="text-green-800 font-medium">Subgraph 数据同步正常</h4>
              <p className="text-green-600 text-sm">
                {metaData && `最新区块: #${metaData.block.number} | 部署ID: ${metaData.deployment.slice(0, 8)}...`}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white border rounded-lg shadow-sm">
      {/* 同步状态提示 */}
      {renderSyncStatus()}

      <div className="p-6 border-b">
        <h3 className="text-lg font-medium mb-4">
          数据上链的记录 (The Graph)
          <span className="text-sm text-gray-500 ml-2">实体: DataEntry</span>
        </h3>
        
        {/* 搜索和过滤 */}
        <div className="flex gap-4 mb-4">
          <div className="flex-1">
            <input
              type="text"
              placeholder="搜索地址、数据内容或交易ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={syncStatus !== 'synced'}
              className="w-4/5 border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
            />
            <button 
              onClick={handleSearch}
              disabled={loading || syncStatus !== 'synced'}
              className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-md disabled:opacity-50 disabled:cursor-not-allowed float-right"
            >
              搜索
            </button>
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="flex gap-2 mb-4">
          {searchTerm && (
            <button 
              onClick={handleClearSearch}
              className="px-4 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-md text-sm"
            >
              清空搜索
            </button>
          )}
          <button
            onClick={handleRefresh}
            disabled={loading}
            className="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-md text-sm disabled:opacity-50"
          >
            {loading ? '刷新中...' : '🔄 刷新'}
          </button>
        </div>

        {/* 统计信息 */}
        {syncStatus === 'synced' && (
          <div className="text-sm text-gray-600">
            {isSearchMode ? (
              <span>🔍 搜索 "{searchTerm}" 的结果</span>
            ) : (
              <span>📋 显示所有记录</span>
            )}
            {records.length > 0 && (
              <span className="ml-2">• 当前显示 {records.length} 条记录</span>
            )}
          </div>
        )}
      </div>

      {/* 错误提示 */}
      {error && syncStatus === 'synced' && (
        <div className="mx-6 mt-4 p-4 bg-red-50 border-l-4 border-red-400 rounded">
          <div className="flex">
            <div className="ml-3">
              <p className="text-sm text-red-700">⚠️ {error}</p>
            </div>
          </div>
        </div>
      )}

      {/* 记录表格 - 简化版，只显示你Schema中的3个字段 */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                交易ID
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                发送者
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                数据内容
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                操作
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {syncStatus === 'synced' && records.length > 0 ? (
              records.map((record, index) => (
                <tr key={record.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    <span title={record.id} className="cursor-help font-mono">
                      {truncateTxHash(record.id)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-blue-600">
                    <span title={record.sender} className="cursor-help font-mono">
                      {truncateAddress(record.sender)}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500 max-w-md">
                    <div className="truncate" title={record.data}>
                      {truncateText(record.data, 60)}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-blue-600">
                    <a
                      href={`https://sepolia.etherscan.io/tx/${record.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:underline text-blue-500"
                    >
                      查看交易 ↗
                    </a>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={4} className="px-6 py-12 text-center">
                  <div className="text-gray-500">
                    {syncStatus === 'pending' ? (
                      <div>
                        <div className="text-4xl mb-2">⏳</div>
                        <p>Subgraph 正在同步数据中...</p>
                        <p className="text-sm mt-1">请稍后刷新页面查看数据</p>
                      </div>
                    ) : syncStatus === 'error' ? (
                      <div>
                        <div className="text-4xl mb-2">❌</div>
                        <p>无法连接到数据源</p>
                        <p className="text-sm mt-1">请检查 Subgraph 配置和网络连接</p>
                      </div>
                    ) : loading ? (
                      <div className="flex items-center justify-center">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500 mr-2"></div>
                        加载数据中...
                      </div>
                    ) : (
                      <div>
                        <div className="text-4xl mb-2">📊</div>
                        <p>暂无数据记录</p>
                        {isSearchMode ? (
                          <p className="text-sm mt-1">
                            尝试调整搜索条件或{' '}
                            <button 
                              onClick={handleClearSearch}
                              className="text-blue-500 hover:underline"
                            >
                              清空搜索
                            </button>
                          </p>
                        ) : (
                          <div className="text-sm mt-1">
                            <p>确保合约有 DataStored 事件发生</p>
                            <p className="mt-1">合约地址: <code className="bg-gray-100 px-1 rounded text-xs">0x0704c3ea520f9aa680c837bf6d29a5153c9b36c6</code></p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* 加载更多按钮 */}
      {syncStatus === 'synced' && records.length > 0 && hasMoreData && (
        <div className="p-4 text-center border-t border-gray-200">
          <button
            onClick={handleLoadMore}
            disabled={loading}
            className="px-6 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? '加载中...' : '加载更多'}
          </button>
        </div>
      )}

      {/* 底部状态信息 */}
      {syncStatus === 'synced' && records.length > 0 && (
        <div className="px-6 py-3 bg-gray-50 text-sm text-gray-500 text-center">
          已显示 {records.length} 条记录
          {!hasMoreData && ' • 已加载全部数据'}
          {metaData && (
            <span className="ml-4">
              数据源: The Graph • 网络: Sepolia • 最新区块 #{metaData.block.number}
            </span>
          )}
        </div>
      )}
    </div>
  );
}