"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Download, Upload, CheckCircle, XCircle, AlertCircle } from "lucide-react";

interface VerificationResult {
  'task-id': string;
  'result': 'passed' | 'failed';
}

export default function ApiVerificationPage() {
  const [taskId, setTaskId] = useState("");
  const [localStorageData, setLocalStorageData] = useState("");
  const [uploadedFileName, setUploadedFileName] = useState("");
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setUploadedFileName(file.name);
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result as string;
        setLocalStorageData(content);
      };
      reader.readAsText(file);
    }
  };

  const downloadLocalStorage = () => {
    // Open the localStorage download endpoint in a new tab
    window.open('/localStorage', '_blank');
  };

  const verifyTask = async () => {
    if (!taskId.trim()) {
      setError("Please enter a task ID");
      return;
    }

    if (!localStorageData.trim()) {
      setError("Please provide localStorage data");
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      // Create a temporary file for curl
      const blob = new Blob([localStorageData], { type: 'application/json' });
      const file = new File([blob], 'localStorage.json', { type: 'application/json' });
      
      // Create FormData for the curl command
      const formData = new FormData();
      formData.append('taskId', taskId.trim());
      formData.append('localStorageData', file);

      // Show the curl command being executed
      const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
      const curlCommand = `curl -X POST ${baseUrl}/api/verify \\
  -F "taskId=${taskId.trim()}" \\
  -F "localStorageData=@localStorage.json"`;
      
      console.log('🔍 Executing curl command:', curlCommand);

      // Execute the curl command via fetch (simulating curl behavior)
      const response = await fetch('/api/verify', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
          API Verification
        </h1>
        <p className="text-gray-600 text-lg">
          Test your verifiers using the API endpoint with real localStorage data.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Instructions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="w-5 h-5" />
              How to Use
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <h4 className="font-semibold">Step 1: Download Current State</h4>
              <p className="text-sm text-gray-600">
                After completing a task in the application, download the appState:
              </p>
              <Button onClick={downloadLocalStorage} variant="outline" size="sm">
                <Download className="w-4 h-4 mr-2" />
                Download appState
              </Button>
            </div>
           
           <div className="space-y-2">
             <h4 className="font-semibold">Step 2: Enter Task ID</h4>
             <p className="text-sm text-gray-600">
               Enter the task ID you want to verify (e.g., VERIFIER-5)
             </p>
           </div>

           <div className="space-y-2">
             <h4 className="font-semibold">Step 3: Upload Data</h4>
             <p className="text-sm text-gray-600">
               Upload the downloaded localStorage.json file or paste the JSON content
             </p>
           </div>

           <div className="space-y-2">
             <h4 className="font-semibold">Step 4: Verify</h4>
             <p className="text-sm text-gray-600">
               Click "Verify Task" to test your verifier
             </p>
           </div>

            <div className="bg-blue-50 p-3 rounded-lg">
              <h5 className="font-semibold text-blue-800 mb-2">Example cURL Request:</h5>
              <code className="text-xs text-blue-700 block whitespace-pre-wrap">
{`curl -X POST ${typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'}/api/verify \\
  -F "taskId=VERIFIER-5" \\
  -F "localStorageData=@localStorage.json"`}
              </code>
            </div>
          </CardContent>
        </Card>

        {/* Verification Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5" />
              Verify Task
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="taskId">Task ID</Label>
              <Input
                id="taskId"
                placeholder="e.g., VERIFIER-5"
                value={taskId}
                onChange={(e) => setTaskId(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="localStorageData">LocalStorage Data</Label>
              <div className="space-y-2">
                <Input
                  type="file"
                  accept=".json"
                  onChange={handleFileUpload}
                  className="text-sm"
                />
                <p className="text-xs text-gray-500">Or paste JSON content below:</p>
                <Textarea
                  id="localStorageData"
                  placeholder="Paste your appState JSON here..."
                  value={localStorageData}
                  onChange={(e) => setLocalStorageData(e.target.value)}
                  rows={8}
                  className="font-mono text-xs"
                />
              </div>
            </div>

            <Button 
              onClick={verifyTask} 
              disabled={isLoading || !taskId.trim() || !localStorageData.trim()}
              className="w-full"
            >
              {isLoading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Verifying...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Verify Task
                </>
              )}
            </Button>

            {error && (
              <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                <XCircle className="w-4 h-4 text-red-500" />
                <span className="text-red-700 text-sm">{error}</span>
              </div>
            )}

            {isLoading && (
              <div className="flex items-center justify-center p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                  <span className="text-blue-700 font-medium">Verifying task...</span>
                </div>
              </div>
            )}

            {result && (
              <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                {result.result === 'passed' ? (
                  <CheckCircle className="w-4 h-4 text-green-500" />
                ) : (
                  <XCircle className="w-4 h-4 text-red-500" />
                )}
                <span className={`text-sm font-medium ${
                  result.result === 'passed' ? 'text-green-700' : 'text-red-700'
                }`}>
                  {result.result === 'passed' ? 'Verification Passed' : 'Verification Failed'}
                </span>
              </div>
            )}
          </CardContent>
        </Card>

      </div>

      {/* Curl Command & Results Card - Full Width */}
      {result && (
        <Card className="mt-8">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {result.result === 'passed' ? (
                  <CheckCircle className="w-5 h-5 text-green-500" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-500" />
                )}
                API Execution Results
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Curl Command Section */}
              <div className="bg-gray-900 p-4 rounded-lg border border-gray-700">
                <div className="flex items-center gap-2 mb-3">
                  <div className="flex gap-1">
                    <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                    <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  </div>
                  <span className="text-gray-400 text-sm font-mono">Terminal</span>
                </div>
                 <div className="text-green-400 font-mono text-sm">
                   <div className="mb-1">
                     <span className="text-gray-500">$</span> curl -X POST {typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'}/api/verify \
                   </div>
                   <div className="ml-4 mb-1">
                     -F "taskId=<span className="text-yellow-300">${result['task-id']}</span>" \
                   </div>
                                      <div className="ml-4">
                      -F "localStorageData=@<span className="text-cyan-300">{uploadedFileName || 'localStorage.json'}</span>"
                    </div>
                 </div>
              </div>

                             {/* Result Summary */}
               <div className="bg-gray-50 p-3 rounded-lg">
                 <h5 className="font-semibold text-gray-800 mb-2">Result Summary:</h5>
                 <div className="space-y-1 text-sm">
                   <div><strong>Task ID:</strong> {result['task-id']}</div>
                   <div><strong>Result:</strong> 
                     <Badge 
                       variant={result.result === 'passed' ? 'default' : 'destructive'}
                       className="ml-2"
                     >
                       {result.result}
                     </Badge>
                   </div>
                 </div>
               </div>

            </CardContent>
          </Card>
        )}

      {/* API Documentation */}
      <Card className="mt-8">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5" />
            API Documentation
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h4 className="font-semibold mb-2">Endpoint: POST /api/verify</h4>
            <p className="text-sm text-gray-600 mb-3">
              Verify a task by comparing the current application state with the expected verifier behavior.
            </p>
          </div>

          <div>
            <h5 className="font-semibold mb-2">Request Format</h5>
            <div className="bg-gray-50 p-3 rounded-lg">
              <p className="text-sm font-mono mb-2">Content-Type: multipart/form-data</p>
              <div className="space-y-1 text-sm">
                <div><strong>taskId:</strong> string (e.g., "VERIFIER-5")</div>
                <div><strong>localStorageData:</strong> file (localStorage.json)</div>
              </div>
            </div>
          </div>

          <div>
            <h5 className="font-semibold mb-2">Response Format</h5>
            <div className="bg-gray-50 p-3 rounded-lg">
              <p className="text-sm font-mono mb-2">Content-Type: application/json</p>
              <div className="space-y-2">
                <div>
                  <strong>Success Response:</strong>
                  <pre className="text-xs bg-white p-2 rounded mt-1 border">
{`{
  "task-id": "VERIFIER-5",
  "result": "passed"
}`}
                  </pre>
                </div>
                <div>
                  <strong>Failed Response:</strong>
                  <pre className="text-xs bg-white p-2 rounded mt-1 border">
{`{
  "task-id": "VERIFIER-5", 
  "result": "failed"
}`}
                  </pre>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h5 className="font-semibold mb-2">Example Usage</h5>
             <div>
               <strong>cURL:</strong>
               <pre className="text-xs bg-gray-100 p-2 rounded mt-1 overflow-x-auto">
{`curl -X POST ${typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'}/api/verify \\
  -F "taskId=VERIFIER-5" \\
  -F "localStorageData=@localStorage.json"`}
               </pre>
             </div>
          </div>

          <div>
            <h5 className="font-semibold mb-2">Error Handling</h5>
            <div className="bg-red-50 p-3 rounded-lg">
              <p className="text-sm text-red-700">
                If the task ID is invalid or the localStorage data is malformed, 
                the API will return a 400 Bad Request status with error details.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
