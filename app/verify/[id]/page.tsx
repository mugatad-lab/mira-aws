"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { runVerifier, VerifierResult as DriverVerifierResult } from "@/verifiers/driver";
import { initialState, loadAppState } from "@/hooks/use-app-state";

interface VerifierResult {
  id: number;
  status: "running" | "success" | "error" | "not_found";
  message: string;
  timestamp: string;
  executionTime?: number;
  error?: string;
  differenceSummary?: {
    entity: string;
    count: number;
    types: {
      missing: number;
      extra: number;
      different: number;
      id_mismatch: number;
    };
    examples: string[];
  }[];
  overallStatus?: 'identical' | 'minor_differences' | 'significant_differences' | 'major_differences';
  differenceReport?: string;
}

export default function VerifyVerifierPage() {
  const params = useParams();
  const verifierId = parseInt(params.id as string);
  const [result, setResult] = useState<VerifierResult | null>(null);
  const [isRunning, setIsRunning] = useState(true);

  useEffect(() => {
    if (isNaN(verifierId)) {
      setResult({
        id: 0,
        status: "error",
        message: "Invalid verifier ID",
        timestamp: new Date().toISOString(),
        error: "Invalid verifier ID provided in URL"
      });
      setIsRunning(false);
      return;
    }

    // Small delay to show loading state
    const timer = setTimeout(() => {
      runVerifierAutomatically();
    }, 100);

    return () => clearTimeout(timer);
  }, [verifierId]);

  const runVerifierAutomatically = async () => {
    if (isNaN(verifierId)) return;

    setIsRunning(true);
    const startTime = Date.now();

    // Create initial running state
    const initialResult: VerifierResult = {
      id: verifierId,
      status: "running",
      message: "Starting verifier execution...",
      timestamp: new Date().toISOString(),
    };

    setResult(initialResult);

    try {
      // Get current state from localStorage (user's current state)
      const currentState = loadAppState() ?? initialState;
      
      console.log('🔍 VERIFY PAGE: Running verifier with states:', {
        initialTicketCount: initialState.jiraState.tickets.length,
        currentTicketCount: currentState.jiraState.tickets.length,
        verifierId: verifierId,
        storedState: !!currentState
      });
      
      // Use clean initial state vs current localStorage state
      const driverResult: DriverVerifierResult = await runVerifier(verifierId, initialState, currentState);
      const executionTime = Date.now() - startTime;

      // Update the result based on the driver result
      const finalResult: VerifierResult = {
        id: verifierId,
        status: driverResult.verifierFound 
          ? (driverResult.success ? "success" : "error")
          : "not_found",
        message: driverResult.verifierFound
          ? (driverResult.success
              ? `Verifier ${verifierId} passed successfully`
              : `Verifier ${verifierId} failed`)
          : `Verifier ${verifierId} not found. Please check if the verifier file exists.`,
        executionTime,
        error: driverResult.error,
        differenceReport: driverResult.differenceReport,
        timestamp: new Date().toISOString(),
      };

      setResult(finalResult);

      // Log the result to file via API
      await logVerifierResult(finalResult);
    } catch (error) {
      const executionTime = Date.now() - startTime;

      const errorResult: VerifierResult = {
        id: verifierId,
        status: "error",
        message: `Error running verifier ${verifierId}: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
        executionTime,
        error: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      };

      setResult(errorResult);

      // Log the error
      await logVerifierResult(errorResult);
    } finally {
      setIsRunning(false);
    }
  };

  const getStatusIcon = (status: VerifierResult["status"]) => {
    switch (status) {
      case "running":
        return <span className="text-blue-500 animate-spin">⏳</span>;
      case "success":
        return <span className="text-green-500">✅</span>;
      case "error":
        return <span className="text-red-500">❌</span>;
      case "not_found":
        return <span className="text-orange-500">⚠️</span>;
    }
  };

  const getStatusBadge = (status: VerifierResult["status"]) => {
    switch (status) {
      case "running":
        return <Badge className="bg-blue-500">Running</Badge>;
      case "success":
        return <Badge className="bg-green-500">Passed</Badge>;
      case "error":
        return <Badge className="bg-red-500">Failed</Badge>;
      case "not_found":
        return <Badge className="bg-orange-500">Not Found</Badge>;
    }
  };

  const getOverallStatusBadge = (status: VerifierResult["overallStatus"]) => {
    switch (status) {
      case "identical":
        return <Badge className="bg-green-500">Identical</Badge>;
      case "minor_differences":
        return <Badge className="bg-yellow-500">Minor Differences</Badge>;
      case "significant_differences":
        return <Badge className="bg-orange-500">Significant Differences</Badge>;
      case "major_differences":
        return <Badge className="bg-red-500">Major Differences</Badge>;
      default:
        return null;
    }
  };

  const renderDifferenceSummary = (summary: VerifierResult["differenceSummary"]) => {
    if (!summary || summary.length === 0) {
      return null;
    }

    return (
      <div className="mt-3 space-y-2">
        <h4 className="text-sm font-medium text-gray-700">Difference Summary:</h4>
        {summary.map((entity, index) => (
          <div key={index} className="border-l-2 border-gray-200 pl-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium capitalize">{entity.entity}</span>
              <span className="text-xs text-gray-500">{entity.count} differences</span>
            </div>
            <div className="text-xs text-gray-600 mt-1">
              <span className="mr-2">Missing: {entity.types.missing}</span>
              <span className="mr-2">Extra: {entity.types.extra}</span>
              <span className="mr-2">Different: {entity.types.different}</span>
              <span>ID Mismatch: {entity.types.id_mismatch}</span>
            </div>
            {entity.examples.length > 0 && (
              <div className="mt-2">
                <div className="text-xs text-gray-500 mb-1">Examples:</div>
                {entity.examples.map((example, exIndex) => (
                  <div key={exIndex} className="text-xs text-gray-600 bg-gray-50 p-1 rounded mb-1">
                    {example}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    );
  };

  const renderDifferenceReport = (report: string) => {
    if (!report) {
      return null;
    }

    return (
      <div className="mt-3">
        <h4 className="text-sm font-medium text-gray-700 mb-2">Difference Report:</h4>
        <div className="bg-gray-50 p-3 rounded text-sm font-mono whitespace-pre-wrap text-gray-700 max-h-96 overflow-y-auto">
          {report}
        </div>
      </div>
    );
  };

  if (isNaN(verifierId)) {
    return (
      <div className="container mx-auto p-6 max-w-4xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Invalid Verifier ID</h1>
          <p className="text-gray-600">The verifier ID provided in the URL is not valid.</p>
        </div>

        <Card className="border-2 border-red-200 bg-red-50">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-lg">
                ❌ Invalid Verifier ID
              </CardTitle>
              <Button
                onClick={() => window.history.back()}
                variant="outline"
                className="flex items-center gap-2"
                size="sm"
              >
                ← Go Back
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="border rounded-lg p-6 bg-white">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                  <div className="text-3xl">
                    <span className="text-red-500">⚠️</span>
                  </div>
                  <div>
                    <span className="font-bold text-xl text-red-800">
                      Invalid Verifier ID
                    </span>
                    <div className="flex gap-2 mt-1">
                      <Badge className="bg-red-500">Error</Badge>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm text-gray-500">Detected at</div>
                  <div className="font-medium">
                    {new Date().toLocaleTimeString()}
                  </div>
                </div>
              </div>
              
              <div className="mb-6">
                <p className="text-lg text-gray-700 mb-3 font-medium">
                  The verifier ID "{params.id}" is not a valid number.
                </p>
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-red-600">⚠️</span>
                    <span className="font-semibold text-red-800">Error Details:</span>
                  </div>
                  <p className="text-red-700">
                    The URL parameter "{params.id}" could not be parsed as a valid verifier ID. 
                    Verifier IDs must be numeric values (e.g., 1, 11, 55).
                  </p>
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-blue-600">💡</span>
                  <span className="font-semibold text-blue-800">How to fix:</span>
                </div>
                <ul className="text-blue-700 text-sm space-y-1">
                  <li>• Use a valid numeric verifier ID in the URL (e.g., /verify/1)</li>
                  <li>• Navigate back to the main verify page to select a verifier</li>
                  <li>• Ensure the URL follows the pattern: /verify/[number]</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Verifier {verifierId}</h1>
        <p className="text-gray-600">
          {isRunning ? "Running verifier..." : "Verifier execution completed"}
        </p>
      </div>

      {isRunning && !result && (
        <Card className="mb-6 border-blue-200 bg-blue-50">
          <CardContent className="text-center py-16">
            <div className="flex flex-col items-center justify-center gap-4">
              <div className="relative">
                <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-200 border-t-blue-600"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-2xl">⚡</span>
                </div>
              </div>
              <div className="text-center">
                <h2 className="text-2xl font-bold text-blue-800 mb-2">Running Verifier {verifierId}</h2>
                <p className="text-blue-600 text-lg">Please wait while the verifier executes...</p>
                <div className="mt-4 flex items-center justify-center gap-2 text-blue-500">
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {result && (
        <Card className={`border-2 ${
          result.status === 'success' ? 'border-green-200 bg-green-50' :
          result.status === 'error' ? 'border-red-200 bg-red-50' :
          result.status === 'not_found' ? 'border-orange-200 bg-orange-50' :
          'border-gray-200'
        }`}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-lg">
                📄 Verifier {result.id} Result
              </CardTitle>
              <div className="flex gap-2">
                <Button
                  onClick={runVerifierAutomatically}
                  disabled={isRunning}
                  className="flex items-center gap-2"
                  size="sm"
                >
                  🔄 Rerun
                </Button>
                <Button
                  onClick={() => window.history.back()}
                  variant="outline"
                  className="flex items-center gap-2"
                  size="sm"
                >
                  ← Back
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="border rounded-lg p-6 bg-white">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                  <div className="text-3xl">
                    {getStatusIcon(result.status)}
                  </div>
                  <div>
                    <span className="font-bold text-xl">
                      Verifier {result.id}
                    </span>
                    <div className="flex gap-2 mt-1">
                      {getStatusBadge(result.status)}
                      {result.overallStatus && getOverallStatusBadge(result.overallStatus)}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm text-gray-500">Executed at</div>
                  <div className="font-medium">
                    {new Date(result.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              </div>
              
              <div className="mb-6">
                <p className="text-lg text-gray-700 mb-3 font-medium">
                  {result.message}
                </p>
                {result.error && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-red-600">⚠️</span>
                      <span className="font-semibold text-red-800">Error Details:</span>
                    </div>
                    <p className="text-red-700">{result.error}</p>
                  </div>
                )}
                {result.executionTime && (
                  <div className="inline-flex items-center gap-2 bg-gray-100 px-3 py-2 rounded-full text-sm text-gray-700">
                    <span>⏱️</span>
                    <span className="font-medium">Execution time: {result.executionTime}ms</span>
                  </div>
                )}
              </div>

              {result.differenceSummary && renderDifferenceSummary(result.differenceSummary)}
              {result.differenceReport && renderDifferenceReport(result.differenceReport)}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// Function to log verifier results via API
async function logVerifierResult(result: VerifierResult) {
  try {
    const response = await fetch("/api/verifier/log", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        verifierId: result.id,
        status: result.status,
        message: result.message,
        timestamp: result.timestamp,
        executionTime: result.executionTime,
        error: result.error,
      }),
    });

    if (!response.ok) {
      throw new Error(`Failed to log result: ${response.statusText}`);
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error(data.message || "Failed to log result");
    }
  } catch (error) {
    console.error("Failed to log verifier result:", error);
  }
}
