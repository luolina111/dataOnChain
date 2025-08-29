import { useState } from 'react';
import { TransferForm } from './components/TransferForm';
import { LogForm } from './components/LogForm';
import { ProgressBar } from './components/ProgressBar';
import { RecordsTable } from './components/RecordsTable';
import { USDTContent } from './components/USDTContent'
import { LogRecordsTable } from './components/LogRecordsTable'

export function TabSystem() {
  const [activeTab, setActiveTab] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [transferData, setTransferData] = useState<any>(null); // 保存转账数据
  const [refreshCounter, setRefreshCounter] = useState(0);

  const tabs = [
    { name: '转账方式', component: TransferForm },
    { name: '日志方式', component: LogForm },
    { name: '发送USDT的方式', component: USDTContent },
  ];

  const handleUploadStart = () => {
    setIsProcessing(true);
    setProgress(0);
  };

  const handleUploadProgress = (newProgress: number) => {
    setProgress(newProgress);
  };

  const handleUploadComplete = () => {
    setProgress(100);
    // 如果是日志 tab，触发刷新
    if (activeTab === 1) { // LogForm 的 tab 索引是 1
      setLogRefreshTrigger(prev => prev + 1);
    }

    setTimeout(() => {
      setIsProcessing(false);
      setProgress(0);
    }, 1000);
  };

  const handleTransferComplete = (data: any) => {
    setTransferData(data);
  };

  const ActiveComponent = tabs[activeTab].component;

  return (
    <div className="max-w-7xl mx-auto p-6">

      {/* Tabs */}
      <div className="border-b mb-6">
        <nav className="-mb-px flex space-x-8">
          {tabs.map((tab, index) => (
            <button
              key={index}
              onClick={() => setActiveTab(index)}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === index
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.name}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="mb-8">
        {ActiveComponent === TransferForm ? (
          <TransferForm 
            onTransferComplete={handleTransferComplete}
            onUploadStart={handleUploadStart}
            onUploadProgress={handleUploadProgress}
            onUploadComplete={handleUploadComplete}
          />
        ) : (
          <ActiveComponent 
            onUploadStart={handleUploadStart}
            onUploadProgress={handleUploadProgress}
            onUploadComplete={handleUploadComplete}
          />
        )}
      </div>

      {/* Progress Bar */}
      {isProcessing && (
        <div className="mb-8">
          <ProgressBar progress={progress} />
        </div>
      )}

      {/* Records Table */}
      {ActiveComponent === TransferForm && <RecordsTable transferData={transferData}/>}
      {ActiveComponent === LogForm && <LogRecordsTable refreshTrigger={refreshCounter}/>}
    </div>
  );
}