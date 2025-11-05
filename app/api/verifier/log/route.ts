import { NextRequest, NextResponse } from 'next/server';
import { verifierLogger, VerifierLogEntry } from '@/lib/utils/logger';

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const logEntry: VerifierLogEntry = {
            timestamp: body.timestamp || new Date().toISOString(),
            verifierId: body.verifierId,
            status: body.status,
            message: body.message,
            executionTime: body.executionTime,
            error: body.error
        };

        verifierLogger.logVerifierResult(logEntry);

        return NextResponse.json({
            success: true,
            message: 'Log entry created successfully'
        });
    } catch (error) {
        console.error('Error logging verifier result:', error);
        return NextResponse.json(
            { success: false, message: 'Failed to log verifier result' },
            { status: 500 }
        );
    }
}

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const verifierId = searchParams.get('verifierId');
        const limit = searchParams.get('limit');

        if (verifierId) {
            const logs = verifierLogger.getLogsByVerifierId(parseInt(verifierId));
            return NextResponse.json({ success: true, logs });
        }

        if (limit) {
            const logs = verifierLogger.getRecentLogs(parseInt(limit));
            return NextResponse.json({ success: true, logs });
        }

        const logs = verifierLogger.getLogs();
        return NextResponse.json({ success: true, logs });
    } catch (error) {
        console.error('Error getting logs:', error);
        return NextResponse.json(
            { success: false, message: 'Failed to get logs' },
            { status: 500 }
        );
    }
}

export async function DELETE() {
    try {
        verifierLogger.clearLogs();
        return NextResponse.json({
            success: true,
            message: 'Logs cleared successfully'
        });
    } catch (error) {
        console.error('Error clearing logs:', error);
        return NextResponse.json(
            { success: false, message: 'Failed to clear logs' },
            { status: 500 }
        );
    }
} 