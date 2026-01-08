import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { runForensicAnalysis, uploadDocument } from '../utils/api';
import { useLanguage } from '../context/LanguageContext';

const ForensicAuthPage = () => {
  const navigate = useNavigate();
  const { t, language, changeLanguage } = useLanguage();
  const [file, setFile] = useState(null);
  const [documentId, setDocumentId] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [error, setError] = useState('');

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setError('');
    }
  };

  const handleDocumentIdChange = (e) => {
    setDocumentId(e.target.value);
  };

  const handleRunAnalysis = async () => {
    if (!documentId) {
      setError('Please enter a document ID');
      return;
    }

    setIsAnalyzing(true);
    setError('');

    try {
      const response = await runForensicAnalysis(documentId, language);

      if (response.data.success) {
        setAnalysisResult(response.data.document.forensicReport);
      } else {
        setError('Failed to run forensic analysis');
      }
    } catch (err) {
      console.error('Forensic analysis error:', err);
      setError(err.response?.data?.msg || 'Failed to run forensic analysis');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleUploadAndAnalyze = async () => {
    if (!file) {
      setError('Please select a file to upload');
      return;
    }

    setIsAnalyzing(true);
    setError('');

    try {
      // Create FormData for file upload
      const formData = new FormData();
      formData.append('document', file);
      formData.append('docType', 'other'); // Default to 'other' for forensic analysis

      // Upload document
      const response = await uploadDocument(formData);

      if (response.data.success) {
        // Get the document ID from the upload response
        const uploadedDocumentId = response.data.document._id;

        // Run forensic analysis on the uploaded document
        // Add a small delay to ensure document is fully processed
        setTimeout(async () => {
          try {
            const analysisResponse = await runForensicAnalysis(uploadedDocumentId, language);

            if (analysisResponse.data.success) {
              setAnalysisResult(analysisResponse.data.document.forensicReport);
            } else {
              setError('Failed to run forensic analysis on uploaded document');
            }
          } catch (analysisErr) {
            console.error('Forensic analysis error:', analysisErr);
            setError(analysisErr.response?.data?.msg || 'Failed to run forensic analysis on uploaded document');
          } finally {
            setIsAnalyzing(false);
          }
        }, 2000);
      } else {
        setError('Failed to upload document');
        setIsAnalyzing(false);
      }
    } catch (err) {
      console.error('Upload error:', err);
      setError(err.response?.data?.msg || 'Failed to upload document');
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* animated gradient background + blobs */}
      <style>{`
        .ai-gradient { background: linear-gradient(135deg,#06b6d4 0%,#7c3aed 50%,#a78bfa 100%); background-size: 300% 300%; animation: gradientShift 12s ease infinite; }
        @keyframes gradientShift { 0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%} }
        .floaty { position:absolute; border-radius:50%; filter:blur(40px); opacity:0.45; animation: floaty 8s ease-in-out infinite; }
        .floaty.slow { animation-duration:14s; }
        @keyframes floaty { 0%{transform:translateY(0) translateX(0) scale(1)}50%{transform:translateY(-30px) translateX(20px) scale(1.05)}100%{transform:translateY(0) translateX(0) scale(1)} }
      `}</style>

      <div className="ai-gradient absolute inset-0 -z-10 opacity-95" />
      <div className="floaty slow" style={{ width: 360, height: 360, background: 'rgba(99,102,241,0.18)', top: -80, left: -80 }} />
      <div className="floaty" style={{ width: 240, height: 240, background: 'rgba(6,182,212,0.14)', bottom: -40, right: -40 }} />
      <div className="floaty" style={{ width: 160, height: 160, background: 'rgba(168,85,247,0.12)', top: 120, right: 40 }} />

      {/* Header */}
      <div className="bg-white/10 backdrop-blur-sm shadow-lg border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-3">
              <div className="bg-white/10 text-white p-2 rounded-lg shadow backdrop-blur-sm">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <h1 className="text-2xl font-bold text-white">{typeof t('forensicAuthentication') === 'string' ? t('forensicAuthentication') : 'Forensic Authentication'}</h1>
            </div>
            <div className="flex items-center space-x-3">
              {/* Language Selector */}
              <select
                value={language}
                onChange={(e) => changeLanguage(e.target.value)}
                className="block pl-3 pr-10 py-2 text-base border border-white/20 rounded-md bg-white/10 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent sm:text-sm"
              >
                <option value="english" className="bg-gray-800">English</option>
                <option value="kannada" className="bg-gray-800">ಕನ್ನಡ</option>
                <option value="hindi" className="bg-gray-800">हिंदी</option>
              </select>

              <button
                onClick={() => navigate('/dashboard')}
                className="px-4 py-2 border border-white/20 text-sm font-medium rounded-md text-white bg-white/10 hover:bg-white/20 transition-colors"
              >
                {typeof t('backToDashboard') === 'string' ? t('backToDashboard') : 'Back to Dashboard'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="bg-white/10 backdrop-blur-sm rounded-xl shadow-xl border border-white/10 overflow-hidden">
          <div className="p-6">
            {error && (
              <div className="mb-4 rounded-md bg-red-500/20 p-4 border border-red-300/30 backdrop-blur-sm">
                <div className="text-sm text-red-100">
                  {error}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Analysis Options */}
              <div>
                <h2 className="text-lg font-medium text-white mb-4">{typeof t('runForensicAnalysis') === 'string' ? t('runForensicAnalysis') : 'Run Forensic Analysis'}</h2>

                {/* Document ID Input */}
                <div className="mb-6">
                  <label htmlFor="document-id" className="block text-sm font-medium text-white mb-2">
                    {typeof t('documentId') === 'string' ? t('documentId') : 'Document ID'}
                  </label>
                  <input
                    type="text"
                    id="document-id"
                    value={documentId}
                    onChange={handleDocumentIdChange}
                    placeholder={typeof t('enterDocumentId') === 'string' ? t('enterDocumentId') : 'Enter document ID'}
                    className="block w-full px-3 py-2 border border-white/20 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-white/30 sm:text-sm bg-white/10 text-white backdrop-blur-sm"
                  />
                  <p className="mt-1 text-xs text-white/70">
                    {typeof t('enterDocIdDesc') === 'string' ? t('enterDocIdDesc') : 'Enter the ID of an existing document to run forensic analysis'}
                  </p>
                </div>

                {/* Run Analysis Button */}
                <div className="mb-6">
                  <button
                    onClick={handleRunAnalysis}
                    disabled={isAnalyzing || !documentId}
                    className={`w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white transition-colors ${isAnalyzing || !documentId
                      ? 'bg-gray-400 cursor-not-allowed'
                      : 'bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500'
                      }`}
                  >
                    {isAnalyzing ? (typeof t('analyzing') === 'string' ? t('analyzing') : 'Analyzing...') : (typeof t('runAnalysis') === 'string' ? t('runAnalysis') : 'Run Analysis')}
                  </button>
                </div>

                {/* Direct Upload Option */}
                <div>
                  <h3 className="text-md font-medium text-white mb-2">{typeof t('orUploadNew') === 'string' ? t('orUploadNew') : 'Or Upload New'}</h3>
                  <div className="border-2 border-dashed border-white/30 rounded-lg p-6 text-center bg-white/5 backdrop-blur-sm">
                    <input
                      type="file"
                      id="file-input"
                      className="hidden"
                      onChange={handleFileChange}
                      accept=".pdf,.jpg,.jpeg,.png"
                    />
                    <label htmlFor="file-input" className="cursor-pointer">
                      <svg className="mx-auto h-12 w-12 text-white/70" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                      </svg>
                      <p className="mt-2 text-sm text-white">
                        <span className="font-medium text-indigo-300">{typeof t('clickToUpload') === 'string' ? t('clickToUpload') : 'Click to upload'}</span> {typeof t('dragAndDrop') === 'string' ? t('dragAndDrop') : 'or drag and drop'}
                      </p>
                      <p className="mt-1 text-xs text-white/70">
                        {typeof t('fileTypes') === 'string' ? t('fileTypes') : 'PDF, DOC, DOCX, JPG, PNG up to 10MB'}
                      </p>
                    </label>

                    {file && (
                      <div className="mt-4 p-3 bg-white/10 rounded-md border border-white/20 backdrop-blur-sm">
                        <p className="text-sm font-medium text-white truncate">{file.name}</p>
                        <p className="text-xs text-white/70">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                      </div>
                    )}
                  </div>

                  <div className="mt-4">
                    <button
                      onClick={handleUploadAndAnalyze}
                      disabled={!file || isAnalyzing}
                      className={`w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white transition-colors ${!file || isAnalyzing
                        ? 'bg-gray-400 cursor-not-allowed'
                        : 'bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500'
                        }`}
                    >
                      {isAnalyzing ? (typeof t('uploadingAndAnalyzing') === 'string' ? t('uploadingAndAnalyzing') : 'Uploading and Analyzing...') : (typeof t('uploadAndAnalyze') === 'string' ? t('uploadAndAnalyze') : 'Upload and Analyze')}
                    </button>
                  </div>
                </div>
              </div>

              {/* Analysis Results */}
              <div>
                <h2 className="text-lg font-medium text-white mb-4">Analysis Results</h2>

                {isAnalyzing ? (
                  <div className="bg-white/5 rounded-lg p-6 text-center border border-white/10 backdrop-blur-sm">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500 mx-auto"></div>
                    <p className="mt-4 text-white/80">Running forensic analysis...</p>
                  </div>
                ) : analysisResult ? (
                  <div className="bg-white/5 rounded-lg p-6 border border-white/10 backdrop-blur-sm">
                    {/* Forensic Score */}
                    <div className="mb-6">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-md font-medium text-white">Authenticity Score</h3>
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${analysisResult.score >= 80 ? 'bg-green-500/30 text-green-200 border border-green-400/30' :
                          analysisResult.score >= 60 ? 'bg-yellow-500/30 text-yellow-200 border border-yellow-400/30' :
                            'bg-red-500/30 text-red-200 border border-red-400/30'
                          }`}>
                          {analysisResult.score}%
                        </span>
                      </div>
                      <div className="w-full bg-white/20 rounded-full h-2.5">
                        <div
                          className={`h-2.5 rounded-full ${analysisResult.score >= 80 ? 'bg-green-500' :
                            analysisResult.score >= 60 ? 'bg-yellow-500' :
                              'bg-red-500'
                            }`}
                          style={{ width: `${analysisResult.score}%` }}
                        ></div>
                      </div>
                      {/* Display the assessment message */}
                      {analysisResult.assessment?.assessment ? (
                        <p className="mt-2 text-sm text-white/80">
                          {analysisResult.assessment.assessment}
                        </p>
                      ) : (
                        <p className="mt-2 text-sm text-white/80">
                          {analysisResult.verdict === 'GENUINE'
                            ? 'Document appears to be authentic'
                            : analysisResult.verdict === 'SUSPICIOUS'
                              ? 'Document has suspicious elements'
                              : 'Document appears to be forged'}
                        </p>
                      )}
                    </div>

                    {/* Reasons */}
                    {analysisResult.reasons && analysisResult.reasons.length > 0 && (
                      <div className="mb-6">
                        <h3 className="text-md font-medium text-white mb-2">Analysis Reasons</h3>
                        <ul className="list-disc pl-5 space-y-1 text-white/80">
                          {analysisResult.reasons.map((reason, index) => (
                            <li key={index} className="text-white/80">{reason}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Evidence */}
                    {analysisResult.artifacts && analysisResult.artifacts.length > 0 && (
                      <div>
                        <h3 className="text-md font-medium text-white mb-2">Evidence</h3>
                        <ul className="list-disc pl-5 space-y-1 text-white/80">
                          {analysisResult.artifacts.map((artifact, index) => (
                            <li key={index} className="text-white/80">{artifact}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="bg-white/5 rounded-lg p-6 text-center border border-white/10 backdrop-blur-sm">
                    <svg className="mx-auto h-12 w-12 text-white/60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <h3 className="mt-2 text-sm font-medium text-white">No analysis results</h3>
                    <p className="mt-1 text-sm text-white/70">Run an analysis to see results here.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForensicAuthPage;