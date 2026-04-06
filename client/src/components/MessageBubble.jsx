import React from 'react';
import { formatDistanceToNow } from 'date-fns';

export default function MessageBubble({ message, isOwn }) {
  const isAI = message.isAI || message.username === 'AI Assistant';

  return (
    <div className={`flex gap-2 ${isOwn ? 'flex-row-reverse' : 'flex-row'} items-end`}>
      <div
        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
          isAI ? 'bg-purple-600' : isOwn ? 'bg-indigo-600' : 'bg-gray-600'
        }`}
      >
        {isAI ? '🤖' : (message.username?.[0] || '?').toUpperCase()}
      </div>

      <div className={`max-w-xs lg:max-w-md ${isOwn ? 'items-end' : 'items-start'} flex flex-col`}>
        {!isOwn && (
          <span className="text-xs text-gray-400 mb-1 px-1">
            {isAI ? 'AI Assistant' : message.username}
          </span>
        )}
        <div
          className={`px-4 py-2 rounded-2xl text-sm ${
            isAI
              ? 'bg-purple-900/50 border border-purple-700 text-purple-100'
              : isOwn
              ? 'bg-indigo-600 text-white rounded-br-sm'
              : 'bg-gray-700 text-gray-100 rounded-bl-sm'
          }`}
        >
          {message.content}
        </div>
        <span className="text-xs text-gray-500 mt-1 px-1">
          {formatDistanceToNow(new Date(message.created_at), { addSuffix: true })}
        </span>
      </div>
    </div>
  );
}
