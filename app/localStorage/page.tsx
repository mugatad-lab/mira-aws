"use client";

import { useEffect, useRef } from 'react';

export default function LocalStoragePage() {
  const hasDownloaded = useRef(false);

  useEffect(() => {
    if (hasDownloaded.current) return;
    hasDownloaded.current = true;

    try {
      // Collect all localStorage data
      const localStorageData: Record<string, string> = {};
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key) {
          localStorageData[key] = localStorage.getItem(key) || '';
        }
      }
      
      // Create a blob with all localStorage data (single line)
      const blob = new Blob([JSON.stringify(localStorageData)], {
        type: 'application/json'
      });
      
      // Create download link
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'localStorage.json';
      
      // Trigger download
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // Clean up
      URL.revokeObjectURL(url);
      
    } catch (error) {
      console.error('Error downloading localStorage:', error);
    }
  }, []);

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      fontFamily: 'system-ui, -apple-system, sans-serif'
    }}>
      <div style={{
        background: 'white',
        borderRadius: '12px',
        padding: '2rem',
        boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
        textAlign: 'center',
        maxWidth: '400px',
        width: '90%'
      }}>
        <div style={{
          width: '60px',
          height: '60px',
          background: 'linear-gradient(135deg, #4CAF50, #45a049)',
          borderRadius: '50%',
          margin: '0 auto 1rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '24px',
          color: 'white'
        }}>
          ✓
        </div>
        <h2 style={{
          color: '#333',
          marginBottom: '0.5rem',
          fontSize: '1.5rem',
          fontWeight: '600'
        }}>
          Download Complete
        </h2>
        <p style={{
          color: '#666',
          marginBottom: '1.5rem',
          lineHeight: '1.5'
        }}>
          Your localStorage.json file has been downloaded successfully.
        </p>
        <div style={{
          background: '#f8f9fa',
          borderRadius: '8px',
          padding: '1rem',
          fontSize: '0.9rem',
          color: '#555',
          border: '1px solid #e9ecef',
          marginBottom: '1.5rem'
        }}>
          <strong>File:</strong> localStorage.json<br/>
          <strong>Source:</strong> Current localStorage
        </div>
        
        <div style={{
          background: 'linear-gradient(135deg, #e3f2fd, #f3e5f5)',
          borderRadius: '8px',
          padding: '1rem',
          fontSize: '0.9rem',
          color: '#333',
          border: '1px solid #bbdefb'
        }}>
          <div style={{ fontWeight: '600', marginBottom: '0.5rem', color: '#1976d2' }}>
            💡 Tip: Use this file for API verification
          </div>
          <div style={{ fontSize: '0.8rem', lineHeight: '1.4' }}>
            Upload this <code style={{ background: '#fff', padding: '2px 4px', borderRadius: '3px' }}>localStorage.json</code> file to the 
            <a href="/check/api-verification" style={{ color: '#1976d2', textDecoration: 'none', fontWeight: '500' }}>
              API Verification page
            </a> to test your verifiers.
          </div>
        </div>
      </div>
    </div>
  );
}
