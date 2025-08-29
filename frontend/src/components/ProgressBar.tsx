interface ProgressBarProps {
  progress: number;
}

export function ProgressBar({ progress }: ProgressBarProps) {
  const getProgressText = (progress: number) => {
    if (progress < 25) return '准备上链...';
    if (progress < 50) return '发起交易...';
    if (progress < 75) return '等待确认...';
    if (progress < 100) return '处理中...';
    return '上链完成！';
  };

  return (
    <div className="bg-white border rounded-lg p-6">
      <h3 className="text-lg font-medium mb-4">上链进度</h3>
      <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
        <div
          className="bg-blue-500 h-2 rounded-full transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="flex justify-between items-center text-sm">
        <span className="text-gray-600">{getProgressText(progress)}</span>
        <span className="font-medium">{progress}%</span>
      </div>
    </div>
  );
}