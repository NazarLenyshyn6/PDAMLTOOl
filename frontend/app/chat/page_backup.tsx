'use client';

import React, { useState, useRef, useCallback } from 'react';
import { Send, Bot, User, Copy, Check, ChevronDown, ChevronRight } from 'lucide-react';
import { apiEndpoints } from '@/lib/api';

interface Message {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  timestamp: string;
}

const ChatPage: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [copiedMessage, setCopiedMessage] = useState<string | null>(null);
  const [collapsedCodeBlocks, setCollapsedCodeBlocks] = useState<Set<string>>(new Set());
  const [expandedPythonBlocks, setExpandedPythonBlocks] = useState<Set<string>>(new Set());
  const [streamingMessage, setStreamingMessage] = useState('');
  const [currentStreamingMessageId, setCurrentStreamingMessageId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Debug mode for development - always enabled for streaming debugging
  const DEBUG_STREAMING = true;
  
  // Python code display limit (characters)
  const PYTHON_CODE_CHAR_LIMIT = 500;

  // Scroll to bottom of messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Use effect to scroll when messages change
  React.useEffect(() => {
    scrollToBottom();
  }, [messages, streamingMessage]);

  // Copy code to clipboard
  const copyToClipboard = (text: string, messageId?: string) => {
    navigator.clipboard.writeText(text);
    if (messageId) {
      setCopiedMessage(messageId);
      setTimeout(() => setCopiedMessage(null), 2000);
    } else {
      setCopiedCode(text);
      setTimeout(() => setCopiedCode(null), 2000);
    }
  };

  // Toggle code block collapse
  const toggleCodeBlock = (messageId: string, blockIndex: number) => {
    const codeId = `${messageId}-${blockIndex}`;
    setCollapsedCodeBlocks(prev => {
      const newSet = new Set(prev);
      if (newSet.has(codeId)) {
        newSet.delete(codeId);
      } else {
        newSet.add(codeId);
      }
      return newSet;
    });
  };

  // Toggle Python block expansion
  const togglePythonBlock = (messageId: string, blockIndex: number) => {
    const codeId = `${messageId}-${blockIndex}`;
    setExpandedPythonBlocks(prev => {
      const newSet = new Set(prev);
      if (newSet.has(codeId)) {
        newSet.delete(codeId);
      } else {
        newSet.add(codeId);
      }
      return newSet;
    });
  };

  // Parse and render message content with proper markdown support
  const renderMessageContent = (content: string, messageId: string) => {
    if (!content) return null;

    // Check if the message is currently streaming
    const isStreaming = messageId === currentStreamingMessageId;
    const displayContent = isStreaming && streamingMessage ? streamingMessage : content;

    // Split content by code blocks and inline code
    const parts = displayContent.split(/(```[\s\S]*?```|`[^`]+`)/g);
    
    return parts.map((part, index) => {
      // Check if this is a code block
      if (part.startsWith('```') && part.endsWith('```')) {
        const codeContent = part.slice(3, -3);
        const lines = codeContent.split('\n');
        const language = lines[0] || 'plaintext';
        const code = lines.slice(1).join('\n');
        const codeId = `${messageId}-${Math.floor(index / 2)}`;
        const isCollapsed = collapsedCodeBlocks.has(codeId);
        
        // Special handling for Python code blocks
        const isPython = language.toLowerCase() === 'python';
        const isLongPython = isPython && code.length > PYTHON_CODE_CHAR_LIMIT;
        const isExpanded = expandedPythonBlocks.has(codeId);
        
        // For Python blocks, show preview if long and not expanded
        const displayCode = isPython && isLongPython && !isExpanded
          ? code.substring(0, PYTHON_CODE_CHAR_LIMIT) + '...'
          : code;

        return (
          <div key={index} className="my-3">
            <div className="bg-gray-900/50 backdrop-blur-sm rounded-lg overflow-hidden border border-white/5">
              <div className="flex items-center justify-between px-4 py-2 bg-gray-800/50 border-b border-white/5">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => toggleCodeBlock(messageId, Math.floor(index / 2))}
                    className="flex items-center gap-1 text-xs text-gray-400 hover:text-white transition-colors"
                  >
                    {isCollapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    <span className="font-mono">{language}</span>
                  </button>
                  {isPython && isLongPython && (
                    <button
                      onClick={() => togglePythonBlock(messageId, Math.floor(index / 2))}
                      className="text-xs text-blue-400 hover:text-blue-300 transition-colors ml-2"
                    >
                      {isExpanded ? 'Show less' : 'Show more'}
                    </button>
                  )}
                </div>
                <button
                  onClick={() => copyToClipboard(code)}
                  className="p-1 hover:bg-white/10 rounded transition-colors"
                  title="Copy code"
                >
                  {copiedCode === code ? (
                    <Check className="w-4 h-4 text-green-400" />
                  ) : (
                    <Copy className="w-4 h-4 text-gray-400" />
                  )}
                </button>
              </div>
              {!isCollapsed && (
                <div className="relative">
                  <pre className="p-4 overflow-x-auto text-sm">
                    <code className={`language-${language} text-gray-300`}>
                      {displayCode}
                    </code>
                  </pre>
                  {isPython && isLongPython && !isExpanded && (
                    <div className="absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-gray-900/90 to-transparent pointer-events-none" />
                  )}
                </div>
              )}
            </div>
          </div>
        );
      }
      
      // Check if this is inline code
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code key={index} className="px-1.5 py-0.5 bg-gray-800/50 text-blue-400 rounded text-sm font-mono">
            {part.slice(1, -1)}
          </code>
        );
      }
      
      // Regular text - parse for other markdown elements
      return part.split('\n').map((line, lineIndex) => {
        // Headers
        if (line.startsWith('# ')) {
          return <h1 key={`${index}-${lineIndex}`} className="text-2xl font-bold mt-4 mb-2">{line.slice(2)}</h1>;
        }
        if (line.startsWith('## ')) {
          return <h2 key={`${index}-${lineIndex}`} className="text-xl font-bold mt-3 mb-2">{line.slice(3)}</h2>;
        }
        if (line.startsWith('### ')) {
          return <h3 key={`${index}-${lineIndex}`} className="text-lg font-bold mt-2 mb-1">{line.slice(4)}</h3>;
        }
        
        // Lists
        if (line.startsWith('- ') || line.startsWith('* ')) {
          return (
            <li key={`${index}-${lineIndex}`} className="ml-4 list-disc">
              {line.slice(2)}
            </li>
          );
        }
        
        // Numbered lists
        const numberedMatch = line.match(/^(\d+)\.\s(.+)/);
        if (numberedMatch) {
          return (
            <li key={`${index}-${lineIndex}`} className="ml-4 list-decimal">
              {numberedMatch[2]}
            </li>
          );
        }
        
        // Bold and italic
        let processedLine = line
          .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
          .replace(/\*(.+?)\*/g, '<em>$1</em>')
          .replace(/__(.+?)__/g, '<strong>$1</strong>')
          .replace(/_(.+?)_/g, '<em>$1</em>');
        
        // Regular paragraph
        if (line.trim()) {
          return (
            <p 
              key={`${index}-${lineIndex}`} 
              className="mb-2"
              dangerouslySetInnerHTML={{ __html: processedLine }}
            />
          );
        }
        
        return null;
      }).filter(Boolean);
    });
  };

  // Send message with streaming
  const sendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      content: inputMessage,
      role: 'user',
      timestamp: new Date().toISOString(),
    };

    const currentQuestion = inputMessage;
    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsLoading(true);
    setStreamingMessage('');

    // Create initial assistant message for streaming
    const assistantMessageId = (Date.now() + 1).toString();
    const initialAssistantMessage: Message = {
      id: assistantMessageId,
      content: '',
      role: 'assistant',
      timestamp: new Date().toISOString(),
    };
    setMessages(prev => [...prev, initialAssistantMessage]);

    try {
      console.log('🚀 Starting streaming request for question:', currentQuestion.substring(0, 50) + '...');
      if (DEBUG_STREAMING) {
        console.log('Starting streaming request to:', apiEndpoints.agentStream);
        console.log('Request body:', JSON.stringify({ question: currentQuestion }));
      }
      
      // Call the agent/stream endpoint with POST method and JSON body
      let response = await fetch(apiEndpoints.agentStream, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ question: currentQuestion }),
      });

      if (DEBUG_STREAMING) {
        console.log('Stream response status:', response.status, 'OK:', response.ok);
        console.log('Stream response headers:', Object.fromEntries(response.headers.entries()));
      }

      if (response.ok && response.body) {
        console.log('✅ Streaming response received, starting to read chunks...');
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let fullContent = '';
        let chunkCount = 0;

        try {
          let currentMessageId = assistantMessageId;
          let currentContent = '';
          let partialLine = ''; // Buffer for incomplete lines
          
          while (true) {
            const { done, value } = await reader.read();
            if (done) {
              console.log(`✅ Streaming completed. Total chunks: ${chunkCount}, Final content length: ${fullContent.length}`);
              setCurrentStreamingMessageId(null);
              
              // Auto-collapse all Python code blocks when execution finishes
              setExpandedPythonBlocks(new Set());
              
              // Use a timeout to ensure the final message updates are processed
              setTimeout(() => {
                setCollapsedCodeBlocks(prev => {
                  const newSet = new Set(prev);
                  // Find all Python code blocks in the final content and collapse them
                  if (currentContent.includes('```python')) {
                    const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g;
                    let match;
                    let blockIndex = 0;
                    while ((match = codeBlockRegex.exec(currentContent)) !== null) {
                      if (match[1] && match[1].toLowerCase() === 'python') {
                        const codeId = `${currentMessageId}-${blockIndex}`;
                        newSet.add(codeId);
                      }
                      blockIndex++;
                    }
                  }
                  return newSet;
                });
              }, 100);
              
              break;
            }
            
            const chunk = decoder.decode(value, { stream: true });
            chunkCount++;
            
            // Combine with any partial line from previous chunk
            const lines = (partialLine + chunk).split('\n');
            
            // Keep the last line as partial if chunk doesn't end with newline
            partialLine = lines[lines.length - 1];
            const completeLines = lines.slice(0, -1);
            
            for (const line of completeLines) {
              if (line.trim()) {
                if (line.startsWith('data: ')) {
                  const data = line.slice(6).trim();
                  
                  if (data === '[DONE]') {
                    console.log('📍 Received [DONE] signal');
                    continue;
                  }
                  
                  if (data) {
                    try {
                      // Try to parse as JSON first
                      const parsed = JSON.parse(data);
                      if (parsed.content) {
                        currentContent += parsed.content;
                        fullContent += parsed.content;
                      }
                    } catch {
                      // If not JSON, treat as plain text
                      currentContent += data;
                      fullContent += data;
                    }
                    
                    // Update the streaming message
                    setStreamingMessage(currentContent);
                    setCurrentStreamingMessageId(currentMessageId);
                    
                    // Update the actual message in the messages array
                    setMessages(prev => prev.map(msg => 
                      msg.id === currentMessageId
                        ? { ...msg, content: currentContent }
                        : msg
                    ));
                  }
                }
              }
            }
            
            // Process any remaining partial line if it's complete data
            if (partialLine && !partialLine.startsWith('data: ')) {
              // This might be content without the SSE format
              currentContent += partialLine;
              fullContent += partialLine;
              setStreamingMessage(currentContent);
              setMessages(prev => prev.map(msg => 
                msg.id === currentMessageId
                  ? { ...msg, content: currentContent }
                  : msg
              ));
              partialLine = '';
            }
          }
        } catch (error) {
          console.error('❌ Error reading stream:', error);
          setMessages(prev => prev.map(msg =>
            msg.id === assistantMessageId
              ? { ...msg, content: 'Error: Failed to read response stream. Please try again.' }
              : msg
          ));
        }
      } else {
        // Fallback to non-streaming response
        console.warn('⚠️ Streaming not available, falling back to regular response');
        const text = await response.text();
        setMessages(prev => prev.map(msg =>
          msg.id === assistantMessageId
            ? { ...msg, content: text || 'No response received' }
            : msg
        ));
      }
    } catch (error) {
      console.error('❌ Error sending message:', error);
      setMessages(prev => prev.map(msg =>
        msg.id === assistantMessageId
          ? { ...msg, content: 'Error: Failed to send message. Please try again.' }
          : msg
      ));
    } finally {
      setIsLoading(false);
      setStreamingMessage('');
      setCurrentStreamingMessageId(null);
    }
  };

  return (
    <div className="h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 text-white flex">
      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="bg-black/50 backdrop-blur-sm border-b border-white/10 px-6 py-4">
          <h1 className="text-xl font-semibold">AI Chat Assistant</h1>
        </div>

        {/* Messages Container */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {messages.length === 0 ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <Bot className="w-16 h-16 mx-auto mb-4 text-gray-600" />
                <h2 className="text-2xl font-bold mb-2">Start a Conversation</h2>
                <p className="text-gray-400">Type a message below to begin chatting with the AI assistant</p>
              </div>
            </div>
          ) : (
            <div className="max-w-4xl mx-auto space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex gap-3 ${
                    message.role === 'assistant' ? 'justify-start' : 'justify-end'
                  }`}
                >
                  <div
                    className={`flex gap-3 max-w-[80%] ${
                      message.role === 'assistant' ? 'flex-row' : 'flex-row-reverse'
                    }`}
                  >
                    <div className="flex-shrink-0">
                      {message.role === 'assistant' ? (
                        <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center">
                          <Bot className="w-5 h-5 text-white" />
                        </div>
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-gradient-to-r from-green-500 to-teal-500 flex items-center justify-center">
                          <User className="w-5 h-5 text-white" />
                        </div>
                      )}
                    </div>
                    <div
                      className={`rounded-lg px-4 py-3 ${
                        message.role === 'assistant'
                          ? 'bg-gray-800/50 backdrop-blur-sm border border-white/5'
                          : 'bg-gradient-to-r from-blue-600 to-purple-600'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <span className="text-xs text-gray-400">
                          {new Date(message.timestamp).toLocaleTimeString()}
                        </span>
                        <button
                          onClick={() => copyToClipboard(message.content, message.id)}
                          className="p-1 hover:bg-white/10 rounded transition-colors"
                          title="Copy message"
                        >
                          {copiedMessage === message.id ? (
                            <Check className="w-3 h-3 text-green-400" />
                          ) : (
                            <Copy className="w-3 h-3 text-gray-400" />
                          )}
                        </button>
                      </div>
                      <div className="prose prose-invert max-w-none">
                        {renderMessageContent(message.content, message.id)}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              {isLoading && streamingMessage === '' && (
                <div className="flex gap-3 justify-start">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center">
                    <Bot className="w-5 h-5 text-white" />
                  </div>
                  <div className="bg-gray-800/50 backdrop-blur-sm border border-white/5 rounded-lg px-4 py-3">
                    <div className="flex space-x-2">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="border-t border-white/10 bg-black/50 backdrop-blur-sm px-6 py-4">
          <div className="max-w-4xl mx-auto">
            <div className="flex gap-3">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder="Type your message..."
                className="flex-1 bg-gray-800/50 backdrop-blur-sm border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 transition-colors"
                disabled={isLoading}
              />
              <button
                onClick={sendMessage}
                disabled={!inputMessage.trim() || isLoading}
                className={`px-6 py-3 rounded-lg font-medium transition-all ${
                  !inputMessage.trim() || isLoading
                    ? 'bg-gray-700 text-gray-400 cursor-not-allowed'
                    : 'bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:from-blue-500 hover:to-purple-500'
                }`}
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatPage;