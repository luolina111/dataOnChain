import { useState, useEffect } from 'react';
import { useReadContract, usePublicClient, useAccount } from 'wagmi';

const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS as const;

const ABI = [
  {
    name: 'getTransferRecords',
    type: 'function',
    stateMutability: 'view',
    inputs: [],
    outputs: [
      {
        name: '',
        type: 'tuple[]',
        components: [
          { name: 'id', type: 'uint256' },
          { name: 'sender', type: 'address' },
          { name: 'recipient', type: 'string' },
          { name: 'amount', type: 'uint256' },
          { name: 'tokenType', type: 'string' },
          { name: 'message', type: 'string' },
          { name: 'timestamp', type: 'uint256' },
          { name: 'txHash', type: 'string' },
        ],
      },
    ],
  },
  {
    name: 'getLogRecords',
    type: 'function',
    stateMutability: 'view',
    inputs: [],
    outputs: [
      {
        name: '',
        type: 'tuple[]',
        components: [
          { name: 'id', type: 'uint256' },
          { name: 'uploader', type: 'address' },
          { name: 'logData', type: 'string' },
          { name: 'timestamp', type: 'uint256' },
          { name: 'txHash', type: 'string' },
        ],
      },
    ],
  },
] as const;

interface TransferRecord {
  id: bigint;
  sender: string;
  recipient: string;
  amount: bigint;
  tokenType: string;
  message: string;
  timestamp: bigint;
  txHash: string;
}

interface LogRecord {
  id: bigint;
  uploader: string;
  logData: string;
  timestamp: bigint;
  txHash: string;
}

type RecordsTableProps = {
  transferData: any;
};

export function RecordsTable({ transferData }: RecordsTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [recordType, setRecordType] = useState<'transfer' | 'log'>('transfer');
  const [receipt, setReceipt] = useState<ethers.TransactionReceipt | null>(null);
  const [loading, setLoading] = useState(false);
  const [transactions, setTransactions] = useState([]);

  const { address, isConnected } = useAccount()
  const publicClient = usePublicClient(); 
  

  useEffect(() => {
    if (address && isConnected) {
      fetchRecentTransaction();
    }
  }, [transferData, isConnected])

  useEffect(() => {
    if (!isConnected) {
      setTransactions([]);
    }
  }, [isConnected]);

  // 使用 Etherscan API
  const fetchRecentTransaction = async () => {
    setLoading(true)
    const response = await fetch(
      `https://api-sepolia.etherscan.io/api?module=account&action=txlist&address=${address}&startblock=0&endblock=99999999&offset=1&sort=desc&apikey=${import.meta.env.VITE_API_KEY}`
    )
    const data = await response.json()
    if (data.result && data.result.length > 0) {
      setTransactions(data.result)
    }
    setLoading(false)

  }

  // const fetchMultiplePages = async (startPage, endPage) => {
  //   setLoading(true)
  //   const promises = [];
  //   for (let page = startPage; page <= endPage; page++) {
  //     const url = `https://api-sepolia.etherscan.io/api?module=account&action=txlist&address=${address}&startblock=0&endblock=99999999&page=${page}&offset=1&sort=desc&apikey=`
  //     promises.push(fetch(url));
  //   }
  //   const responses = await Promise.all(promises);
 
  //   const allTransactions = [];
  //   const errors = [];

  //   // 合并所有结果
  //   for (let i = 0; i < responses.length; i++) {
  //     const response = responses[i];
  //     const pageNumber = startPage + i;
      
  //     try {
  //       // 检查 HTTP 状态
  //       if (!response.ok) {
  //         throw new Error(`页面 ${pageNumber} 请求失败: ${response.status}`);
  //       }
        
  //       // 解析 JSON
  //       const data = await response.json();
        
  //       // 检查 Etherscan API 响应状态
  //       if (data.status === '1' && data.result) {
  //         // 为每笔交易添加页面信息（可选）
  //         const transactionsWithPageInfo = data.result.map(tx => ({
  //           ...tx,
  //           _page: pageNumber,
  //           _fetchTime: new Date().toISOString()
  //         }));
          
  //         allTransactions.push(...transactionsWithPageInfo);
  //       } else if (data.status === '0') {
  //         // Etherscan API 返回错误或无数据
  //         console.warn(`页面 ${pageNumber} 无数据或出错:`, data.message);
  //         if (data.message !== 'No transactions found') {
  //           errors.push(`页面 ${pageNumber}: ${data.message}`);
  //         }
  //       }
  //     } catch (parseError) {
  //       errors.push(`页面 ${pageNumber} 解析失败: ${parseError.message}`);
  //     }
  //   }

  //   setTransactions(allTransactions)
  //   setLoading(false)
  //   // 返回结果
  //   // return {
  //   //   success: true,
  //   //   transactions: allTransactions,
  //   //   totalFetched: allTransactions.length,
  //   //   pagesRequested: endPage - startPage + 1,
  //   //   errors: errors,
  //   //   hasErrors: errors.length > 0
  //   // };
  // };

  const getMethodName = (input, functionName, contractAddress) => {
    if (functionName) return functionName;
    if (!contractAddress && input === '0x') return '转账';
    if (input.startsWith('0xa9059cbb')) return 'Transfer';
    if (input.startsWith('0x095ea7b3')) return 'Approve';
    if (input.startsWith('0x23b872dd')) return 'TransferFrom';
    return input && input !== '0x' ? '合约调用' : '转账';
  };

  // 格式化时间戳
  const formatTimestamp = (timestamp: bigint) => {
    return new Date(Number(timestamp) * 1000).toLocaleString();
  };


  // 截断地址
  const truncateAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  // 格式化金额
  const formatAmount = (amount: bigint) => {
    return (Number(amount) / 1e18).toFixed(6);
  };

  const getStatusBadge = (isError, txreceipt_status) => {
    const isSuccess = isError === '0' && txreceipt_status === '1';
    return (
      <span className={`px-2 py-1 rounded-full text-xs ${
        isSuccess 
          ? 'bg-green-100 text-green-800' 
          : 'bg-red-100 text-red-800'
      }`}>
        {isSuccess ? '成功' : '失败'}
      </span>
    );
  };

  // // 过滤记录
  // const filteredTransferRecords = transferRecords.filter(record =>
  //   record.recipient.toLowerCase().includes(searchTerm.toLowerCase()) ||
  //   record.sender.toLowerCase().includes(searchTerm.toLowerCase()) ||
  //   record.tokenType.toLowerCase().includes(searchTerm.toLowerCase())
  // );

  // const filteredLogRecords = logRecords.filter(record =>
  //   record.uploader.toLowerCase().includes(searchTerm.toLowerCase()) ||
  //   record.logData.toLowerCase().includes(searchTerm.toLowerCase())
  // );

  return (
    <div className="bg-white border rounded-lg">
      <div className="p-6 border-b">
        <h3 className="text-lg font-medium mb-4">数据上链的记录</h3>
        
        {/* 搜索和过滤 */}
        <div className="flex gap-4 mb-4">
          <div className="flex-1">
            <input
              type="text"
              placeholder="搜索"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-4/5 border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
             <button 
                className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-md disabled:opacity-50 disabled:cursor-not-allowed float-right"
              >搜索</button>
          </div>
        </div>
      </div>

      {/* 记录表格 */}
      <div className="overflow-x-auto">
        <div className="overflow-y-auto">
          {loading ? 
           (
            <div className="flex flex-col items-center justify-center min-h-64">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-4"></div>
              <div className="text-gray-600">数据加载中...</div>
            </div>
          ) 
          : (<table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  交易哈希
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  方法
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  区块
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  时间
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  发送者
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  接收者
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  金额
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  状态
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {transactions.length > 0 ? (
                transactions.map((tx, index) => (
                  <tr key={tx.hash} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 text-sm text-blue-600 hover:underline cursor-pointer">
                      <a 
                        href={`https://etherscan.io/tx/${tx.hash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={tx.hash}
                      >
                        {truncateAddress(tx.hash, 8, 6)}
                      </a>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                        {getMethodName(tx.input, tx.functionName, tx.contractAddress)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      <a 
                        href={`https://etherscan.io/block/${tx.blockNumber}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline"
                      >
                        #{tx.blockNumber}
                      </a>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {formatTimestamp(tx.timeStamp)}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      <a 
                        href={`https://etherscan.io/address/${tx.from}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline"
                        title={tx.from}
                      >
                        {truncateAddress(tx.from)}
                      </a>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {tx.to ? (
                        <a 
                          href={`https://etherscan.io/address/${tx.to}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:underline"
                          title={tx.to}
                        >
                          {truncateAddress(tx.to)}
                        </a>
                      ) : (
                        <span className="text-gray-400">合约创建</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 font-medium">
                      {formatAmount(tx.value)}
                    </td>
                    <td className="px-6 py-4">
                      {getStatusBadge(tx.isError, tx.txreceipt_status)}
                    </td>
                  </tr>
                ))
                ) : (
                <tr>
                  <td colSpan={9} className="px-6 py-4 text-center text-gray-500">
                    暂无交易记录
                  </td>
                </tr>
              )}
            </tbody>
          </table>)}
        </div> 
      </div>
    </div>
  );
}
