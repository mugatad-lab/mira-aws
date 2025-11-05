import { AppState } from '../hooks/types';

/**
 * Verifier function type definition
 */
type VerifierFunction = (initialState: AppState, currentState: AppState) => Promise<{ success: boolean; differenceReport?: string }> | { success: boolean; differenceReport?: string };

/**
 * Result type for verifier execution
 */
export interface VerifierResult {
    success: boolean;
    verifierFound: boolean;
    error?: string;
    differenceReport?: string; // User-friendly difference report
}

/**
 * Driver function that executes verifier scripts
 * @param verifierNumber - The number of the verifier to execute (e.g., 1, 21, 22, etc.)
 * @param initialState - The initial app state to compare against
 * @param currentState - The current app state to verify against
 * @returns Promise<VerifierResult> - Result indicating success, verifier found status, and any error
 */
export async function runVerifier(verifierNumber: number, initialState: AppState, currentState: AppState): Promise<VerifierResult> {
    try {
        console.log(`🔍 Running verifier_${verifierNumber}...`);
        console.log(`📊 Initial state tickets: ${initialState.jiraState.tickets.length}`);
        console.log(`📊 Current state tickets: ${currentState.jiraState.tickets.length}`);

        // Dynamically import the verifier script
        const verifierModule = await import(`./scripts/verifier_${verifierNumber}`);
        const verifierFunction: VerifierFunction = verifierModule[`verifier_${verifierNumber}`];

        if (!verifierFunction) {
            console.error(`❌ Verifier function 'verifier_${verifierNumber}' not found in module`);
            console.log('Available exports:', Object.keys(verifierModule));
            return {
                success: false,
                verifierFound: false,
                error: `Verifier function 'verifier_${verifierNumber}' not found in module. Available exports: ${Object.keys(verifierModule).join(', ')}`
            };
        }

        // Validate state structures before running verifier
        if (!initialState.jiraState || !currentState.jiraState) {
            console.error('❌ Invalid state structure: missing jiraState');
            return {
                success: false,
                verifierFound: true,
                error: 'Invalid state structure: missing jiraState'
            };
        }

        // Execute the verifier function
        console.log(`⚡ Executing verifier function...`);
        const result = await verifierFunction(initialState, currentState);

        console.log(`✅ Verifier ${verifierNumber} completed: ${result.success ? 'PASSED' : 'FAILED'}`);
        if (!result.success && result.differenceReport) {
            console.log(`📝 Difference report:\n${result.differenceReport}`);
        }

        return {
            success: result.success,
            verifierFound: true,
            differenceReport: result.differenceReport
        };

    } catch (error) {
        console.error(`❌ Error running verifier_${verifierNumber}:`, error);
        console.error('Stack trace:', error instanceof Error ? error.stack : 'No stack trace available');
        return {
            success: false,
            verifierFound: false,
            error: error instanceof Error ? `${error.message}\n\nStack: ${error.stack}` : 'Unknown error occurred'
        };
    }
} 