const DraggableChart = ({ 
  id, 
  children, 
  index, 
  column, 
  onDragStart, 
  onDragOver, 
  onDrop, 
  onDragEnd,
  isDragging,
  isDraggedOver 
}) => {
  const handleDragStart = (e) => {
    e.stopPropagation();
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('application/json', JSON.stringify({ id, index, column }));
    onDragStart(id, index, column);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';
    onDragOver(id, index, column);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const dragData = JSON.parse(e.dataTransfer.getData('application/json'));
      if (dragData.id !== id) {
        onDrop(dragData.id, dragData.index, dragData.column, id, index, column);
      }
    } catch (err) {
      // Fallback for older browsers
      const draggedId = e.dataTransfer.getData('text/plain');
      if (draggedId && draggedId !== id) {
        onDrop(draggedId, -1, null, id, index, column);
      }
    }
  };

  const handleDragEnd = () => {
    onDragEnd();
  };

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onDragEnd={handleDragEnd}
      className={`flex-none relative ${
        isDragging ? 'opacity-60 scale-95 z-50 transition-transform duration-150' : ''
      } ${
        isDraggedOver ? 'ring-1 ring-purple-400' : ''
      }`}
      style={{ cursor: 'grab' }}
    >
      {/* Drag Handle - Always visible but subtle */}
      <div 
        className="absolute top-2 left-2 z-30 p-1.5 bg-purple-700/60 opacity-70 hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing"
        data-drag-handle="true"
        onMouseDown={(e) => e.stopPropagation()}
        title="Drag to reorder"
      >
        <svg
          className="w-4 h-4 text-white"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M4 8h16M4 16h16M4 12h16M4 4h16M4 20h16"
          />
        </svg>
      </div>
      {/* Drag indicator overlay */}
      <div className="absolute inset-0 z-10 opacity-0 hover:opacity-100 transition-opacity pointer-events-none border border-purple-500/40" />
      {children}
    </div>
  );
};

export default DraggableChart;
