import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import FileUpload from './components/FileUpload';
import ChartContainer from './components/ChartContainer';
import TimeRangeSelector from './components/TimeRangeSelector';
import DataPanel from './components/DataPanel';
import DraggableChart from './components/DraggableChart';
import { parseCSV, getTimeRange } from './utils/csvParser';

const getDefaultOrders = (cols = {}) => {
  const left = [];
  const right = [];
  if (cols.speed) left.push('speed');
  if (cols.rollingSpeed) left.push('rollingSpeed');
  if (cols.deltaSpeed) left.push('deltaSpeed');
  if (cols.throttle) left.push('throttle');
  if (cols.brake) left.push('brake');
  if (cols.lonAcc) right.push('lonAcc');
  if (cols.derivedLonAcc) right.push('derivedLonAcc');
  if (cols.latAcc) right.push('latAcc');
  return { top, bottom };
};

const MAX_VISIBLE_POINTS = 4500;
const STORAGE_KEYS = {
  layout: 'mes_chart_layout',
  scale: 'mes_chart_scale',
  visibility: 'mes_chart_visibility',
  ratio: 'mes_column_ratio',
};

const getStoredValue = (key, fallback) => {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null || raw === undefined) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
};

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

function App() {
  const [parsedData, setParsedData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [detectedColumns, setDetectedColumns] = useState(null);
  const [timeRange, setTimeRange] = useState({ min: 0, max: 0 });
  const [selectedTimeRange, setSelectedTimeRange] = useState(null);
  const [isFirstLoad, setIsFirstLoad] = useState(true);
  const [topStackOrder, setTopStackOrder] = useState([]);
  const [bottomStackOrder, setBottomStackOrder] = useState([]);
  const [draggedChart, setDraggedChart] = useState(null);
  const [draggedOverChart, setDraggedOverChart] = useState(null);
  const [chartScale, setChartScale] = useState(() => {
    const stored = getStoredValue(STORAGE_KEYS.scale, 1.1);
    return typeof stored === 'number' ? Math.max(stored, 1.1) : 1.1;
  });
  const [chartVisibility, setChartVisibility] = useState(() => getStoredValue(STORAGE_KEYS.visibility, {}));
  const [rowRatio, setRowRatio] = useState(() => getStoredValue(STORAGE_KEYS.ratio, 0.66));
  const [isResizingRows, setIsResizingRows] = useState(false);
  const [inlineZoom, setInlineZoom] = useState(false);
  const [hoveredPoint, setHoveredPoint] = useState(null);
  const layoutCacheRef = useRef(getStoredValue(STORAGE_KEYS.layout, null));
  const layoutAreaRef = useRef(null);
  const handleRowResizeStart = useCallback((event) => {
    event.preventDefault();
    setIsResizingRows(true);
  }, []);

  useEffect(() => {
    if (!isResizingRows) return undefined;
    const handlePointerMove = (event) => {
      if (!layoutAreaRef.current) return;
      const rect = layoutAreaRef.current.getBoundingClientRect();
      if (rect.height === 0) return;
      const ratio = (event.clientY - rect.top) / rect.height;
      setRowRatio(clamp(Number(ratio.toFixed(3)), 0.3, 0.8));
    };
    const stopResizing = () => setIsResizingRows(false);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', stopResizing);
    window.addEventListener('pointerleave', stopResizing);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', stopResizing);
      window.removeEventListener('pointerleave', stopResizing);
    };
  }, [isResizingRows]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!topStackOrder.length && !bottomStackOrder.length) return;
    const payload = { left: topStackOrder, right: bottomStackOrder };
    layoutCacheRef.current = payload;
    window.localStorage.setItem(
      STORAGE_KEYS.layout,
      JSON.stringify(payload)
    );
  }, [topStackOrder, bottomStackOrder]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(STORAGE_KEYS.scale, JSON.stringify(chartScale));
  }, [chartScale]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(STORAGE_KEYS.visibility, JSON.stringify(chartVisibility));
  }, [chartVisibility]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(STORAGE_KEYS.ratio, JSON.stringify(rowRatio));
  }, [rowRatio]);

  const downsampleData = useCallback((rows) => {
    if (!rows) return [];
    if (rows.length <= MAX_VISIBLE_POINTS) return rows;
    const stride = Math.ceil(rows.length / MAX_VISIBLE_POINTS);
    const reduced = [];
    for (let i = 0; i < rows.length; i += stride) {
      reduced.push(rows[i]);
    }
    return reduced;
  }, []);

  const handleFileUpload = async (file) => {
    setIsLoading(true);
      setError(null);
      setSelectedTimeRange(null);

    try {
      const result = await parseCSV(file);
      setParsedData(result.data);
      setDetectedColumns(result.detectedColumns);
      
      // Get time range (prefer time, fallback to lap distance)
      const timeCol = result.detectedColumns.time || result.detectedColumns.lapDistance || result.columns[0];
      const range = getTimeRange(result.data, timeCol);
      setTimeRange(range);
      setSelectedTimeRange(range);
      setIsFirstLoad(true);
      
      const defaults = getDefaultOrders(result.detectedColumns);
      const persistedLayout = layoutCacheRef.current;
      const mergeOrder = (defaultsArr, persisted) => {
        if (!persisted || !Array.isArray(persisted)) return defaultsArr;
        const filtered = persisted.filter((id) => defaultsArr.includes(id));
        const remaining = defaultsArr.filter((id) => !filtered.includes(id));
        return filtered.concat(remaining);
      };

      const nextTopOrder = mergeOrder(defaults.top, persistedLayout?.left);
      const nextBottomOrder = mergeOrder(defaults.bottom, persistedLayout?.right);
      setTopStackOrder(nextTopOrder);
      setBottomStackOrder(nextBottomOrder);

      const availableIds = [...nextTopOrder, ...nextBottomOrder];
      setChartVisibility((prev) => {
        const next = {};
        availableIds.forEach((id) => {
          next[id] = prev[id] !== undefined ? prev[id] : true;
        });
        return next;
      });
    } catch (err) {
      setError(err.message);
      setParsedData(null);
      setDetectedColumns(null);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTimeRangeChange = (newRange) => {
    setSelectedTimeRange(newRange);
    setIsFirstLoad(false);
    
    // Update current index to middle of visible range
    if (parsedData && timeColumn) {
      const filteredIndices = parsedData
        .map((row, idx) => ({ idx, value: row[timeColumn] }))
        .filter(({ value }) => value !== null && value !== undefined && 
                               value >= newRange.min && value <= newRange.max)
        .map(({ idx }) => idx);
      
      if (filteredIndices.length > 0) {
        // center pointer retained for future features
      }
    }
  };

  // Determine time column (prefer time, fallback to lap distance)
  const timeColumn = useMemo(() => {
    return detectedColumns?.time || detectedColumns?.lapDistance || 
      (parsedData && parsedData.length > 0 ? Object.keys(parsedData[0])[0] : null);
  }, [detectedColumns, parsedData]);

  const visibleData = useMemo(() => {
    if (!parsedData) return [];
    if (!timeColumn || !selectedTimeRange) {
      return downsampleData(parsedData);
    }

    const filtered = [];
    for (let i = 0; i < parsedData.length; i++) {
      const current = parsedData[i];
      const value = current[timeColumn];
      if (value === null || value === undefined) continue;
      if (value >= selectedTimeRange.min && value <= selectedTimeRange.max) {
        filtered.push(current);
      }
    }

    return downsampleData(filtered);
  }, [parsedData, selectedTimeRange, timeColumn, downsampleData]);

  const visiblePointCount = visibleData.length;
  const totalPointCount = parsedData?.length ?? 0;
  const hoverFieldMap = useMemo(() => {
    if (!timeColumn && !detectedColumns) return null;
    return {
      time: timeColumn,
      speed: detectedColumns?.speed,
      gear: detectedColumns?.gear,
    };
  }, [timeColumn, detectedColumns]);
  const availableCharts = useMemo(() => {
    if (!detectedColumns) return [];
    return Object.keys(CHART_LABELS).filter((id) => Boolean(detectedColumns[id]));
  }, [detectedColumns]);

  // Drag and drop handlers
  const handleDragStart = useCallback((chartId, index, column) => {
    setDraggedChart({ id: chartId, index, column });
  }, []);

  const handleDragOver = useCallback((chartId, index, column) => {
    setDraggedOverChart({ id: chartId, index, column });
  }, []);

  const toggleChartVisibility = useCallback((chartId) => {
    setChartVisibility((prev) => ({
      ...prev,
      [chartId]: !(prev[chartId] ?? true),
    }));
  }, []);

  const applyPreset = useCallback((presetKey) => {
    const ids = CHART_PRESETS[presetKey] || [];
    setChartVisibility((prev) => {
      const next = { ...prev };
      Object.keys(CHART_LABELS).forEach((id) => {
        if (!detectedColumns?.[id]) return;
        next[id] = ids.includes(id);
      });
      return next;
    });
  }, [detectedColumns]);

  const handleLayoutReset = useCallback(() => {
    if (!detectedColumns) return;
    const defaults = getDefaultOrders(detectedColumns);
    setTopStackOrder(defaults.top);
    setBottomStackOrder(defaults.bottom);
  }, [detectedColumns]);

  const handleResetRange = useCallback(() => {
    if (!timeRange) return;
    setSelectedTimeRange({ ...timeRange });
    setIsFirstLoad(true);
  }, [timeRange]);

  const handleDrop = useCallback((draggedId, draggedIndex, draggedColumn, targetId, targetIndex, targetColumn) => {
    if (draggedId === targetId) return;
    
    const fromTop = draggedColumn === 'top';
    const toTop = targetColumn === 'top';

    const insertIndex = (order, toId) => {
      if (!toId) return order.length;
      const idx = order.indexOf(toId);
      return idx === -1 ? order.length : idx;
    };

    if (fromTop && toTop) {
      const next = [...topStackOrder];
      const oldIndex = next.indexOf(draggedId);
      if (oldIndex !== -1) {
        next.splice(oldIndex, 1);
        next.splice(insertIndex(next, targetId), 0, draggedId);
        setTopStackOrder(next);
      }
    } else if (!fromTop && !toTop) {
      const next = [...bottomStackOrder];
      const oldIndex = next.indexOf(draggedId);
      if (oldIndex !== -1) {
        next.splice(oldIndex, 1);
        next.splice(insertIndex(next, targetId), 0, draggedId);
        setBottomStackOrder(next);
      }
    } else if (fromTop && !toTop) {
      const newTop = topStackOrder.filter(id => id !== draggedId);
      const newBottom = [...bottomStackOrder];
      newRight.splice(insertIndex(newRight, targetId), 0, draggedId);
      setTopStackOrder(newTop);
      setBottomStackOrder(newBottom);
    } else if (!fromTop && toTop) {
      const newBottom = bottomStackOrder.filter(id => id !== draggedId);
      const newTop = [...topStackOrder];
      newLeft.splice(insertIndex(newLeft, targetId), 0, draggedId);
      setBottomStackOrder(newBottom);
      setTopStackOrder(newTop);
    }
    
    setDraggedChart(null);
    setDraggedOverChart(null);
  }, [topStackOrder, bottomStackOrder]);

  const handleDragEnd = useCallback(() => {
    setDraggedChart(null);
    setDraggedOverChart(null);
  }, []);

  return (
    <div className="min-h-screen bg-[#050506] text-gray-100 flex flex-col">
      {/* Header */}
      <header className="flex-shrink-0 px-6 py-3 bg-[#050506] border-b border-gray-900 flex flex-col gap-2">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h1 className="text-white text-xl font-semibold tracking-wide">
            MES Racing Data Logger
          </h1>
          {parsedData && (
            <p className="text-xs uppercase tracking-widest text-gray-300">
              {visiblePointCount.toLocaleString()} visible / {totalPointCount.toLocaleString()} total points
            </p>
          )}
        </div>
        {parsedData && detectedColumns && timeColumn && timeRange.max > timeRange.min && selectedTimeRange && (
          <div className="bg-[#0b0b0e] border border-gray-800 px-3 py-2 flex flex-wrap items-center gap-3 text-xs text-gray-300">
            <div className="flex items-center gap-2">
              <span className="uppercase tracking-widest text-gray-400">Time Window</span>
              <TimeRangeSelector
                timeRange={timeRange}
                selectedRange={selectedTimeRange}
                onTimeRangeChange={handleTimeRangeChange}
                isDisabled={isLoading}
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="uppercase tracking-widest text-gray-400">Stack Width</span>
              <input
                type="range"
                min="0.35"
                max="0.75"
                step="0.01"
                value={rowRatio}
                onChange={(e) => setRowRatio(parseFloat(e.target.value))}
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="uppercase tracking-widest text-gray-400">Chart Height</span>
              <input
                type="range"
                min="0.9"
                max="1.5"
                step="0.05"
                value={chartScale}
                onChange={(e) => setChartScale(parseFloat(e.target.value))}
              />
            </div>
            <button
              type="button"
              onClick={() => setInlineZoom((prev) => !prev)}
              className={`px-3 py-1 border text-xs uppercase tracking-widest ${inlineZoom ? 'border-purple-500 text-white' : 'border-gray-600 text-gray-400'}`}
            >
              {inlineZoom ? 'Inline Zoom ON' : 'Inline Zoom OFF'}
            </button>
            <button
              type="button"
              onClick={handleResetRange}
              className="px-3 py-1 border border-gray-700 text-gray-300 uppercase tracking-widest text-xs"
            >
              Reset Range
            </button>
            <button
              type="button"
              onClick={handleLayoutReset}
              className="px-3 py-1 border border-gray-700 text-gray-300 uppercase tracking-widest text-xs"
            >
              Reset Layout
            </button>
          </div>
        )}
      </header>

      <div className="flex-1 overflow-hidden flex flex-col">
        {/* File Upload - Only show when no data */}
        {!parsedData && !isLoading && (
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="w-full max-w-2xl">
              <FileUpload onFileUpload={handleFileUpload} isLoading={isLoading} />
              {error && (
                <div className="mt-4 p-4 bg-purple-900/40 border border-purple-700">
                  <p className="text-purple-100 font-medium text-sm">Error: {error}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* visibility controls now only header? Optionally add small panel elsewhere if needed */}

        {/* Loading State */}
        {isLoading && (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="animate-spin h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
              <p className="text-gray-400">Processing CSV file...</p>
            </div>
          </div>
        )}

        {/* Professional Data Logger Layout */}
        {parsedData && detectedColumns && timeColumn && (
          <div className="flex-1 flex flex-col p-4 gap-4 overflow-hidden">
            {/* Main Content Grid */}
            <div
              ref={layoutAreaRef}
              className="flex-1 overflow-hidden flex gap-2 min-h-0 items-stretch"
            >
              {/* Left Column - Charts */}
              <div
                className="h-full flex flex-col gap-4 overflow-hidden group min-w-[40%] min-h-0"
                style={{ flex: rowRatio, maxHeight: '100%' }}
              >
                <div 
                  className="flex-1 min-h-0 flex flex-col gap-4 overflow-y-auto pr-1"
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    try {
                      const dragData = JSON.parse(e.dataTransfer.getData('application/json'));
                      if (dragData && dragData.id && topStackOrder.length > 0) {
                        // Drop at end of column
                        const lastChart = topStackOrder[topStackOrder.length - 1];
                        handleDrop(dragData.id, dragData.index, dragData.column, lastChart, topStackOrder.length - 1, 'left');
                      }
                    } catch (err) {
                      // Ignore
                    }
                  }}
                >
                  {topStackOrder.map((chartId, index) => {
                    const isDragging = draggedChart?.id === chartId;
                    const isDraggedOver = draggedOverChart?.id === chartId && draggedChart?.id !== chartId;
                    
                    if (chartVisibility[chartId] === false || !detectedColumns[chartId]) {
                      return null;
                    }
                    
                    if (chartId === 'speed' && detectedColumns.speed) {
                      return (
                        <DraggableChart
                          key="speed"
                          id="speed"
                          index={index}
                          column="left"
                          onDragStart={handleDragStart}
                          onDragOver={handleDragOver}
                          onDrop={handleDrop}
                          onDragEnd={handleDragEnd}
                          isDragging={isDragging}
                          isDraggedOver={isDraggedOver}
                        >
                          <ChartContainer
                            enableZoom={inlineZoom}
                            hoverFields={hoverFieldMap}
                            onHoverPoint={setHoveredPoint}
                            onHoverOut={() => setHoveredPoint(null)}
                            title={detectedColumns.speed}
                            data={visibleData}
                            xAxisColumn={timeColumn}
                            dataColumn={detectedColumns.speed}
                            xAxisLabel="Time (s)"
                            yAxisLabel="Speed (Km/h)"
                            color="#C084FC"
                            xRange={selectedTimeRange}
                            height={180}
                            heightScale={chartScale}
                            chartType="line"
                            autoScale={isFirstLoad}
                            skipFiltering={true}
                          />
                        </DraggableChart>
                      );
                    }

                    if (chartId === 'rollingSpeed' && detectedColumns.rollingSpeed) {
                      return (
                        <DraggableChart
                          key="rollingSpeed"
                          id="rollingSpeed"
                          index={index}
                          column="left"
                          onDragStart={handleDragStart}
                          onDragOver={handleDragOver}
                          onDrop={handleDrop}
                          onDragEnd={handleDragEnd}
                          isDragging={isDragging}
                          isDraggedOver={isDraggedOver}
                        >
                          <ChartContainer
                            enableZoom={inlineZoom}
                            hoverFields={hoverFieldMap}
                            onHoverPoint={setHoveredPoint}
                            onHoverOut={() => setHoveredPoint(null)}
                            title={detectedColumns.rollingSpeed}
                            data={visibleData}
                            xAxisColumn={timeColumn}
                            dataColumn={detectedColumns.rollingSpeed}
                            xAxisLabel="Time (s)"
                            yAxisLabel="Avg Speed (Km/h)"
                            color="#C4B5FD"
                            xRange={selectedTimeRange}
                            height={160}
                            heightScale={chartScale}
                            chartType="line"
                            autoScale={false}
                            skipFiltering={true}
                          />
                        </DraggableChart>
                      );
                    }

                    if (chartId === 'deltaSpeed' && detectedColumns.deltaSpeed) {
                      return (
                        <DraggableChart
                          key="deltaSpeed"
                          id="deltaSpeed"
                          index={index}
                          column="left"
                          onDragStart={handleDragStart}
                          onDragOver={handleDragOver}
                          onDrop={handleDrop}
                          onDragEnd={handleDragEnd}
                          isDragging={isDragging}
                          isDraggedOver={isDraggedOver}
                        >
                          <ChartContainer
                            enableZoom={inlineZoom}
                            hoverFields={hoverFieldMap}
                            onHoverPoint={setHoveredPoint}
                            onHoverOut={() => setHoveredPoint(null)}
                            title={detectedColumns.deltaSpeed}
                            data={visibleData}
                            xAxisColumn={timeColumn}
                            dataColumn={detectedColumns.deltaSpeed}
                            xAxisLabel="Time (s)"
                            yAxisLabel="Delta (Km/h)"
                            color="#A855F7"
                            xRange={selectedTimeRange}
                            height={140}
                            heightScale={chartScale}
                            chartType="line"
                            autoScale={false}
                            skipFiltering={true}
                          />
                        </DraggableChart>
                      );
                    }
                    
                    if (chartId === 'throttle' && detectedColumns.throttle) {
                      return (
                        <DraggableChart
                          key="throttle"
                          id="throttle"
                          index={index}
                          column="left"
                          onDragStart={handleDragStart}
                          onDragOver={handleDragOver}
                          onDrop={handleDrop}
                          onDragEnd={handleDragEnd}
                          isDragging={isDragging}
                          isDraggedOver={isDraggedOver}
                        >
                          <ChartContainer
                            enableZoom={inlineZoom}
                            hoverFields={hoverFieldMap}
                            onHoverPoint={setHoveredPoint}
                            onHoverOut={() => setHoveredPoint(null)}
                            title={detectedColumns.throttle}
                            data={visibleData}
                            xAxisColumn={timeColumn}
                            dataColumn={detectedColumns.throttle}
                            xAxisLabel="Time (s)"
                            yAxisLabel="Throttle (%)"
                            color="#A855F7"
                            xRange={selectedTimeRange}
                            height={140}
                            heightScale={chartScale}
                            chartType="bar"
                            yAxisRange={[0, 100]}
                            autoScale={false}
                            skipFiltering={true}
                          />
                        </DraggableChart>
                      );
                    }
                    
                    if (chartId === 'brake' && detectedColumns.brake) {
                      return (
                        <DraggableChart
                          key="brake"
                          id="brake"
                          index={index}
                          column="left"
                          onDragStart={handleDragStart}
                          onDragOver={handleDragOver}
                          onDrop={handleDrop}
                          onDragEnd={handleDragEnd}
                          isDragging={isDragging}
                          isDraggedOver={isDraggedOver}
                        >
                          <ChartContainer
                            enableZoom={inlineZoom}
                            hoverFields={hoverFieldMap}
                            onHoverPoint={setHoveredPoint}
                            onHoverOut={() => setHoveredPoint(null)}
                            title={detectedColumns.brake}
                            data={visibleData}
                            xAxisColumn={timeColumn}
                            dataColumn={detectedColumns.brake}
                            xAxisLabel="Time (s)"
                            yAxisLabel="Brake"
                            color="#F9FAFB"
                            xRange={selectedTimeRange}
                            height={140}
                            heightScale={chartScale}
                            chartType="bar"
                            yAxisRange={[0, 1]}
                            autoScale={false}
                            skipFiltering={true}
                          />
                        </DraggableChart>
                      );
                    }
                    
                    return null;
                  })}
                </div>
              </div>

              <div
                className={`w-2 ${isResizingRows ? 'bg-purple-500' : 'bg-purple-800/60'} cursor-col-resize`}
                onPointerDown={handleRowResizeStart}
              />

              {/* Right Column - Acceleration Charts */}
              <div
                className="h-full flex flex-col gap-4 overflow-hidden group min-w-[25%] min-h-0"
                style={{ flex: 1 - rowRatio, maxHeight: '100%' }}
              >
                <div 
                  className="flex-1 min-h-0 flex flex-col gap-4 overflow-y-auto pl-1"
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    try {
                      const dragData = JSON.parse(e.dataTransfer.getData('application/json'));
                      if (dragData && dragData.id && bottomStackOrder.length > 0) {
                        // Drop at end of column
                        const lastChart = bottomStackOrder[bottomStackOrder.length - 1];
                        handleDrop(dragData.id, dragData.index, dragData.column, lastChart, bottomStackOrder.length - 1, 'right');
                      }
                    } catch (err) {
                      // Ignore
                    }
                  }}
                >
                  {bottomStackOrder.map((chartId, index) => {
                  const isDragging = draggedChart?.id === chartId;
                  const isDraggedOver = draggedOverChart?.id === chartId && draggedChart?.id !== chartId;
                  if (chartVisibility[chartId] === false || !detectedColumns[chartId]) {
                    return null;
                  }
                  
                  if (chartId === 'lonAcc' && detectedColumns.lonAcc) {
                    return (
                      <DraggableChart
                        key="lonAcc"
                        id="lonAcc"
                        index={index}
                        column="right"
                        onDragStart={handleDragStart}
                        onDragOver={handleDragOver}
                        onDrop={handleDrop}
                        onDragEnd={handleDragEnd}
                        isDragging={isDragging}
                        isDraggedOver={isDraggedOver}
                      >
                        <ChartContainer
                          enableZoom={inlineZoom}
                          hoverFields={hoverFieldMap}
                          onHoverPoint={setHoveredPoint}
                          onHoverOut={() => setHoveredPoint(null)}
                          title={detectedColumns.lonAcc}
                          data={visibleData}
                          xAxisColumn={timeColumn}
                          dataColumn={detectedColumns.lonAcc}
                          xAxisLabel="Time (s)"
                          yAxisLabel="Lon Acc (g)"
                          color="#C084FC"
                          xRange={selectedTimeRange}
                          height={180}
                          heightScale={chartScale}
                          chartType="line"
                          yAxisRange={[-2, 0]}
                          autoScale={isFirstLoad}
                          skipFiltering={true}
                        />
                      </DraggableChart>
                    );
                  }
                  
                  if (chartId === 'derivedLonAcc' && detectedColumns.derivedLonAcc) {
                    return (
                      <DraggableChart
                        key="derivedLonAcc"
                        id="derivedLonAcc"
                        index={index}
                        column="right"
                        onDragStart={handleDragStart}
                        onDragOver={handleDragOver}
                        onDrop={handleDrop}
                        onDragEnd={handleDragEnd}
                        isDragging={isDragging}
                        isDraggedOver={isDraggedOver}
                      >
                        <ChartContainer
                          enableZoom={inlineZoom}
                          hoverFields={hoverFieldMap}
                          onHoverPoint={setHoveredPoint}
                          onHoverOut={() => setHoveredPoint(null)}
                          title={detectedColumns.derivedLonAcc}
                          data={visibleData}
                          xAxisColumn={timeColumn}
                          dataColumn={detectedColumns.derivedLonAcc}
                          xAxisLabel="Time (s)"
                          yAxisLabel="m/s²"
                          color="#E9D5FF"
                          xRange={selectedTimeRange}
                          height={170}
                          heightScale={chartScale}
                          chartType="line"
                          autoScale={false}
                          skipFiltering={true}
                        />
                      </DraggableChart>
                    );
                  }
                  
                  if (chartId === 'latAcc' && detectedColumns.latAcc) {
                    return (
                      <DraggableChart
                        key="latAcc"
                        id="latAcc"
                        index={index}
                        column="right"
                        onDragStart={handleDragStart}
                        onDragOver={handleDragOver}
                        onDrop={handleDrop}
                        onDragEnd={handleDragEnd}
                        isDragging={isDragging}
                        isDraggedOver={isDraggedOver}
                      >
                        <ChartContainer
                          enableZoom={inlineZoom}
                          hoverFields={hoverFieldMap}
                          onHoverPoint={setHoveredPoint}
                          onHoverOut={() => setHoveredPoint(null)}
                          title={detectedColumns.latAcc}
                          data={visibleData}
                          xAxisColumn={timeColumn}
                          dataColumn={detectedColumns.latAcc}
                          xAxisLabel="Time (s)"
                          yAxisLabel="Lat Acc (g)"
                          color="#F5F5F5"
                          xRange={selectedTimeRange}
                          height={180}
                          heightScale={chartScale}
                          chartType="line"
                          yAxisRange={[-5, 5]}
                          autoScale={isFirstLoad}
                          skipFiltering={true}
                        />
                      </DraggableChart>
                    );
                  }
                  
                  return null;
                })}
                </div>

                {/* Data Panel */}
                <div className="flex-shrink-0 space-y-4 border-t border-gray-900 pt-4">
                  <DataPanel hovered={hoveredPoint} />
                  <div className="bg-[#0b0b0e] border border-gray-800 p-4 text-xs text-gray-300 space-y-1">
                    <p className="text-sm font-semibold text-white">Session Snapshot</p>
                    <p>Showing {visiblePointCount.toLocaleString()} of {totalPointCount.toLocaleString()} samples.</p>
                    {selectedTimeRange && (
                      <p>Window: {selectedTimeRange.min.toFixed(2)}s – {selectedTimeRange.max.toFixed(2)}s</p>
                    )}
                    <p>Tip: use the purple handles to reorder or move charts between columns.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
const CHART_LABELS = {
  speed: 'Speed',
  throttle: 'Throttle',
  brake: 'Brake',
  rollingSpeed: 'Rolling Avg Speed',
  deltaSpeed: 'Delta To Peak',
  lonAcc: 'Lon Acc',
  derivedLonAcc: 'Derived Lon Acc',
  latAcc: 'Lat Acc',
};

const CHART_PRESETS = {
  all: ['speed', 'throttle', 'brake', 'rollingSpeed', 'deltaSpeed', 'lonAcc', 'derivedLonAcc', 'latAcc'],
  powerUnit: ['speed', 'throttle', 'rollingSpeed', 'deltaSpeed'],
  chassis: ['lonAcc', 'derivedLonAcc', 'latAcc', 'brake'],
};
