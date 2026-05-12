'use client';

import React, { useState, useEffect } from 'react';
import { ToastProvider, useToastNotifications } from '@/contexts/ToastContext';
import { FormWithNotifications } from '@/components/ui/FormWithNotifications';
import { useEventBus, useFormSubmissionEvents } from '@/hooks/useEventBus';

// Demo component that shows notification system
function NotificationDemo() {
  const { success, error, warning, info } = useToastNotifications();
  const { on } = useEventBus();
  const [eventLog, setEventLog] = useState<string[]>([]);

  // Listen to form submission events
  useEffect(() => {
    const cleanup = on('form_submitted', (event) => {
      const log = `Form submitted: ${event.data.formName} at ${new Date(event.timestamp).toLocaleTimeString()}`;
      setEventLog(prev => [log, ...prev.slice(0, 4)]); // Keep last 5 events
      
      // Show additional notification for demo
      success('Event Triggered', `Form "${event.data.formName}" submission event received`);
    });

    return cleanup;
  }, [on, success]);

  // Listen to form validation events
  useEffect(() => {
    const cleanup = on('form_validated', (event) => {
      const log = `Form validation: ${event.data.formName} with ${event.data.validationErrors.length} errors`;
      setEventLog(prev => [log, ...prev.slice(0, 4)]);
    });

    return cleanup;
  }, [on]);

  // Listen to form error events
  useEffect(() => {
    const cleanup = on('form_error', (event) => {
      const log = `Form error: ${event.data.formName} - ${event.data.error}`;
      setEventLog(prev => [log, ...prev.slice(0, 4)]);
    });

    return cleanup;
  }, [on]);

  const sampleFormFields = [
    {
      name: 'name',
      label: 'Full Name',
      type: 'text' as const,
      required: true,
      placeholder: 'Enter your full name',
    },
    {
      name: 'email',
      label: 'Email Address',
      type: 'email' as const,
      required: true,
      placeholder: 'you@example.com',
    },
    {
      name: 'message',
      label: 'Message',
      type: 'textarea' as const,
      required: false,
      placeholder: 'Enter your message here...',
    },
  ];

  const triggerManualNotifications = () => {
    success('Manual Success', 'This is a manually triggered success notification');
    
    setTimeout(() => {
      warning('Manual Warning', 'This is a manually triggered warning notification');
    }, 1000);
    
    setTimeout(() => {
      error('Manual Error', 'This is a manually triggered error notification');
    }, 2000);
    
    setTimeout(() => {
      info('Manual Info', 'This is a manually triggered info notification');
    }, 3000);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-gray-900">Event-Based Notifications</h1>
              <span className="ml-3 px-2 py-1 text-xs font-medium bg-purple-100 text-purple-800 rounded-full">
                Demo
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Info Section */}
        <div className="bg-purple-50 border border-purple-200 rounded-md p-4 mb-8">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-purple-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-purple-800">Event-Based Notification System</h3>
              <div className="mt-2 text-sm text-purple-700">
                <p>This demo showcases an event-driven notification system with toast notifications and form submission triggers.</p>
                <ul className="list-disc list-inside mt-2 space-y-1">
                  <li><strong>Form Submission Events:</strong> Automatic notifications when forms are submitted</li>
                  <li><strong>Toast Notifications:</strong> Success, error, warning, and info messages</li>
                  <li><strong>Event Bus:</strong> Decoupled event handling system</li>
                  <li><strong>Real-time Updates:</strong> Instant feedback for user actions</li>
                  <li><strong>Persistent Options:</strong> Configurable duration, position, and behavior</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Form Demo */}
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Form Submission Demo</h2>
            <FormWithNotifications
              title="Contact Form"
              description="Fill out this form to see event-based notifications in action."
              fields={sampleFormFields}
              onSubmit={async (data) => {
                // Simulate API call
                await new Promise(resolve => setTimeout(resolve, 1000));
                console.log('Form submitted with data:', data);
              }}
              userId="demo-user"
            />
          </div>

          {/* Event Log */}
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Event Log</h2>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <div className="mb-4">
                <button
                  onClick={triggerManualNotifications}
                  className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  Trigger Manual Notifications
                </button>
              </div>
              
              <div className="space-y-2">
                <h3 className="text-sm font-medium text-gray-700 mb-2">Recent Events:</h3>
                {eventLog.length === 0 ? (
                  <p className="text-sm text-gray-500 italic">No events yet. Submit the form or click the button above to see events.</p>
                ) : (
                  eventLog.map((log, index) => (
                    <div key={index} className="text-sm p-2 bg-gray-50 rounded border border-gray-200">
                      {log}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Feature Cards */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center mb-4">
              <div className="flex-shrink-0 bg-green-100 rounded-md p-3">
                <svg className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="ml-3 text-lg font-medium text-gray-900">Event-Driven</h3>
            </div>
            <p className="text-sm text-gray-600">
              Decoupled event system that automatically triggers notifications based on user actions and system events.
            </p>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center mb-4">
              <div className="flex-shrink-0 bg-blue-100 rounded-md p-3">
                <svg className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
              </div>
              <h3 className="ml-3 text-lg font-medium text-gray-900">Toast Notifications</h3>
            </div>
            <p className="text-sm text-gray-600">
              Beautiful, non-intrusive toast notifications with customizable positions, durations, and animations.
            </p>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center mb-4">
              <div className="flex-shrink-0 bg-purple-100 rounded-md p-3">
                <svg className="h-6 w-6 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                </svg>
              </div>
              <h3 className="ml-3 text-lg font-medium text-gray-900">Real-time Events</h3>
            </div>
            <p className="text-sm text-gray-600">
              Instant event handling and notification delivery with support for multiple event types and handlers.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="text-center text-sm text-gray-500">
            <p>Event-Based Notification System - Config-Driven App Generator</p>
            <p className="mt-1">Real-time notifications driven by user events</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function NotificationsPage() {
  return (
    <ToastProvider>
      <NotificationDemo />
    </ToastProvider>
  );
}
