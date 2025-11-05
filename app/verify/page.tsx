"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useRouter } from "next/navigation";
import { useAppState } from "@/hooks/use-app-state";

// Verifier data with ID and prompt
const verifiers = [
  {
    "id": 2,
    "prompt": "Move the \"Login throws IP Banned Error\" ticket from TODO to In Progress"
  },
  {
    "id": 4,
    "prompt": "Create a subtask 'Code Review for Login Screen Design' under the existing task 'Login Screen Design' for code review, assign it to John Doe"
  },
  {
    "id": 7,
    "prompt": "Create a bug named \"Update Database Port in Deployment Scripts\", assigned to John Doe, and link it to the task \"Internal Server Error in Vendor Pages\" using the link type \"blocks\"."
  },
  {
    "id": 9,
    "prompt": "Clone the ticket \"Clone – Update API for v2\" to create a new issue with the summary \"Clone – Update API Endpoint for v2\". Assign the cloned issue to Jane Smith and save it."
  },
  {
    "id": 11,
    "prompt": "Create a form of type task with the summary 'Optimize Database Queries' and the description 'Review and improve slow database queries to enhance application performance.'"
  },
  {
    "id": 12,
    "prompt": "Create an epic form with a new custom field named \"Business Impact\". Set the field type to Dropdown and include the options High, Medium, and Low. Add the field to the form."
  },
  {
    "id": 55,
    "prompt": "Create a new project named 'Customer Analytics Portal'. Create a team named 'Data Engineering' and add 4 members: 'Emily Carter', 'Liam Johnson', 'Sophia Patel', and 'Michael Brown'. Make six relevant starting tickets-tasks for this project ('Set up data ingestion pipeline', 'Design database schema', 'Implement authentication module', 'Create dashboard wireframes', 'Integrate third-party analytics API', 'Write unit tests for ETL jobs') and assign them to team members - ( Tickets 1,.5 to Emily, 2,6 to Liam, 3 to Sophia and 4 to Michael)"
  },
  {
    "id": 56,
    "prompt": "Search for the bug ticket \"Internal Server Error in Vendor Pages\", create a new related bug ticket \"Update Database Port in Deployment Scripts\" assigned to Emily Carter, and link it to the first using link type \"blocks\". Change the priority level of both tickets to \"Highest\". Mention the \"Frontend\" team in comments section of both tickets to request QA review as \"@Frontend - please review these linked bugs for QA verification\"."
  },
  {
    "id": 60,
    "prompt": "Create a new team named Data Integrators for a cross-project analytics initiative. Add two members, Emily Carter and Liam Johnson, who currently work in different projects. Assign them to three high-priority tickets: Implement user authentication and Login page design to Emily Carter, and Design OTP Screen to Liam Johnson. Tag the team in a comment \"@Data Integrators\" on each of these tickets to notify them of the change."
  },
  {
    "id": 61,
    "prompt": "First, create a new column named \"UAT Ready\", followed by creating another column named \"Blocked\". Open the bug \"Profile Picture Upload Failure\" and change its priority to High. Once updated, move \"Profile Picture Upload Failure\" from the \"Bugs\" column to the \"Blocked\" column. Next, move the ticket \"Login Page Not Loading\" (which is Medium priority) from the \"Bugs\" column to the \"UAT Ready\" column and return to boards view"
  },
  {
    "id": 84,
    "prompt": "Assign the task \"Login page design\" to John Doe, Attach the file \"login_screen.png\" to the task \"Login page design\" to provide additional context, Update the status of the task \"Login page design\" from \"To Do\" to \"In-progress\" and Mention \"@John Doe\" in the comments of the task \"Login page design\""
  },
  {
    "id": 87,
    "prompt": "Create a subtask 'Code Review for Login Screen Design' under the existing task 'Login Screen Design' for code review, assign it to John Doe and add the task 'Login Screen Design' to the sprint 'SCRUM Sprint 2' on the backlog view page."
  },
  {
    "id": 91,
    "prompt": "Create two tasks named \"Demo prep\" and \"Big query setup\" and assign them to John Doe while the board filters are set to \"In Progress\" status and \"High\" priority. Leave the filter applied."
  },
  {
    "id": 101,
    "prompt": "On calendar tab click select date 22 August 2025 and create the ticket 'Designing' to 'John Doe' and mention '@John Doe' in comments section"
  }
];

export default function VerifyPage() {
  const [verifierId, setVerifierId] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const router = useRouter();
  const { dispatch } = useAppState();

  const handleNavigateToVerifier = () => {
    if (!verifierId.trim()) {
      alert("Please enter a verifier ID");
      return;
    }

    const id = parseInt(verifierId);
    if (isNaN(id)) {
      alert("Please enter a valid number");
      return;
    }

    router.push(`/verify/${id}`);
  };

  const handleQuickNavigate = (id: number) => {
    router.push(`/verify/${id}`);
  };

  const handleResetState = () => {
    if (confirm("Are you sure you want to reset the application state? This will clear all current data and return to the initial state.")) {
      // Clear localStorage and reload the page to reset state
      localStorage.removeItem('appState');
      window.location.reload();
    }
  };

  // Filter verifiers based on search term (search by ID or prompt)
  const filteredVerifiers = verifiers.filter(verifier => 
    verifier.id.toString().includes(searchTerm) ||
    verifier.prompt.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
          Task Verifier Hub
        </h1>
        <p className="text-gray-600 text-lg mb-4">
          Browse and run verifiers from the list below. Each verifier contains a specific task to be completed.
        </p>
        <Button
          onClick={handleResetState}
          variant="outline"
          className="bg-red-50 border-red-200 text-red-700 hover:bg-red-100 hover:border-red-300 transition-colors"
        >
          🔄 Reset Application State
        </Button>
      </div>

      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="text-xl">Navigate to Verifier</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 items-end">
            <div className="flex-1">
              <label
                htmlFor="verifierId"
                className="block text-sm font-medium mb-2 text-gray-700"
              >
                Verifier ID
              </label>
              <Input
                id="verifierId"
                type="text"
                placeholder="Enter verifier ID (e.g., 1, 11, 55)"
                value={verifierId}
                onChange={(e) => setVerifierId(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === "Enter") {
                    handleNavigateToVerifier();
                  }
                }}
                className="text-lg"
              />
            </div>
            <Button
              onClick={handleNavigateToVerifier}
              disabled={!verifierId.trim()}
              className="flex items-center gap-2 px-6 py-2"
              size="lg"
            >
              🚀 Go to Verifier
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-xl">Verifier List</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-4">
            <Input
              type="text"
              placeholder="Search by verifier ID or prompt..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-md"
            />
          </div>
          
          <div className="space-y-3">
            {filteredVerifiers.map((verifier) => (
              <div
                key={verifier.id}
                className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 hover:shadow-sm transition-all duration-200"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <Badge variant="outline" className="font-mono text-sm">
                        ID: {verifier.id}
                      </Badge>
                    </div>
                    <p className="text-gray-700 text-sm leading-relaxed">
                      {verifier.prompt}
                    </p>
                  </div>
                  <Button
                    onClick={() => handleQuickNavigate(verifier.id)}
                    className="flex-shrink-0 bg-blue-600 hover:bg-blue-700 text-white"
                    size="sm"
                  >
                    Run Verifier
                  </Button>
                </div>
              </div>
            ))}
          </div>
          
          <div className="mt-4 text-center text-sm text-gray-500">
            {searchTerm ? `Showing ${filteredVerifiers.length} verifiers` : `Total ${verifiers.length} verifiers available`}
          </div>
        </CardContent>
      </Card>



      <Card className="mt-6 bg-gray-50 border-gray-200">
        <CardHeader>
          <CardTitle className="text-gray-800 flex items-center gap-2">
            ℹ️ Information
          </CardTitle>
        </CardHeader>
        <CardContent className="text-gray-700">
          <p className="text-sm">
            <strong>Note:</strong> To reset the application state, use the reset button above. 
            Verifiers compare the current localStorage state against the initial state.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
