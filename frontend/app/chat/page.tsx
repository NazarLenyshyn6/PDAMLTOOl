'use client';

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Send, Plus, Copy, Check, ChevronDown, ChevronRight } from 'lucide-react';
import { apiEndpoints } from '@/lib/api';

interface Message {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  timestamp: string;
}

interface ParsedContent {
  type: 'text' | 'code' | 'streaming-code' | 'image';
  content: string;
  language?: string;
}

const ChatPage: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedCodeIds, setCopiedCodeIds] = useState<Set<string>>(new Set());
  const [collapsedCodeBlocks, setCollapsedCodeBlocks] = useState<Set<string>>(new Set());
  const [streamingContent, setStreamingContent] = useState('');
  const [currentStreamingMessageId, setCurrentStreamingMessageId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const streamAccumulatorRef = useRef<string>('');

  const PYTHON_CODE_COLLAPSE_THRESHOLD = 500;

  const [isUserScrolling, setIsUserScrolling] = useState(false);
  const [lastScrollPosition, setLastScrollPosition] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    if (!isUserScrolling) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, streamingContent]);

  const handleScroll = () => {
    if (!containerRef.current) return;
    
    const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
    const isAtBottom = scrollHeight - scrollTop - clientHeight < 100;
    
    if (!isAtBottom && scrollTop < lastScrollPosition) {
      setIsUserScrolling(true);
    } else if (isAtBottom) {
      setIsUserScrolling(false);
    }
    
    setLastScrollPosition(scrollTop);
  };

  const copyToClipboard = async (text: string, codeId: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedCodeIds(prev => new Set(prev).add(codeId));
    setTimeout(() => {
      setCopiedCodeIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(codeId);
        return newSet;
      });
    }, 2000);
  };

  const toggleCodeBlock = (blockId: string) => {
    setCollapsedCodeBlocks(prev => {
      const newSet = new Set(prev);
      if (newSet.has(blockId)) {
        newSet.delete(blockId);
      } else {
        newSet.add(blockId);
      }
      return newSet;
    });
  };

  const parseMessageContent = useCallback((content: string): ParsedContent[] => {
    const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g;
    const parts: ParsedContent[] = [];
    let lastIndex = 0;
    let match;

    while ((match = codeBlockRegex.exec(content)) !== null) {
      if (match.index > lastIndex) {
        parts.push({
          type: 'text',
          content: content.slice(lastIndex, match.index)
        });
      }
      
      const language = match[1] || 'plaintext';
      parts.push({
        type: 'code',
        language: language,
        content: match[2]
      });
      
      lastIndex = match.index + match[0].length;
    }
    
    if (lastIndex < content.length) {
      parts.push({
        type: 'text',
        content: content.slice(lastIndex)
      });
    }
    
    return parts;
  }, []);

  const parseStreamingContent = useCallback((content: string): ParsedContent[] => {
    const normalized = content
      .replace(/\u00A0/g, ' ')
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n');

    const codeBlockRegex = /```(\w+)?\n([\s\S]*?)(?:```|$)/g;
    const parts: ParsedContent[] = [];
    let lastIndex = 0;
    let match;
    let hasUnclosedBlock = false;

    while ((match = codeBlockRegex.exec(normalized)) !== null) {
      if (match.index > lastIndex) {
        parts.push({
          type: 'text',
          content: normalized.slice(lastIndex, match.index)
        });
      }
      
      const language = match[1] || 'plaintext';
      const isComplete = match[0].endsWith('```');
      
      parts.push({
        type: isComplete ? 'code' : 'streaming-code',
        language: language,
        content: match[2]
      });
      
      if (!isComplete) {
        hasUnclosedBlock = true;
      }
      
      lastIndex = match.index + match[0].length;
    }
    
    if (lastIndex < normalized.length && !hasUnclosedBlock) {
      parts.push({
        type: 'text',
        content: normalized.slice(lastIndex)
      });
    }
    
    return parts;
  }, []);

  const parseInlineFormatting = useCallback((text: string): React.ReactNode => {
    if (!text) return null;
    
    const parts: React.ReactNode[] = [];
    let remaining = text;
    let key = 0;

    // Improved regex to handle bold text with spaces and special characters
    const boldRegex = /(\*\*[^*]+\*\*|__[^_]+__)/g;
    const segments = remaining.split(boldRegex);
    
    segments.forEach((segment) => {
      if (!segment) return;
      
      if (segment.startsWith('**') && segment.endsWith('**')) {
        // Bold with **
        const content = segment.slice(2, -2);
        parts.push(<strong key={`bold-${key++}`} className="font-semibold text-gray-900">{content}</strong>);
      } else if (segment.startsWith('__') && segment.endsWith('__')) {
        // Bold with __
        const content = segment.slice(2, -2);
        parts.push(<strong key={`bold-${key++}`} className="font-semibold text-gray-900">{content}</strong>);
      } else {
        // Process italic text in non-bold segments
        const italicRegex = /(\*[^*]+\*|_[^_\s][^_]*_)/g;
        const italicSegments = segment.split(italicRegex);
        
        italicSegments.forEach((subSegment) => {
          if (!subSegment) return;
          
          if (subSegment.startsWith('*') && subSegment.endsWith('*') && subSegment.length > 2) {
            // Italic with *
            const content = subSegment.slice(1, -1);
            parts.push(<em key={`italic-${key++}`} className="italic text-gray-800">{content}</em>);
          } else if (subSegment.startsWith('_') && subSegment.endsWith('_') && subSegment.length > 2) {
            // Italic with _
            const content = subSegment.slice(1, -1);
            parts.push(<em key={`italic-${key++}`} className="italic text-gray-800">{content}</em>);
          } else {
            // Regular text
            parts.push(subSegment);
          }
        });
      }
    });

    return parts.length > 0 ? <>{parts}</> : text;
  }, []);

  const renderMarkdownText = useCallback((text: string): React.ReactNode => {
    const lines = text.split('\n');
    const elements: React.ReactNode[] = [];
    let inList = false;
    let listItems: React.ReactNode[] = [];
    let listType: 'bullet' | 'numbered' | null = null;

    const flushList = () => {
      if (listItems.length > 0) {
        if (listType === 'bullet') {
          elements.push(
            <ul key={`list-${elements.length}`} className="my-2">
              {listItems}
            </ul>
          );
        } else {
          elements.push(
            <ol key={`list-${elements.length}`} className="my-2">
              {listItems}
            </ol>
          );
        }
        listItems = [];
        listType = null;
        inList = false;
      }
    };

    lines.forEach((line, index) => {
      // Check for separator line (three or more underscores or dashes)
      if (line.match(/^[_-]{3,}$/)) {
        flushList();
        elements.push(
          <div key={index} className="my-8 -mx-6 sm:-mx-12">
            <div className="h-px bg-gray-200" />
          </div>
        );
        return;
      }
      
      if (!line.trim()) {
        flushList();
        return;
      }

      // Headers
      const headerMatch = line.match(/^(#{1,6})\s*(.+)$/);
      if (headerMatch) {
        flushList();
        const level = headerMatch[1].length;
        const content = headerMatch[2];
        const styles = [
          'text-2xl font-bold text-gray-900 mt-6 mb-4',
          'text-xl font-bold text-gray-900 mt-5 mb-3',
          'text-lg font-semibold text-gray-900 mt-4 mb-3',
          'text-base font-semibold text-gray-900 mt-4 mb-2',
          'text-sm font-semibold text-gray-900 mt-3 mb-2',
          'text-sm font-medium text-gray-900 mt-3 mb-2'
        ];
        const HeaderTag = `h${level}` as keyof JSX.IntrinsicElements;
        elements.push(
          <HeaderTag key={index} className={styles[level - 1]}>
            {parseInlineFormatting(content)}
          </HeaderTag>
        );
        return;
      }

      // Bullet lists
      const bulletMatch = line.match(/^[-*+]\s+(.+)$/);
      if (bulletMatch) {
        if (listType !== 'bullet') {
          flushList();
          listType = 'bullet';
          inList = true;
        }
        listItems.push(
          <li key={index} className="flex items-start ml-4 mb-2">
            <span className="text-gray-500 mr-3 mt-1 flex-shrink-0">•</span>
            <span className="text-gray-800 leading-relaxed">{parseInlineFormatting(bulletMatch[1])}</span>
          </li>
        );
        return;
      }

      // Numbered lists
      const numberedMatch = line.match(/^(\d+)\.\s+(.+)$/);
      if (numberedMatch) {
        if (listType !== 'numbered') {
          flushList();
          listType = 'numbered';
          inList = true;
        }
        listItems.push(
          <li key={index} className="flex items-start ml-4 mb-2">
            <span className="text-gray-500 mr-3 mt-1 flex-shrink-0 font-medium">{numberedMatch[1]}.</span>
            <span className="text-gray-800 leading-relaxed">{parseInlineFormatting(numberedMatch[2])}</span>
          </li>
        );
        return;
      }

      // Tables
      if (line.includes('|') && lines[index + 1]?.includes('|') && lines[index + 1]?.includes('-')) {
        flushList();
        const headerCells = line.split('|').filter(cell => cell.trim());
        const separatorLine = lines[index + 1];
        const bodyLines = [];
        let i = index + 2;
        while (i < lines.length && lines[i]?.includes('|')) {
          bodyLines.push(lines[i]);
          i++;
        }
        
        if (headerCells.length >= 2 && bodyLines.length > 0) {
          elements.push(
            <div key={index} className="my-6 overflow-x-auto">
              <table className="min-w-full bg-white border border-gray-200 rounded-lg shadow-sm">
                <thead className="bg-gray-50">
                  <tr>
                    {headerCells.map((cell, i) => (
                      <th key={i} className="px-4 py-3 text-left text-sm font-semibold text-gray-900 border-b border-gray-200">
                        {parseInlineFormatting(cell.trim())}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {bodyLines.map((bodyLine, rowIndex) => {
                    const cells = bodyLine.split('|').filter(cell => cell.trim());
                    return (
                      <tr key={rowIndex} className={rowIndex % 2 === 0 ? 'bg-white' : 'bg-gray-50 hover:bg-gray-100'}>
                        {cells.map((cell, cellIndex) => (
                          <td key={cellIndex} className="px-4 py-3 text-sm text-gray-800 border-b border-gray-100">
                            {parseInlineFormatting(cell.trim())}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          );
          lines.splice(index + 1, bodyLines.length + 1);
          return;
        }
      }

      // Images
      const imageMatch = line.match(/^!\[([^\]]*)\]\(data:image\/[^;]+;base64,([^)]+)\)$/);
      if (imageMatch) {
        flushList();
        const altText = imageMatch[1];
        const base64Data = imageMatch[2];
        elements.push(
          <div key={index} className="my-6">
            <img
              src={`data:image/png;base64,${base64Data}`}
              alt={altText}
              className="w-full max-h-[600px] min-h-[400px] rounded-lg shadow-lg border border-gray-200"
              style={{ objectFit: 'contain' }}
            />
          </div>
        );
        return;
      }

      // Regular paragraph
      flushList();
      elements.push(
        <p key={index} className="mb-2">
          {parseInlineFormatting(line)}
        </p>
      );
    });

    flushList();
    return elements;
  }, [parseInlineFormatting]);

  const renderCodeBlock = useCallback((
    code: string,
    language: string,
    messageId: string,
    blockIndex: number,
    isStreaming: boolean = false
  ): React.ReactNode => {
    const blockId = `${messageId}-${blockIndex}`;
    const isPython = language.toLowerCase() === 'python' || language.toLowerCase() === 'py';
    const shouldAutoCollapse = isPython && code.length > PYTHON_CODE_COLLAPSE_THRESHOLD;
    
    // Python blocks are collapsed by default unless explicitly expanded
    const isCollapsed = isPython ? 
      !collapsedCodeBlocks.has(`${blockId}-expanded`) : 
      collapsedCodeBlocks.has(blockId);
    
    const displayCode = isCollapsed && isPython && code.length > PYTHON_CODE_COLLAPSE_THRESHOLD
      ? code.substring(0, PYTHON_CODE_COLLAPSE_THRESHOLD) + '...'
      : code;
    
    // Calculate line count for Python code
    const lineCount = isPython ? code.split('\n').length : 0;

    return (
      <div key={blockId} className="group relative my-4 overflow-visible">
        <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200">
          <div className="flex items-center justify-between px-4 py-2 bg-gray-50 border-b border-gray-200">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-gray-600 uppercase tracking-wider">
                {language}
              </span>
              {isPython && lineCount > 0 && (
                <span className="text-xs text-gray-500">
                  ({lineCount} {lineCount === 1 ? 'line' : 'lines'})
                </span>
              )}
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => copyToClipboard(code, blockId)}
                className="text-gray-500 hover:text-gray-800 transition-colors p-1"
              >
                {copiedCodeIds.has(blockId) ? (
                  <Check className="w-4 h-4 text-green-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
              {isPython && (
                <button
                  onClick={() => {
                    setCollapsedCodeBlocks(prev => {
                      const newSet = new Set(prev);
                      const expandedKey = `${blockId}-expanded`;
                      if (newSet.has(expandedKey)) {
                        newSet.delete(expandedKey);
                      } else {
                        newSet.add(expandedKey);
                      }
                      return newSet;
                    });
                  }}
                  className="text-gray-500 hover:text-gray-800 transition-colors p-1"
                >
                  {isCollapsed ? (
                    <ChevronRight className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>
              )}
            </div>
          </div>
          {!isCollapsed && (
            <div className="overflow-x-auto relative bg-gray-50">
              <pre className="text-sm leading-relaxed">
                <code className="block px-4 py-3 text-gray-700 font-mono">
                  {displayCode}
                  {isStreaming && <span className="animate-pulse">|</span>}
                </code>
              </pre>
              {isCollapsed && isPython && code.length > PYTHON_CODE_COLLAPSE_THRESHOLD && (
                <div className="absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-gray-50 to-transparent pointer-events-none" />
              )}
            </div>
          )}
        </div>
      </div>
    );
  }, [collapsedCodeBlocks, copiedCodeIds]);

  const renderMessage = useCallback((message: Message): React.ReactNode => {
    const isStreaming = message.id === currentStreamingMessageId;
    // Always prefer the message content over streaming content
    const content = message.content || (isStreaming ? streamingContent : '');
    
    if (!content) {
      // Don't show loading dot here - it's handled in the main render
      return null;
    }

    const parts = isStreaming ? parseStreamingContent(content) : parseMessageContent(content);
    let codeBlockIndex = 0;

    return parts.map((part, index) => {
      if (part.type === 'code' || part.type === 'streaming-code') {
        const block = renderCodeBlock(
          part.content,
          part.language || 'plaintext',
          message.id,
          codeBlockIndex++,
          part.type === 'streaming-code'
        );
        return block;
      }

      if (part.type === 'image') {
        return (
          <div key={index} className="my-6">
            <img
              src={part.content}
              alt="Generated Image"
              className="w-full max-h-[600px] min-h-[400px] rounded-lg shadow-lg border border-gray-200"
              style={{ objectFit: 'contain' }}
            />
          </div>
        );
      }

      return (
        <div key={index}>
          {renderMarkdownText(part.content)}
        </div>
      );
    });
  }, [currentStreamingMessageId, streamingContent, parseStreamingContent, parseMessageContent, renderCodeBlock, renderMarkdownText]);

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
    setStreamingContent('');
    streamAccumulatorRef.current = '';

    const assistantMessageId = (Date.now() + 1).toString();
    const initialAssistantMessage: Message = {
      id: assistantMessageId,
      content: '',
      role: 'assistant',
      timestamp: new Date().toISOString(),
    };
    setMessages(prev => [...prev, initialAssistantMessage]);
    setCurrentStreamingMessageId(assistantMessageId);

    try {
      const response = await fetch(apiEndpoints.agentStream, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ question: currentQuestion }),
      });

      if (response.ok && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          buffer += chunk;
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6).trim();
              if (data === '[DONE]') continue;

              try {
                const parsed = JSON.parse(data);
                
                if (parsed.type === 'text' && parsed.data) {
                  streamAccumulatorRef.current += parsed.data;
                } else if (parsed.type === 'image' && parsed.data) {
                  const imageMarkdown = `\n![Generated Image](${parsed.data})\n`;
                  streamAccumulatorRef.current += imageMarkdown;
                }

                // Update immediately without debouncing
                setStreamingContent(streamAccumulatorRef.current);
                setMessages(prev => prev.map(msg =>
                  msg.id === assistantMessageId
                    ? { ...msg, content: streamAccumulatorRef.current }
                    : msg
                ));
              } catch (e) {
                if (data) {
                  streamAccumulatorRef.current += data;
                  setStreamingContent(streamAccumulatorRef.current);
                  setMessages(prev => prev.map(msg =>
                    msg.id === assistantMessageId
                      ? { ...msg, content: streamAccumulatorRef.current }
                      : msg
                  ));
                }
              }
            }
          }
        }

        // Ensure final message is persisted
        if (streamAccumulatorRef.current) {
          setMessages(prev => prev.map(msg =>
            msg.id === assistantMessageId
              ? { ...msg, content: streamAccumulatorRef.current }
              : msg
          ));
        }
      }
    } catch (error) {
      console.error('Error sending message:', error);
      setMessages(prev => prev.map(msg =>
        msg.id === assistantMessageId
          ? { ...msg, content: 'Error: Failed to send message. Please try again.' }
          : msg
      ));
    } finally {
      setIsLoading(false);
      setStreamingContent('');
      setCurrentStreamingMessageId(null);
      // Reset accumulator for next message
      setTimeout(() => {
        streamAccumulatorRef.current = '';
      }, 100);
    }
  };

  const startNewChat = () => {
    setMessages([]);
    setStreamingContent('');
    streamAccumulatorRef.current = '';
  };

  return (
    <div className="h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <div className="bg-white shadow-md border-b border-gray-100 px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between">
        <h1 className="text-lg sm:text-xl font-semibold text-gray-800">AI Assistant</h1>
        <button
          onClick={startNewChat}
          className="bg-gray-700 hover:bg-gray-800 text-white px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg transition-colors flex items-center gap-1 sm:gap-2 text-sm sm:text-base"
        >
          <Plus className="w-4 h-4" />
          New Chat
        </button>
      </div>

      {/* Messages Container */}
      <div 
        ref={containerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-3 sm:px-4 py-4 sm:py-6">
        <div className="max-w-4xl mx-auto">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`${message.role === 'user' ? 'mb-6' : 'mb-8'} flex ${
                message.role === 'user' ? 'justify-end' : 'justify-start'
              } animate-fade-in`}
            >
              {message.role === 'user' ? (
                <div className="max-w-[85%] sm:max-w-2xl">
                  <div className="bg-white text-gray-700 rounded-2xl px-3 sm:px-5 py-2.5 sm:py-3.5 shadow-lg hover:shadow-xl border border-gray-100 text-sm sm:text-base leading-relaxed font-medium">
                    {message.content}
                  </div>
                  <div className="text-xs text-gray-500 mt-2 text-right font-medium">
                    {new Date(message.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              ) : (
                <div className="max-w-full sm:max-w-4xl w-full">
                  <div className="px-3 sm:px-6 py-2 sm:py-3 text-sm sm:text-base leading-[1.7] text-gray-800 font-normal text-left">
                    {renderMessage(message)}
                  </div>
                </div>
              )}
            </div>
          ))}
          
          {isLoading && messages.length > 0 && !streamingContent && (
            <div className="flex justify-start mb-8 animate-slide-in">
              <div className="px-3 sm:px-6 py-2 sm:py-3">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" />
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Area */}
      <div className="border-t border-gray-200 bg-white px-3 sm:px-6 py-3 sm:py-4">
        <div className="max-w-4xl mx-auto">
          <div className="relative">
            <textarea
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="Type your message here..."
              className="w-full bg-white border border-gray-200 rounded-xl px-3 sm:px-4 py-2 sm:py-3 pr-20 sm:pr-24 text-sm sm:text-base text-gray-800 placeholder-gray-400 focus:outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-200 transition-all resize-none"
              rows={1}
              style={{ minHeight: '48px', maxHeight: '200px' }}
              disabled={isLoading}
            />
            
            <button
              onClick={sendMessage}
              disabled={!inputMessage.trim() || isLoading}
              className={`absolute right-2 bottom-2 rounded-xl px-3 sm:px-4 py-1.5 sm:py-2 text-sm sm:text-base transition-all ${
                !inputMessage.trim() || isLoading
                  ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  : 'bg-gray-700 text-white hover:bg-gray-800'
              }`}
            >
              <Send className="w-3 h-3 sm:w-4 sm:h-4 inline mr-1 sm:mr-2" />
              Send
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatPage;