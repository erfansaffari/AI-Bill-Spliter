import React, { useState, useCallback } from 'react';
import { UploadIcon } from './icons';

interface ReceiptUploadProps {
  onImageUpload: (file: File) => void;
}

const ReceiptUpload: React.FC<ReceiptUploadProps> = ({ onImageUpload }) => {
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onImageUpload(e.target.files[0]);
    }
  };

  const handleDragEnter = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);
  
  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onImageUpload(e.dataTransfer.files[0]);
    }
  }, [onImageUpload]);

  return (
    <div className="max-w-2xl mx-auto bg-white p-8 rounded-xl shadow-lg text-center">
      <h2 className="text-2xl font-semibold text-gray-700 mb-2">Split Your Bill Instantly</h2>
      <p className="text-gray-500 mb-6">Upload a photo of your receipt to get started.</p>
      
      <div 
        className={`relative border-2 border-dashed rounded-lg p-10 text-center cursor-pointer transition-colors duration-300 ${isDragging ? 'border-indigo-600 bg-indigo-50' : 'border-gray-300 hover:border-gray-400'}`}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        <div className="flex flex-col items-center">
            <UploadIcon className="w-12 h-12 text-gray-400 mb-4" />
            <span className="block text-gray-600 font-medium">Drag & drop your receipt here</span>
            <span className="block text-gray-500 text-sm my-2">or</span>
        </div>
        <input 
            type="file" 
            id="file-upload" 
            className="hidden" 
            accept="image/*"
            onChange={handleFileChange} 
        />
        <label htmlFor="file-upload" className="font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer">
          Click to upload
        </label>
        <p className="text-xs text-gray-500 mt-3">PNG, JPG, GIF up to 10MB</p>
      </div>
    </div>
  );
};

export default ReceiptUpload;
