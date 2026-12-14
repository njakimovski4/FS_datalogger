import { useEffect } from 'react';
import Plot from 'react-plotly.js';

const ChartModal = ({ isOpen, onClose, title, chartData, layout, config }) => {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      // Close on ESC key
      const handleEscape = (e) => {
        if (e.key === 'Escape') {
          onClose();
        }
      };
      document.addEventListener('keydown', handleEscape);
      return () => {
        document.body.style.overflow = 'unset';
        document.removeEventListener('keydown', handleEscape);
      };
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const fullscreenLayout = {
    ...layout,
    height: window.innerHeight - 100,
    margin: { l: 90, r: 60, t: 60, b: 70 },
    title: {
      ...layout.title,
      font: { size: 26, color: '#ffffff' },
    },
    xaxis: {
      ...layout.xaxis,
      titlefont: { size: 20 },
      tickfont: { size: 16 },
    },
    yaxis: {
      ...layout.yaxis,
      titlefont: { size: 20 },
      tickfont: { size: 16 },
    },
    ...(layout.yaxis2 && {
      yaxis2: {
        ...layout.yaxis2,
        titlefont: { size: 20 },
        tickfont: { size: 16 },
      },
    }),
    legend: {
      ...layout.legend,
      font: { size: 16 },
    },
  };

  // Increase line width for fullscreen view
  const fullscreenChartData = chartData.map(trace => ({
    ...trace,
    line: trace.line ? { ...trace.line, width: trace.line.width * 1.5 } : trace.line,
  }));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-80 backdrop-blur-md"
      onClick={onClose}
      style={{
        animation: 'fadeIn 0.25s ease-out',
      }}
    >
      <div
        className="relative bg-black shadow-2xl w-[96vw] h-[96vh] flex flex-col p-6 border border-gray-700"
        onClick={(e) => e.stopPropagation()}
        style={{
          animation: 'scaleIn 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-4 flex-shrink-0">
          <h2 className="text-2xl font-bold text-white">{title}</h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
            aria-label="Close"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Chart */}
        <div className="flex-1 min-h-0">
          <Plot
            data={fullscreenChartData}
            layout={fullscreenLayout}
            config={config}
            style={{ width: '100%', height: '100%' }}
            useResizeHandler={true}
          />
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @keyframes scaleIn {
          from {
            transform: scale(0.8);
            opacity: 0;
          }
          to {
            transform: scale(1);
            opacity: 1;
          }
        }
      `}</style>
    </div>
  );
};

export default ChartModal;
