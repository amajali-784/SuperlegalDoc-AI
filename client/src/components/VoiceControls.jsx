import React, { useState } from 'react';

const VoiceControls = ({ 
  language, 
  onLanguageChange, 
  mode, 
  onModeChange,
  onToggleListening 
}) => {
  const [isListening, setIsListening] = useState(false);

  const handleToggleListening = () => {
    const newListeningState = !isListening;
    setIsListening(newListeningState);
    onToggleListening(newListeningState);
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-4 mb-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Language Selector */}


        {/* Mode Toggle */}
        <div className="flex items-center space-x-2">
          <span className="text-sm font-medium text-gray-700">Manual</span>
          <button
            onClick={() => onModeChange(mode === 'automatic' ? 'manual' : 'automatic')}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${
              mode === 'automatic' ? 'bg-indigo-600' : 'bg-gray-200'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                mode === 'automatic' ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
          <span className="text-sm font-medium text-gray-700">Automatic</span>
        </div>

        {/* Mic Control */}
        <div className="flex items-center space-x-2">
          <button
            onClick={handleToggleListening}
            className={`flex items-center justify-center w-10 h-10 rounded-full focus:outline-none focus:ring-2 focus:ring-offset-2 ${
              isListening 
                ? 'bg-red-500 hover:bg-red-600 focus:ring-red-500' 
                : 'bg-blue-500 hover:bg-blue-600 focus:ring-blue-500'
            } text-white`}
          >
            {isListening ? (
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 10a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
              </svg>
            ) : (
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
            )}
          </button>
          <span className="text-sm text-gray-600">
            {isListening ? 'Listening...' : 'Mic'}
          </span>
        </div>
      </div>
    </div>
  );
};

export default VoiceControls;