import React, { useState, useRef } from 'react';
import { useLanguage } from '../context/LanguageContext';

/*
 Translator component
 - Paste text or upload simple .txt files
 - Uses your LanguageContext's `language` as default target
 - Replace TRANSLATE_API_URL with a real translation endpoint (Google Translate, LibreTranslate, Azure, etc.)
 - Fallback: small client-side dictionary-based translation using translations available in your LanguageContext
*/

const TRANSLATE_API_URL = '' // <-- OPTIONAL: put your backend/third-party translate endpoint here

export default function Translator() {
    const { language: defaultTarget, changeLanguage, t } = useLanguage();

    const [sourceText, setSourceText] = useState('');
    const [targetLang, setTargetLang] = useState(defaultTarget || 'english');
    const [translatedText, setTranslatedText] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const fileInputRef = useRef(null);

    // Basic client-side mock translator: uses keys available from context t() where possible.
    // This is only a tiny fallback — replace with a real API for production.
    const clientSideTranslate = (text, target) => {
        // Try to map common UI phrases using your context translator t()
        // If text is long or not exact match, just return text prefixed by language for demo.
        const smallMap = {
            'SuperLegalDoc AI': t('appTitle'),
            'AI-Powered Legal Document Assistant': t('appSubtitle'),
            'Contact Us': t('contactUs'),
            'Terms & Conditions': t('termsConditions'),
            'Privacy Policy': t('privacyPolicy')
        };

        // Replace known phrases
        let out = text;
        Object.keys(smallMap).forEach(k => {
            if (out.includes(k)) out = out.replaceAll(k, smallMap[k] || k);
        });

        // If nothing changed and text length small, mock translate by appending language tag
        if (out === text && text.length < 200) {
            return `[${target}] ${text}`;
        }
        return out;
    };

    async function callTranslateApi(text, target) {
        // Example payload for a generic API (adjust to provider)
        // {
        //   q: text,
        //   source: 'auto',
        //   target: 'hindi' // or language code
        // }
        // NOTE: Many commercial APIs expect ISO codes (en, hi, kn). Your backend should map 'english'|'hindi'|'kannada' to codes.

        if (!TRANSLATE_API_URL) {
            // No API configured — fallback to client-side translator
            return clientSideTranslate(text, target);
        }

        try {
            const response = await fetch(TRANSLATE_API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text, targetLanguage: target })
            });
            if (!response.ok) {
                const msg = await response.text();
                throw new Error(msg || 'Translation API error');
            }
            const data = await response.json();
            // Expect data.translatedText (adjust if your API returns differently)
            return data.translatedText ?? JSON.stringify(data);
        } catch (err) {
            // bubble up to caller
            throw err;
        }
    }

    const handleTranslate = async () => {
        setError('');
        setTranslatedText('');
        if (!sourceText.trim()) {
            setError('Please paste text or upload a .txt file before translating.');
            return;
        }
        setLoading(true);
        try {
            const out = await callTranslateApi(sourceText, targetLang);
            setTranslatedText(out);
        } catch (err) {
            console.error(err);
            setError('Translation failed — using local fallback.');
            // fallback
            const fallback = clientSideTranslate(sourceText, targetLang);
            setTranslatedText(fallback);
        } finally {
            setLoading(false);
        }
    };

    const handleFile = (file) => {
        if (!file) return;
        // Accept only plain text here for simplicity
        if (file.type && file.type !== 'text/plain') {
            setError('Only plain text (.txt) files are supported by this demo. Want PDF/DOCX support? I can add it.');
            return;
        }
        const reader = new FileReader();
        reader.onload = (e) => {
            setSourceText(String(e.target.result || ''));
        };
        reader.onerror = () => setError('Failed to read file');
        reader.readAsText(file);
    };

    const downloadTranslated = () => {
        const blob = new Blob([translatedText], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'translated.txt';
        a.click();
        URL.revokeObjectURL(url);
    };

    const copyToClipboard = async () => {
        try {
            await navigator.clipboard.writeText(translatedText);
            alert('Copied to clipboard');
        } catch {
            alert('Unable to copy');
        }
    };

    const speak = (lang) => {
        if (!translatedText) return;
        const synth = window.speechSynthesis;
        if (!synth) return alert('SpeechSynthesis not supported in this browser');
        synth.cancel();
        const utter = new SpeechSynthesisUtterance(translatedText);
        // try to pick a voice that matches the selected language (best-effort)
        const voices = synth.getVoices();
        const pref = {
            english: ['en', 'en-US', 'en-GB'],
            hindi: ['hi'],
            kannada: ['kn'] // browsers often don't have kn voices, so this may fallback
        }[lang] ?? [];
        const v = voices.find(voice => pref.some(p => voice.lang.toLowerCase().includes(p)));
        if (v) utter.voice = v;
        synth.speak(utter);
    };

    return (
        <div className="max-w-3xl mx-auto p-4 bg-white rounded-lg shadow">
            <h2 className="text-xl font-semibold mb-2">Translator</h2>
            <p className="text-sm text-gray-600 mb-4">
                Paste text or upload a plain <code>.txt</code> file to translate. Target language defaults to your selected app language.
            </p>

            <div className="grid grid-cols-1 gap-3">
                <label className="flex flex-col">
                    <span className="text-sm font-medium mb-1">Source text</span>
                    <textarea
                        rows={8}
                        className="border rounded p-2 resize-y"
                        placeholder="Paste text here or upload a .txt file"
                        value={sourceText}
                        onChange={(e) => setSourceText(e.target.value)}
                    />
                </label>

                <div className="flex items-center gap-2">
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".txt"
                        onChange={(e) => handleFile(e.target.files?.[0])}
                        id="translator-file"
                        style={{ display: 'none' }}
                    />
                    <button className="px-3 py-2 border rounded" onClick={() => fileInputRef.current?.click()}>
                        Upload .txt
                    </button>

                    <label className="text-sm mr-2">Target</label>
                    <select value={targetLang} onChange={(e) => setTargetLang(e.target.value)} className="border rounded px-2 py-1">
                        <option value="english">English</option>
                        <option value="kannada">Kannada</option>
                        <option value="hindi">Hindi</option>
                    </select>

                    <button className="ml-auto px-3 py-2 bg-indigo-600 text-white rounded" onClick={handleTranslate} disabled={loading}>
                        {loading ? 'Translating…' : 'Translate'}
                    </button>
                </div>

                {error && <div className="text-sm text-red-600">{error}</div>}

                <label>
                    <span className="text-sm font-medium mb-1">Translated text</span>
                    <textarea rows={8} className="border rounded p-2 resize-y" value={translatedText} readOnly />
                </label>

                <div className="flex gap-2">
                    <button className="px-3 py-2 border rounded" onClick={copyToClipboard} disabled={!translatedText}>Copy</button>
                    <button className="px-3 py-2 border rounded" onClick={downloadTranslated} disabled={!translatedText}>Download</button>
                    <button className="px-3 py-2 border rounded" onClick={() => speak(targetLang)} disabled={!translatedText}>Play (TTS)</button>
                </div>

                <div className="text-xs text-gray-500">
                    Notes: For production translate, replace the <code>TRANSLATE_API_URL</code> constant with your translation API endpoint. If you want PDF/DOCX support I can extend this component to extract text using libraries like <code>pdfjs-dist</code> or <code>mammoth</code>.
                </div>
            </div>
        </div>
    );
}
