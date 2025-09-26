'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { FeedbackMessage, FeedbackType } from '@/types/components';

/**
 * Props for individual notification component
 */
interface NotificationProps {
  message: FeedbackMessage;
  onDismiss: (id: string) => void;
}

/**
 * Props for the notification container
 */
interface FeedbackNotificationProps {
  messages: FeedbackMessage[];
  onDismiss: (id: string) => void;
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center';
  maxMessages?: number;
}

/**
 * Individual notification component
 */
const Notification: React.FC<NotificationProps> = ({ message, onDismiss }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  // Show notification with animation
  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 50);
    return () => clearTimeout(timer);
  }, []);

  // Auto-hide functionality
  useEffect(() => {
    if (message.autoHide && message.duration) {
      const timer = setTimeout(() => {
        handleDismiss();
      }, message.duration);
      return () => clearTimeout(timer);
    }
  }, [message.autoHide, message.duration]);

  const handleDismiss = useCallback(() => {
    setIsExiting(true);
    setTimeout(() => {
      onDismiss(message.id);
    }, 300); // Match animation duration
  }, [message.id, onDismiss]);

  const getIcon = (type: FeedbackType): string => {
    switch (type) {
      case 'success': return '✅';
      case 'error': return '❌';
      case 'warning': return '⚠️';
      case 'info': return 'ℹ️';
      default: return 'ℹ️';
    }
  };

  const getColorClasses = (type: FeedbackType): string => {
    switch (type) {
      case 'success':
        return 'bg-green-50 border-green-200 text-green-800';
      case 'error':
        return 'bg-red-50 border-red-200 text-red-800';
      case 'warning':
        return 'bg-yellow-50 border-yellow-200 text-yellow-800';
      case 'info':
        return 'bg-blue-50 border-blue-200 text-blue-800';
      default:
        return 'bg-gray-50 border-gray-200 text-gray-800';
    }
  };

  return (
    <div
      className={`
        notification-item
        ${getColorClasses(message.type)}
        ${isVisible ? 'notification-enter' : ''}
        ${isExiting ? 'notification-exit' : ''}
      `}
      role="alert"
      aria-live="polite"
    >
      <div className="notification-content">
        <div className="notification-header">
          <div className="notification-icon">
            {getIcon(message.type)}
          </div>
          <div className="notification-text">
            <h4 className="notification-title">{message.title}</h4>
            <p className="notification-message">{message.message}</p>
          </div>
          {message.dismissible && (
            <button
              onClick={handleDismiss}
              className="notification-close"
              aria-label="Dismiss notification"
              type="button"
            >
              ×
            </button>
          )}
        </div>
        
        {message.actions && message.actions.length > 0 && (
          <div className="notification-actions">
            {message.actions.map((action, index) => (
              <button
                key={index}
                onClick={() => {
                  action.action();
                  if (!action.primary) {
                    handleDismiss();
                  }
                }}
                className={`
                  notification-action
                  ${action.primary ? 'notification-action-primary' : 'notification-action-secondary'}
                `}
                type="button"
              >
                {action.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <style jsx>{`
        .notification-item {
          width: 100%;
          max-width: 400px;
          margin-bottom: 0.75rem;
          border: 1px solid;
          border-radius: 8px;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
          opacity: 0;
          transform: translateX(100%);
          transition: all 0.3s ease-out;
        }
        
        .notification-enter {
          opacity: 1;
          transform: translateX(0);
        }
        
        .notification-exit {
          opacity: 0;
          transform: translateX(100%);
        }
        
        .notification-content {
          padding: 1rem;
        }
        
        .notification-header {
          display: flex;
          align-items: flex-start;
          gap: 0.75rem;
        }
        
        .notification-icon {
          font-size: 1.25rem;
          flex-shrink: 0;
          margin-top: 0.125rem;
        }
        
        .notification-text {
          flex: 1;
          min-width: 0;
        }
        
        .notification-title {
          font-size: 0.875rem;
          font-weight: 600;
          margin: 0 0 0.25rem 0;
          line-height: 1.3;
        }
        
        .notification-message {
          font-size: 0.8rem;
          margin: 0;
          line-height: 1.4;
          opacity: 0.9;
        }
        
        .notification-close {
          background: none;
          border: none;
          font-size: 1.25rem;
          cursor: pointer;
          padding: 0;
          width: 24px;
          height: 24px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 4px;
          transition: background-color 0.2s ease;
          flex-shrink: 0;
        }
        
        .notification-close:hover {
          background-color: rgba(0, 0, 0, 0.1);
        }
        
        .notification-close:focus {
          outline: 2px solid currentColor;
          outline-offset: 2px;
        }
        
        .notification-actions {
          margin-top: 0.75rem;
          display: flex;
          gap: 0.5rem;
          flex-wrap: wrap;
        }
        
        .notification-action {
          padding: 0.375rem 0.75rem;
          border-radius: 4px;
          font-size: 0.75rem;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s ease;
          border: 1px solid transparent;
        }
        
        .notification-action-primary {
          background-color: currentColor;
          color: white;
        }
        
        .notification-action-primary:hover {
          opacity: 0.9;
        }
        
        .notification-action-secondary {
          background-color: transparent;
          color: currentColor;
          border-color: currentColor;
        }
        
        .notification-action-secondary:hover {
          background-color: rgba(0, 0, 0, 0.05);
        }
        
        .notification-action:focus {
          outline: 2px solid currentColor;
          outline-offset: 2px;
        }
        
        /* Responsive adjustments */
        @media (max-width: 480px) {
          .notification-item {
            max-width: 100%;
            margin-left: 0.5rem;
            margin-right: 0.5rem;
          }
          
          .notification-content {
            padding: 0.75rem;
          }
          
          .notification-actions {
            flex-direction: column;
          }
          
          .notification-action {
            width: 100%;
            justify-content: center;
          }
        }
        
        /* High contrast mode */
        @media (prefers-contrast: high) {
          .notification-item {
            border-width: 2px;
          }
          
          .notification-close:hover {
            background-color: rgba(0, 0, 0, 0.2);
          }
        }
        
        /* Reduced motion */
        @media (prefers-reduced-motion: reduce) {
          .notification-item {
            transition: opacity 0.2s ease;
          }
          
          .notification-enter {
            transform: none;
          }
          
          .notification-exit {
            transform: none;
          }
        }
      `}</style>
    </div>
  );
};

/**
 * Feedback notification container component
 */
export const FeedbackNotification: React.FC<FeedbackNotificationProps> = ({
  messages,
  onDismiss,
  position = 'top-right',
  maxMessages = 5
}) => {
  // Limit the number of visible messages
  const visibleMessages = messages.slice(0, maxMessages);

  if (visibleMessages.length === 0) {
    return null;
  }

  const getPositionClasses = (pos: string): string => {
    switch (pos) {
      case 'top-right':
        return 'top-4 right-4';
      case 'top-left':
        return 'top-4 left-4';
      case 'bottom-right':
        return 'bottom-4 right-4';
      case 'bottom-left':
        return 'bottom-4 left-4';
      case 'top-center':
        return 'top-4 left-1/2 transform -translate-x-1/2';
      default:
        return 'top-4 right-4';
    }
  };

  return (
    <div
      className={`
        notification-container
        ${getPositionClasses(position)}
      `}
      aria-label="Notifications"
    >
      {visibleMessages.map((message) => (
        <Notification
          key={message.id}
          message={message}
          onDismiss={onDismiss}
        />
      ))}

      <style jsx>{`
        .notification-container {
          position: fixed;
          z-index: 1000;
          pointer-events: none;
          max-width: 400px;
        }
        
        .notification-container > :global(.notification-item) {
          pointer-events: auto;
        }
        
        /* Responsive adjustments */
        @media (max-width: 480px) {
          .notification-container {
            left: 0 !important;
            right: 0 !important;
            top: 4px !important;
            transform: none !important;
            max-width: none;
            padding: 0 0.5rem;
          }
        }
      `}</style>
    </div>
  );
};

export default FeedbackNotification;