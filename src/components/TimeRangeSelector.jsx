import { useState, useEffect } from 'react';

const TimeRangeSelector = ({ timeRange, selectedRange, onTimeRangeChange, isDisabled = false }) => {
  const [localMin, setLocalMin] = useState(selectedRange.min);
  const [localMax, setLocalMax] = useState(selectedRange.max);

  useEffect(() => {
    setLocalMin(selectedRange.min);
    setLocalMax(selectedRange.max);
  }, [selectedRange]);

  // Instant update when slider changes
  const handleSliderChange = (e, type) => {
    const value = parseFloat(e.target.value);
    if (type === 'min') {
      const newMin = Math.min(value, Math.max(timeRange.min, localMax - 0.1));
      setLocalMin(newMin);
      onTimeRangeChange({ min: newMin, max: localMax });
    } else {
      const newMax = Math.max(value, Math.min(timeRange.max, localMin + 0.1));
      setLocalMax(newMax);
      onTimeRangeChange({ min: localMin, max: newMax });
    }
  };

  // Instant update when input changes
  const handleInputChange = (e, type) => {
    const value = parseFloat(e.target.value) || 0;
    if (type === 'min') {
      const newMin = Math.max(timeRange.min, Math.min(value, localMax - 0.1));
      setLocalMin(newMin);
      onTimeRangeChange({ min: newMin, max: localMax });
    } else {
      const newMax = Math.min(timeRange.max, Math.max(value, localMin + 0.1));
      setLocalMax(newMax);
      onTimeRangeChange({ min: localMin, max: newMax });
    }
  };

  const handleReset = () => {
    setLocalMin(timeRange.min);
    setLocalMax(timeRange.max);
    onTimeRangeChange({ min: timeRange.min, max: timeRange.max });
  };

  return (
    <div className="bg-[#0b0b0e] p-3 border border-gray-800">
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex-1 min-w-[200px]">
          <div className="flex items-center gap-2 mb-1">
            <label className="text-xs font-medium text-purple-100 whitespace-nowrap">
              Time Range (s):
            </label>
            <span className="text-xs text-gray-200">
              {localMin.toFixed(2)}s - {localMax.toFixed(2)}s
            </span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min={timeRange.min}
              max={timeRange.max}
              step="0.1"
              value={localMin}
              onChange={(e) => handleSliderChange(e, 'min')}
              disabled={isDisabled}
              className="flex-1 appearance-none cursor-pointer"
            />
            <input
              type="range"
              min={timeRange.min}
              max={timeRange.max}
              step="0.1"
              value={localMax}
              onChange={(e) => handleSliderChange(e, 'max')}
              disabled={isDisabled}
              className="flex-1 appearance-none cursor-pointer"
            />
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <div>
            <label className="block text-xs font-medium text-white mb-1">
              Start
            </label>
            <input
              type="number"
              value={localMin.toFixed(2)}
              onChange={(e) => handleInputChange(e, 'min')}
              step="0.1"
              min={timeRange.min}
              max={timeRange.max}
              disabled={isDisabled}
              className="w-20 px-2 py-1 text-sm border border-purple-700 focus:outline-none focus:ring-purple-500 focus:border-purple-500 bg-black/40 text-white disabled:opacity-50"
            />
          </div>
          
          <div>
            <label className="block text-xs font-medium text-white mb-1">
              End
            </label>
            <input
              type="number"
              value={localMax.toFixed(2)}
              onChange={(e) => handleInputChange(e, 'max')}
              step="0.1"
              min={timeRange.min}
              max={timeRange.max}
              disabled={isDisabled}
              className="w-20 px-2 py-1 text-sm border border-purple-700 focus:outline-none focus:ring-purple-500 focus:border-purple-500 bg-black/40 text-white disabled:opacity-50"
            />
          </div>
          
          <button
            onClick={handleReset}
            disabled={isDisabled}
            className="px-3 py-1 text-sm bg-purple-700 text-white hover:bg-purple-600 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors mt-6"
            title="Reset to full range"
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );
};

export default TimeRangeSelector;
