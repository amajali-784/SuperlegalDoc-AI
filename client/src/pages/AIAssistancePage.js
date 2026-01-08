import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { translateText } from '../utils/translator';

const AIAssistancePage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t, language, changeLanguage } = useLanguage();
  const messagesEndRef = useRef(null);
  const [messages, setMessages] = useState([
    {
      id: '1',
      sender: 'AI Assistant',
      text: 'Welcome! How can I help you with your Indian legal queries today?',
      timestamp: new Date().toISOString()
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [streamedResponse, setStreamedResponse] = useState('');

  // Scroll to bottom of messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Function to call the Groq API with streaming
  const callGroqAPI = async (query) => {
    try {
      // Check if API key is available
      const apiKey = process.env.REACT_APP_GROQ_API_KEY;
      if (!apiKey) {
        throw new Error('Groq API key is not configured');
      }

      // Using Groq API with OpenAI-compatible endpoint
      // Updated to use the newer llama-3.1-8b-instant model
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "llama-3.1-8b-instant", // Updated to newer model
          messages: [
            {
              role: "system",
              content: "You are a specialized Indian legal assistant. You MUST ONLY answer questions related to Indian law, legal procedures, Indian legal acts, regulations, and legal concepts. If a question is NOT related to Indian law or legal matters, politely decline and redirect the user to ask legal questions. Always reference specific Indian laws, acts, and sections when relevant. Always include a disclaimer that this is general information, not legal advice. Focus on Indian Constitution, IPC, CrPC, Indian Contract Act, Property Law, Family Law, Labor Law, Consumer Law, Tax Law, and other Indian legal frameworks."
            },
            {
              role: "user",
              content: query
            }
          ],
          temperature: 1,
          max_tokens: 1024,
          top_p: 1,
          stream: true, // Enable streaming
          stop: null
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Groq API error response:', errorText);
        throw new Error(`Groq API request failed with status ${response.status}: ${errorText}`);
      }

      // Handle streaming response
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulatedResponse = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') {
              return accumulatedResponse;
            }

            try {
              const parsed = JSON.parse(data);
              const content = parsed.choices[0]?.delta?.content;
              if (content) {
                accumulatedResponse += content;
                setStreamedResponse(accumulatedResponse);
              }
            } catch (e) {
              // Skip parsing errors for incomplete JSON
            }
          }
        }
      }

      return accumulatedResponse;
    } catch (error) {
      console.error('Groq API error:', error);
      throw new Error(`Failed to get response from Groq API: ${error.message}`);
    }
  };

  const handleSendMessage = async () => {
    if (!inputText.trim()) return;

    // Check if query is legal-related
    const lowerInput = inputText.toLowerCase();
    const legalKeywords = ['law', 'legal', 'act', 'court', 'judge', 'lawyer', 'advocate', 'case', 'contract', 'property', 'marriage', 'divorce', 'criminal', 'civil', 'constitution', 'ipc', 'crpc', 'evidence', 'right', 'duty', 'legal advice', 'legal query', 'legal question', 'legal matter', 'legal issue', 'legal problem', 'legal help', 'legal assistance', 'legal document', 'legal procedure', 'legal requirement', 'legal compliance', 'legal framework', 'legal system', 'legal provision', 'legal section', 'legal article', 'legal rule', 'legal regulation', 'legal statute', 'legal code', 'legal principle', 'legal concept', 'legal term', 'legal definition', 'legal interpretation', 'legal precedent', 'legal judgment', 'legal order', 'legal notice', 'legal action', 'legal remedy', 'legal recourse', 'legal right', 'legal obligation', 'legal liability', 'legal responsibility', 'legal duty', 'legal entitlement', 'legal claim', 'legal dispute', 'legal conflict', 'legal resolution', 'legal settlement', 'legal agreement', 'legal contract', 'legal document', 'legal form', 'legal format', 'legal requirement', 'legal compliance', 'legal violation', 'legal offense', 'legal crime', 'legal punishment', 'legal penalty', 'legal fine', 'legal imprisonment', 'legal bail', 'legal custody', 'legal hearing', 'legal trial', 'legal proceeding', 'legal process', 'legal step', 'legal stage', 'legal phase', 'legal status', 'legal position', 'legal standing', 'legal capacity', 'legal authority', 'legal power', 'legal jurisdiction', 'legal competence', 'legal validity', 'legal effect', 'legal consequence', 'legal impact', 'legal implication', 'legal significance', 'legal importance', 'legal relevance', 'legal application', 'legal use', 'legal practice', 'legal profession', 'legal service', 'legal aid', 'legal support', 'legal guidance', 'legal counsel', 'legal representation', 'legal defense', 'legal prosecution', 'legal charge', 'legal accusation', 'legal allegation', 'legal complaint', 'legal petition', 'legal application', 'legal request', 'legal demand', 'legal claim', 'legal suit', 'legal case', 'legal matter', 'legal issue', 'legal problem', 'legal question', 'legal query', 'legal doubt', 'legal confusion', 'legal uncertainty', 'legal ambiguity', 'legal complexity', 'legal difficulty', 'legal challenge', 'legal obstacle', 'legal barrier', 'legal restriction', 'legal limitation', 'legal constraint', 'legal condition', 'legal term', 'legal clause', 'legal provision', 'legal section', 'legal article', 'legal paragraph', 'legal sentence', 'legal word', 'legal phrase', 'legal expression', 'legal terminology', 'legal language', 'legal jargon', 'legal vocabulary', 'legal dictionary', 'legal glossary', 'legal definition', 'legal meaning', 'legal interpretation', 'legal explanation', 'legal clarification', 'legal elaboration', 'legal detail', 'legal information', 'legal knowledge', 'legal understanding', 'legal awareness', 'legal education', 'legal learning', 'legal study', 'legal research', 'legal analysis', 'legal evaluation', 'legal assessment', 'legal review', 'legal examination', 'legal inspection', 'legal scrutiny', 'legal investigation', 'legal inquiry', 'legal probe', 'legal search', 'legal discovery', 'legal finding', 'legal conclusion', 'legal determination', 'legal decision', 'legal judgment', 'legal ruling', 'legal order', 'legal decree', 'legal verdict', 'legal sentence', 'legal punishment', 'legal penalty', 'legal fine', 'legal compensation', 'legal damages', 'legal relief', 'legal remedy', 'legal redress', 'legal recourse', 'legal action', 'legal step', 'legal measure', 'legal move', 'legal initiative', 'legal effort', 'legal attempt', 'legal endeavor', 'legal undertaking', 'legal venture', 'legal project', 'legal task', 'legal work', 'legal job', 'legal duty', 'legal responsibility', 'legal obligation', 'legal commitment', 'legal promise', 'legal pledge', 'legal vow', 'legal oath', 'legal affirmation', 'legal declaration', 'legal statement', 'legal assertion', 'legal claim', 'legal allegation', 'legal accusation', 'legal charge', 'legal indictment', 'legal complaint', 'legal grievance', 'legal protest', 'legal objection', 'legal opposition', 'legal resistance', 'legal challenge', 'legal contest', 'legal dispute', 'legal conflict', 'legal controversy', 'legal debate', 'legal discussion', 'legal argument', 'legal reasoning', 'legal logic', 'legal rationale', 'legal basis', 'legal foundation', 'legal ground', 'legal support', 'legal evidence', 'legal proof', 'legal documentation', 'legal record', 'legal file', 'legal document', 'legal paper', 'legal form', 'legal certificate', 'legal license', 'legal permit', 'legal authorization', 'legal approval', 'legal consent', 'legal agreement', 'legal contract', 'legal pact', 'legal treaty', 'legal convention', 'legal protocol', 'legal accord', 'legal understanding', 'legal arrangement', 'legal settlement', 'legal compromise', 'legal negotiation', 'legal discussion', 'legal talk', 'legal conversation', 'legal communication', 'legal exchange', 'legal interaction', 'legal contact', 'legal connection', 'legal relationship', 'legal association', 'legal partnership', 'legal collaboration', 'legal cooperation', 'legal coordination', 'legal synchronization', 'legal alignment', 'legal harmony', 'legal agreement', 'legal consensus', 'legal unity', 'legal solidarity', 'legal support', 'legal assistance', 'legal help', 'legal aid', 'legal service', 'legal guidance', 'legal counsel', 'legal advice', 'legal recommendation', 'legal suggestion', 'legal tip', 'legal hint', 'legal clue', 'legal indication', 'legal sign', 'legal signal', 'legal marker', 'legal indicator', 'legal pointer', 'legal reference', 'legal citation', 'legal quote', 'legal excerpt', 'legal passage', 'legal text', 'legal content', 'legal material', 'legal resource', 'legal source', 'legal reference', 'legal authority', 'legal expert', 'legal specialist', 'legal professional', 'legal practitioner', 'legal advisor', 'legal consultant', 'legal counselor', 'legal attorney', 'legal lawyer', 'legal advocate', 'legal representative', 'legal agent', 'legal proxy', 'legal delegate', 'legal emissary', 'legal envoy', 'legal messenger', 'legal courier', 'legal bearer', 'legal carrier', 'legal transporter', 'legal mover', 'legal shipper', 'legal sender', 'legal receiver', 'legal recipient', 'legal addressee', 'legal destination', 'legal target', 'legal goal', 'legal objective', 'legal aim', 'legal purpose', 'legal intention', 'legal plan', 'legal strategy', 'legal approach', 'legal method', 'legal technique', 'legal procedure', 'legal process', 'legal system', 'legal mechanism', 'legal device', 'legal tool', 'legal instrument', 'legal means', 'legal way', 'legal path', 'legal route', 'legal course', 'legal direction', 'legal orientation', 'legal alignment', 'legal positioning', 'legal placement', 'legal location', 'legal position', 'legal site', 'legal spot', 'legal place', 'legal venue', 'legal setting', 'legal scene', 'legal environment', 'legal context', 'legal situation', 'legal circumstance', 'legal condition', 'legal state', 'legal status', 'legal situation', 'legal case', 'legal matter', 'legal issue', 'legal problem', 'legal question', 'legal query', 'legal doubt', 'legal confusion', 'legal uncertainty', 'legal ambiguity', 'legal complexity', 'legal difficulty', 'legal challenge', 'legal obstacle', 'legal barrier', 'legal restriction', 'legal limitation', 'legal constraint', 'legal condition', 'legal term', 'legal clause', 'legal provision', 'legal section', 'legal article', 'legal paragraph', 'legal sentence', 'legal word', 'legal phrase', 'legal expression', 'legal terminology', 'legal language', 'legal jargon', 'legal vocabulary', 'legal dictionary', 'legal glossary', 'legal definition', 'legal meaning', 'legal interpretation', 'legal explanation', 'legal clarification', 'legal elaboration', 'legal detail', 'legal information', 'legal knowledge', 'legal understanding', 'legal awareness', 'legal education', 'legal learning', 'legal study', 'legal research', 'legal analysis', 'legal evaluation', 'legal assessment', 'legal review', 'legal examination', 'legal inspection', 'legal scrutiny', 'legal investigation', 'legal inquiry', 'legal probe', 'legal search', 'legal discovery', 'legal finding', 'legal conclusion', 'legal determination', 'legal decision', 'legal judgment', 'legal ruling', 'legal order', 'legal decree', 'legal verdict', 'legal sentence', 'legal punishment', 'legal penalty', 'legal fine', 'legal compensation', 'legal damages', 'legal relief', 'legal remedy', 'legal redress', 'legal recourse', 'legal action', 'legal step', 'legal measure', 'legal move', 'legal initiative', 'legal effort', 'legal attempt', 'legal endeavor', 'legal undertaking', 'legal venture', 'legal project', 'legal task', 'legal work', 'legal job', 'legal duty', 'legal responsibility', 'legal obligation', 'legal commitment', 'legal promise', 'legal pledge', 'legal vow', 'legal oath', 'legal affirmation', 'legal declaration', 'legal statement', 'legal assertion', 'legal claim', 'legal allegation', 'legal accusation', 'legal charge', 'legal indictment', 'legal complaint', 'legal grievance', 'legal protest', 'legal objection', 'legal opposition', 'legal resistance', 'legal challenge', 'legal contest', 'legal dispute', 'legal conflict', 'legal controversy', 'legal debate', 'legal discussion', 'legal argument', 'legal reasoning', 'legal logic', 'legal rationale', 'legal basis', 'legal foundation', 'legal ground', 'legal support', 'legal evidence', 'legal proof', 'legal documentation', 'legal record', 'legal file', 'legal document', 'legal paper', 'legal form', 'legal certificate', 'legal license', 'legal permit', 'legal authorization', 'legal approval', 'legal consent', 'legal agreement', 'legal contract', 'legal pact', 'legal treaty', 'legal convention', 'legal protocol', 'legal accord', 'legal understanding', 'legal arrangement', 'legal settlement', 'legal compromise', 'legal negotiation', 'legal discussion', 'legal talk', 'legal conversation', 'legal communication', 'legal exchange', 'legal interaction', 'legal contact', 'legal connection', 'legal relationship', 'legal association', 'legal partnership', 'legal collaboration', 'legal cooperation', 'legal coordination', 'legal synchronization', 'legal alignment', 'legal harmony', 'legal agreement', 'legal consensus', 'legal unity', 'legal solidarity', 'legal support', 'legal assistance', 'legal help', 'legal aid', 'legal service', 'legal guidance', 'legal counsel', 'legal advice', 'legal recommendation', 'legal suggestion', 'legal tip', 'legal hint', 'legal clue', 'legal indication', 'legal sign', 'legal signal', 'legal marker', 'legal indicator', 'legal pointer', 'legal reference', 'legal citation', 'legal quote', 'legal excerpt', 'legal passage', 'legal text', 'legal content', 'legal material', 'legal resource', 'legal source', 'legal reference', 'legal authority', 'legal expert', 'legal specialist', 'legal professional', 'legal practitioner', 'legal advisor', 'legal consultant', 'legal counselor', 'legal attorney', 'legal lawyer', 'legal advocate', 'legal representative', 'legal agent', 'legal proxy', 'legal delegate', 'legal emissary', 'legal envoy', 'legal messenger', 'legal courier', 'legal bearer', 'legal carrier', 'legal transporter', 'legal mover', 'legal shipper', 'legal sender', 'legal receiver', 'legal recipient', 'legal addressee', 'legal destination', 'legal target', 'legal goal', 'legal objective', 'legal aim', 'legal purpose', 'legal intention', 'legal plan', 'legal strategy', 'legal approach', 'legal method', 'legal technique', 'legal procedure', 'legal process', 'legal system', 'legal mechanism', 'legal device', 'legal tool', 'legal instrument', 'legal means', 'legal way', 'legal path', 'legal route', 'legal course', 'legal direction', 'legal orientation', 'legal alignment', 'legal positioning', 'legal placement', 'legal location', 'legal position', 'legal site', 'legal spot', 'legal place', 'legal venue', 'legal setting', 'legal scene', 'legal environment', 'legal context', 'legal situation', 'legal circumstance', 'legal condition', 'legal state', 'legal status', 'legal situation', 'legal case', 'legal matter', 'legal issue', 'legal problem', 'legal question', 'legal query', 'legal doubt', 'legal confusion', 'legal uncertainty', 'legal ambiguity', 'legal complexity', 'legal difficulty', 'legal challenge', 'legal obstacle', 'legal barrier', 'legal restriction', 'legal limitation', 'legal constraint', 'legal condition', 'legal term', 'legal clause', 'legal provision', 'legal section', 'legal article', 'legal paragraph', 'legal sentence', 'legal word', 'legal phrase', 'legal expression', 'legal terminology', 'legal language', 'legal jargon', 'legal vocabulary', 'legal dictionary', 'legal glossary', 'legal definition', 'legal meaning', 'legal interpretation', 'legal explanation', 'legal clarification', 'legal elaboration', 'legal detail', 'legal information', 'legal knowledge', 'legal understanding', 'legal awareness', 'legal education', 'legal learning', 'legal study', 'legal research', 'legal analysis', 'legal evaluation', 'legal assessment', 'legal review', 'legal examination', 'legal inspection', 'legal scrutiny', 'legal investigation', 'legal inquiry', 'legal probe', 'legal search', 'legal discovery', 'legal finding', 'legal conclusion', 'legal determination', 'legal decision', 'legal judgment', 'legal ruling', 'legal order', 'legal decree', 'legal verdict', 'legal sentence', 'legal punishment', 'legal penalty', 'legal fine', 'legal compensation', 'legal damages', 'legal relief', 'legal remedy', 'legal redress', 'legal recourse', 'legal action', 'legal step', 'legal measure', 'legal move', 'legal initiative', 'legal effort', 'legal attempt', 'legal endeavor', 'legal undertaking', 'legal venture', 'legal project', 'legal task', 'legal work', 'legal job', 'legal duty', 'legal responsibility', 'legal obligation', 'legal commitment', 'legal promise', 'legal pledge', 'legal vow', 'legal oath', 'legal affirmation', 'legal declaration', 'legal statement', 'legal assertion', 'legal claim', 'legal allegation', 'legal accusation', 'legal charge', 'legal indictment', 'legal complaint', 'legal grievance', 'legal protest', 'legal objection', 'legal opposition', 'legal resistance', 'legal challenge', 'legal contest', 'legal dispute', 'legal conflict', 'legal controversy', 'legal debate', 'legal discussion', 'legal argument', 'legal reasoning', 'legal logic', 'legal rationale', 'legal basis', 'legal foundation', 'legal ground', 'legal support', 'legal evidence', 'legal proof', 'legal documentation', 'legal record', 'legal file', 'legal document', 'legal paper', 'legal form', 'legal certificate', 'legal license', 'legal permit', 'legal authorization', 'legal approval', 'legal consent', 'legal agreement', 'legal contract', 'legal pact', 'legal treaty', 'legal convention', 'legal protocol', 'legal accord', 'legal understanding', 'legal arrangement', 'legal settlement', 'legal compromise', 'legal negotiation', 'legal discussion', 'legal talk', 'legal conversation', 'legal communication', 'legal exchange', 'legal interaction', 'legal contact', 'legal connection', 'legal relationship', 'legal association', 'legal partnership', 'legal collaboration', 'legal cooperation', 'legal coordination', 'legal synchronization', 'legal alignment', 'legal harmony', 'legal agreement', 'legal consensus', 'legal unity', 'legal solidarity', 'legal support', 'legal assistance', 'legal help', 'legal aid', 'legal service', 'legal guidance', 'legal counsel', 'legal advice', 'legal recommendation', 'legal suggestion', 'legal tip', 'legal hint', 'legal clue', 'legal indication', 'legal sign', 'legal signal', 'legal marker', 'legal indicator', 'legal pointer', 'legal reference', 'legal citation', 'legal quote', 'legal excerpt', 'legal passage', 'legal text', 'legal content', 'legal material', 'legal resource', 'legal source', 'legal reference', 'legal authority', 'legal expert', 'legal specialist', 'legal professional', 'legal practitioner', 'legal advisor', 'legal consultant', 'legal counselor', 'legal attorney', 'legal lawyer', 'legal advocate', 'legal representative', 'legal agent', 'legal proxy', 'legal delegate', 'legal emissary', 'legal envoy', 'legal messenger', 'legal courier', 'legal bearer', 'legal carrier', 'legal transporter', 'legal mover', 'legal shipper', 'legal sender', 'legal receiver', 'legal recipient', 'legal addressee', 'legal destination', 'legal target', 'legal goal', 'legal objective', 'legal aim', 'legal purpose', 'legal intention', 'legal plan', 'legal strategy', 'legal approach', 'legal method', 'legal technique', 'legal procedure', 'legal process', 'legal system', 'legal mechanism', 'legal device', 'legal tool', 'legal instrument', 'legal means', 'legal way', 'legal path', 'legal route', 'legal course', 'legal direction', 'legal orientation', 'legal alignment', 'legal positioning', 'legal placement', 'legal location', 'legal position', 'legal site', 'legal spot', 'legal place', 'legal venue', 'legal setting', 'legal scene', 'legal environment', 'legal context', 'legal situation', 'legal circumstance', 'legal condition', 'legal state', 'legal status', 'legal situation', 'legal case', 'legal matter', 'legal issue', 'legal problem', 'legal question', 'legal query', 'legal doubt', 'legal confusion', 'legal uncertainty', 'legal ambiguity', 'legal complexity', 'legal difficulty', 'legal challenge', 'legal obstacle', 'legal barrier', 'legal restriction', 'legal limitation', 'legal constraint', 'legal condition', 'legal term', 'legal clause', 'legal provision', 'legal section', 'legal article', 'legal paragraph', 'legal sentence', 'legal word', 'legal phrase', 'legal expression', 'legal terminology', 'legal language', 'legal jargon', 'legal vocabulary', 'legal dictionary', 'legal glossary', 'legal definition', 'legal meaning', 'legal interpretation', 'legal explanation', 'legal clarification', 'legal elaboration', 'legal detail', 'legal information', 'legal knowledge', 'legal understanding', 'legal awareness', 'legal education', 'legal learning', 'legal study', 'legal research', 'legal analysis', 'legal evaluation', 'legal assessment', 'legal review', 'legal examination', 'legal inspection', 'legal scrutiny', 'legal investigation', 'legal inquiry', 'legal probe', 'legal search', 'legal discovery', 'legal finding', 'legal conclusion', 'legal determination', 'legal decision', 'legal judgment', 'legal ruling', 'legal order', 'legal decree', 'legal verdict', 'legal sentence', 'legal punishment', 'legal penalty', 'legal fine', 'legal compensation', 'legal damages', 'legal relief', 'legal remedy', 'legal redress', 'legal recourse', 'legal action', 'legal step', 'legal measure', 'legal move', 'legal initiative', 'legal effort', 'legal attempt', 'legal endeavor', 'legal undertaking', 'legal venture', 'legal project', 'legal task', 'legal work', 'legal job', 'legal duty', 'legal responsibility', 'legal obligation', 'legal commitment', 'legal promise', 'legal pledge', 'legal vow', 'legal oath', 'legal affirmation', 'legal declaration', 'legal statement', 'legal assertion', 'legal claim', 'legal allegation', 'legal accusation', 'legal charge', 'legal indictment', 'legal complaint', 'legal grievance', 'legal protest', 'legal objection', 'legal opposition', 'legal resistance', 'legal challenge', 'legal contest', 'legal dispute', 'legal conflict', 'legal controversy', 'legal debate', 'legal discussion', 'legal argument', 'legal reasoning', 'legal logic', 'legal rationale', 'legal basis', 'legal foundation', 'legal ground', 'legal support', 'legal evidence', 'legal proof', 'legal documentation', 'legal record', 'legal file', 'legal document', 'legal paper', 'legal form', 'legal certificate', 'legal license', 'legal permit', 'legal authorization', 'legal approval', 'legal consent', 'legal agreement', 'legal contract', 'legal pact', 'legal treaty', 'legal convention', 'legal protocol', 'legal accord', 'legal understanding', 'legal arrangement', 'legal settlement', 'legal compromise', 'legal negotiation', 'legal discussion', 'legal talk', 'legal conversation', 'legal communication', 'legal exchange', 'legal interaction', 'legal contact', 'legal connection', 'legal relationship', 'legal association', 'legal partnership', 'legal collaboration', 'legal cooperation', 'legal coordination', 'legal synchronization', 'legal alignment', 'legal harmony', 'legal agreement', 'legal consensus', 'legal unity', 'legal solidarity', 'legal support', 'legal assistance', 'legal help', 'legal aid', 'legal service', 'legal guidance', 'legal counsel', 'legal advice', 'legal recommendation', 'legal suggestion', 'legal tip', 'legal hint', 'legal clue', 'legal indication', 'legal sign', 'legal signal', 'legal marker', 'legal indicator', 'legal pointer', 'legal reference', 'legal citation', 'legal quote', 'legal excerpt', 'legal passage', 'legal text', 'legal content', 'legal material', 'legal resource', 'legal source', 'legal reference', 'legal authority', 'legal expert', 'legal specialist', 'legal professional', 'legal practitioner', 'legal advisor', 'legal consultant', 'legal counselor', 'legal attorney', 'legal lawyer', 'legal advocate', 'legal representative', 'legal agent', 'legal proxy', 'legal delegate', 'legal emissary', 'legal envoy', 'legal messenger', 'legal courier', 'legal bearer', 'legal carrier', 'legal transporter', 'legal mover', 'legal shipper', 'legal sender', 'legal receiver', 'legal recipient', 'legal addressee', 'legal destination', 'legal target', 'legal goal', 'legal objective', 'legal aim', 'legal purpose', 'legal intention', 'legal plan', 'legal strategy', 'legal approach', 'legal method', 'legal technique', 'legal procedure', 'legal process', 'legal system', 'legal mechanism', 'legal device', 'legal tool', 'legal instrument', 'legal means', 'legal way', 'legal path', 'legal route', 'legal course', 'legal direction', 'legal orientation', 'legal alignment', 'legal positioning', 'legal placement', 'legal location', 'legal position', 'legal site', 'legal spot', 'legal place', 'legal venue', 'legal setting', 'legal scene', 'legal environment', 'legal context', 'legal situation', 'legal circumstance', 'legal condition', 'legal state', 'legal status'];
        
        const isLegalQuery = legalKeywords.some(keyword => lowerInput.includes(keyword));
        
        if (!isLegalQuery) {
          const errorMessage = {
            id: (Date.now() + 1).toString(),
            sender: 'AI Assistant',
            text: 'I specialize only in Indian legal queries. Please ask me questions related to Indian law, legal procedures, Indian legal acts, regulations, or legal concepts. For example:\n\n• Questions about Indian Contract Act, IPC, CrPC\n• Property law, Family law, Labor law\n• Legal procedures and compliance\n• Constitutional rights and duties\n• Consumer protection laws\n• Tax laws and regulations\n\nHow can I help you with your Indian legal query?',
            timestamp: new Date().toISOString()
          };
          setMessages(prev => [...prev, errorMessage]);
          setIsLoading(false);
          setStreamedResponse('');
          return;
        }

    // Add user message
    const userMessage = {
      id: Date.now().toString(),
      sender: 'You',
      text: inputText,
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);
    setStreamedResponse('');

    try {
      // Call the Groq API
      let aiResponse;

      // For demonstration, we'll use a simulated response if no API key is set
      if (!process.env.REACT_APP_GROQ_API_KEY) {
        console.log('No API key found, using simulated response');
        // Simulate API response for demo purposes
        aiResponse = await simulateIndianLegalAIResponse(inputText);
      } else {
        console.log('API key found, calling Groq API');
        // Call the actual Groq API with streaming
        aiResponse = await callGroqAPI(inputText);
      }

      // Translate AI response to selected language
      const translatedResponse = language !== 'english'
        ? await translateText(aiResponse, language)
        : aiResponse;

      const responseMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'AI Assistant',
        text: translatedResponse,
        timestamp: new Date().toISOString()
      };

      setMessages(prev => [...prev, responseMessage]);
    } catch (error) {
      console.error('AI response error:', error);
      const errorMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'AI Assistant',
        text: `Sorry, I encountered an error: ${error.message}. Please try again or rephrase your question.`,
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      setStreamedResponse('');
    }
  };

  // Simulate API response for demo purposes with Indian legal focus
  const simulateIndianLegalAIResponse = async (userInput) => {
    return new Promise((resolve) => {
      setTimeout(() => {
        const lowerInput = userInput.toLowerCase();

        if (lowerInput.includes('contract') || lowerInput.includes('agreement')) {
          resolve("Based on Indian contract law (Indian Contract Act, 1872), here are key points:\n\n1. Essentials of a valid contract: Offer, Acceptance, Consideration, Intention to create legal relations\n2. Capacity to contract: Parties must be major and of sound mind\n3. Free consent: No coercion, undue influence, fraud or misrepresentation\n4. Lawful object and consideration\n5. Not expressly declared void by law\n\nFor specific legal advice, please consult with a qualified advocate under the Advocates Act, 1961.");
        } else if (lowerInput.includes('property') || lowerInput.includes('real estate')) {
          resolve("Indian property law essentials:\n\n• Transfer of Property Act, 1882 governs property transactions\n• Ensure clear title through proper documentation\n• Registration under Indian Registration Act, 1908\n• Check for encumbrances via property search\n• Understand stamp duty requirements under Indian Stamp Act, 1899\n• Comply with local zoning and building regulations\n\nDISCLAIMER: This is general information. Consult a property lawyer for specific cases.");
        } else if (lowerInput.includes('employment') || lowerInput.includes('job')) {
          resolve("Indian employment law guidance:\n\n• Contract of employment under Indian Contract Act\n• Industrial disputes under Industrial Disputes Act, 1947\n• Minimum wages under Minimum Wages Act, 1948\n• Working conditions under Factories Act, 1948 and Shops & Establishments Acts\n• Provident Fund under Employees' Provident Fund Act, 1952\n• Maternity benefits under Maternity Benefit Act, 1961\n\nDISCLAIMER: Employment laws vary by state. Seek professional legal advice.");
        } else if (lowerInput.includes('family') || lowerInput.includes('divorce') || lowerInput.includes('marriage')) {
          resolve("Indian family law matters:\n\n• Hindu Marriage Act, 1955 for Hindus\n• Special Marriage Act, 1954 for inter-religion marriages\n• Divorce grounds: Adultery, cruelty, desertion, conversion, unsound mind\n• Alimony and child custody considerations\n• Property division principles\n• Legal procedures and documentation\n\nFamily disputes can be emotionally challenging. Consider mediation services for amicable resolutions.");
        } else if (lowerInput.includes('criminal') || lowerInput.includes('crime') || lowerInput.includes('offense')) {
          resolve("Indian criminal law basics:\n\n• Indian Penal Code, 1860 (IPC) - substantive law\n• Code of Criminal Procedure, 1973 (CrPC) - procedural law\n• Indian Evidence Act, 1872 - evidence law\n• Rights during arrest under CrPC\n• Bail procedures and conditions\n• Types of offenses (cognizable/non-cognizable)\n• Court procedures and timelines\n\nIf facing criminal charges, immediately consult a criminal defense lawyer.");
        } else if (lowerInput.includes('document') || lowerInput.includes('verify')) {
          resolve("Indian document verification checklist:\n\n1. Check authenticity of signatures and execution\n2. Verify proper stamping under Indian Stamp Act\n3. Confirm registration as per Registration Act\n4. Cross-check with original records\n5. Look for alterations or inconsistencies\n6. Verify witnesses and notarization\n7. Confirm legal validity of content\n\nFor important documents, consider professional legal verification.");
        } else if (lowerInput.includes('consumer') || lowerInput.includes('complaint')) {
          resolve("Indian consumer protection:\n\n• Consumer Protection Act, 2019\n• File complaint with District Consumer Disputes Redressal Commission\n• Three-tier quasi-judicial mechanism\n• Product liability provisions\n• E-commerce consumer protection\n• Unfair trade practices\n\nYou can file online at consumerhelpline.gov.in\n\nDISCLAIMER: This is general information. Consult a consumer lawyer for specific cases.");
        } else if (lowerInput.includes('gst') || lowerInput.includes('tax')) {
          resolve("Indian GST law essentials:\n\n• Goods and Services Tax (GST) - Indirect tax\n• Four GST slabs: 5%, 12%, 18%, 28%\n• GST registration threshold: ₹40 lakhs (goods), ₹20 lakhs (services)\n• Input tax credit mechanism\n• GST returns filing requirements\n• E-way bill for goods movement\n\nConsult a GST practitioner for compliance.");
        } else if (lowerInput.includes('article 21') || lowerInput.includes('right to life')) {
          resolve("Article 21 of the Indian Constitution:\n\nArticle 21 guarantees the right to life and personal liberty to all persons. It states that no person shall be deprived of his life or personal liberty except according to procedure established by law.\n\nKey aspects:\n• Fundamental right\n• Includes right to privacy (recognized by Supreme Court)\n• Right to live with human dignity\n• Right to livelihood\n• Right to health and medical care\n• Right to clean environment\n• Right to education (for children)\n\nThis is one of the most extensively interpreted articles by Indian courts.");
        } else {
          resolve("I can help you with various Indian legal topics:\n\n• Contract law (Indian Contract Act)\n• Property and real estate matters\n• Employment and labor issues\n• Family law (marriage, divorce)\n• Criminal law basics\n• Consumer protection\n• GST and taxation\n• Document verification\n• Constitutional law (like Article 21)\n\nPlease specify your legal query for detailed guidance.\n\nDISCLAIMER: I provide general information only. This is not legal advice. Always consult with qualified legal professionals for your specific situation.");
        }
      }, 1500);
    });
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleQuickQuestion = (question) => {
    setInputText(question);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 py-6">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-xl shadow-xl overflow-hidden flex flex-col h-[calc(100vh-120px)]">
          {/* Header */}
          <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center bg-gradient-to-r from-indigo-600 to-purple-600 text-white">
            <div className="flex items-center">
              <div className="bg-white p-2 rounded-lg mr-3">
                <svg className="h-6 w-6 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                </svg>
              </div>
              <h1 className="text-2xl font-bold">Indian Legal AI Assistant</h1>
            </div>
            <div className="flex items-center space-x-3">
              {/* Language Selector */}
              <select
                value={language}
                onChange={(e) => changeLanguage(e.target.value)}
                className="block pl-3 pr-10 py-2 text-base border border-white focus:outline-none focus:ring-2 focus:ring-white focus:border-white sm:text-sm rounded-md text-gray-700"
              >
                <option value="english">English</option>
                <option value="kannada">ಕನ್ನಡ</option>
                <option value="hindi">हिंदी</option>
              </select>

              <button
                onClick={() => navigate(user?.role === 'advocate' ? '/advocate/dashboard' : '/dashboard')}
                className="px-4 py-2 border border-white text-sm font-medium rounded-md text-white bg-transparent hover:bg-white hover:text-indigo-600 transition-colors"
              >
                Back to Dashboard
              </button>
            </div>
          </div>

          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto p-4 bg-gradient-to-b from-white to-blue-50">
            <div className="space-y-5 max-w-4xl mx-auto">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.sender === 'You' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-3xl px-5 py-3 rounded-2xl shadow-sm ${message.sender === 'You'
                      ? 'bg-indigo-500 text-white rounded-tr-none'
                      : 'bg-white border border-gray-200 text-gray-800 rounded-tl-none'
                      }`}
                  >
                    <div className="font-semibold text-xs mb-1 flex justify-between">
                      <span>{message.sender}</span>
                      <span className={`text-xs ${message.sender === 'You' ? 'text-indigo-200' : 'text-gray-500'}`}>
                        {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div className="text-sm whitespace-pre-wrap font-medium">
                      {message.text}
                    </div>
                  </div>
                </div>
              ))}

              {/* Streaming response */}
              {streamedResponse && (
                <div className="flex justify-start">
                  <div className="max-w-3xl px-5 py-3 rounded-2xl bg-white border border-gray-200 text-gray-800 rounded-tl-none shadow-sm">
                    <div className="font-semibold text-xs mb-1">AI Assistant</div>
                    <div className="text-sm whitespace-pre-wrap font-medium">
                      {streamedResponse}
                      <span className="inline-block w-2 h-4 bg-gray-800 ml-1 animate-pulse"></span>
                    </div>
                  </div>
                </div>
              )}

              {isLoading && !streamedResponse && (
                <div className="flex justify-start">
                  <div className="max-w-3xl px-5 py-3 rounded-2xl bg-white border border-gray-200 text-gray-800 rounded-tl-none shadow-sm">
                    <div className="font-semibold text-xs mb-1">AI Assistant</div>
                    <div className="flex items-center">
                      <div className="h-2 w-2 bg-indigo-500 rounded-full animate-bounce mr-1"></div>
                      <div className="h-2 w-2 bg-indigo-500 rounded-full animate-bounce mr-1" style={{ animationDelay: '0.2s' }}></div>
                      <div className="h-2 w-2 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </div>

          {/* Input Area */}
          <div className="p-4 border-t border-gray-200 bg-white">
            <div className="flex">
              <textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Type your Indian legal question here..."
                className="flex-1 px-4 py-3 border border-gray-300 rounded-l-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-none"
                rows="2"
              />
              <button
                onClick={handleSendMessage}
                disabled={!inputText.trim() || isLoading}
                className={`px-6 py-3 rounded-r-lg font-semibold flex items-center ${!inputText.trim() || isLoading
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  : 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white hover:from-indigo-700 hover:to-purple-700 focus:outline-none focus:ring-2 focus:ring-indigo-500'
                  }`}
              >
                <svg className="h-5 w-5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
                </svg>
                Send
              </button>
            </div>
            <div className="mt-2 text-xs text-gray-500 text-center">
              Powered by Groq AI • This is general information only, not legal advice
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIAssistancePage;