import { useMemo, useState, memo } from 'react';
import Plot from 'react-plotly.js';
import ChartModal from './ChartModal';
import { getDataRange } from '../utils/csvParser';

const ChartContainer = ({ 
  title, 
  data, 
  xAxisColumn, 
  dataColumn, 
  dataColumn2 = null, 
  xAxisLabel = '',
  yAxisLabel = '',
  yAxisLabel2 = '',
  color = '#8B5CF6',
  color2 = '#F5F5F5',
  xRange = null,
  height = 400,
  chartType = 'line', // 'line' or 'bar'
  yAxisRange = null,
  autoScale = false, // Auto-scale y-axis based on data
  heightScale = 1,
  skipFiltering = false,
  enableZoom = false,
  hoverFields = null,
  onHoverPoint = null,
  onHoverOut = null,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const effectiveHeight = Math.max(140, Math.round(height * heightScale));
  const chartData = useMemo(() => {
    if (!data || !xAxisColumn || (!dataColumn && !dataColumn2)) {
      return [];
    }

    // Filter data by x range if provided (optimized with early exit)
    let filteredData = data;
    if (!skipFiltering && xRange && xRange.min !== null && xRange.max !== null) {
      filteredData = [];
      for (let i = 0; i < data.length; i++) {
        const row = data[i];
        const xValue = row[xAxisColumn];
        if (xValue !== null && xValue !== undefined && 
            xValue >= xRange.min && xValue <= xRange.max) {
          filteredData.push(row);
        }
      }
    }

    // Extract x-axis and data values
    const xValues = filteredData
      .map(row => row[xAxisColumn])
      .filter(val => val !== null && val !== undefined && !isNaN(val));

    let hoverCustomData = null;
    if (hoverFields) {
      const { time, speed, gear } = hoverFields;
      hoverCustomData = filteredData.map((row) => [
        time ? row[time] ?? null : null,
        speed ? row[speed] ?? null : null,
        gear ? row[gear] ?? null : null,
      ]);
    }

    const traces = [];

    if (dataColumn) {
      const dataValues = filteredData
        .map(row => row[dataColumn])
        .filter((val, idx) => xValues[idx] !== undefined && val !== null && val !== undefined && !isNaN(val));

      const baseTrace = {
        x: xValues.slice(0, dataValues.length),
        y: dataValues,
        name: dataColumn,
        hovertemplate: `<b>${dataColumn}</b><br>${xAxisLabel}: %{x:.2f}<br>Value: %{y:.2f}<extra></extra>`,
        ...(hoverCustomData && { customdata: hoverCustomData.slice(0, dataValues.length) }),
      };

      if (chartType === 'bar') {
        traces.push({
          ...baseTrace,
          type: 'bar',
          marker: { color, opacity: 0.8 },
        });
      } else {
        traces.push({
          ...baseTrace,
          type: 'scatter',
          mode: 'lines',
          simplify: true,
          line: { color, width: 2.5 },
        });
      }
    }

    if (dataColumn2) {
      const dataValues2 = filteredData
        .map(row => row[dataColumn2])
        .filter((val, idx) => xValues[idx] !== undefined && val !== null && val !== undefined && !isNaN(val));

      const baseTrace2 = {
        x: xValues.slice(0, dataValues2.length),
        y: dataValues2,
        name: dataColumn2,
        yaxis: 'y2',
        hovertemplate: `<b>${dataColumn2}</b><br>${xAxisLabel}: %{x:.2f}<br>Value: %{y:.2f}<extra></extra>`,
        ...(hoverCustomData && { customdata: hoverCustomData.slice(0, dataValues2.length) }),
      };

      if (chartType === 'bar') {
        traces.push({
          ...baseTrace2,
          type: 'bar',
          marker: { color: color2, opacity: 0.8 },
        });
      } else {
        traces.push({
          ...baseTrace2,
          type: 'scatter',
          mode: 'lines',
          simplify: true,
          line: { color: color2, width: 2.5 },
        });
      }
    }

    return traces;
  }, [data, xAxisColumn, dataColumn, dataColumn2, xRange, color, color2, chartType, xAxisLabel, skipFiltering]);

  // Auto-calculate y-axis range if autoScale is enabled and no range provided
  const calculatedYAxisRange = useMemo(() => {
    if (yAxisRange) return yAxisRange;
    if (!autoScale || !dataColumn) return null;
    
    const range = getDataRange(data, dataColumn, xRange, xAxisColumn);
    return [range.min, range.max];
  }, [autoScale, dataColumn, data, xRange, xAxisColumn, yAxisRange]);

  const layout = useMemo(() => {
    const baseLayout = {
      title: { text: title, font: { size: 13, color: '#e5e5e5' } },
      xaxis: {
        title: xAxisLabel || xAxisColumn || 'Distance (m)',
        titlefont: { size: 12, color: '#9ca3af' },
        tickfont: { size: 10, color: '#9ca3af' },
        gridcolor: '#1f1f23',
        showgrid: true,
        zeroline: false,
      },
      yaxis: {
        title: yAxisLabel || dataColumn || '',
        titlefont: { size: 12, color: '#9ca3af' },
        tickfont: { size: 10, color: '#9ca3af' },
        gridcolor: '#1f1f23',
        showgrid: true,
        zeroline: false,
        ...(calculatedYAxisRange && { range: calculatedYAxisRange }),
      },
      hovermode: 'closest',
      dragmode: enableZoom ? 'pan' : false,
      showlegend: false,
      margin: { l: 45, r: 20, t: 30, b: 40 },
      plot_bgcolor: '#050505',
      paper_bgcolor: '#050505',
      height: effectiveHeight,
      autosize: true,
    };

    // Add second y-axis if needed
    if (dataColumn2) {
      baseLayout.yaxis2 = {
        title: yAxisLabel2 || dataColumn2 || '',
        titlefont: { size: 12, color: '#9ca3af' },
        tickfont: { size: 10, color: '#9ca3af' },
        overlaying: 'y',
        side: 'right',
        gridcolor: '#1f1f23',
        showgrid: false,
        zeroline: false,
      };
    }

    return baseLayout;
  }, [title, dataColumn, dataColumn2, xAxisLabel, yAxisLabel, yAxisLabel2, effectiveHeight, xAxisColumn, calculatedYAxisRange]);

  const config = {
    responsive: true,
    scrollZoom: enableZoom,
    displayModeBar: enableZoom,
    modeBarButtonsToRemove: enableZoom ? ['lasso2d', 'select2d'] : [],
    displaylogo: false,
    doubleClick: enableZoom ? 'reset' : false,
    toImageButtonOptions: {
      format: 'png',
      filename: title.toLowerCase().replace(/\s+/g, '_'),
      height: effectiveHeight,
      width: 1200,
      scale: 2,
    },
  };

  const modalConfig = useMemo(() => ({
    ...config,
    scrollZoom: true,
    displayModeBar: true,
    doubleClick: 'reset',
  }), [config]);

  const modalLayout = useMemo(() => ({
    ...layout,
    dragmode: 'pan',
    showlegend: true,
  }), [layout]);

  if (chartData.length === 0) {
    return (
      <div className="bg-[#0d0d10] border border-gray-800 p-4">
        <h3 className="text-sm font-semibold text-gray-200 mb-2">{title}</h3>
        <div className="flex items-center justify-center h-40 text-gray-500 text-xs uppercase tracking-widest">
          No data available for this chart
        </div>
      </div>
    );
  }

  return (
    <>
      <div
        className="border border-gray-900/70 flex flex-col relative"
        style={{ pointerEvents: 'auto', height: effectiveHeight }}
      >
        <button
          onClick={() => setIsModalOpen(true)}
          className="absolute top-2 right-2 z-10 text-gray-500 hover:text-white text-xs"
          title="View fullscreen"
          aria-label="View fullscreen"
        >
          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M7 3H3v4m14-4h4v4M7 21H3v-4m14 4h4v-4" />
          </svg>
        </button>
        <Plot
          data={chartData}
          layout={layout}
          config={config}
          style={{ width: '100%', height: '100%', minHeight: 0 }}
          useResizeHandler={true}
          onHover={(event) => {
            if (!hoverFields || !onHoverPoint) return;
            const point = event?.points?.[0];
            if (!point || !point.customdata) return;
            const [timeValue, speedValue, gearValue] = point.customdata;
            onHoverPoint({
              time: timeValue,
              speed: speedValue,
              gear: gearValue,
            });
          }}
          onUnhover={() => {
            onHoverOut?.();
          }}
        />
      </div>
      <ChartModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={title}
        chartData={chartData}
        layout={modalLayout}
        config={modalConfig}
      />
    </>
  );
};

export default memo(ChartContainer);
