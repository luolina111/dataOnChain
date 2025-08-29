import { useState } from 'react';
import { useAccount, useWriteContract, useWaitForTransactionReceipt, useBytecode } from 'wagmi';

interface LogFormProps {
  onUploadStart?: () => void;
  onUploadProgress?: (progress: number) => void;
  onUploadComplete?: () => void;
}

const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS as const;

// 匹配 DataLogger.sol 合约的 ABI
const ABI = [
  {
    name: 'storeData',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: '_data', type: 'string' },
    ],
    outputs: [],
  },
] as const;

export function LogForm({
  onUploadStart,
  onUploadProgress,
  onUploadComplete,
}: LogFormProps) {
  const [customMessage, setCustomMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { isConnected, address } = useAccount();

  const { writeContract, data: hash, isPending } = useWriteContract();
  

  const { isLoading: isConfirming } = useWaitForTransactionReceipt({
    hash,
    onSuccess: () => {
      setIsSubmitting(false);
      onUploadComplete?.();
      setCustomMessage('');
      console.log('数据上链成功！');
      onUploadProgress?.(100);
      
    },
    onError: (error) => {
      setIsSubmitting(false);
      console.error('交易确认失败:', error);
    }
  });

  // 上链时间戳的核心逻辑
  const handleStoreTimestamp = async () => {
    if (!writeContract || !isConnected) return;

    setIsSubmitting(true);
    onUploadStart?.();
    onUploadProgress?.(25);

    try {
      // 创建包含时间戳的数据
      const currentTimestamp = Date.now();
      const timestampData = {
        timestamp: currentTimestamp,
        datetime: new Date(currentTimestamp).toISOString(),
        uploader: address,
        message: customMessage || '记录时间戳',
        action: 'timestamp_log'
      };

      const dataToStore = JSON.stringify(timestampData);
      
      onUploadProgress?.(50);

      // 调用合约存储数据
      const tx = writeContract({
        address: import.meta.env.VITE_CONTRACT_ADDRESS,
        abi: ABI,
        functionName: 'storeData',
        args: [dataToStore],
        chainId: 11155111, // Sepolia chainId
      });
      
      onUploadProgress?.(75);
      const receipt = await tx.wait();
      console.log('Transaction confirmed in block', receipt);
      
    } catch (error) {
      console.error('存储时间戳失败:', error);
      setIsSubmitting(false);
      onUploadComplete?.();
    }
  };

  // 快速上链当前时间戳（无额外信息）
  // const handleQuickTimestamp = async () => {
  //   if (!writeContract || !isConnected) return;

  //   setIsSubmitting(true);
    
  //   try {
  //     const timestamp = Date.now().toString();
      
  //     writeContract({
  //       address: CONTRACT_ADDRESS,
  //       abi: ABI,
  //       functionName: 'storeData',
  //       args: [timestamp],
  //     });
      
  //   } catch (error) {
  //     console.error('快速存储时间戳失败:', error);
  //     setIsSubmitting(false);
  //   }
  // };

  if (!isConnected) {
    return (
      <div className="bg-white border rounded-lg p-6 text-center">
        <div className="mb-4">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">需要连接钱包</h3>
        <p className="text-gray-500">请先连接钱包以使用时间戳上链功能</p>
      </div>
    );
  }

  const loading = isPending || isConfirming || isSubmitting;

  return (
    <div className="bg-white border rounded-lg p-6">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">时间戳上链工具</h3>
        <p className="text-sm text-gray-600">将当前时间戳记录到区块链上，永久保存</p>
      </div>

      {/* 当前时间显示 */}
      <div className="bg-gray-50 rounded-lg p-4 mb-6">
        <div className="text-sm text-gray-600 mb-1">当前时间</div>
        <div className="text-lg font-mono text-gray-900">
          {new Date().toLocaleString('zh-CN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
          })}
        </div>
        <div className="text-sm text-gray-500 mt-1">
          时间戳: {Date.now()}
        </div>
      </div>

      {/* 快速上链按钮 */}
      {/* <div className="mb-6">
        <button
          onClick={handleQuickTimestamp}
          disabled={isLoading}
          className="w-full bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-md disabled:opacity-50 disabled:cursor-not-allowed font-medium"
        >
          {isLoading ? (
            <div className="flex items-center justify-center">
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              {isPending ? '确认交易...' : isConfirming ? '等待确认...' : '处理中...'}
            </div>
          ) : (
            '🕐 快速上链时间戳'
          )}
        </button>
      </div> */}

      <div className="border-t pt-6">
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            附加消息 (可选)
          </label>
          <input
            type="text"
            value={customMessage}
            onChange={(e) => setCustomMessage(e.target.value)}
            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="为这个时间戳添加备注信息..."
            maxLength={100}
          />
          <div className="text-xs text-gray-500 mt-1">
            {customMessage.length}/100 字符
          </div>
        </div>

        <button
          onClick={handleStoreTimestamp}
          disabled={loading}
          className="w-full bg-green-500 hover:bg-green-600 text-white px-6 py-3 rounded-md disabled:opacity-50 disabled:cursor-not-allowed font-medium"
        >
          {loading ? (
            <div className="flex items-center justify-center">
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              {isPending ? '确认交易...' : isConfirming ? '等待确认...' : '处理中...'}
            </div>
          ) : (
            '📝 上链带消息的时间戳'
          )}
        </button>
      </div>

      {/* 交易状态显示 */}
      {hash && (
        <div className="mt-6 p-4 bg-blue-50 rounded-md">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-blue-700">
                交易已提交成功！
              </p>
              <p className="text-xs text-blue-600 mt-1 font-mono break-all">
                交易哈希: {hash}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 使用说明 */}
      <div className="mt-6 text-xs text-gray-500 bg-gray-50 rounded p-3">
        <h4 className="font-medium mb-2">使用说明:</h4>
        <ul className="space-y-1">
          <li>• 存储时间戳 + 格式化时间 + 自定义消息</li>
          <li>• 所有数据将永久保存在区块链上</li>
          <li>• 确认后可在区块链浏览器中查看</li>
        </ul>
      </div>
    </div>
  );
}