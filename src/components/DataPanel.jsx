const formatValue = (value, suffix = '') => {
  if (value === null || value === undefined || Number.isNaN(value)) return '--';
  const num = Number(value);
  if (Number.isFinite(num)) return `${num.toFixed(2)}${suffix}`;
  return value;
};

const DataPanel = ({ hovered }) => {
  return (
    <div className="border border-gray-800 text-gray-200 p-4 text-xs uppercase tracking-[0.2em] bg-[#050506] space-y-2">
      <p className="text-gray-100 font-semibold text-sm">Engineer Console</p>
      {hovered ? (
        <div className="grid grid-cols-3 gap-4 text-[11px] tracking-normal">
          <div>
            <p className="text-gray-500">Time</p>
            <p className="text-white font-mono text-base tracking-wide">{formatValue(hovered.time, ' s')}</p>
          </div>
          <div>
            <p className="text-gray-500">Speed</p>
            <p className="text-white font-mono text-base tracking-wide">{formatValue(hovered.speed, ' km/h')}</p>
          </div>
          <div>
            <p className="text-gray-500">Gear</p>
            <p className="text-white font-mono text-base tracking-wide">{hovered.gear ?? '--'}</p>
          </div>
        </div>
      ) : (
        <p className="text-gray-500 tracking-normal">Hover over any graph to inspect time, speed, and gear.</p>
      )}
    </div>
  );
};

export default DataPanel;
