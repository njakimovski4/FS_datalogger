import { useState, useRef } from 'react';

const FileUpload = ({ onFileUpload, isLoading }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState(null);
  const fileInputRef = useRef(null);

  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      handleFile(files[0]);
    }
  };

  const handleFileSelect = (e) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFile(files[0]);
    }
  };

  const handleFile = (file) => {
    // Validate file type
    if (!file.name.toLowerCase().endsWith('.csv')) {
      alert('Please upload a CSV file only.');
      return;
    }

    // Validate file size (max 50MB)
    if (file.size > 50 * 1024 * 1024) {
      alert('File size must be less than 50MB.');
      return;
    }

    setFileName(file.name);
    onFileUpload(file);
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="w-full max-w-2xl mx-auto mb-8">
      <div
        className={`border-2 border-dashed p-8 text-center transition-colors ${
          isDragging
            ? 'border-purple-500 bg-purple-50/60 dark:bg-purple-900/30'
            : 'border-gray-600 bg-black/40'
        } ${isLoading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-purple-400'}`}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={handleClick}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          onChange={handleFileSelect}
          className="hidden"
          disabled={isLoading}
        />
        
        {isLoading ? (
          <div className="flex flex-col items-center">
            <div className="animate-spin h-12 w-12 border-b-2 border-purple-400 mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">Processing CSV file...</p>
          </div>
        ) : (
          <>
            <svg
              className="mx-auto h-12 w-12 text-purple-300 mb-4"
              stroke="currentColor"
              fill="none"
              viewBox="0 0 48 48"
            >
              <path
                d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <p className="text-lg font-medium text-white mb-2">
              {fileName ? fileName : 'Upload Session Data'}
            </p>
            <p className="text-sm text-gray-300 mb-4">
              Drag and drop your CSV file here, or click to browse
            </p>
            <button
              type="button"
              className="inline-flex items-center px-4 py-2 border border-white/30 text-sm font-medium text-white bg-purple-600 hover:bg-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              Select File
            </button>
          </>
        )}
      </div>
      
      {fileName && !isLoading && (
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-2 text-center">
          File loaded: <span className="font-medium">{fileName}</span>
        </p>
      )}
    </div>
  );
};

export default FileUpload;



