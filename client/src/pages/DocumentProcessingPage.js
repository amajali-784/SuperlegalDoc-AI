import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { uploadDocument, runForensicAnalysis, getDocumentById, generateMurfVoice } from '../utils/api';
import { useLanguage } from '../context/LanguageContext';
import jsPDF from 'jspdf';

const DocumentProcessingPage = () => {
    const navigate = useNavigate();
    const { t, language, changeLanguage: originalChangeLanguage } = useLanguage(); // Get current language
    
    // Custom language change handler that also updates document content
    const changeLanguage = async (newLanguage) => {
        // Call the original language change
        originalChangeLanguage(newLanguage);
        
        // If we have document data, update the summary and other content to the new language
        if (documentData) {
            // Extract summary text based on new language
            let summaryText = '';
            if (documentData.summary?.translatedText) {
                // Check if translatedText is a Map or object
                if (documentData.summary.translatedText instanceof Map) {
                    summaryText = documentData.summary.translatedText.get(newLanguage) || 
                                documentData.summary.translatedText.get('english') || 
                                documentData.summary?.overview || 
                                documentData.summary?.fullText || 
                                'Document summary not available';
                } else {
                    // If it's an object
                    summaryText = documentData.summary.translatedText[newLanguage] || 
                                documentData.summary.translatedText.english || 
                                documentData.summary?.overview || 
                                documentData.summary?.fullText || 
                                'Document summary not available';
                }
            } else {
                // Fallback to English summary
                summaryText = documentData.summary?.overview || 
                            documentData.summary?.fullText || 
                            'Document summary not available';
            }
            
            setSummary(summaryText);

            // Set pictogram if available
            if (documentData.pictogram?.imageUrl) {
                setPictogram(getImageUrl(documentData.pictogram.imageUrl));
            }

            // Generate Murf AI voice for the summary in the new language
            try {
                const voiceResponse = await generateMurfVoice(documentData._id, summaryText, newLanguage);
                if (voiceResponse.data.success) {
                    if (voiceResponse.data.audioUrl) {
                        setAudioUrl(voiceResponse.data.audioUrl);
                    }
                }
            } catch (voiceError) {
                console.error('Murf AI voice generation error:', voiceError);
                // Will fallback to Web Speech API when playing
            }
        }
    };
    const [file, setFile] = useState(null);
    const [docType, setDocType] = useState('rental');
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [forensicStatus, setForensicStatus] = useState('pending'); // pending, processing, complete, error
    const [documentData, setDocumentData] = useState(null);
    const [error, setError] = useState('');
    const [summary, setSummary] = useState('');
    const [pictogram, setPictogram] = useState('');
    const [isPlaying, setIsPlaying] = useState(false);
    const [isSummaryLoading, setIsSummaryLoading] = useState(false);
    const audioRef = useRef(null);
    const [audioUrl, setAudioUrl] = useState('');
    const utteranceRef = useRef(null);

    // Helper function to construct image URL
    const getImageUrl = (imageUrl) => {
        if (!imageUrl) return '';

        // If it's already a full URL, use it as is
        if (imageUrl.startsWith('http')) return imageUrl;

        // Otherwise, construct the full URL
        const baseUrl = process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000';
        return `${baseUrl}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;
    };

    // Clean up audio on component unmount and page refresh
    useEffect(() => {
        const handleBeforeUnload = () => {
            // Stop any playing audio when page is about to refresh/unload
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current = null;
            }
            if (audioUrl) {
                URL.revokeObjectURL(audioUrl);
            }
            // Clean up Web Speech API
            if (utteranceRef.current && window.speechSynthesis.speaking) {
                window.speechSynthesis.cancel();
            }
        };

        // Add event listener for page refresh/close
        window.addEventListener('beforeunload', handleBeforeUnload);

        // Cleanup function for component unmount
        return () => {
            window.removeEventListener('beforeunload', handleBeforeUnload);
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current = null;
            }
            if (audioUrl) {
                URL.revokeObjectURL(audioUrl);
            }
            // Clean up Web Speech API
            if (utteranceRef.current && window.speechSynthesis.speaking) {
                window.speechSynthesis.cancel();
            }
        };
    }, [audioUrl]);

    const handleFileChange = (e) => {
        const selectedFile = e.target.files[0];
        if (selectedFile) {
            setFile(selectedFile);
            setError('');
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        const droppedFile = e.dataTransfer.files[0];
        if (droppedFile) {
            setFile(droppedFile);
            setError('');
        }
    };

    const handleDragOver = (e) => {
        e.preventDefault();
    };

    // Function to stop audio playback
    const stopAudio = () => {
        // Stop HTML5 audio
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
        }

        // Stop Web Speech API
        if (window.speechSynthesis.speaking) {
            window.speechSynthesis.cancel();
        }

        setIsPlaying(false);
    };

    // Function to get language code for speech synthesis
    const getSpeechLanguageCode = (lang) => {
        const languageMap = {
            'english': 'en-US',
            'kannada': 'kn-IN',
            'hindi': 'hi-IN'
        };
        return languageMap[lang] || 'en-US';
    };

    // Function to toggle audio playback
    const toggleAudio = () => {
        if (!summary) return;

        if (isPlaying) {
            stopAudio();
        } else {
            // Stop any ongoing audio
            stopAudio();

            // If we have a Murf AI audio URL, use HTML5 audio
            if (audioUrl) {
                // Construct full URL if it's a relative path
                const fullAudioUrl = audioUrl.startsWith('http')
                    ? audioUrl
                    : `${process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000'}${audioUrl}`;

                audioRef.current = new Audio(fullAudioUrl);
                audioRef.current.onplay = () => setIsPlaying(true);
                audioRef.current.onended = () => setIsPlaying(false);
                audioRef.current.onerror = () => {
                    console.error('Audio playback error, falling back to Web Speech API');
                    setIsPlaying(false);
                    // Fallback to Web Speech API on error
                    speakSummaryWithWebSpeech();
                };

                // Play audio
                audioRef.current.play().catch(error => {
                    console.error('Audio play error:', error);
                    setIsPlaying(false);
                    // Fallback to Web Speech API on error
                    speakSummaryWithWebSpeech();
                });
            } else {
                // Fallback to Web Speech API
                speakSummaryWithWebSpeech();
            }
        }
    };

    // Function to speak summary using Web Speech API
    const speakSummaryWithWebSpeech = () => {
        if (!summary) return;

        if ('speechSynthesis' in window) {
            // Cancel any ongoing speech
            window.speechSynthesis.cancel();

            // Create new utterance
            utteranceRef.current = new SpeechSynthesisUtterance(summary);
            utteranceRef.current.lang = getSpeechLanguageCode(language);
            utteranceRef.current.rate = 1.0;
            utteranceRef.current.pitch = 1.0;
            utteranceRef.current.volume = 1.0;

            utteranceRef.current.onstart = () => setIsPlaying(true);
            utteranceRef.current.onend = () => setIsPlaying(false);
            utteranceRef.current.onerror = () => setIsPlaying(false);

            window.speechSynthesis.speak(utteranceRef.current);
        } else {
            console.warn('Web Speech API not supported in this browser');
            alert('Text-to-speech is not supported in your browser. Please try a modern browser like Chrome or Edge.');
        }
    };

    const handleUpload = async () => {
        if (!file) {
            setError('Please select a file to upload');
            return;
        }

        if (!docType) {
            setError('Please select a document type');
            return;
        }

        // Validate file type
        const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
        const allowedExtensions = ['.pdf', '.jpg', '.jpeg', '.png', '.doc', '.docx'];

        if (!allowedTypes.includes(file.type)) {
            // Check extension as fallback
            const fileExtension = '.' + file.name.split('.').pop().toLowerCase();
            if (!allowedExtensions.includes(fileExtension)) {
                setError('Invalid file type. Please upload a PDF, DOC, DOCX, JPG, or PNG file.');
                return;
            }
        }

        // Validate file size (10MB limit)
        if (file.size > 10 * 1024 * 1024) {
            setError('File size exceeds 10MB limit. Please choose a smaller file.');
            return;
        }

        setIsUploading(true);
        setError('');
        setUploadProgress(0);
        setForensicStatus('processing');
        setSummary('');
        setAudioUrl('');

        try {
            // Log upload details for debugging
            console.log('Uploading file:', {
                name: file.name,
                size: file.size,
                type: file.type,
                docType: docType,
                language: language
            });

            // Create FormData for file upload
            const formData = new FormData();
            formData.append('document', file);
            formData.append('docType', docType);
            formData.append('language', language); // Pass selected language preference

            // Upload document
            const response = await uploadDocument(formData);
            console.log('Upload response:', response.data);

            if (response.data.success) {
                const uploadedDocument = response.data.document;
                setDocumentData(uploadedDocument);

                // Poll for document processing completion
                const pollForProcessing = async () => {
                    try {
                        const pollResponse = await getDocumentById(uploadedDocument._id);
                        const updatedDocument = pollResponse.data;

                        // Update document data
                        setDocumentData(updatedDocument);

                        // Check if processing is complete
                        if (updatedDocument.status === 'ready' || updatedDocument.status === 'forensic-checked') {
                            // Processing complete, document is fully processed including forensic, OCR, and AI
                            setForensicStatus('complete');

                            // Extract summary text based on selected language
                            let summaryText = '';
                            if (updatedDocument.summary?.translatedText) {
                                // Check if translatedText is a Map or object
                                if (updatedDocument.summary.translatedText instanceof Map) {
                                    summaryText = updatedDocument.summary.translatedText.get(language) || 
                                                updatedDocument.summary.translatedText.get('english') || 
                                                updatedDocument.summary?.overview || 
                                                updatedDocument.summary?.fullText || 
                                                'Document summary not available';
                                } else {
                                    // If it's an object
                                    summaryText = updatedDocument.summary.translatedText[language] || 
                                                updatedDocument.summary.translatedText.english || 
                                                updatedDocument.summary?.overview || 
                                                updatedDocument.summary?.fullText || 
                                                'Document summary not available';
                                }
                            } else {
                                // Fallback to English summary
                                summaryText = updatedDocument.summary?.overview || 
                                            updatedDocument.summary?.fullText || 
                                            'Document summary not available';
                            }
                            
                            setSummary(summaryText);

                            // Set pictogram if available
                            if (updatedDocument.pictogram?.imageUrl) {
                                setPictogram(getImageUrl(updatedDocument.pictogram.imageUrl));
                            }

                            // Generate Murf AI voice for the summary in the selected language
                            try {
                                const voiceResponse = await generateMurfVoice(uploadedDocument._id, summaryText, language);
                                if (voiceResponse.data.success) {
                                    if (voiceResponse.data.audioUrl) {
                                        setAudioUrl(voiceResponse.data.audioUrl);
                                    }
                                }
                            } catch (voiceError) {
                                console.error('Murf AI voice generation error:', voiceError);
                                // Will fallback to Web Speech API when playing
                            }
                        } else if (updatedDocument.status === 'error') {
                            // Processing failed
                            setForensicStatus('error');
                            setError('Document processing failed. Please try again.');
                        } else {
                            // Still processing, poll again
                            setTimeout(pollForProcessing, 2000);
                        }
                    } catch (pollError) {
                        console.error('Polling error:', pollError);
                        setForensicStatus('error');
                        setError('Failed to check document processing status. Please try again.');
                    }
                };

                // Start polling - but first check if document is already processed
                const initialDocument = await getDocumentById(uploadedDocument._id);
                const initialData = initialDocument.data;

                if (initialData.status === 'ready' || initialData.status === 'forensic-checked') {
                    // Document is already processed, skip polling
                    setDocumentData(initialData);
                    setForensicStatus('complete');

                    // Extract summary text based on selected language
                    let summaryText = '';
                    if (initialData.summary?.translatedText) {
                        // Check if translatedText is a Map or object
                        if (initialData.summary.translatedText instanceof Map) {
                            summaryText = initialData.summary.translatedText.get(language) || 
                                        initialData.summary.translatedText.get('english') || 
                                        initialData.summary?.overview || 
                                        initialData.summary?.fullText || 
                                        'Document summary not available';
                        } else {
                            // If it's an object
                            summaryText = initialData.summary.translatedText[language] || 
                                        initialData.summary.translatedText.english || 
                                        initialData.summary?.overview || 
                                        initialData.summary?.fullText || 
                                        'Document summary not available';
                        }
                    } else {
                        // Fallback to English summary
                        summaryText = initialData.summary?.overview || 
                                    initialData.summary?.fullText || 
                                    'Document summary not available';
                    }
                                                
                    setSummary(summaryText);
                    
                    // Set pictogram if available
                    if (initialData.pictogram?.imageUrl) {
                        setPictogram(getImageUrl(initialData.pictogram.imageUrl));
                    }

                    // Generate Murf AI voice for the summary in the selected language
                    try {
                        const voiceResponse = await generateMurfVoice(uploadedDocument._id, summaryText, language);
                        if (voiceResponse.data.success) {
                            if (voiceResponse.data.audioUrl) {
                                setAudioUrl(voiceResponse.data.audioUrl);
                            }
                        }
                    } catch (voiceError) {
                        console.error('Murf AI voice generation error:', voiceError);
                        // Will fallback to Web Speech API when playing
                    }
                } else {
                    // Start polling for processing completion
                    setTimeout(pollForProcessing, 2000);
                }
            }
        } catch (err) {
            console.error('Upload error:', err);
            // Provide more specific error messages with detailed debugging info
            if (err.response) {
                // Server responded with error status
                console.error('Server error response:', err.response);
                if (err.response.status === 413) {
                    setError('File too large. Please choose a smaller file.');
                } else if (err.response.status === 415) {
                    setError('Unsupported file type. Please upload a PDF, DOC, DOCX, JPG, or PNG file.');
                } else if (err.response.status === 400) {
                    setError(err.response.data?.msg || 'Invalid request. Please check your file and try again.');
                } else if (err.response.status === 500) {
                    setError('Server error. Please try again later.');
                } else {
                    setError(err.response.data?.msg || `Upload failed with status ${err.response.status}. Please try again.`);
                }
            } else if (err.request) {
                // Request was made but no response received
                console.error('Network error request:', err.request);
                setError(`Network error: Unable to connect to server at ${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}. Please check:
                1. If the backend server is running
                2. If the API URL is correct in your .env file
                3. If you have network connectivity
                4. If there are any firewall or proxy issues`);
            } else {
                // Something else happened
                console.error('Unexpected error:', err.message);
                setError(`An unexpected error occurred: ${err.message}. Please check the console for more details.`);
            }
            setForensicStatus('error');
        } finally {
            setIsUploading(false);
        }
    };

    // Function to share document with advocate
    const handleShareWithAdvocate = () => {
        if (documentData) {
            navigate(`/advocates?documentId=${documentData._id}`);
        }
    };

    // Function to download document as PDF
    const handleDownloadPDF = async () => {
        if (!documentData) {
            setError('No document data available for download');
            return;
        }

        try {
            // Create a new PDF document
            const doc = new jsPDF();
            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();
            const margin = 20;
            const maxWidth = pageWidth - (margin * 2);
            let yPosition = margin;
            const lineHeight = 7; // Fixed line height for better spacing

            // Helper function to sanitize text (remove null/undefined, convert to string)
            const sanitizeText = (text) => {
                if (text === null || text === undefined) return '';
                return String(text).replace(/\0/g, ''); // Remove null characters
            };

            // Helper function to add text with word wrapping
            const addText = (text, fontSize = 12, isBold = false, color = [0, 0, 0]) => {
                if (!text) return; // Skip empty text
                
                const sanitizedText = sanitizeText(text);
                if (!sanitizedText) return; // Skip if empty after sanitization

                doc.setFontSize(fontSize);
                doc.setTextColor(color[0], color[1], color[2]);
                if (isBold) {
                    doc.setFont(undefined, 'bold');
                } else {
                    doc.setFont(undefined, 'normal');
                }
                
                // Split text into lines that fit the page width
                const lines = doc.splitTextToSize(sanitizedText, maxWidth);
                
                if (!lines || lines.length === 0) return; // Skip if no lines
                
                // Calculate required height
                const requiredHeight = lines.length * lineHeight;
                
                // Check if we need a new page
                if (yPosition + requiredHeight > pageHeight - margin) {
                    doc.addPage();
                    yPosition = margin;
                }
                
                // Add text line by line for better control
                lines.forEach((line, index) => {
                    if (yPosition > pageHeight - margin) {
                        doc.addPage();
                        yPosition = margin;
                    }
                    doc.text(line, margin, yPosition);
                    yPosition += lineHeight;
                });
                
                yPosition += 2; // Add small spacing after text block
            };

            // Title
            addText('Document Summary Report', 18, true, [0, 0, 0]);
            yPosition += 10;

            // Document Information Section
            addText('Document Information:', 14, true, [0, 0, 0]);
            addText(`Document ID: ${documentData._id || 'N/A'}`, 10, false, [50, 50, 50]);
            addText(`Document Type: ${documentData.docType || 'N/A'}`, 10, false, [50, 50, 50]);
            addText(`Filename: ${documentData.filename || 'N/A'}`, 10, false, [50, 50, 50]);
            
            const uploadDate = documentData.uploadDate 
                ? new Date(documentData.uploadDate).toLocaleString() 
                : (documentData.uploadedAt ? new Date(documentData.uploadedAt).toLocaleString() : 'N/A');
            addText(`Upload Date: ${uploadDate}`, 10, false, [50, 50, 50]);
            
            const fileSize = documentData.size 
                ? `${(documentData.size / 1024 / 1024).toFixed(2)} MB` 
                : 'N/A';
            addText(`Size: ${fileSize}`, 10, false, [50, 50, 50]);
            yPosition += 10;

            // Summary Section
            if (summary) {
                addText('Summary:', 14, true, [0, 0, 0]);
                addText(summary, 11, false, [0, 0, 0]);
                yPosition += 10;
            } else if (documentData.summary) {
                // Try to get summary from documentData if summary state is empty
                const summaryText = documentData.summary.overview || 
                                  documentData.summary.fullText || 
                                  (documentData.summary.translatedText && 
                                   (documentData.summary.translatedText.get?.(language) || 
                                    documentData.summary.translatedText[language])) ||
                                  '';
                if (summaryText) {
                    addText('Summary:', 14, true, [0, 0, 0]);
                    addText(summaryText, 11, false, [0, 0, 0]);
                    yPosition += 10;
                }
            }

            // Forensic Report Section
            if (documentData.forensicReport) {
                addText('Forensic Authentication Report:', 14, true, [0, 0, 0]);
                const score = documentData.forensicReport.score !== undefined 
                    ? `${documentData.forensicReport.score}%` 
                    : 'N/A';
                addText(`Authenticity Score: ${score}`, 11, false, [0, 0, 0]);
                addText(`Verdict: ${documentData.forensicReport.verdict || 'N/A'}`, 11, false, [0, 0, 0]);
                
                if (documentData.forensicReport.reasons && Array.isArray(documentData.forensicReport.reasons) && documentData.forensicReport.reasons.length > 0) {
                    addText('Analysis Reasons:', 12, true, [0, 0, 0]);
                    documentData.forensicReport.reasons.forEach((reason, index) => {
                        if (reason) {
                            addText(`${index + 1}. ${reason}`, 10, false, [50, 50, 50]);
                        }
                    });
                }
                yPosition += 10;
            }

            // Pictogram Description Section
            if (documentData.pictogram?.description) {
                addText('Visual Summary:', 14, true, [0, 0, 0]);
                addText(documentData.pictogram.description, 11, false, [0, 0, 0]);
                yPosition += 10;
            }

            // OCR Text Section
            const ocrText = documentData.ocrText || documentData.ocrRaw || documentData.parsedText;
            if (ocrText) {
                addText('OCR Extracted Text:', 14, true, [0, 0, 0]);
                // Limit OCR text to avoid very long PDFs
                const limitedOcrText = ocrText.length > 5000 
                    ? ocrText.substring(0, 5000) + '... (truncated)' 
                    : ocrText;
                addText(limitedOcrText, 10, false, [50, 50, 50]);
            }

            // Ensure we have at least some content
            if (yPosition === margin + 10) {
                // Only title was added, add a message
                addText('No additional document information available.', 11, false, [100, 100, 100]);
            }

            // Ensure PDF has content before saving
            const pdfOutput = doc.output('blob');
            if (!pdfOutput || pdfOutput.size === 0) {
                throw new Error('PDF generation failed: Empty PDF created');
            }
            
            // Save the PDF using blob URL method for better compatibility
            const filename = `document-summary-${documentData._id || 'unknown'}.pdf`;
            const pdfBlob = doc.output('blob');
            const url = URL.createObjectURL(pdfBlob);
            const link = window.document.createElement('a');
            link.href = url;
            link.download = filename;
            link.style.display = 'none';
            window.document.body.appendChild(link);
            link.click();
            window.document.body.removeChild(link);
            
            // Clean up blob URL
            setTimeout(() => URL.revokeObjectURL(url), 100);
            
            console.log('PDF generated successfully:', filename, 'Size:', pdfBlob.size, 'bytes');
        } catch (err) {
            console.error('Download error:', err);
            console.error('Error details:', {
                message: err.message,
                stack: err.stack,
                documentData: documentData ? {
                    id: documentData._id,
                    hasSummary: !!summary,
                    hasForensic: !!documentData.forensicReport
                } : null
            });
            setError(`Failed to download document: ${err.message}`);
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
                            <h1 className="text-2xl font-bold text-white">{t('documentProcessing')}</h1>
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
                                {t('backToDashboard')}
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
                <div className="bg-white/10 backdrop-blur-sm rounded-xl shadow-xl border border-white/10 overflow-hidden">
                    <div className="p-6">
                        {/* Document Upload Section */}
                        <div className="mb-8 p-6 bg-white/5 rounded-lg border border-white/10 backdrop-blur-sm">
                            <h2 className="text-xl font-semibold mb-4 text-white">{t('uploadDocument')}</h2>

                            <div
                                className="border-2 border-dashed border-white/30 rounded-lg p-8 text-center cursor-pointer hover:border-white/50 transition-colors bg-white/5 backdrop-blur-sm"
                                onDrop={handleDrop}
                                onDragOver={handleDragOver}
                                onClick={() => document.getElementById('fileInput').click()}
                            >
                                <input
                                    id="fileInput"
                                    type="file"
                                    onChange={handleFileChange}
                                    className="hidden"
                                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                                />
                                <div className="flex flex-col items-center justify-center">
                                    <svg className="w-12 h-12 text-white/70 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path>
                                    </svg>
                                    <p className="text-lg font-medium text-white mb-2">
                                        {file ? file.name : t('dragDropBrowse')}
                                    </p>
                                    <p className="text-sm text-white/70">
                                        {t('fileTypesSize')}
                                    </p>
                                </div>
                            </div>

                            <div className="mt-6">
                                <label className="block text-sm font-medium text-white mb-2">
                                    {t('documentType')}
                                </label>
                                <select
                                    value={docType}
                                    onChange={(e) => setDocType(e.target.value)}
                                    className="w-full px-3 py-2 border border-white/20 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-white/30 sm:text-sm bg-white/10 text-white backdrop-blur-sm"
                                >
                                    <option value="rental" className="text-gray-900">{t('rentalAgreement')}</option>
                                    <option value="employment" className="text-gray-900">{t('employmentContract')}</option>
                                    <option value="loan" className="text-gray-900">{t('loanAgreement')}</option>
                                    <option value="nda" className="text-gray-900">{t('nonDisclosureAgreement')}</option>
                                    <option value="other" className="text-gray-900">{t('otherDocument')}</option>
                                </select>
                            </div>

                            {error && (
                                <div className="mt-4 p-3 bg-red-500/20 text-red-100 rounded-md border border-red-300/30 backdrop-blur-sm">
                                    {error}
                                </div>
                            )}

                            <button
                                onClick={handleUpload}
                                disabled={isUploading || !file}
                                className={`mt-6 w-full py-3 px-4 rounded-md text-white font-medium transition-colors ${isUploading || !file
                                    ? 'bg-gray-400 cursor-not-allowed'
                                    : 'bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500'
                                    }`}
                            >
                                {isUploading ? (
                                    <div className="flex items-center justify-center">
                                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Uploading...
                                    </div>
                                ) : (
                                    t('uploadDocument')
                                )}
                            </button>
                        </div>

                        {/* Processing Results */}
                        {documentData && (
                            <div className="mb-8 p-6 bg-white/5 rounded-lg border border-white/10 backdrop-blur-sm">
                                <h2 className="text-xl font-semibold mb-4 text-white">{t('documentAnalysis')}</h2>

                                <div className="mb-6">
                                    <div className="flex justify-between mb-1">
                                        <span className="text-sm font-medium text-white/80">{t('processingStatus')}</span>
                                        <span className="text-sm font-medium text-white/80">
                                            {forensicStatus === 'pending' && t('pending')}
                                            {forensicStatus === 'processing' && t('processing')}
                                            {forensicStatus === 'complete' && t('complete')}
                                            {forensicStatus === 'error' && t('error')}
                                        </span>
                                    </div>
                                    <div className="w-full bg-white/20 rounded-full h-2.5">
                                        <div
                                            className={`h-2.5 rounded-full ${forensicStatus === 'error' ? 'bg-red-500' : 'bg-indigo-500'
                                                }`}
                                            style={{
                                                width: forensicStatus === 'pending' ? '0%' :
                                                    forensicStatus === 'processing' ? '50%' :
                                                        forensicStatus === 'complete' ? '100%' : '100%'
                                            }}
                                        ></div>
                                    </div>
                                </div>

                                {forensicStatus === 'complete' && (
                                    <div className="space-y-6">
                                        {/* Summary Section */}
                                        {summary && (
                                            <div className="p-4 bg-white/5 rounded-lg border border-white/10 backdrop-blur-sm">
                                                <div className="flex items-center justify-between mb-2">
                                                    <h3 className="text-lg font-medium text-white">{t('documentSummary')}</h3>
                                                    <button
                                                        onClick={toggleAudio}
                                                        className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors"
                                                    >
                                                        {isPlaying ? (
                                                            <>
                                                                <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                                                                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd"></path>
                                                                </svg>
                                                                {t('stopAudio')}
                                                            </>
                                                        ) : (
                                                            <>
                                                                <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                                                                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd"></path>
                                                                </svg>
                                                                {t('playSummary')}
                                                            </>
                                                        )}
                                                    </button>
                                                </div>
                                                <div className="prose max-w-none bg-white/10 p-4 rounded border border-white/20 text-white">
                                                    {summary}
                                                </div>
                                            </div>
                                        )}

                                        {/* Pictogram Section */}
                                        {pictogram && (
                                            <div className="p-4 bg-white/5 rounded-lg border border-white/10 backdrop-blur-sm">
                                                <h3 className="text-lg font-medium mb-4 text-white">{t('visualRepresentation')}</h3>
                                                <div className="flex justify-center">
                                                    <img
                                                        src={pictogram}
                                                        alt="Document pictogram"
                                                        className="max-h-96 w-auto rounded-lg shadow-lg object-contain"
                                                        style={{ maxWidth: '100%' }}
                                                        onError={(e) => {
                                                            console.error('Failed to load pictogram:', e);
                                                            // If the image fails to load, show a fallback
                                                            e.target.onerror = null;
                                                            e.target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="%23d1d4f9"/><path d="M9 12l2 2 4-4" stroke="white" strokeWidth="2" fill="none"/></svg>';
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        )}

                                        {/* Forensic Authentication */}
                                        {documentData.forensicReport && (
                                            <div className="p-4 bg-white/5 rounded-lg border border-white/10 backdrop-blur-sm">
                                                <h3 className="text-lg font-medium mb-2 text-white">{t('forensicAuthentication')}</h3>
                                                <div className="bg-white/10 p-4 rounded border border-white/20">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-white/80">{t('authenticityScore')}:</span>
                                                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${documentData.forensicReport.score >= 80
                                                            ? 'bg-green-500/30 text-green-200 border border-green-400/30'
                                                            : documentData.forensicReport.score >= 60
                                                                ? 'bg-yellow-500/30 text-yellow-200 border border-yellow-400/30'
                                                                : 'bg-red-500/30 text-red-200 border border-red-400/30'
                                                            }`}>
                                                            {documentData.forensicReport.score}%
                                                        </span>
                                                    </div>
                                                    {documentData.forensicReport.details && (
                                                        <div className="mt-3">
                                                            <h4 className="text-sm font-medium text-white/80">{t('details')}:</h4>
                                                            <ul className="mt-1 list-disc list-inside text-sm text-white/70">
                                                                {Object.entries(documentData.forensicReport.details).map(([key, value]) => (
                                                                    <li key={key}>{key}: {value}</li>
                                                                ))}
                                                            </ul>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                        {/* Action Buttons */}
                                        <div className="flex flex-wrap gap-4">
                                            <button
                                                onClick={handleShareWithAdvocate}
                                                className="flex-1 min-w-[200px] px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 flex items-center justify-center transition-colors"
                                            >
                                                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"></path>
                                                </svg>
                                                {t('shareWithAdvocate')}
                                            </button>
                                            <button
                                                onClick={handleDownloadPDF}
                                                className="flex-1 min-w-[200px] px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 flex items-center justify-center transition-colors"
                                            >
                                                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path>
                                                </svg>
                                                {t('downloadPDF')}
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DocumentProcessingPage;